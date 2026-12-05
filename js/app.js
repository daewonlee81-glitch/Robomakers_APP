// app.js — 로보메이커스 워드블럭 웹 에디터 메인
/* global Blockly */

import { HUBS, getHubKey, setHubKey, hub } from './hubs.js?v=0.3.41';
import { generatePython, teachNames, poseNames, handNames } from './blocks.js?v=0.3.41';
import { buildToolbox } from './toolbox.js?v=0.3.41';
import { PybricksHub, buildProgram, collectSources, CompileError } from './pybricks.js?v=0.3.41';
import { makeZip } from './zip.js?v=0.3.41';
import { initHelp } from './help.js?v=0.3.41';
import { AICamera, COCO, COLOR_IDS, COLOR_CSS, TEACH_CLASSES, POSE_CLASSES, HANDL_CLASSES, COLOR_SLOTS } from './aicam.js?v=0.3.41';
import { LANGS, getLang, setLang, t, applyDom, cocoLabel } from './i18n.js?v=0.3.41';
import { WebGamepad } from './gamepad.js?v=0.3.41';
import { EXAMPLES, emptyProgram } from './examples.js?v=0.3.41';
import { HuskyMonitor } from './huskymon.js?v=0.3.41';
import { initLearn } from './learn.js?v=0.3.41';
import { initAiGuide } from './aiguide.js?v=0.3.41';
import { StatusMonitor, statusProgram, EspMonitor } from './statusmon.js?v=0.3.41';
import { initTutor } from './tutor.js?v=0.3.41';
import { initPwa } from './pwa.js?v=0.3.41';

const $ = (s) => document.querySelector(s);
applyDom();
const projectName = () => ($('#projectName').value || t('top.projectDefault')).replace(/[\\/:*?"<>|]/g, '_');
const STORE = 'rm-wordblock-v1';
let learnUi = null; // 「배우기」 탭 (아래 시작 부분에서 만듦)

// ───────────────────────── Blockly 작업 공간 ─────────────────────────
const theme = Blockly.Theme.defineTheme('robomakers', {
  base: Blockly.Themes.Classic,
  fontStyle: { family: "'Pretendard','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif", weight: '600', size: 12 },
  componentStyles: {
    workspaceBackgroundColour: '#F7F9FC',
    toolboxBackgroundColour: '#FFFFFF',
    toolboxForegroundColour: '#33415C',
    flyoutBackgroundColour: '#EEF2F8',
    flyoutOpacity: 0.97,
    scrollbarColour: '#C9D3E3',
    insertionMarkerColour: '#000',
  },
  categoryStyles: {
    logic_category: { colour: '#59C059' },
    loop_category: { colour: '#FFAB19' },
    math_category: { colour: '#59C059' },
    text_category: { colour: '#59C059' },
    variable_category: { colour: '#FF8C1A' },
    procedure_category: { colour: '#FF6680' },
  },
  blockStyles: {
    logic_blocks: { colourPrimary: '#59C059' },
    loop_blocks: { colourPrimary: '#FFAB19' },
    math_blocks: { colourPrimary: '#59C059' },
    text_blocks: { colourPrimary: '#59C059' },
    variable_blocks: { colourPrimary: '#FF8C1A' },
    procedure_blocks: { colourPrimary: '#FF6680' },
  },
});

const workspace = Blockly.inject('blocklyDiv', {
  toolbox: buildToolbox(getHubKey()),
  renderer: 'zelos',
  media: 'vendor/blockly/media/', // 인터넷 없이도 휴지통·확대 그림·소리가 보이도록
  theme,
  trashcan: true,
  zoom: { controls: true, wheel: true, startScale: 0.8, maxScale: 2, minScale: 0.4 },
  grid: { spacing: 28, length: 2, colour: '#DDE3EE', snap: true },
  move: { scrollbars: true, drag: true, wheel: false },
});

// ───────────────────────── 여러 블록 선택 ─────────────────────────
// Shift 를 누른 채 블록 클릭 = 하나씩 더 선택 · Shift 를 누른 채 빈 곳 끌기 = 상자 안 블록 모두 선택
// 선택한 블록들을 함께 끌기·복사(Ctrl+C)·붙여넣기(Ctrl+V)·삭제(Delete)·복제(오른쪽 클릭).
// 휴지통 위 단추를 켜면 Shift 없이도 여러 개 선택 (태블릿·크롬북 터치용).
// MIT App Inventor 의 workspace-multiselect 플러그인 (vendor/multiselect, Apache-2.0)
for (const [k, v] of Object.entries({
  CROSS_TAB_COPY: t('ms.copy'),
  CROSS_TAB_COPY_X_BLOCKS: t('ms.copyN'),
  CROSS_TAB_PASTE: t('ms.paste'),
  CROSS_TAB_PASTE_X_ELEMENTS: t('ms.pasteN'),
  DUPLICATE_X_BLOCKS: t('ms.dupN'),
})) Blockly.Msg[k] = v;
let multiselect = null;
try {
  if (window.Multiselect) {
    multiselect = new window.Multiselect(workspace);
    multiselect.init({
      useDoubleClick: false,
      bumpNeighbours: false,
      multiFieldUpdate: false, // 같은 블록 여러 개를 골랐을 때 값 하나를 바꾸면 모두 바뀌는 기능 — 아이들에게 헷갈려 끔
      workspaceAutoFocus: false, // 마우스만 올려도 블록 화면이 키 입력을 가져가면 파이썬 편집·입력칸이 불편
      multiselectIcon: { hideIcon: false, weight: 3, enabledIcon: 'vendor/multiselect/select.svg', disabledIcon: 'vendor/multiselect/unselect.svg' },
      multiSelectKeys: ['Shift'],
      multiselectCopyPaste: { crossTab: true, menu: true }, // 다른 탭(다른 프로젝트)에도 붙여넣기
    });
  }
} catch (e) {
  console.warn('multiselect', e);
}
// 플러그인은 블록 화면에 키보드 초점이 있을 때만 Shift 를 알아챕니다. 위쪽 단추를 누른 뒤처럼
// 초점이 다른 곳에 있어도 Shift 가 통하도록 문서 전체에서 넘겨 줍니다 (글을 쓰는 칸은 빼고).
{
  const typing = (el) => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  const inWs = () => workspace.getInjectionDiv().contains(document.activeElement);
  document.addEventListener('keydown', (e) => {
    if (multiselect && e.key === 'Shift' && !e.repeat && !typing(e.target) && !inWs()) multiselect.onKeyDown_?.(e);
  });
  document.addEventListener('keyup', (e) => {
    if (multiselect && e.key === 'Shift' && !inWs()) multiselect.onKeyUp_?.(e);
  });
  window.addEventListener('blur', () => multiselect?.onKeyUp_?.({ key: 'Shift' }));
}

// ───────────────────────── 파이썬 보기 ─────────────────────────
const codeView = $('#codeView');
const codeEdit = $('#codeEdit');
const editToggle = $('#editToggle');
let currentCode = '';

// 사용자 · 파일에서 온 글자(학습 이름 등)를 HTML 에 넣을 때
const escHtml = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function highlight(code) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return code
    .split('\n')
    .map((line) => {
      const ci = line.indexOf('#');
      let body = line, comment = '';
      if (ci >= 0 && !/["']/.test(line.slice(0, ci))) {
        body = line.slice(0, ci);
        comment = line.slice(ci);
      }
      body = esc(body)
        .replace(/(&quot;|"[^"]*"|'[^']*')/g, '<span class="s">$1</span>')
        .replace(/\b(from|import|while|if|elif|else|for|in|def|return|global|not|and|or|True|False|None|pass|break|continue|raise|range)\b/g, '<span class="k">$1</span>')
        .replace(/\b(\d+(\.\d+)?)\b/g, '<span class="n">$1</span>');
      return body + (comment ? `<span class="c">${esc(comment)}</span>` : '');
    })
    .join('\n');
}

// 블록을 바꿀 때마다 바로 만들면, 예제 불러오기·여러 블록 옮기기처럼 변경이 수십 번 한꺼번에 올 때
// 코드 만들기 · 색칠 · 저장을 수십 번 해서 저사양 기기가 멈칫함 → 잠깐(120ms) 모았다가 한 번만.
// 코드가 필요한 곳(실행 · 복사 · 다운로드)은 code() 로 읽어 밀린 갱신을 먼저 끝냄.
let codeTimer = 0;
function scheduleRefresh() {
  if (codeTimer) return;
  codeTimer = setTimeout(flushRefresh, 120);
}
function flushRefresh() {
  if (!codeTimer) return;
  clearTimeout(codeTimer);
  codeTimer = 0;
  refreshCode();
  save();
}
const code = () => {
  flushRefresh();
  return currentCode;
};
addEventListener('pagehide', flushRefresh);
document.addEventListener('visibilitychange', () => document.hidden && flushRefresh());

function refreshCode() {
  try {
    currentCode = generatePython(workspace).code;
  } catch (e) {
    console.error(e);
    currentCode = '# ' + e.message;
  }
  codeView.innerHTML = highlight(currentCode);
  if (!editToggle.checked) codeEdit.value = currentCode;
}

editToggle.addEventListener('change', () => {
  const on = editToggle.checked;
  codeView.hidden = on;
  codeEdit.hidden = !on;
  $('#editNote').hidden = !on;
  if (!on) refreshCode();
  else codeEdit.value = code();
});

// ───────────────────────── 저장 / 불러오기 ─────────────────────────
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ hub: getHubKey(), ws: Blockly.serialization.workspaces.save(workspace) }));
  } catch (e) {
    /* 저장 공간 없음 */
  }
}

