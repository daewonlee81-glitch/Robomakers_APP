// pybricks.js — Pybricks 허브 연결(BLE / USB), 컴파일, 다운로드, 실행
// 프로토콜 출처: github.com/pybricks/pybricks-code (MIT), Pybricks Profile v1.2 ~ v1.5

/* global MpyCross */
import { t } from './i18n.js?v=0.3.38';

export const PYBRICKS_SERVICE = 'c5f50001-8280-46da-89f4-6d8051e4aeef';
const PYBRICKS_CMD_EVENT = 'c5f50002-8280-46da-89f4-6d8051e4aeef';
const PYBRICKS_HUB_CAPS = 'c5f50003-8280-46da-89f4-6d8051e4aeef';
const DEVICE_INFO = 'device_information';
const FW_REV = 0x2a26;
const SW_REV = 0x2a28;
const DEVICE_NAME = 0x2a00;

const Cmd = { Stop: 0, Start: 1, Repl: 2, Meta: 3, Ram: 4, Stdin: 6, AppData: 7 };
const Evt = { Status: 0, Stdout: 1, AppData: 2 };
export const Status = { UserProgramRunning: 6, PowerButtonPressed: 5, BatteryLow: 0 };

// USB (Pybricks 인터페이스)
const USB_CLASS = 0xff, USB_SUBCLASS = 0xc5, USB_PROTOCOL = 0xf5;
const USB_REQ_GATT = 0x01, USB_REQ_PYBRICKS = 0x02;
const USB_OUT_SUBSCRIBE = 1, USB_OUT_COMMAND = 2;
const USB_IN_RESPONSE = 1, USB_IN_EVENT = 2;

const enc = new TextEncoder();
const dec = new TextDecoder();

function verGte(v, want) {
  const a = String(v).split(/[.\-]/).map((n) => parseInt(n, 10) || 0);
  const b = want.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i];
  }
  return true;
}

// ───────────────────────── 컴파일러 ─────────────────────────

let wasmUrl = new URL('../vendor/mpy-cross/mpy-cross-v6.wasm?v=0.3.38', import.meta.url).href;

