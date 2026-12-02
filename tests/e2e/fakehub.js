// 브라우저 안의 가짜 Pybricks 허브 (BLE · 예전 USB · USB 시리얼). BLE·예전 USB 는 Profile 1.5,
// USB 시리얼은 펌웨어 4.1 의 lib/pbio/src/serial.c 처럼 응답합니다 (COBS 는 C 코드와 비교해 같은 것을 씀).
(() => {
  const enc = new TextEncoder();
  const dv = (bytes) => new DataView(new Uint8Array(bytes).buffer);
  const H = (window.__hub = { ram: new Uint8Array(300000), size: 0, running: false, cmds: [], stdin: '', started: null, notify: null, slot: 2, startLens: [] });
  function status() { const b = new Uint8Array(7); b[0] = 0; new DataView(b.buffer).setUint32(1, H.running ? (1 << 6) : 0, true); b[6] = H.slot; return b; }
  function handle(b) {
    const c = b[0]; H.cmds.push(c);
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (c === 3) H.size = d.getUint32(1, true);
    else if (c === 4) H.ram.set(b.subarray(5), d.getUint32(1, true));
    else if (c === 1) { H.startLens.push(b.length); H.running = true; H.started = { slot: b[1], size: H.size }; setTimeout(() => { H.notify(status()); H.notify(new Uint8Array([1, ...enc.encode('hello from hub\n')])); }, 30); }
    else if (c === 0) { H.running = false; setTimeout(() => H.notify(status()), 20); }
    else if (c === 6) H.stdin += new TextDecoder().decode(b.subarray(1));
  }
  // ── BLE ──
  const listeners = [];
  const cmdChar = {
    async startNotifications() { H.notify = (bytes) => listeners.forEach((f) => f({ target: { value: dv(bytes) } })); setTimeout(() => H.notify(status()), 10); },
    addEventListener(t, f) { listeners.push(f); },
    async writeValueWithResponse(v) { await new Promise((r) => setTimeout(r, 2)); handle(new Uint8Array(v)); },
  };
  const caps = new Uint8Array(11); { const v = new DataView(caps.buffer); v.setUint16(0, 158, true); v.setUint32(2, 7, true); v.setUint32(6, 262144, true); caps[10] = 5; }
  const devListeners = [];
  const device = {
    name: 'Pybricks Hub (가짜)',
    addEventListener(t, f) { devListeners.push(f); },
    gatt: {
      connected: true,
      async connect() { return server; },
      disconnect() { this.connected = false; devListeners.forEach((f) => f()); },
    },
  };
  const text = (s) => ({ async readValue() { return dv([...enc.encode(s)]); } });
  const server = {
    async getPrimaryService(uuid) {
      if (uuid === 'device_information') return { async getCharacteristic(u) { return u === 0x2a26 ? text('v4.0.0') : text('1.5.0'); } };
      return { async getCharacteristic(u) { return u.startsWith('c5f50002') ? cmdChar : { async readValue() { return new DataView(caps.buffer); } }; } };
    },
  };
  Object.defineProperty(navigator, 'bluetooth', { value: { async requestDevice(opts) { H.bleFilter = JSON.stringify(opts); return device; } } });

  // ── USB (EV3) ──
  const inQueue = []; let inWaiter = null;
  const pushIn = (bytes) => { const m = { status: 'ok', data: dv(bytes) }; if (inWaiter) { const w = inWaiter; inWaiter = null; w(m); } else inQueue.push(m); };
  const usbDev = {
    productName: 'LEGO MINDSTORMS EV3 + Pybricks',
    async open() {}, async selectConfiguration() {}, async claimInterface() {}, async releaseInterface() {}, async close() {},
    configuration: { interfaces: [{ interfaceNumber: 0, alternate: { interfaceClass: 0xff, interfaceSubclass: 0xc5, interfaceProtocol: 0xf5,
      endpoints: [{ direction: 'in', type: 'bulk', endpointNumber: 1, packetSize: 512 }, { direction: 'out', type: 'bulk', endpointNumber: 1, packetSize: 512 }] } }] },
    async controlTransferIn(setup, len) {
      const s = { 0x2a26: 'v4.0.0', 0x2a00: 'EV3 (가짜)', 0x2a28: '1.5.0' };
      if (setup.request === 1) return { status: 'ok', data: dv([...enc.encode(s[setup.value])]) };
      const c = new Uint8Array(11); const v = new DataView(c.buffer); v.setUint16(0, 1020, true); v.setUint32(6, 2000000, true); c[10] = 5;
      return { status: 'ok', data: new DataView(c.buffer) };
    },
    async transferOut(ep, data) {
      const b = new Uint8Array(data.buffer || data, data.byteOffset || 0, data.byteLength);
      if (b[0] === 1) { H.usbSubscribed = b[1]; return { status: 'ok' }; }
      handle(b.slice(1));
      setTimeout(() => pushIn([1, 0, 0, 0, 0]), 1);
      return { status: 'ok' };
    },
    transferIn() { return inQueue.length ? Promise.resolve(inQueue.shift()) : new Promise((r) => (inWaiter = r)); },
  };
  Object.defineProperty(navigator, 'usb', { value: { async requestDevice(o) { H.usbFilter = JSON.stringify(o); H.notify = (bytes) => pushIn([2, ...bytes]); return usbDev; }, addEventListener() {} } });

  // ── USB 시리얼 (펌웨어 4.1+, EV3 · SPIKE) — lib/pbio/src/serial.c 와 같은 규칙 ──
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
  const RX_MAX = 513 + 1 + Math.floor(514 / 84) + 2; // PBIO_SERIAL_MAX_ENCODED_PACKET_SIZE (EV3: 이벤트 512 + 태그 1)
  let ser = null;
  function serialPort() {
    let ctrl = null, frame = [], overflow = false;
    const st = { open: false, dtr: false, subscribed: false, frames: 0, maxFrame: 0 };
    const send = (type, payload) => {
      const f = cobsEncode(type, Uint8Array.from(payload));
      // 일부러 작은 조각으로 쪼개 보냄 (USB 패킷처럼) — 프레임 이어 붙이기 시험
      for (let i = 0; i < f.length; i += 7) ctrl?.enqueue(f.slice(i, i + 7));
    };
    H.notify = (bytes) => { if (st.open && st.subscribed) send(2, bytes); };
    const port = {
      st,
      info: {},
      getInfo() { return this.info; },
      async open() {
        // 실패 흉내: openFail 번만큼 NetworkError, 표준 SPP COM 포트를 고른 경우는 늘 실패
        if (H.serialPickSpp || (H.serialOpenFail || 0) > 0) {
          if (!H.serialPickSpp) H.serialOpenFail--;
          H.serialOpenTries = (H.serialOpenTries || 0) + 1;
          const e = new Error('Failed to open serial port.'); e.name = 'NetworkError'; throw e;
        }
        H.serialOpenTries = (H.serialOpenTries || 0) + 1;
        st.open = true;
      },
      async setSignals(sig) { if ('dataTerminalReady' in sig) st.dtr = sig.dataTerminalReady; },
      async close() { st.open = false; st.subscribed = false; ctrl?.close(); },
      readable: new ReadableStream({ start(c) { ctrl = c; } }),
      writable: new WritableStream({
        write(chunk) {
          for (const byte of chunk) {
            if (byte !== 0x02) { if (frame.length < RX_MAX) frame.push(byte); else overflow = true; continue; }
            const f = frame; frame = [];
            const bad = overflow; overflow = false;
            if (bad || !f.length) { if (bad) H.serialOverflow = (H.serialOverflow || 0) + 1; continue; }
            st.frames++; st.maxFrame = Math.max(st.maxFrame, f.length);
            const m = cobsDecode(Uint8Array.from(f));
            if (!m) continue;
            const msg = m.data;
            if (m.prefix === 1 && msg.length >= 1) {
              const was = st.subscribed; st.subscribed = !!msg[0];
              if (st.subscribed && !was) setTimeout(() => H.notify(status()), 5);
            } else if (m.prefix === 2 && msg.length > 1) {
              handle(msg.slice(1));
              setTimeout(() => send(1, [msg[0], 0, 0, 0, 0]), 1);
            } else if (m.prefix === 3 && msg.length >= 3) {
              const id = msg[1] | (msg[2] << 8);
              let v = [];
              if (msg[0] === 1) v = [...enc.encode({ 0x2a26: 'v4.1.3', 0x2a00: 'robot (MINDSTORMS EV3)', 0x2a28: '1.7.0' }[id] || '')];
              else if (msg[0] === 2 && id === 3) { const c = new Uint8Array(11); const d = new DataView(c.buffer); d.setUint16(0, 512, true); d.setUint32(2, 7, true); d.setUint32(6, 300000, true); c[10] = 4; v = [...c]; }
              setTimeout(() => send(3, [msg[0], msg[1], msg[2], ...v]), 1);
            }
          }
        },
      }),
    };
    return port;
  }
  Object.defineProperty(navigator, 'serial', { value: { async requestPort(o) {
    H.serialFilter = JSON.stringify(o);
    if (H.serialEmpty) { const e = new Error('No port selected by the user.'); e.name = 'NotFoundError'; throw e; } // 목록이 비어 닫음
    ser = serialPort(); H.serial = ser.st;
    const bt = /bluetoothServiceClassId|allowedBluetooth/.test(H.serialFilter) && !/usbVendorId/.test(H.serialFilter);
    ser.info = H.serialPickSpp ? { bluetoothServiceClassId: '00001101-0000-1000-8000-00805f9b34fb' }
      : bt ? { bluetoothServiceClassId: 'c5f50101-8280-46da-89f4-6d8051e4aeef' } : { usbVendorId: 0x0694, usbProductId: 0x0005 };
    return ser;
  }, addEventListener() {}, removeEventListener() {} } });

  // ── 게임패드 (PS5 처럼) ──
  const btn = (p) => ({ pressed: p, value: p ? 1 : 0 });
  const pad = { id: 'DualSense Wireless Controller (가짜)', index: 0, connected: true, mapping: 'standard',
    axes: [0.5, -0.8, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => (i === 0 || i === 12 ? btn(true) : i === 7 ? { pressed: true, value: 0.6 } : btn(false))) };
  navigator.getGamepads = () => [pad, null, null, null];
})();