function load(state) {
  workspace.clear();
  Blockly.serialization.workspaces.load(state, workspace);
  refreshCode();
}

function selectHub(key, keepBlocks = true) {
  setHubKey(key);
  $('#hubSelect').value = key;
  workspace.updateToolbox(buildToolbox(key));
  const h = HUBS[key];
  const tSel = $('#transportSelect');
  tSel.innerHTML = h.transport
    .map((tr) => `<option value="${tr}">${t({ ble: 'transport.ble', usbold: 'transport.usbOld', btc: 'transport.btc' }[tr] || 'transport.usb')}</option>`)
    .join('');
  tSel.disabled = h.transport.length < 2;
  if (!keepBlocks) load(emptyProgram());
  refreshCode();
  renderExamples();
  learnUi?.render();
  if (typeof initHuskyPane === 'function') initHuskyPane();
}

workspace.addChangeListener((e) => {
  if (e.isUiEvent) return;
  scheduleRefresh();
  watchPreview();
});

$('#hubSelect').addEventListener('change', (e) => {
  if (hubConn.connected) hubConn.disconnect();
  selectHub(e.target.value);
  save();
});

$('#btnNew').addEventListener('click', () => {
  $('#fileMenu').hidden = true;
  if (confirm(t('msg.confirmNew'))) load(emptyProgram());
});
$('#btnSave').addEventListener('click', () => {
  const data = JSON.stringify({ app: 'robomakers-wordblock', version: 1, hub: getHubKey(), ws: Blockly.serialization.workspaces.save(workspace) }, null, 1);
  download(new Blob([data], { type: 'application/json' }), `${projectName()}.rmb.json`);
});
$('#btnOpen').addEventListener('click', () => $('#fileInput').click());
$('#fileInput').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.hub) selectHub(data.hub);
    load(data.ws);
    $('#projectName').value = f.name.replace(/\.rmb\.json$|\.json$/, '');
  } catch (err) {
    alert(t('msg.openFail', err.message));
  }
  e.target.value = '';
});
// ── 다운로드 메뉴 ──
const pyNow = () => (editToggle.checked ? codeEdit.value : code());
const downloads = {
  py: () => download(new Blob([pyNow()], { type: 'text/x-python' }), `${projectName()}.py`),
  zip: async () => {
    const mods = await collectSources(pyNow(), loadLib);
    const files = mods.map(([name, src]) => ({ name: `${projectName()}/${name === '__main__' ? 'main' : name}.py`, data: src }));
    files.push({ name: `${projectName()}/README.txt`, data: t('dl.readme') + '\n' });
    download(makeZip(files), `${projectName()}.zip`);
  },
  esp32: async () => {
    const { esp32Files } = await import('./esp32gen.js?v=0.3.41');
    download(makeZip(await esp32Files(pyNow(), `${projectName()}-esp32`)), `${projectName()}-esp32.zip`);
  },
  project: () => $('#btnSave').click(),
};
$('#downloadMenu').addEventListener('click', (e) => {
  const item = e.target.closest('[data-dl]');
  if (!item) return;
  $('#downloadMenu').hidden = true;
  downloads[item.dataset.dl]();
});

// ── 언어 선택 (바꾸면 블록을 저장한 뒤 새로 불러옵니다) ──
const langSel = $('#langSelect');
langSel.innerHTML = LANGS.map((l) => `<option value="${l.code}">${l.name}</option>`).join('');
langSel.value = getLang();
langSel.addEventListener('change', () => {
  save();
  setLang(langSel.value);
  const u = new URL(location.href);
  u.searchParams.delete('lang');
  location.href = u.href;
});

$('#btnExportPy').addEventListener('click', () => {
  downloads.py();
});
$('#btnCopyPy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(editToggle.checked ? codeEdit.value : code());
  toast(t('msg.copied'));
});

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 예제
function renderExamples() {
  const menu = $('#exampleMenu');
  menu.innerHTML = '';
  for (const [k, ex] of Object.entries(EXAMPLES)) {
    if (!ex.hubs.includes(getHubKey())) continue;
    const b = document.createElement('button');
    b.textContent = ex.title();
    b.onclick = () => {
      menu.hidden = true;
      load(ex.build(hub()));
    };
    menu.appendChild(b);
  }
}
// 위쪽 드롭다운 메뉴 (예제 / 파일 / 다운로드): 버튼을 누르면 열고, 다른 곳을 누르면 닫습니다.
const menus = [...document.querySelectorAll('.menuwrap')];
menus.forEach((w) =>
  w.querySelector(':scope > button').addEventListener('click', (e) => {
    e.stopPropagation();
    const m = w.querySelector('.menu');
    const open = m.hidden;
    menus.forEach((x) => (x.querySelector('.menu').hidden = true));
    m.hidden = !open;
  }),
);
document.addEventListener('click', () => menus.forEach((x) => (x.querySelector('.menu').hidden = true)));
// 좁은 화면(태블릿)에서는 프로젝트 이름 칸을 「파일」 메뉴 안으로 옮겨 위쪽 줄이 넘치지 않게
{
  const pn = $('#projectName');
  const home = pn.parentElement;
  const after = pn.nextElementSibling;
  const fm = $('#fileMenu');
  pn.addEventListener('click', (e) => e.stopPropagation());
  const narrow = matchMedia('(max-width: 1440px)');
  const place = () => (narrow.matches ? fm.prepend(pn) : home.insertBefore(pn, after));
  narrow.addEventListener('change', place);
  place();
}