/** 파이썬 소스 하나를 .mpy 로 컴파일 */
export function compileMpy(fileName, source) {
  return new Promise((resolve, reject) => {
    try {
      MpyCross({
        arguments: [fileName],
        inputFileContents: source,
        callback: (status, mpy, out, err) => resolve({ status, mpy, out, err }),
        locateFile: (p, dir) => (p === 'mpy-cross-v6.wasm' ? wasmUrl : dir + p),
      });
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * 메인 프로그램 + 필요한 허브 라이브러리를 Pybricks 다중 모듈 형식으로 묶습니다.
 * 형식: [크기 u32 LE][모듈이름\0][mpy] 반복. 첫 모듈이 __main__ 으로 실행됩니다.
 * @param {string} mainSource
 * @param {(name:string)=>Promise<string|null>} loadLib  모듈 이름 → 소스 (없으면 null)
 */
/** 메인 코드가 import 하는 허브 라이브러리 소스를 모두 모읍니다: [[이름, 소스], …] (첫 항목 = __main__) */
export async function collectSources(mainSource, loadLib) {
  const modules = [['__main__', mainSource]];
  const seen = new Set(['__main__']);
  const queue = [mainSource];
  while (queue.length) {
    const src = queue.shift();
    for (const name of findImports(src, src !== mainSource)) {
      if (seen.has(name)) continue;
      seen.add(name);
      const lib = await loadLib(name);
      if (lib != null) {
        modules.push([name, lib]);
        queue.push(lib);
      }
    }
  }
  return modules;
}

export async function buildProgram(mainSource, loadLib) {
  const modules = await collectSources(mainSource, loadLib);
  const parts = [];
  for (const [name, src] of modules) {
    const r = await compileMpy(name === '__main__' ? 'main.py' : name + '.py', src);
    if (r.status !== 0 || !r.mpy) {
      const msg = (r.err || []).join('\n') || t('err.compile');
      throw new CompileError(name, msg);
    }
    const size = new Uint8Array(4);
    new DataView(size.buffer).setUint32(0, r.mpy.length, true);
    parts.push(size, enc.encode(name + '\0'), r.mpy);
  }
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return { data: out, modules: modules.map((m) => m[0]) };
}

export class CompileError extends Error {
  constructor(module, message) {
    super(message);
    this.module = module;
  }
}

function findImports(src, topLevelOnly = false) {
  // 라이브러리는 맨 앞(들여쓰기 없는) import 만 따라갑니다. 함수 안의 선택적 import 는
  // 메인 프로그램이 필요할 때 직접 import 하도록 코드 생성기가 처리합니다.
  const names = new Set();
  const re = topLevelOnly ? /^(?:from\s+([A-Za-z_][\w]*)\s+import|import\s+([A-Za-z_][\w]*))/gm : /^\s*(?:from\s+([A-Za-z_][\w]*)\s+import|import\s+([A-Za-z_][\w]*))/gm;
  let m;
  while ((m = re.exec(src))) names.add(m[1] || m[2]);
  return [...names];
}

// ───────────────────────── 전송 계층 ─────────────────────────

class BleTransport {
  constructor() {
    this.kind = 'ble';
    this.device = null;
    this.cmdChar = null;
    this.onEvent = () => {};
    this.onDisconnect = () => {};
  }

  async connect() {
    if (!navigator.bluetooth) throw new Error(t('err.noBluetooth'));
    this.device = await navigator.bluetooth.requestDevice({
      filters: [{ services: [PYBRICKS_SERVICE] }],
      optionalServices: [PYBRICKS_SERVICE, DEVICE_INFO],
    });
    this.device.addEventListener('gattserverdisconnected', () => this.onDisconnect());
    const server = await this.device.gatt.connect();
    const info = {};
    info.name = this.device.name || 'Pybricks Hub';
    try {
      const di = await server.getPrimaryService(DEVICE_INFO);
      info.firmware = dec.decode(await (await di.getCharacteristic(FW_REV)).readValue());
      info.profile = dec.decode(await (await di.getCharacteristic(SW_REV)).readValue());
    } catch (e) {
      info.profile = '1.0.0';
    }
    const svc = await server.getPrimaryService(PYBRICKS_SERVICE);
    this.cmdChar = await svc.getCharacteristic(PYBRICKS_CMD_EVENT);
    info.maxWrite = 20;
    info.maxProgram = 0;
    info.slots = 0;
    if (verGte(info.profile, '1.2.0')) {
      const caps = await (await svc.getCharacteristic(PYBRICKS_HUB_CAPS)).readValue();
      info.maxWrite = caps.getUint16(0, true);
      info.flags = caps.getUint32(2, true);
      info.maxProgram = caps.getUint32(6, true);
      if (caps.byteLength > 10) info.slots = caps.getUint8(10);
    }
    this.cmdChar.addEventListener('characteristicvaluechanged', (e) => this.onEvent(e.target.value));
    await this.cmdChar.startNotifications();
    return info;
  }

  async write(bytes) {
    await this.cmdChar.writeValueWithResponse(bytes);
  }

  async disconnect() {
    if (this.device?.gatt?.connected) this.device.gatt.disconnect();
  }
}

class UsbTransport {
  constructor() {
    this.kind = 'usbold';
    this.dev = null;
    this.onEvent = () => {};
    this.onDisconnect = () => {};
    this._pending = null;
    this._closed = false;
  }

  async connect() {
    if (!navigator.usb) throw new Error(t('err.noUsb'));
    this.dev = await navigator.usb.requestDevice({
      filters: [{ classCode: USB_CLASS, subclassCode: USB_SUBCLASS, protocolCode: USB_PROTOCOL }],
    });
    const dev = this.dev;
    await dev.open();
    await dev.selectConfiguration(1);
    const iface = dev.configuration.interfaces.find(
      (i) =>
        i.alternate.interfaceClass === USB_CLASS &&
        i.alternate.interfaceSubclass === USB_SUBCLASS &&
        i.alternate.interfaceProtocol === USB_PROTOCOL,
    );
    if (!iface) throw new Error(t('err.noUsbIface'));
    this.ifaceNum = iface.interfaceNumber;
    this.inEp = iface.alternate.endpoints.find((e) => e.direction === 'in' && e.type === 'bulk');
    this.outEp = iface.alternate.endpoints.find((e) => e.direction === 'out' && e.type === 'bulk');
    try {
      await dev.claimInterface(this.ifaceNum);
    } catch (e) {
      throw new Error(t('err.usbBusy'));
    }
    const ctrl = async (req, value) => {
      const r = await dev.controlTransferIn(
        { requestType: 'class', recipient: 'interface', request: req, value, index: this.ifaceNum },
        20,
      );
      if (r.status !== 'ok') throw new Error(t('err.usbReq'));
      return r.data;
    };
    const info = {};
    info.firmware = dec.decode(await ctrl(USB_REQ_GATT, FW_REV));
    info.name = dec.decode(await ctrl(USB_REQ_GATT, DEVICE_NAME)) || dev.productName;
    info.profile = dec.decode(await ctrl(USB_REQ_GATT, SW_REV));
    const caps = await ctrl(USB_REQ_PYBRICKS, 0x0003);
    info.maxWrite = caps.getUint16(0, true);
    info.flags = caps.getUint32(2, true);
    info.maxProgram = caps.getUint32(6, true);
    info.slots = caps.byteLength > 10 ? caps.getUint8(10) : 0;

    navigator.usb.addEventListener('disconnect', (e) => {
      if (e.device === dev) {
        this._closed = true;
        this.onDisconnect();
      }
    });
    this._readLoop();
    await dev.transferOut(this.outEp.endpointNumber, new Uint8Array([USB_OUT_SUBSCRIBE, 1]));
    return info;
  }

  async _readLoop() {
    while (!this._closed) {
      let r;
      try {
        r = await this.dev.transferIn(this.inEp.endpointNumber, this.inEp.packetSize);
      } catch (e) {
        if (!this._closed) {
          this._closed = true;
          this.onDisconnect();
        }
        return;
      }
      if (r.status !== 'ok' || !r.data || r.data.byteLength < 1) continue;
      const type = r.data.getUint8(0);
      if (type === USB_IN_RESPONSE) {
        const code = r.data.byteLength >= 5 ? r.data.getUint32(1, true) : 0;
        if (this._pending) {
          const p = this._pending;
          this._pending = null;
          code === 0 ? p.resolve() : p.reject(new Error(t('err.cmdFail', code)));
        }
      } else if (type === USB_IN_EVENT) {
        this.onEvent(new DataView(r.data.buffer.slice(r.data.byteOffset + 1, r.data.byteOffset + r.data.byteLength)));
      }
    }
  }

  async write(bytes) {
    const msg = new Uint8Array(bytes.length + 1);
    msg[0] = USB_OUT_COMMAND;
    msg.set(bytes, 1);
    const done = new Promise((resolve, reject) => {
      this._pending = { resolve, reject };
      setTimeout(() => {
        if (this._pending) {
          this._pending = null;
          reject(new Error(t('err.timeout')));
        }
      }, 1500);
    });
    await this.dev.transferOut(this.outEp.endpointNumber, msg);
    await done;
  }

  async disconnect() {
    this._closed = true;
    try {
      await this.dev.releaseInterface(this.ifaceNum);
      await this.dev.close();
    } catch (e) {
      /* 무시 */
    }
  }
}

// USB 시리얼 (Pybricks 펌웨어 v4.1 부터: USB CDC · EV3 와 SPIKE 의 USB 연결)
//   lib/pbio/src/serial.c — 메시지 = [종류][내용] 을 COBS(SPIKE Prime 변형)로 감싸고 0x02 로 끝냄
//   보냄: 1 구독 [1] · 2 명령 [태그, 명령…] · 3 읽기 [서비스, 번호 lo, hi]
//   받음: 1 명령 응답 [태그, 결과 u32] · 2 이벤트 (블루투스 알림과 같음) · 3 읽기 응답 [서비스, 번호 lo, hi, 값…]
// COBS 는 펌웨어 lib/pbio/src/cobs.c 를 그대로 옮김 (C 코드와 1560가지 입력으로 비교해 같음)
const DELIM = 0x02, DELIM_HI = 0x01, XOR = 0x03, MAXD = 0x02, OFF = 2, BLOCK = 84, NODELIM = 0xff;
function cobsEncode(prefix, src) {
  const dst = new Uint8Array(src.length + 1 + Math.floor((src.length + 1) / BLOCK) + 2);
  let w = 0, code = w++, block = 1;
  dst[code] = NODELIM;
  for (let r = 0; r < src.length + 1; r++) {
    const byte = r === 0 ? prefix : src[r - 1];
    if (byte > MAXD) { dst[w++] = byte; block++; }
    if (byte <= MAXD || block > BLOCK) {
      if (byte <= MAXD) dst[code] = (byte * BLOCK + block + OFF) & 0xff;
      code = w++; dst[code] = NODELIM; block = 1;
    }
  }
  dst[code] = block + OFF;
  for (let i = 0; i < w; i++) dst[i] ^= XOR;
  dst[w++] = DELIM;
  return dst.slice(0, w);
}
/** 구분 바이트(0x02)를 뺀 한 프레임 → { prefix, data } (잘못된 프레임은 null) */
function cobsDecode(src) {
  let r = 0;
  if (src.length && src[0] === DELIM_HI) r++;
  if (r >= src.length) return null;
  const out = [];
  const unesc = (c) => {
    if (c === NODELIM) return [false, 0, BLOCK + 1];
    const o = c - OFF; let v = Math.floor(o / BLOCK), b = o % BLOCK;
    if (b === 0) { b = BLOCK; v -= 1; }
    return [true, v, b];
  };
  let [has, val, block] = unesc(src[r++] ^ XOR);
  while (r < src.length) {
    const byte = src[r++] ^ XOR;
    if (--block > 0) { out.push(byte); continue; }
    if (has) out.push(val);
    [has, val, block] = unesc(byte);
  }
  if (!out.length) return null;
  return { prefix: out[0], data: Uint8Array.from(out.slice(1)) };
}

const SER_SUBSCRIBE = 1, SER_COMMAND = 2, SER_READ = 3;
const SER_IN_RESPONSE = 1, SER_IN_EVENT = 2, SER_IN_READ_REPLY = 3;
const SER_GATT = 1, SER_PYBRICKS = 2;
export const LEGO_USB_VID = 0x0694;
// EV3 블루투스: 클래식 블루투스 RFCOMM 채널 1 — 펌웨어 4.1 부터, USB 시리얼과 같은 COBS 프로토콜.
// 표준 시리얼 포트(SPP, 0x1101)가 아니라 Pybricks 전용 서비스 UUID 로 알립니다
// (펌웨어 lib/pbio/src/protocol/pybricks.c pbio_pybricks_rfcomm_service_class_uuid, SDP 이름 "Pybricks").
// 브라우저(데스크톱 크롬 117+)는 컴퓨터에 먼저 페어링된 기기만 보여 주고, 허락한 서비스 UUID 로만 열 수 있습니다.
export const PYBRICKS_RFCOMM_UUID = 'c5f50101-8280-46da-89f4-6d8051e4aeef';
export const SPP_UUID = '00001101-0000-1000-8000-00805f9b34fb';
export { cobsEncode, cobsDecode };

class SerialTransport {
  /**
   * @param {'usb'|'btc'} kind  usb = USB 시리얼, btc = 클래식 블루투스(EV3)
   * @param {{ all?: boolean }} [opt]  all = 거르지 않고 모든 시리얼 포트를 목록에 (목록이 빌 때 확인용)
   */
  constructor(kind = 'usb', opt = {}) {
    this.kind = kind;
    this.all = !!opt.all;
    this.port = null;
    this.onEvent = () => {};
    this.onDisconnect = () => {};
    this._tag = 0;
    this._cmd = null; // { tag, resolve, reject }
    this._read = null; // { key, resolve, reject }
    this._closed = false;
    this._frame = [];
  }

  async connect() {
    if (!navigator.serial) throw new Error(t('err.noSerial'));
    // 목록에는 Pybricks 서비스만 (윈도우가 블루투스용으로 만든 표준 SPP COM 포트는 EV3 가 받지 않아 열리지 않음).
    // Shift(all)일 때는 거르지 않되, 어떤 포트든 열 수 있게 두 서비스를 허락.
    const bt = [PYBRICKS_RFCOMM_UUID, SPP_UUID];
    this.port = await navigator.serial.requestPort(
      this.all
        ? { allowedBluetoothServiceClassIds: bt }
        : this.kind === 'btc'
          ? { filters: [{ bluetoothServiceClassId: PYBRICKS_RFCOMM_UUID }], allowedBluetoothServiceClassIds: bt }
          : { filters: [{ usbVendorId: LEGO_USB_VID }] },
    );
    const pi = this.port.getInfo?.() || {};
    const what = pi.bluetoothServiceClassId
      ? (String(pi.bluetoothServiceClassId).toLowerCase() === PYBRICKS_RFCOMM_UUID ? 'Bluetooth Pybricks' : 'Bluetooth ' + pi.bluetoothServiceClassId)
      : pi.usbVendorId != null
        ? `USB ${pi.usbVendorId.toString(16).padStart(4, '0')}:${(pi.usbProductId ?? 0).toString(16).padStart(4, '0')}`
        : '?';
    this.portInfo = what;
    // 블루투스는 처음 연결을 맺다가 시간이 걸려 실패하는 일이 있어 한 번 더 시도
    let err = null;
    for (let i = 0; i < (this.kind === 'btc' ? 2 : 1); i++) {
      try {
        await this.port.open({ baudRate: 115200, bufferSize: 4096 });
        err = null;
        break;
      } catch (e) {
        err = e;
        await new Promise((r) => setTimeout(r, 800));
      }
    }
    if (err) {
      const detail = ` [${what} · ${err.name}: ${err.message}]`;
      const notPb = pi.bluetoothServiceClassId && String(pi.bluetoothServiceClassId).toLowerCase() !== PYBRICKS_RFCOMM_UUID;
      throw new Error(t(notPb ? 'err.btcNotPybricks' : this.kind === 'btc' ? 'err.btcOpen' : 'err.usbBusy') + detail);
    }
    // 허브는 DTR 이 켜지면 「앱이 포트를 열었다」고 봅니다.
    try { await this.port.setSignals({ dataTerminalReady: true }); } catch (e) { /* 일부 드라이버는 지원 안 함 */ }
    this._onUnplug = (e) => { if (e.target === this.port) this._lost(); };
    navigator.serial.addEventListener('disconnect', this._onUnplug);
    this.writer = this.port.writable.getWriter();
    this._readLoop();
    // 블루투스는 연결을 맺는 데 시간이 더 걸려 첫 읽기를 넉넉히 기다림
    const read = (svc, id) => this._request(svc, id, this.kind === 'btc' ? 8000 : 2000);
    const info = {};
    info.firmware = dec.decode(await read(SER_GATT, FW_REV));
    info.name = dec.decode(await read(SER_GATT, DEVICE_NAME)) || 'Pybricks Hub';
    info.profile = dec.decode(await read(SER_GATT, SW_REV));
    const caps = new DataView((await read(SER_PYBRICKS, 0x0003)).buffer);
    if (caps.byteLength < 10) throw new Error(t('err.usbReq'));
    info.maxWrite = caps.getUint16(0, true);
    info.flags = caps.getUint32(2, true);
    info.maxProgram = caps.getUint32(6, true);
    info.slots = caps.byteLength > 10 ? caps.getUint8(10) : 0;
    await this._sendFrame(SER_SUBSCRIBE, new Uint8Array([1]));
    return info;
  }

  _lost() {
    if (this._closed) return;
    this._closed = true;
    for (const p of [this._cmd, this._read]) p?.reject(new Error(t('err.notConnected')));
    this._cmd = this._read = null;
    this.onDisconnect();
  }

  async _readLoop() {
    while (!this._closed && this.port?.readable) {
      const reader = this.port.readable.getReader();
      this._reader = reader;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          for (const b of value) {
            if (b !== 0x02) { if (this._frame.length < 4096) this._frame.push(b); continue; }
            const msg = this._frame.length ? cobsDecode(Uint8Array.from(this._frame)) : null;
            this._frame = [];
            if (msg) this._handle(msg.prefix, msg.data);
          }
        }
      } catch (e) {
        /* 케이블을 뽑았거나 포트를 닫음 */
      } finally {
        try { reader.releaseLock(); } catch (e) { /* 무시 */ }
      }
      if (!this._closed) { this._lost(); return; }
    }
  }

  _handle(type, data) {
    if (type === SER_IN_EVENT && data.length) {
      this.onEvent(new DataView(data.buffer, data.byteOffset, data.byteLength));
    } else if (type === SER_IN_RESPONSE && data.length >= 5 && this._cmd && data[0] === this._cmd.tag) {
      const p = this._cmd;
      this._cmd = null;
      const code = new DataView(data.buffer, data.byteOffset).getUint32(1, true);
      code === 0 ? p.resolve() : p.reject(new Error(t('err.cmdFail', code)));
    } else if (type === SER_IN_READ_REPLY && data.length >= 3 && this._read) {
      const key = data[0] | (data[1] << 8) | (data[2] << 16);
      if (key === this._read.key) {
        const p = this._read;
        this._read = null;
        p.resolve(data.slice(3));
      }
    }
  }

  _sendFrame(type, payload) {
    return this.writer.write(cobsEncode(type, payload));
  }

  _wait(slot, extra, ms) {
    return new Promise((resolve, reject) => {
      const p = { ...extra, resolve, reject };
      this[slot] = p;
      setTimeout(() => {
        if (this[slot] === p) {
          this[slot] = null;
          reject(new Error(t('err.timeout')));
        }
      }, ms);
    });
  }

  async _request(svc, id, ms = 2000) {
    const done = this._wait('_read', { key: svc | ((id & 0xff) << 8) | ((id >> 8) << 16) }, ms);
    await this._sendFrame(SER_READ, new Uint8Array([svc, id & 0xff, id >> 8]));
    return done;
  }

  async write(bytes) {
    this._tag = (this._tag + 1) & 0xff;
    const msg = new Uint8Array(bytes.length + 1);
    msg[0] = this._tag;
    msg.set(bytes, 1);
    const done = this._wait('_cmd', { tag: this._tag }, this.kind === 'btc' ? 4000 : 2000);
    await this._sendFrame(SER_COMMAND, msg);
    await done;
  }

  async disconnect() {
    this._closed = true;
    navigator.serial?.removeEventListener('disconnect', this._onUnplug);
    try { await this._sendFrame(SER_SUBSCRIBE, new Uint8Array([0])); } catch (e) { /* 무시 */ }
    try { await this._reader?.cancel(); } catch (e) { /* 무시 */ }
    try { this.writer?.releaseLock(); } catch (e) { /* 무시 */ }
    try { await this.port?.close(); } catch (e) { /* 무시 */ }
  }
}

// ───────────────────────── 허브 ─────────────────────────

export class PybricksHub extends EventTarget {
  constructor() {
    super();
    this.transport = null;
    this.info = null;
    this.status = 0;
    this.selectedSlot = 0;
    this._queue = Promise.resolve();
    this._stdoutBuf = '';
  }

  get connected() {
    return !!this.transport;
  }

  get running() {
    return !!(this.status & (1 << Status.UserProgramRunning));
  }

  /**
   * @param {'ble'|'usb'|'usbold'} kind
   *   usb    = USB 시리얼 (펌웨어 v4.1 이상, EV3·SPIKE)
   *   usbold = 예전 Pybricks USB (EV3 펌웨어 v4.0)
   *   btc    = 클래식 블루투스 시리얼 (EV3 펌웨어 v4.1 이상, 컴퓨터에 먼저 페어링)
   */
  async connect(kind, opt = {}) {
    const t = kind === 'usb' || kind === 'btc' ? new SerialTransport(kind, opt) : kind === 'usbold' ? new UsbTransport() : new BleTransport();
    t.onEvent = (dv) => this._handleEvent(dv);
    t.onDisconnect = () => {
      this.transport = null;
      this.status = 0;
      this._emit('disconnect');
    };
    this.info = await t.connect();
    this.transport = t;
    if (!verGte(this.info.profile, '1.2.0')) {
      await this.disconnect();
      throw new Error(t('err.oldFw', this.info.profile));
    }
    this._emit('connect', this.info);
    return this.info;
  }

  async disconnect() {
    const t = this.transport;
    this.transport = null;
    if (t) await t.disconnect();
  }

  _emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  _handleEvent(dv) {
    const type = dv.getUint8(0);
    if (type === Evt.Status) {
      const prev = this.status;
      const prevSlot = this.selectedSlot;
      this.status = dv.getUint32(1, true);
      // 프로파일 1.5+: 6번째 바이트 = 허브에서 고른 슬롯 (프로그램이 저장·실행되는 곳)
      this.selectedSlot = dv.byteLength > 6 ? dv.getUint8(6) : 0;
      if (prev !== this.status || prevSlot !== this.selectedSlot) {
        this._emit('status', { flags: this.status, running: this.running, slot: this.selectedSlot });
      }
    } else if (type === Evt.Stdout) {
      const text = dec.decode(new Uint8Array(dv.buffer, dv.byteOffset + 1, dv.byteLength - 1));
      this._emit('stdout', text);
    }
  }

  /** 명령을 순서대로 하나씩 보냅니다. */
  _send(bytes) {
    const run = () => {
      if (!this.transport) throw new Error(t('err.notConnected'));
      return this.transport.write(bytes);
    };
    const p = this._queue.then(run, run);
    this._queue = p.catch(() => {});
    return p;
  }

  async stop() {
    await this._send(new Uint8Array([Cmd.Stop]));
  }

  /** 허브에 슬롯이 여러 개 있는지 (SPIKE Prime 5개, EV3 4개) */
  get slotCount() {
    return this.info?.slots || 0;
  }

  /**
   * 컴파일된 프로그램을 허브에 저장만 합니다 (실행하지 않음).
   * 허브에서 고른 슬롯에 저장되고, 전원을 꺼도 남아 허브 버튼으로 실행할 수 있습니다.
   * @param {Uint8Array} program buildProgram() 결과
   * @param {(p:number)=>void} onProgress
   */
  async download(program, onProgress = () => {}) {
    const info = this.info;
    if (info.maxProgram && program.length > info.maxProgram) {
      throw new Error(t('err.tooBig', program.length, info.maxProgram));
    }
    if (this.running) {
      await this.stop();
      await new Promise((r) => setTimeout(r, 300));
    }
    const meta = (size) => {
      const b = new Uint8Array(5);
      b[0] = Cmd.Meta;
      new DataView(b.buffer).setUint32(1, size, true);
      return b;
    };
    await this._send(meta(0));
    const chunk = Math.max(16, info.maxWrite - 5);
    for (let i = 0; i < program.length; i += chunk) {
      const data = program.subarray(i, i + chunk);
      const b = new Uint8Array(5 + data.length);
      b[0] = Cmd.Ram;
      new DataView(b.buffer).setUint32(1, i, true);
      b.set(data, 5);
      await this._send(b);
      onProgress(Math.min(1, (i + data.length) / program.length));
    }
    await this._send(meta(program.length));
  }

  /** 허브에서 고른 슬롯의 프로그램을 실행합니다 (슬롯 번호를 빼면 펌웨어가 현재 슬롯을 실행). */
  async start() {
    await this._send(new Uint8Array([Cmd.Start]));
  }

  /** 내려받고 바로 실행합니다. */
  async downloadAndRun(program, onProgress = () => {}) {
    await this.download(program, onProgress);
    await this.start();
  }

  /** 실행 중인 프로그램의 stdin 으로 문자열을 보냅니다. */
  async writeStdin(text) {
    if (!this.transport) return;
    const data = enc.encode(text);
    const max = Math.max(16, this.info.maxWrite - 1);
    for (let i = 0; i < data.length; i += max) {
      const part = data.subarray(i, i + max);
      const b = new Uint8Array(part.length + 1);
      b[0] = Cmd.Stdin;
      b.set(part, 1);
      await this._send(b);
    }
  }
}