// ───────────────────────── 터미널 / 알림 ─────────────────────────
const term = $('#terminal');
function termWrite(text, cls) {
  const span = document.createElement('span');
  if (cls) span.className = cls;
  span.textContent = text;
  term.appendChild(span);
  while (term.childNodes.length > 800) term.removeChild(term.firstChild);
  term.scrollTop = term.scrollHeight;
}
$('#btnClearTerm').addEventListener('click', () => (term.textContent = ''));

let toastTimer;
function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ''), 3500);
}

/** 화면 가운데 뜨는 완료 알림. ms 뒤에 저절로 닫히고, 확인 단추·바깥 누르기·Esc 로도 닫힘 */
let popTimer = 0;
function popup(title, body = '', ms = 6000) {
  let el = $('#donePopup');
  if (!el) {
    el = document.createElement('div');
    el.id = 'donePopup';
    el.className = 'done-pop';
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('button')) el.hidden = true; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') el.hidden = true; });
    document.body.appendChild(el);
  }
  el.innerHTML = '<div class="done-card" role="alertdialog"><div class="done-ico">✅</div><b></b><p></p><button type="button" class="primary">OK</button></div>';
  el.querySelector('b').textContent = title;
  el.querySelector('p').textContent = body;
  el.hidden = false;
  clearTimeout(popTimer);
  popTimer = setTimeout(() => (el.hidden = true), ms);
}

// ───────────────────────── 허브 연결 / 실행 ─────────────────────────
const hubConn = new PybricksHub();
const libCache = {};
async function loadLib(name) {
  if (name in libCache) return libCache[name];
  if (!/^(rm_\w+|pupremote_hub|bluepad)$/.test(name)) return (libCache[name] = null);
  const r = await fetch(new URL(`../hublib/${name}.py?v=0.3.41`, import.meta.url));
  libCache[name] = r.ok ? await r.text() : null;
  return libCache[name];
}

function setConnUi() {
  const c = hubConn.connected;
  $('#btnConnect').textContent = c ? t('top.disconnect') : t('top.connect');
  $('#btnConnect').classList.toggle('connected', c);
  $('#btnRun').disabled = !c;
  $('#btnUpload').disabled = !c;
  $('#btnStop').disabled = !c;
  $('#btnUpload').title = t('top.uploadTitle') + (c && hubConn.slotCount > 1 ? ' — ' + t('msg.slot', hubConn.selectedSlot + 1) : '');
  $('#hubStatus').className = 'dot ' + (c ? (hubConn.running ? 'running' : 'on') : '');
  $('#hubName').textContent = c ? `${hubConn.info.name}` : t('top.notConnected');
  $('#hubName').title = c ? t('msg.fwInfo', hubConn.info.firmware || '?', hubConn.info.profile) : '';
}

$('#btnConnect').addEventListener('click', async (ev) => {
  if (hubConn.connected) {
    await hubConn.disconnect();
    setConnUi();
    return;
  }
  const kind = $('#transportSelect').value || hub().transport[0];
  try {
    // Shift 를 누른 채 누르면 USB·블루투스 시리얼은 거르지 않고 모든 포트를 보여 줌 (목록이 빌 때 확인용)
    const info = await hubConn.connect(kind, { all: ev.shiftKey && (kind === 'usb' || kind === 'btc') });
    termWrite(t('msg.connected', info.name, info.firmware || '?', info.profile) + '\n', 'sys');
    toast(t('msg.connectedToast', info.name), 'ok');
  } catch (e) {
    if (e.name !== 'NotFoundError') {
      termWrite('✖ ' + t('msg.connectFail', e.message) + '\n', 'err');
      toast(t('msg.connectFail', e.message), 'err');
    } else if (kind === 'btc' || kind === 'usb') {
      // 목록이 비어 닫았을 수 있음 → 안내 (블루투스: 페어링 · USB: 케이블·펌웨어 4.0)
      termWrite('ℹ ' + t(kind === 'btc' ? 'msg.btcPair' : 'msg.usbEmpty') + '\n', 'sys');
    }
  }
  setConnUi();
});

hubConn.addEventListener('disconnect', () => {
  termWrite(t('msg.disconnected') + '\n', 'sys');
  setConnUi();
});
let wasRunning = false;
hubConn.addEventListener('status', (e) => {
  if (e.detail.running && !wasRunning) { runOut = ''; hinted = false; lastErr = null; }
  if (!e.detail.running && wasRunning) {
    setTimeout(errorHint, 300);
    setTimeout(() => runGlow(null), 600); // 끝나면 강조 끄기
  }
  wasRunning = e.detail.running;
  setConnUi();
  $('#btnRun').classList.toggle('running', e.detail.running);
});
let stdoutLine = '';
// 실행 중인 블록 밝히기: 허브가 보내는 「@BK:번호」 → 그 블록 강조
let traceIds = [];
//   시작 블록이 여럿이면 「@BK:번호:줄기」 — 줄기마다 하나씩 따로 밝힘
function traceLine(x) {
  const m = /^@BK:(\d+)(?::(\d+))?$/.exec(x);
  if (!m) return false;
  const id = traceIds[+m[1]];
  if (id) runGlow(id, +(m[2] || 0));
  return true;
}
// ── 모니터: 블록 캔버스 위에 변수 · 컬러센서 값을 보임
//   허브가 보내는 「@VR:번호:값」 (▶ 실행 때). 실행 전에도 무엇을 보일지 미리 보여 줌(값 –)
let watchItems = []; // { name, kind: 'var' | 'color' | 'num' }
const watchVals = new Map();
const SWATCH = { RED: '#E53935', ORANGE: '#FB8C00', YELLOW: '#FDD835', GREEN: '#43A047', CYAN: '#26C6DA', BLUE: '#1E88E5', VIOLET: '#7E57C2', MAGENTA: '#D81B60', WHITE: '#FFFFFF', GRAY: '#9E9E9E', BLACK: '#212121', BROWN: '#795548', NONE: 'transparent' };
function watchSetup(items, keep = false) {
  const old = new Map(watchItems.map((w, i) => [w.name, watchVals.get(i)]));
  watchItems = items || [];
  watchVals.clear();
  if (keep) watchItems.forEach((w, i) => old.get(w.name) !== undefined && watchVals.set(i, old.get(w.name)));
  watchRender();
}
function watchLine(x) {
  const m = /^@VR:(\d+):(.*)$/.exec(x);
  if (!m) return false;
  watchVals.set(+m[1], m[2]);
  watchRender(+m[1]);
  return true;
}
function watchRender(hit = -1) {
  const el = $('#varMon');
  if (!el) return;
  el.hidden = !watchItems.length;
  if (el.hidden) return;
  const body = el.querySelector('.vm-body');
  const key = watchItems.map((w) => w.kind + ':' + w.name).join('|');
  if (body.dataset.key !== key) {
    body.dataset.key = key;
    body.innerHTML = watchItems.map(() => '<div class="vm-item"><i></i><em></em></div>').join('');
    [...body.children].forEach((r, i) => ((r.firstChild.textContent = watchItems[i].name), (r.firstChild.title = watchItems[i].name)));
  }
  [...body.children].forEach((r, i) => {
    const w = watchItems[i];
    const v = watchVals.has(i) ? watchVals.get(i) : null;
    const em = r.lastChild;
    if (em.dataset.v !== String(v)) {
      em.dataset.v = String(v);
      if (v === null) em.textContent = '–';
      else if (w.kind === 'color') {
        const c = SWATCH[v] !== undefined ? v : null;
        em.innerHTML = `<span class="vm-sw" style="background:${c ? SWATCH[c] : 'transparent'}"></span>`;
        const label = c ? t('o.color.' + c) : v;
        em.append(label === 'o.color.' + c ? v : label);
      } else em.textContent = v;
    }
    if (i === hit) {
      r.classList.remove('vm-hit');
      void r.offsetWidth;
      r.classList.add('vm-hit');
    }
  });
}
// 실행 전 미리 보기: 블록을 바꿀 때마다 무엇을 보일지 다시 계산 (값은 이름이 같으면 유지)
let watchTimer = 0;
function watchPreview() {
  clearTimeout(watchTimer);
  watchTimer = setTimeout(() => {
    try {
      watchSetup(generatePython(workspace, { trace: true }).watch, true);
    } catch (e) { /* 미리 보기 실패는 무시 */ }
  }, 400);
}
// 접기 · 끌어 옮기기 (위치는 기억)
{
  const el = $('#varMon');
  const head = el.querySelector('.vm-head');
  el.querySelector('.vm-fold').addEventListener('click', (e) => {
    e.stopPropagation();
    el.classList.toggle('vm-folded');
    e.currentTarget.textContent = el.classList.contains('vm-folded') ? '+' : '−';
  });
  try {
    const p = JSON.parse(localStorage.getItem('rm.vmPos') || 'null');
    if (p) Object.assign(el.style, { left: p.x + 'px', top: p.y + 'px', right: 'auto' });
  } catch (e) { /* 무시 */ }
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const box = el.parentElement.getBoundingClientRect();
    const r0 = el.getBoundingClientRect();
    const dx = e.clientX - r0.left, dy = e.clientY - r0.top;
    head.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const x = Math.max(0, Math.min(box.width - r0.width, ev.clientX - box.left - dx));
      const y = Math.max(0, Math.min(box.height - 30, ev.clientY - box.top - dy));
      Object.assign(el.style, { left: x + 'px', top: y + 'px', right: 'auto' });
    };
    const up = () => {
      head.removeEventListener('pointermove', move);
      try { localStorage.setItem('rm.vmPos', JSON.stringify({ x: parseInt(el.style.left), y: parseInt(el.style.top) })); } catch (e) { /* 무시 */ }
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up, { once: true });
  });
}
const runBlocks = new Map(); // 줄기 번호 → 밝힌 블록
function runGlow(id, slot = 0) {
  if (!id) {
    for (const b of runBlocks.values()) b?.getSvgRoot()?.classList.remove('rm-run');
    runBlocks.clear();
    return;
  }
  const b = workspace.getBlockById(id);
  const old = runBlocks.get(slot);
  if (b === old) return;
  runBlocks.set(slot, b);
  if (old && ![...runBlocks.values()].includes(old)) old.getSvgRoot()?.classList.remove('rm-run');
  b?.getSvgRoot()?.classList.add('rm-run');
}
let lastSent = ''; // 마지막으로 허브에 보낸 파이썬 (오류 줄 번호 → 코드 줄)
let runOut = '';
let hinted = false;
let lastErr = null; // AI 튜터용: { line, code, text }
let stdoutHold = '';
hubConn.addEventListener('stdout', (e) => {
  // 허스키렌즈 모니터 줄(@HK:...)은 터미널에 쓰지 않고 모니터로 보냅니다.
  let text = stdoutHold + e.detail;
  stdoutHold = '';
  const lines = text.split('\n');
  let tail = lines.pop();
  if (tail.startsWith('@')) {
    stdoutHold = tail;
    tail = '';
  }
  let out = lines.filter((l) => { const x = l.replace(/\r$/, ''); return !traceLine(x) && !watchLine(x) && !huskyMon.line(x) && !statusMon.line(x) && !espMon.line(x); }).map((l) => l + '\n').join('') + tail;
  if (!out) return;
  termWrite(out, /Traceback|Error/.test(stdoutLine + out) ? 'err' : '');
  stdoutLine = out.split('\n').pop();
  runOut = (runOut + out).slice(-4000);
});
/** 프로그램이 멈춘 뒤, 자주 나는 오류에 도움말을 붙입니다. */
function errorHint() {
  if (hinted) return;
  const port = (runOut.match(/Port\.([A-F]|S[1-4])/) || [])[1] || '?';
  const tb = runOut.slice(runOut.lastIndexOf('Traceback'));
  let key = '';
  if (/ENODEV/.test(tb)) key = /bluepad|rm_pad/.test(tb) ? 'hint.bluepad' : /rm_esp32|pupremote_hub/.test(tb) ? 'hint.esp32' : /rm_husky/.test(tb) ? 'hint.husky' : '';
  else if (/AssertionError/.test(tb) && /pupremote_hub/.test(tb)) key = 'hint.esp32mode';
  // 내 프로그램(main.py)의 몇 번째 줄인지 → 그 줄의 코드와 포트를 알려 줌
  const lm = [...tb.matchAll(/File "(?:main|__main__)\.py", line (\d+)/g)].pop();
  const errLine = (tb.trim().split('\n').pop() || '').trim();
  if (/Error|ENODEV/.test(errLine)) lastErr = { line: lm ? +lm[1] : 0, code: lm && lastSent ? (lastSent.split('\n')[+lm[1] - 1] || '').trim() : '', text: errLine };
  let lineMsg = '';
  if (lm && lastSent) {
    const code = (lastSent.split('\n')[+lm[1] - 1] || '').trim();
    if (code) lineMsg = t('hint.line', lm[1], code);
  }
  if (!key && /ENODEV/.test(tb)) {
    const lp = (lineMsg.match(/Port\.(\w+)/) || [])[1] || port;
    key = 'hint.enodev';
    hinted = true;
    termWrite('\n' + (lineMsg ? lineMsg + '\n' : '') + t(key, lp) + '\n', 'sys');
    return;
  }
  if (!key) {
    if (lineMsg && /Error/.test(tb)) {
      hinted = true;
      termWrite('\n' + lineMsg + '\n', 'sys');
    }
    return;
  }
  hinted = true;
  termWrite('\n' + (lineMsg ? lineMsg + '\n' : '') + t(key, port) + '\n', 'sys');
}

/**
 * 컴파일해서 허브로 보냅니다.
 * @param {boolean} andRun true = 내려받고 실행, false = 허브에 저장만 (허브 버튼으로 실행)
 */
async function sendToHub(andRun, override) {
  let src = override || (editToggle.checked ? codeEdit.value : code());
  if (!override && !editToggle.checked && !generatePython(workspace).hasStart) {
    toast(t('msg.needStart'), 'err');
    return;
  }
  // ▶ 실행일 때만 「실행 중인 블록 밝히기」 코드를 넣음 (허브에 저장할 때는 넣지 않음)
  traceIds = [];
  runGlow(null);
  if (andRun && !override && !editToggle.checked) {
    const g = generatePython(workspace, { trace: true });
    src = g.code;
    traceIds = g.traceIds;
    watchSetup(g.watch);
  } else watchSetup(watchItems); // 허브에 저장 · 직접 편집: 모니터 값은 오지 않음 (– 로)
  const bar = $('#progress');
  try {
    $('#btnRun').disabled = true;
    $('#btnUpload').disabled = true;
    termWrite('\n' + t('msg.compiling') + '\n', 'sys');
    const prog = await buildProgram(src, loadLib);
    lastSent = src;
    termWrite(t('msg.downloading', prog.data.length, prog.modules.join(', ')) + '\n', 'sys');
    bar.hidden = false;
    if (andRun) {
      await hubConn.downloadAndRun(prog.data, (p) => (bar.value = p));
      termWrite(t('msg.running') + '\n', 'sys');
    } else {
      await hubConn.download(prog.data, (p) => (bar.value = p));
      const slot = hubConn.slotCount > 1 ? ' (' + t('msg.slot', hubConn.selectedSlot + 1) + ')' : '';
      termWrite(t('msg.uploaded', slot) + '\n' + t('msg.uploadedHow.' + getHubKey()) + '\n', 'sys');
      popup(t('msg.dlDone'), t('msg.uploaded', slot).replace(/^✔\s*/, '') + '\n' + t('msg.uploadedHow.' + getHubKey()).trim());
    }
  } catch (e) {
    if (e instanceof CompileError) {
      termWrite(t('msg.pyError', e.module === '__main__' ? t('msg.myProgram') : e.module) + `\n${e.message}\n`, 'err');
      toast(t('msg.pyErrorToast'), 'err');
    } else {
      termWrite('✖ ' + e.message + '\n', 'err');
      toast(e.message, 'err');
    }
  } finally {
    bar.hidden = true;
    bar.value = 0;
    setConnUi();
  }
}
// ───────────────────────── 허스키렌즈 모니터 ─────────────────────────
const huskyMon = new HuskyMonitor($('#huskyCanvas'), $('#huskyReadout'), $('#huskyHint'));
function initHuskyPane() {
  const h = hub();
  $('#tabHusky').hidden = !h.lpf2;
  if (!h.lpf2 && !$('#paneHusky').hidden) document.querySelector('.tab[data-pane="panePython"]').click();
  const sel = $('#huskyPort');
  const ports = h.sensorPorts || [];
  const used = (code().match(/\bhusky_([A-F]|S[1-4])\b/) || [])[1];
  const keep = sel.value || used || localStorage.getItem('rm-husky-port') || (ports.includes('C') ? 'C' : ports[0]);
  sel.innerHTML = ports.map((p) => `<option>${p}</option>`).join('');
  sel.value = ports.includes(keep) ? keep : ports[0];
}
$('#huskyPort').addEventListener('change', (e) => localStorage.setItem('rm-husky-port', e.target.value));
$('#huskyKind').value = localStorage.getItem('rm-husky-kind') || 'block';
huskyMon.setKind($('#huskyKind').value);
$('#huskyKind').addEventListener('change', (e) => {
  localStorage.setItem('rm-husky-kind', e.target.value);
  huskyMon.setKind(e.target.value);
});
/** 허스키렌즈 값을 계속 보내는 작은 프로그램 */
function huskyMonitorProgram(p) {
  return [
    '# HuskyLens monitor (RoboMakers WordBlock)',
    'from pybricks.parameters import Port',
    'from pybricks.tools import wait',
    'from rm_husky import HuskyLens',
    '',
    `lens = HuskyLens(Port.${p}, interval=0)`,
    `print("HuskyLens monitor: Port.${p}")`,
    'while True:',
    '    lens.update()',
    '    lens.monitor(True)',
    '    wait(40)',
    '',
  ].join('\n');
}
$('#btnHuskyRun').addEventListener('click', async () => {
  if (!hubConn.connected) return toast(t('husky.needConn'), 'err');
  if (hubConn.running) {
    await hubConn.stop().catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
  }
  sendToHub(true, huskyMonitorProgram($('#huskyPort').value));
});

// ───────────────────────── 로봇 상태 (배터리 · 포트) ─────────────────────────
const statusMon = new StatusMonitor($('#statusView'), { hub, code: () => (editToggle.checked ? codeEdit.value : code()) });
const espMon = new EspMonitor($('#espView')); // ESP32 I2C 센서 값 (@ES 줄)
function renderStatusHead() {
  $('#statusHub').textContent = hubConn.connected
    ? `${hubConn.info.name} · Pybricks ${hubConn.info.firmware || '?'}` : t('top.notConnected');
  statusMon.setLowFlag(hubConn.connected && !!(hubConn.status & 1));
  statusMon.render();
}
hubConn.addEventListener('status', renderStatusHead);
$('#btnStatusRun').addEventListener('click', async () => {
  if (!hubConn.connected) return toast(t('husky.needConn'), 'err');
  if (hubConn.running) {
    await hubConn.stop().catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
  }
  sendToHub(true, statusProgram(hub()));
});
document.querySelector('.tab[data-pane="paneStatus"]').addEventListener('click', renderStatusHead);

const run = () => sendToHub(true);
$('#btnRun').addEventListener('click', run);
$('#btnUpload').addEventListener('click', () => sendToHub(false));
$('#btnStop').addEventListener('click', () => hubConn.stop().catch((e) => toast(e.message, 'err')));
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && hubConn.connected) run();
});

// ───────────────────────── 오른쪽 패널 탭 ─────────────────────────
document.querySelectorAll('.tab').forEach((t) =>
  t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
    document.querySelectorAll('.pane').forEach((p) => (p.hidden = p.id !== t.dataset.pane));
    if (t.dataset.pane === 'panePython') refreshCode();
    Blockly.svgResize(workspace);
  }),
);
$('#btnPanel').addEventListener('click', () => {
  document.body.classList.toggle('panel-closed');
  setTimeout(() => Blockly.svgResize(workspace), 220);
});

// ───────────────────────── AI 카메라 ─────────────────────────
const cam = new AICamera($('#camVideo'), $('#camCanvas'));
const camBtn = $('#btnCam');
const CAM_MODES_KEY = 'rm-cam-modes';
const NAMES_KEY = 'rm-teach-names';
cam.labelOf = (name) => cocoLabel(COCO.indexOf(name));
const teachName = (i) => teachNames()[i] || t('teach.class', i + 1);
cam.teachNames = teachName;
const POSE_NAMES_KEY = 'rm-posel-names';
const poseName = (i) => poseNames()[i] || t('posel.class', i + 1);
cam.poseNames = poseName;
const HANDL_NAMES_KEY = 'rm-handl-names';
const handName = (i) => handNames()[i] || t('handl.class', i + 1);
cam.handNames = handName;

function camModes() {
  return [...document.querySelectorAll('#camModes input:checked')].map((x) => x.value);
}
try {
  const saved = JSON.parse(localStorage.getItem(CAM_MODES_KEY) || 'null');
  if (saved) document.querySelectorAll('#camModes input').forEach((x) => (x.checked = saved.includes(x.value)));
} catch (e) {
  /* 무시 */
}
function showPanels() {
  const m = camModes();
  $('#teachPanel').hidden = !m.includes('teach');
  $('#poselPanel').hidden = !m.includes('posel');
  $('#handlPanel').hidden = !m.includes('handl');
  $('#colorPanel').hidden = !m.includes('color');
}

// 반쯤 흑백 토글 — 화면 표시만 바뀜 (AI 가 받는 영상은 그대로 컬러). 뼈대·표시가 잘 보임
const CAM_GRAY_KEY = 'rm-cam-gray';
function setCamGray(on) {
  $('#paneCam .cam').classList.toggle('cam-gray', on);
  $('#btnCamGray').setAttribute('aria-pressed', on ? 'true' : 'false');
  try {
    localStorage.setItem(CAM_GRAY_KEY, on ? '1' : '0');
  } catch (e) {
    /* 무시 */
  }
}
$('#btnCamGray').addEventListener('click', () => setCamGray(!$('#paneCam .cam').classList.contains('cam-gray')));
try {
  setCamGray(localStorage.getItem(CAM_GRAY_KEY) === '1');
} catch (e) {
  setCamGray(false);
}

// 읽은 값 표시
function readoutRow(label, html) {
  return `<div><small>${label}</small><span>${html}</span></div>`;
}
cam.onUpdate = () => {
  const m = new Set(camModes());
  const rows = [];
  if (m.has('hand')) {
    const [hd, g, x, y, f] = cam.hand;
    rows.push(readoutRow(t('cam.hand'), hd ? `<b>${t('g.' + g)}</b> · X ${x} · Y ${y} · ${t('cam.fingers')} ${f}` : t('cam.noHand')));
  }
  if (m.has('pose')) {
    const [pd, nx, ny, lu, ru, bx, tilt, sp] = cam.body;
    rows.push(readoutRow(t('cam.pose'), pd
      ? `${t('cam.bodyX')} ${bx} · ${t('cam.nose')} ${nx},${ny} · ${t('cam.tilt')} ${tilt}° ${lu ? '· ' + t('cam.leftUp') : ''} ${ru ? '· ' + t('cam.rightUp') : ''} ${sp ? '· ' + t('cam.spread') : ''}`
      : t('cam.noPerson')));
  }
  if (m.has('handl')) {
    rows.push(readoutRow(t('cam.handl'), cam.handed.id
      ? `<b>${escHtml(handName(cam.handed.id - 1))}</b> · ${t('cam.conf')} ${cam.handed.conf}%`
      : (cam.hands.some((c) => c.length) ? t('cam.noHand') : t('cam.notTrained'))));
  }
  if (m.has('posel')) {
    rows.push(readoutRow(t('cam.posel'), cam.posed.id
      ? `<b>${escHtml(poseName(cam.posed.id - 1))}</b> · ${t('cam.conf')} ${cam.posed.conf}%`
      : (cam.poses.some((c) => c.length) ? t('cam.noPerson') : t('cam.notTrained'))));
  }
  if (m.has('object')) {
    rows.push(readoutRow(t('cam.object'), cam.objects.length
      ? cam.objects.map((o) => `<b>${cam.labelOf(o.name)}</b> ${o.score}% (X ${o.x}, Y ${o.y})`).join(' · ')
      : t('cam.noObject')));
  }
  if (m.has('teach')) {
    rows.push(readoutRow(t('cam.teach'), cam.taught.id
      ? `<b>${escHtml(teachName(cam.taught.id - 1))}</b> · ${t('cam.conf')} ${cam.taught.conf}%`
      : t('cam.notTrained')));
  }
  if (m.has('color')) {
    const c = cam.center;
    const seen = cam.blobs.map((b, i) => (b.seen ? `#${i + 1} (X ${b.x}, Y ${b.y}, ${b.size}%)` : '')).filter(Boolean).join(' · ');
    rows.push(readoutRow(t('cam.color'), `<i class="dot" style="background:${COLOR_CSS[c.id]};border:1px solid #ccd"></i> <b>${t('o.color.' + COLOR_IDS[c.id])}</b> · RGB ${c.r},${c.g},${c.b}`));
    rows.push(readoutRow(t('cam.lcolor'), seen || '—'));
  }
  $('#camReadout').innerHTML = rows.join('');
  if (cam.running) {
    refreshLearnCounts();
    refreshPoseCounts();
    refreshHandCounts();
  }
};

// 사물 학습 패널
function renderTeach() {
  const names = teachNames();
  $('#teachRows').innerHTML = Array.from({ length: TEACH_CLASSES }, (_, i) => `
    <div class="lrow" data-i="${i}">
      <span class="num">${i + 1}</span>
      <div><input type="text" value="${escHtml(names[i] || t('teach.class', i + 1))}" maxlength="20"><div class="bar"><i style="width:0%"></i></div></div>
      <span class="cnt"></span>
      <button class="rec" type="button">${t('teach.hold')}</button>
      <button class="del" type="button" title="${t('teach.clear')}">🗑</button>
    </div>`).join('');
  refreshLearnCounts();
}
function refreshLearnCounts() {
  document.querySelectorAll('#teachRows .lrow').forEach((row) => {
    const i = +row.dataset.i;
    row.querySelector('.cnt').textContent = t('teach.samples', cam.teach[i].length);
    row.classList.toggle('active', cam.taught.id === i + 1);
    row.querySelector('.bar i').style.width = (cam.taught.id === i + 1 ? cam.taught.conf : 0) + '%';
  });
}
$('#teachRows').addEventListener('input', (e) => {
  const names = [...document.querySelectorAll('#teachRows input[type=text]')].map((x) => x.value.trim());
  try {
    localStorage.setItem(NAMES_KEY, JSON.stringify(names));
  } catch (err) {
    /* 무시 */
  }
});
const stopRec = () => {
  if (cam.recording < 0) return;
  cam.finishRecording();
  document.querySelectorAll('#teachRows .rec').forEach((b) => b.classList.remove('on'));
  refreshLearnCounts();
};
$('#teachRows').addEventListener('pointerdown', (e) => {
  const rec = e.target.closest('.rec');
  if (!rec) return;
  if (!cam.running || !cam.models.teach) {
    toast(t('teach.needCam'), 'err');
    return;
  }
  e.preventDefault();
  rec.setPointerCapture?.(e.pointerId);
  rec.classList.add('on');
  cam.recording = +rec.closest('.lrow').dataset.i;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => $('#teachRows').addEventListener(ev, stopRec));
$('#teachRows').addEventListener('click', (e) => {
  const del = e.target.closest('.del');
  if (!del) return;
  cam.clearTeach(+del.closest('.lrow').dataset.i);
  refreshLearnCounts();
});
$('#btnTeachClear').addEventListener('click', () => {
  if (!confirm(t('teach.confirmClear'))) return;
  cam.clearTeach();
  refreshLearnCounts();
});
$('#btnTeachExport').addEventListener('click', () => {
  const names = [...document.querySelectorAll('#teachRows input[type=text]')].map((x) => x.value.trim());
  download(new Blob([JSON.stringify(cam.exportData(names, poselNameList(), handlNameList()))], { type: 'application/json' }), `${projectName()}-ai.json`);
});
$('#btnTeachImport').addEventListener('click', () => $('#teachFile').click());
$('#teachFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const d = cam.importData(JSON.parse(await f.text()));
    if (d.names) localStorage.setItem(NAMES_KEY, JSON.stringify(d.names));
    if (d.poseNames) localStorage.setItem(POSE_NAMES_KEY, JSON.stringify(d.poseNames));
    if (d.handNames) localStorage.setItem(HANDL_NAMES_KEY, JSON.stringify(d.handNames));
    renderTeach();
    renderPoses();
    renderHands();
    renderColors();
    toast(t('teach.imported'), 'ok');
  } catch (err) {
    toast(t('msg.openFail', err.message), 'err');
  }
  e.target.value = '';
});

// 자세 학습 패널 (사물 학습과 같은 방식: 🤸 를 누르고 있는 동안 자세를 모음)
function renderPoses() {
  const names = poseNames();
  $('#poselRows').innerHTML = Array.from({ length: POSE_CLASSES }, (_, i) => `
    <div class="lrow" data-i="${i}">
      <span class="num">${i + 1}</span>
      <div><input type="text" value="${escHtml(names[i] || t('posel.class', i + 1))}" maxlength="20"><div class="bar"><i style="width:0%"></i></div></div>
      <span class="cnt"></span>
      <button class="rec" type="button">${t('posel.hold')}</button>
      <button class="del" type="button" title="${t('teach.clear')}">🗑</button>
    </div>`).join('');
  refreshPoseCounts();
}
function refreshPoseCounts() {
  document.querySelectorAll('#poselRows .lrow').forEach((row) => {
    const i = +row.dataset.i;
    row.querySelector('.cnt').textContent = t('posel.samples', cam.poses[i].length);
    row.classList.toggle('active', cam.posed.id === i + 1);
    row.querySelector('.bar i').style.width = (cam.posed.id === i + 1 ? cam.posed.conf : 0) + '%';
  });
}
const poselNameList = () => [...document.querySelectorAll('#poselRows input[type=text]')].map((x) => x.value.trim());
$('#poselRows').addEventListener('input', () => {
  try {
    localStorage.setItem(POSE_NAMES_KEY, JSON.stringify(poselNameList()));
  } catch (err) {
    /* 무시 */
  }
});
const stopPoseRec = () => {
  if (cam.poseRec < 0) return;
  cam.finishPoseRecording();
  document.querySelectorAll('#poselRows .rec').forEach((b) => b.classList.remove('on'));
  refreshPoseCounts();
};
$('#poselRows').addEventListener('pointerdown', (e) => {
  const rec = e.target.closest('.rec');
  if (!rec) return;
  if (!cam.running || !cam.models.pose) {
    toast(t('teach.needCam'), 'err');
    return;
  }
  e.preventDefault();
  rec.setPointerCapture?.(e.pointerId);
  rec.classList.add('on');
  cam.poseRec = +rec.closest('.lrow').dataset.i;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => $('#poselRows').addEventListener(ev, stopPoseRec));
$('#poselRows').addEventListener('click', (e) => {
  const del = e.target.closest('.del');
  if (!del) return;
  cam.clearPoses(+del.closest('.lrow').dataset.i);
  refreshPoseCounts();
});
// 내보내기·불러오기는 사물 학습과 같은 파일 하나에 (사물 · 자세 · 색 모두)
$('#btnPoselExport').addEventListener('click', () => $('#btnTeachExport').click());
$('#btnPoselImport').addEventListener('click', () => $('#teachFile').click());
$('#btnPoselClear').addEventListener('click', () => {
  if (!confirm(t('posel.confirmClear'))) return;
  cam.clearPoses();
  refreshPoseCounts();
});

// 손 모양 학습 패널 (자세 학습과 같은 방식: 🖐 를 누르고 있는 동안 손 모양을 모음)
function renderHands() {
  const names = handNames();
  $('#handlRows').innerHTML = Array.from({ length: HANDL_CLASSES }, (_, i) => `
    <div class="lrow" data-i="${i}">
      <span class="num">${i + 1}</span>
      <div><input type="text" value="${escHtml(names[i] || t('handl.class', i + 1))}" maxlength="20"><div class="bar"><i style="width:0%"></i></div></div>
      <span class="cnt"></span>
      <button class="rec" type="button">${t('handl.hold')}</button>
      <button class="del" type="button" title="${t('teach.clear')}">🗑</button>
    </div>`).join('');
  refreshHandCounts();
}
function refreshHandCounts() {
  document.querySelectorAll('#handlRows .lrow').forEach((row) => {
    const i = +row.dataset.i;
    row.querySelector('.cnt').textContent = t('handl.samples', cam.hands[i].length);
    row.classList.toggle('active', cam.handed.id === i + 1);
    row.querySelector('.bar i').style.width = (cam.handed.id === i + 1 ? cam.handed.conf : 0) + '%';
  });
}
const handlNameList = () => [...document.querySelectorAll('#handlRows input[type=text]')].map((x) => x.value.trim());
$('#handlRows').addEventListener('input', () => {
  try {
    localStorage.setItem(HANDL_NAMES_KEY, JSON.stringify(handlNameList()));
  } catch (err) {
    /* 무시 */
  }
});
const stopHandRec = () => {
  if (cam.handRec < 0) return;
  cam.finishHandRecording();
  document.querySelectorAll('#handlRows .rec').forEach((b) => b.classList.remove('on'));
  refreshHandCounts();
};
$('#handlRows').addEventListener('pointerdown', (e) => {
  const rec = e.target.closest('.rec');
  if (!rec) return;
  if (!cam.running || !cam.models.hand) {
    toast(t('teach.needCam'), 'err');
    return;
  }
  e.preventDefault();
  rec.setPointerCapture?.(e.pointerId);
  rec.classList.add('on');
  cam.handRec = +rec.closest('.lrow').dataset.i;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => $('#handlRows').addEventListener(ev, stopHandRec));
$('#handlRows').addEventListener('click', (e) => {
  const del = e.target.closest('.del');
  if (!del) return;
  cam.clearHands(+del.closest('.lrow').dataset.i);
  refreshHandCounts();
});
// 내보내기·불러오기는 사물 학습과 같은 파일 하나에 (사물 · 자세 · 색 모두)
$('#btnHandlExport').addEventListener('click', () => $('#btnTeachExport').click());
$('#btnHandlImport').addEventListener('click', () => $('#teachFile').click());
$('#btnHandlClear').addEventListener('click', () => {
  if (!confirm(t('handl.confirmClear'))) return;
  cam.clearHands();
  refreshHandCounts();
});

// 색 학습 패널
function renderColors() {
  $('#colorRows').innerHTML = Array.from({ length: COLOR_SLOTS }, (_, i) => {
    const c = cam.colors[i];
    return `
    <div class="lrow" data-i="${i}">
      <span class="num">${i + 1}</span>
      <div class="sw ${c ? 'set' : ''}" style="${c ? `background:${c.rgb}` : ''}">${c ? t('color.slot', i + 1) : t('color.empty')}</div>
      <span class="cnt"></span>
      <button class="learnc rec" type="button">${t('color.learn')}</button>
      <button class="del" type="button" title="${t('color.clear')}">🗑</button>
    </div>`;
  }).join('');
}
$('#colorRows').addEventListener('click', (e) => {
  const row = e.target.closest('.lrow');
  if (!row) return;
  const i = +row.dataset.i;
  if (e.target.closest('.learnc')) {
    if (!cam.running) return toast(t('teach.needCam'), 'err');
    if (cam.learnCenterColor(i)) toast(t('color.learned', i + 1), 'ok');
  } else if (e.target.closest('.del')) {
    cam.clearColor(i);
  } else return;
  renderColors();
});

document.querySelectorAll('#camModes input').forEach((x) =>
  x.addEventListener('change', async () => {
    try {
      localStorage.setItem(CAM_MODES_KEY, JSON.stringify(camModes()));
    } catch (e) {
      /* 무시 */
    }
    showPanels();
    if (cam.running) {
      camBtn.disabled = true;
      const old = camBtn.textContent;
      camBtn.textContent = t('cam.loading');
      try {
        await cam.setModes(camModes());
      } catch (e) {
        toast(t('msg.camFail', e.message), 'err');
      }
      camBtn.textContent = old;
      camBtn.disabled = false;
    } else cam.modes = new Set(camModes());
    cam.onUpdate(cam);
  }),
);

camBtn.addEventListener('click', async () => {
  if (cam.running) {
    stopRec();
    stopPoseRec();
    stopHandRec();
    cam.stop();
    camBtn.textContent = t('cam.on');
    $('#camHint').hidden = false;
    cam.onUpdate(cam);
    return;
  }
  camBtn.disabled = true;
  camBtn.textContent = t('cam.loading');
  try {
    await cam.setModes(camModes());
    await cam.start();
    camBtn.textContent = t('cam.off');
    $('#camHint').hidden = true;
  } catch (e) {
    toast(t('msg.camFail', e.message), 'err');
    camBtn.textContent = t('cam.on');
  }
  camBtn.disabled = false;
});
showPanels();
renderTeach();
renderPoses();
renderHands();
renderColors();
cam.modes = new Set(camModes());
cam.onUpdate(cam);
// 문제 확인·시험용 (브라우저 콘솔에서 rmDebug.cam 등)
window.rmDebug = { popup, traceLine, watchSetup, setTrace: (ids) => (traceIds = ids), cam, statusMon, hub: hubConn, workspace, ms: multiselect };

// ───────────────────────── 게임패드 ─────────────────────────
const gpad = new WebGamepad();
const BTN_NAMES = ['A✕', 'B○', 'X□', 'Y△', 'LB', 'RB', 'VIEW', 'MENU', 'LJ', 'RJ', '↑', '↓', '←', '→', 'HOME'];
function renderPad() {
  const s = gpad.poll();
  const el = $('#padState');
  if (!s) {
    el.innerHTML = `<p class="muted">${t('pad.hint')}</p>`;
    $('#padName').textContent = t('pad.none');
    return;
  }
  $('#padName').textContent = s.id.replace(/\(.*?Vendor.*?\)/, '').trim();
  const [lx, ly, rx, ry, lt, rt, bits] = s.values;
  const stick = (x, y) => `<div class="stick"><i style="left:${50 + x / 2.4}%;top:${50 - y / 2.4}%"></i></div>`;
  el.innerHTML = `
    <div class="sticks">${stick(lx, ly)}${stick(rx, ry)}</div>
    <div class="nums">${t('pad.left')} ${lx}, ${ly} · ${t('pad.right')} ${rx}, ${ry} · LT ${lt} · RT ${rt}</div>
    <div class="btns">${BTN_NAMES.map((n, i) => `<span class="${bits & (1 << i) ? 'on' : ''}">${n}</span>`).join('')}</div>`;
}

// ───────────────────────── 허브로 데이터 보내기 (stdin) ─────────────────────────
// 타이머(80ms)와 AI 카메라 결과가 나올 때마다 보냅니다. 느린 PC 에서 AI 계산이
// 타이머를 막아도 새 결과는 바로 허브로 갑니다.
let sending = false;
let lastSend = 0;
async function pumpSend() {
  if (!hubConn.connected || !hubConn.running || sending) return;
  if (performance.now() - lastSend < 60) return;
  let frame = '';
  if (cam.running) frame += cam.frame();
  if ($('#padRelay').checked) frame += gpad.frame();
  if (!$('#paneHusky').hidden) frame += 'M:1\n';
  if (!$('#paneStatus').hidden) frame += 'E:1\n'; // ESP32 센서 모니터
  if (!frame) return;
  sending = true;
  lastSend = performance.now();
  try {
    await hubConn.writeStdin(frame);
  } catch (e) {
    /* 다음 주기에 다시 */
  }
  sending = false;
}
setInterval(() => {
  if (!$('#panePad').hidden) renderPad();
  if (!$('#paneHusky').hidden && huskyMon.last) huskyMon.render();
  if (!$('#paneStatus').hidden) espMon.render();
  pumpSend();
}, 80);
const camUpdateUi = cam.onUpdate;
cam.onUpdate = (c) => {
  camUpdateUi(c);
  pumpSend();
};

// ───────────────────────── 시뮬레이터 (로보메이커스 캐드) ─────────────────────────
// 같은 사이트(github.io)라서 localStorage 로 블록을 주고받습니다.
const HANDOFF = 'rm-wb-handoff';
const SIM_URL = '../mindstorms-cad/?from=wordblock';

/** 지금 블록을 들고 시뮬레이터로 (extra.mat: 시뮬레이터 매트 — 예: 'line') */
function openSim(extra = {}) {
  save();
  try {
    localStorage.setItem(HANDOFF, JSON.stringify({
      v: 1, from: 'editor', hub: getHubKey(), name: $('#projectName').value,
      ws: Blockly.serialization.workspaces.save(workspace), t: Date.now(), ...extra,
    }));
  } catch (e) {
    toast(String(e.message || e), 'err');
    return;
  }
  window.open(SIM_URL, 'rm-cad');
}
$('#btnSim').onclick = () => openSim();

function receiveFromSim() {
  if (!/[?&]from=sim\b/.test(location.search)) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let h = null;
  try {
    h = JSON.parse(localStorage.getItem(HANDOFF) || 'null');
  } catch (e) {
    h = null;
  }
  if (!h || h.from !== 'sim' || !h.ws || Date.now() - (h.t || 0) > 10 * 60 * 1000) return;
  localStorage.removeItem(HANDOFF);
  if (h.hub && HUBS[h.hub] && h.hub !== getHubKey()) selectHub(h.hub);
  try {
    load(h.ws);
    save();
    toast(t('msg.fromSim'));
  } catch (e) {
    toast(String(e.message || e), 'err');
  }
}

// ───────────────────────── 시작 ─────────────────────────
if (!('bluetooth' in navigator) && !('usb' in navigator) && !('serial' in navigator)) {
  $('#browserWarn').hidden = false;
}
let saved = null;
try {
  saved = JSON.parse(localStorage.getItem(STORE) || 'null');
} catch (e) {
  saved = null;
}
selectHub(saved?.hub || 'prime');
try {
  load(saved?.ws || emptyProgram());
} catch (e) {
  load(emptyProgram());
}
receiveFromSim();
initAiGuide();
learnUi = initLearn({ workspace, load, hub, hubKey: getHubKey, toast, openSim });
initTutor({
  workspace,
  toast,
  code: () => (editToggle.checked ? codeEdit.value : code()),
  lastError: () => lastErr,
  status: () => statusMon.last,
  hubLabel: () => hub().label,
});
initPwa({ toast });
setConnUi();
window.addEventListener('resize', () => Blockly.svgResize(workspace));
initHelp({
  toast,
  code: () => (editToggle.checked ? codeEdit.value : code()),
  terminal: () => term.textContent,
  get hubInfo() {
    return hubConn.connected ? hubConn.info : null;
  },
});
