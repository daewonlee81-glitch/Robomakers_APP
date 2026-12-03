// blocks.js — 로보메이커스 워드블럭 정의 + 파이썬(Pybricks) 생성기
/* global Blockly, python */

import { hub } from './hubs.js?v=0.3.39';
import { t, cocoLabel } from './i18n.js?v=0.3.39';
import { OBJ_PICK, cocoId, TEACH_CLASSES, POSE_CLASSES, HANDL_CLASSES, COLOR_SLOTS } from './aicam.js?v=0.3.39';
import { installMultiPorts, MULTI_PORT_BLOCKS } from './multiport.js?v=0.3.39';
import { beginTasks, TRACE_DEF_TASKS } from './tasks.js?v=0.3.39';

const G = python.pythonGenerator;
const O = python.Order;
G.INDENT = '    ';

// 한글 변수·함수 이름을 그대로 씁니다 (MicroPython 은 유니코드 식별자를 지원).
Blockly.Names.prototype.safeName = function (name) {
  if (!name) return 'unnamed';
  let n = String(name).trim().replace(/[^\p{L}\p{N}_]/gu, '_');
  if (/^\p{N}/u.test(n)) n = 'my_' + n;
  return n;
};

// ───────────────────────── 색 (SPIKE 앱 느낌) ─────────────────────────
export const C = {
  event: '#FFBF00',
  motor: '#0090F5',
  drive: '#FF4CCD',
  sensor: '#2BB5D6',
  hub: '#9966FF',
  sound: '#CF63CF',
  control: '#FFAB19',
  ai: '#00A88F',
  pad: '#4C5866',
  husky: '#E6553A',
  esp: '#3D7A3A',
  text: '#5CB1D6',
};

// ───────────────────────── 드롭다운 옵션 ─────────────────────────
const motorPorts = () => hub().motorPorts.map((p) => [p, p]);
const sensorPorts = () => hub().sensorPorts.map((p) => [p, p]);
const lpfPorts = () => (hub().lpf2 ? hub().sensorPorts : ['A']).map((p) => [p, p]);
const COLOR_KEYS = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'CYAN', 'BLUE', 'VIOLET', 'MAGENTA', 'WHITE', 'BLACK', 'BROWN', 'NONE'];
const opts = (group, keys) => keys.map((k) => [t(`o.${group}.${k}`), k]);
const COLORS = () => opts('color', COLOR_KEYS);
const ICONS = () => opts('icon', ['HAPPY', 'SAD', 'HEART', 'ARROW_UP', 'ARROW_DOWN', 'ARROW_LEFT', 'ARROW_RIGHT', 'SQUARE', 'CIRCLE', 'TRUE', 'FALSE', 'FULL']);
const hubButtons = () => (hub().buttons.length ? hub().buttons.map((b) => [t('o.btn.' + b[1]), b[1]]) : [[t('o.btn.NONE'), 'NONE']]);
const padSources = () => {
  const o = ['web'];
  if (hub().xbox) o.push('xbox');
  if (hub().lpf2) o.push('esp32');
  return opts('src', o);
};

const dd = (name, options) => ({ type: 'field_dropdown', name, options });
const num = (name, check = 'Number') => ({ type: 'input_value', name, check });

// ───────────────────────── 블록 정의 헬퍼 ─────────────────────────
function def(type, colour, _unused, args0, kind, extra = {}) {
  // 문구는 언어 파일의 'b.<블록>' 키, 도움말은 'b.<블록>.tip' 키에서 가져옵니다.
  const tipKey = `b.${type}.tip`;
  const tip = t(tipKey);
  const json = { type, message0: t('b.' + type), args0, colour, inputsInline: true, ...extra };
  if (tip !== tipKey) json.tooltip = tip;
  else delete json.tooltip;
  if (kind === 'stmt') {
    json.previousStatement = null;
    json.nextStatement = null;
  } else if (kind === 'num') {
    json.output = 'Number';
  } else if (kind === 'bool') {
    json.output = 'Boolean';
  } else if (kind === 'any') {
    json.output = null;
  } else if (kind === 'hat') {
    json.nextStatement = null;
  }
  Blockly.Blocks[type] = {
    init() {
      this.jsonInit(json);
    },
  };
}

// ───────────────────────── 생성기 헬퍼 ─────────────────────────
function imp(mod, name) {
  if (!G.rmImports_.has(mod)) G.rmImports_.set(mod, new Set());
  if (name) G.rmImports_.get(mod).add(name);
}
function impModule(mod) {
  G.rmPlainImports_.add(mod);
}
function setup(key, line, force = false) {
  if (force || !G.rmSetup_.has(key)) G.rmSetup_.set(key, line);
}
function port(p) {
  imp('pybricks.parameters', 'Port');
  return `Port.${p}`;
}
function hubObj() {
  const h = hub();
  imp('pybricks.hubs', h.cls);
  setup('hub', `hub = ${h.cls}()`);
  return 'hub';
}
function waitImp() {
  imp('pybricks.tools', 'wait');
  return 'wait';
}
function motor(p) {
  imp(hub().devices, 'Motor');
  setup('motor_' + p, `motor_${p} = Motor(${port(p)})`);
  return 'motor_' + p;
}
const SENSOR_CLASS = {
  color: ['ColorSensor', 'color'],
  ultrasonic: ['UltrasonicSensor', 'ultra'],
  force: ['ForceSensor', 'force'],
  ev3color: ['ColorSensor', 'color'],
  ev3ultrasonic: ['UltrasonicSensor', 'ultra'],
  touch: ['TouchSensor', 'touch'],
  gyro: ['GyroSensor', 'gyro'],
};
function sensor(kind, p) {
  const [cls, prefix] = SENSOR_CLASS[kind];
  imp(hub().devices, cls);
  const v = `${prefix}_${p}`;
  setup(v, `${v} = ${cls}(${port(p)})`);
  return v;
}
function val(block, name, order = O.NONE, dflt = '0') {
  return G.valueToCode(block, name, order) || dflt;
}
function isNum(code) {
  return /^-?\d+(\.\d+)?$/.test(code);
}
function times(code, k) {
  if (isNum(code)) return String(+(parseFloat(code) * k).toFixed(3));
  return `${code} * ${k}`;
}
function str(s) {
  return G.quote_(String(s));
}
function pad() {
  imp('rm_pad', 'Gamepad');
  setup('pad', 'pad = Gamepad("web")');
  return 'pad';
}

// ════════════════════════ 이벤트 ════════════════════════
def('rm_start', C.event, null, [], 'hat');
G.forBlock['rm_start'] = () => '';

// ════════════════════════ 모터 ════════════════════════
def('rm_motor_setup', C.motor, null,
  [dd('PORT', motorPorts), dd('DIR', () => opts('dir', ['CLOCKWISE', 'COUNTERCLOCKWISE']))], 'stmt');
G.forBlock['rm_motor_setup'] = (b) => {
  const p = b.getFieldValue('PORT');
  imp(hub().devices, 'Motor');
  imp('pybricks.parameters', 'Direction');
  setup('motor_' + p, `motor_${p} = Motor(${port(p)}, Direction.${b.getFieldValue('DIR')})`, true);
  return '';
};

def('rm_motor_run', C.motor, null, [dd('PORT', motorPorts), num('SPEED')], 'stmt');
G.forBlock['rm_motor_run'] = (b) => `${motor(b.getFieldValue('PORT'))}.run(${times(val(b, 'SPEED', O.MULTIPLICATIVE, '50'), 10)})\n`;

// 모터 두 개를 한 블록으로 (왼쪽·오른쪽 바퀴를 따로 제어할 때)
def('rm_motor_pair_run', C.motor, null, [dd('P1', motorPorts), num('S1'), dd('P2', motorPorts), num('S2')], 'stmt');
G.forBlock['rm_motor_pair_run'] = (b) =>
  `${motor(b.getFieldValue('P1'))}.run(${times(val(b, 'S1', O.MULTIPLICATIVE, '50'), 10)})\n` +
  `${motor(b.getFieldValue('P2'))}.run(${times(val(b, 'S2', O.MULTIPLICATIVE, '50'), 10)})\n`;

def('rm_motor_pair_setup', C.motor, null,
  [dd('P1', motorPorts), dd('D1', () => opts('dir', ['COUNTERCLOCKWISE', 'CLOCKWISE'])),
    dd('P2', motorPorts), dd('D2', () => opts('dir', ['CLOCKWISE', 'COUNTERCLOCKWISE']))], 'stmt');
G.forBlock['rm_motor_pair_setup'] = (b) => {
  imp(hub().devices, 'Motor');
  imp('pybricks.parameters', 'Direction');
  for (const [pf, df] of [['P1', 'D1'], ['P2', 'D2']]) {
    const p = b.getFieldValue(pf);
    setup('motor_' + p, `motor_${p} = Motor(${port(p)}, Direction.${b.getFieldValue(df)})`, true);
  }
  return '';
};

def('rm_motor_power', C.motor, null, [dd('PORT', motorPorts), num('POWER')], 'stmt');
G.forBlock['rm_motor_power'] = (b) => `${motor(b.getFieldValue('PORT'))}.dc(${val(b, 'POWER', O.NONE, '50')})\n`;

def('rm_motor_run_for', C.motor, null,
  [dd('PORT', motorPorts), num('SPEED'), num('AMOUNT'),
    dd('UNIT', () => opts('unit', ['deg', 'rot', 'sec'])),
    dd('WAIT', () => opts('wait', ['True', 'False']))], 'stmt');
G.forBlock['rm_motor_run_for'] = (b) => {
  const m = motor(b.getFieldValue('PORT'));
  const s = times(val(b, 'SPEED', O.MULTIPLICATIVE, '50'), 10);
  const a = val(b, 'AMOUNT', O.MULTIPLICATIVE, '360');
  const w = b.getFieldValue('WAIT');
  switch (b.getFieldValue('UNIT')) {
    case 'rot': return `${m}.run_angle(${s}, ${times(a, 360)}, wait=${w})\n`;
    case 'sec': return `${m}.run_time(${s}, ${times(a, 1000)}, wait=${w})\n`;
    default: return `${m}.run_angle(${s}, ${a}, wait=${w})\n`;
  }
};

def('rm_motor_target', C.motor, null, [dd('PORT', motorPorts), num('SPEED'), num('ANGLE')], 'stmt');
G.forBlock['rm_motor_target'] = (b) =>
  `${motor(b.getFieldValue('PORT'))}.run_target(${times(val(b, 'SPEED', O.MULTIPLICATIVE, '50'), 10)}, ${val(b, 'ANGLE', O.NONE, '0')})\n`;

// 가속 설정: Pybricks 모터는 정해진 가속도로 속도를 올렸다 내리므로, 짧은 각도에서는 속도 %를 키워도
// 목표 속도에 닿기 전에 도착해 50 과 100 이 같게 움직입니다. 이 블록으로 가속도를 바꿉니다.
//   0 부드럽게 (처음 값의 1/3) · 1 보통 (모터의 처음 값으로 되돌림) · 2 빠르게 (처음 값의 5배, 허브가 거절하면 낮춤)
const ACCEL_DEF = `_rm_acc0 = {}
def _rm_scale(a, f):
    if isinstance(a, tuple):
        return tuple(max(1, int(x * f)) for x in a)
    return max(1, int(a * f))
def _rm_set(fn, a):
    while True:
        try:
            fn(a)
            return
        except ValueError:
            a = _rm_scale(a, 0.67)
def _rm_accel(m, k):
    a0 = _rm_acc0.get(id(m))
    if a0 is None:
        a0 = _rm_acc0[id(m)] = m.control.limits()[1]
    _rm_set(lambda a: m.control.limits(acceleration=a), _rm_scale(a0, (0.34, 1, 5)[k]))
def _rm_daccel(d, k):
    s0 = _rm_acc0.get(id(d))
    if s0 is None:
        s0 = _rm_acc0[id(d)] = d.settings()
    f = (0.34, 1, 5)[k]
    _rm_set(lambda a: d.settings(straight_acceleration=a), _rm_scale(s0[1], f))
    _rm_set(lambda a: d.settings(turn_acceleration=a), _rm_scale(s0[3], f))`;
const ACCEL_OPTS = () => opts('accel', ['0', '1', '2']);
def('rm_motor_accel', C.motor, null, [dd('PORT', motorPorts), dd('LEVEL', ACCEL_OPTS)], 'stmt');
G.forBlock['rm_motor_accel'] = (b) => {
  G.definitions_['rm_accel'] = ACCEL_DEF;
  return `_rm_accel(${motor(b.getFieldValue('PORT'))}, ${b.getFieldValue('LEVEL')})\n`;
};
def('rm_drive_accel', C.drive, null, [dd('LEVEL', ACCEL_OPTS)], 'stmt');
G.forBlock['rm_drive_accel'] = (b) => {
  G.definitions_['rm_accel'] = ACCEL_DEF;
  return `_rm_daccel(${driveBase()}, ${b.getFieldValue('LEVEL')})\n`;
};

def('rm_motor_stop', C.motor, null, [dd('PORT', motorPorts),
  dd('MODE', () => opts('stop', ['stop', 'brake', 'hold']))], 'stmt');
G.forBlock['rm_motor_stop'] = (b) => `${motor(b.getFieldValue('PORT'))}.${b.getFieldValue('MODE')}()\n`;

def('rm_motor_reset', C.motor, null, [dd('PORT', motorPorts)], 'stmt');
G.forBlock['rm_motor_reset'] = (b) => `${motor(b.getFieldValue('PORT'))}.reset_angle(0)\n`;

def('rm_motor_value', C.motor, null, [dd('PORT', motorPorts), dd('WHAT', () => opts('mval', ['angle', 'speed']))], 'num');
G.forBlock['rm_motor_value'] = (b) => [`${motor(b.getFieldValue('PORT'))}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

// 모터 블록에서 포트 여러 개 고르기 (A+E …) — 값 블록(각도·속도)은 하나만
installMultiPorts(Blockly, {
  ports: () => hub().motorPorts,
  label: (k, p) => (k === 'port' ? t('mp.port', p) : t('mp.' + k)),
  types: MULTI_PORT_BLOCKS,
  gens: [{ gen: G, js: false }],
});

// ════════════════════════ 주행 (DriveBase) ════════════════════════
// 주행 모터 방향 (정방향 = Direction.CLOCKWISE, 역방향 = COUNTERCLOCKWISE)
//   SPIKE 기본 로봇: 왼쪽 역방향 · 오른쪽 정방향 (모터가 서로 마주 봄)
//   EV3 기본 로봇(에듀케이터): 둘 다 정방향 (라지 모터가 같은 쪽을 봄 — Pybricks EV3 예제와 같음)
// 로봇이 뒤로 가거나 제자리에서 돌면 방향을 바꾸면 됩니다. 목록 첫 값이 기본값(저장된 값이 없을 때).
export const driveDirs = () => (isEv3() ? ['CLOCKWISE', 'CLOCKWISE'] : ['COUNTERCLOCKWISE', 'CLOCKWISE']);
const mdirOpts = (side) => () => {
  const first = driveDirs()[side];
  return opts('mdir', [first, first === 'CLOCKWISE' ? 'COUNTERCLOCKWISE' : 'CLOCKWISE']);
};
def('rm_drive_setup', C.drive, null,
  [dd('L', motorPorts), dd('LDIR', mdirOpts(0)), dd('R', motorPorts), dd('RDIR', mdirOpts(1)),
    { type: 'field_number', name: 'WD', value: 56, min: 1 },
    { type: 'field_number', name: 'AT', value: 112, min: 1 }, { type: 'field_checkbox', name: 'GYRO', checked: false }], 'stmt');
G.forBlock['rm_drive_setup'] = (b) => {
  const L = b.getFieldValue('L');
  const R = b.getFieldValue('R');
  const [dl, dr] = driveDirs();
  imp(hub().devices, 'Motor');
  imp('pybricks.parameters', 'Direction');
  imp('pybricks.robotics', 'DriveBase');
  setup('motor_' + L, `motor_${L} = Motor(${port(L)}, Direction.${b.getFieldValue('LDIR') || dl})`, true);
  setup('motor_' + R, `motor_${R} = Motor(${port(R)}, Direction.${b.getFieldValue('RDIR') || dr})`, true);
  setup('drive', `drive_base = DriveBase(motor_${L}, motor_${R}, wheel_diameter=${b.getFieldValue('WD')}, axle_track=${b.getFieldValue('AT')})`, true);
  if (b.getFieldValue('GYRO') === 'TRUE' && hub().imu) return 'drive_base.use_gyro(True)\n';
  return '';
};
const driveBase = () => {
  if (!G.rmSetup_.has('drive')) {
    const ports = hub().motorPorts;
    const L = ports[0];
    const R = ports[1];
    imp(hub().devices, 'Motor');
    imp('pybricks.parameters', 'Direction');
    imp('pybricks.robotics', 'DriveBase');
    const [dl, dr] = driveDirs();
    setup('motor_' + L, `motor_${L} = Motor(${port(L)}, Direction.${dl})`, true);
    setup('motor_' + R, `motor_${R} = Motor(${port(R)}, Direction.${dr})`, true);
    setup('drive', `drive_base = DriveBase(motor_${L}, motor_${R}, wheel_diameter=56, axle_track=112)`);
  }
  return 'drive_base';
};

def('rm_drive_straight', C.drive, null, [num('DIST')], 'stmt');
G.forBlock['rm_drive_straight'] = (b) => `${driveBase()}.straight(${val(b, 'DIST', O.NONE, '100')})\n`;

def('rm_drive_turn', C.drive, null, [num('ANGLE')], 'stmt');
G.forBlock['rm_drive_turn'] = (b) => `${driveBase()}.turn(${val(b, 'ANGLE', O.NONE, '90')})\n`;

def('rm_drive_drive', C.drive, null, [num('SPEED'), num('TURN')], 'stmt');
G.forBlock['rm_drive_drive'] = (b) => `${driveBase()}.drive(${val(b, 'SPEED', O.NONE, '150')}, ${val(b, 'TURN', O.NONE, '0')})\n`;

// 멈추기 (천천히) = stop(): 모터를 풀어 줌 · 브레이크 = brake(): 모터를 잡아 바로 섬. 예전 프로젝트(MODE 없음)는 stop
def('rm_drive_stop', C.drive, null, [dd('MODE', () => opts('stop', ['stop', 'brake']))], 'stmt');
G.forBlock['rm_drive_stop'] = (b) => `${driveBase()}.${b.getFieldValue('MODE') === 'brake' ? 'brake' : 'stop'}()\n`;

def('rm_drive_settings', C.drive, null, [num('SPEED'), num('TURN')], 'stmt');
G.forBlock['rm_drive_settings'] = (b) =>
  `${driveBase()}.settings(straight_speed=${val(b, 'SPEED', O.NONE, '200')}, turn_rate=${val(b, 'TURN', O.NONE, '150')})\n`;

def('rm_drive_value', C.drive, null, [dd('WHAT', () => opts('dval', ['distance', 'angle']))], 'num');
G.forBlock['rm_drive_value'] = (b) => [`${driveBase()}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

def('rm_drive_reset', C.drive, null, [], 'stmt');
G.forBlock['rm_drive_reset'] = () => `${driveBase()}.reset()\n`;

// ════════════════════════ 센서 ════════════════════════
// 컬러센서가 알아보는 색 — Pybricks v4 는 SPIKE·EV3 모두 같은 방식:
//   허브가 detectable_colors 목록 중 가장 가까운 색을 고르고, 아무것도 없으면 Color.NONE (EV3 도 v4.0 부터 None 이 아님).
//   기본 목록은 빨강·노랑·초록·파랑·흰색·없음뿐이라 그 밖의 색(주황·하늘·보라·자홍·검정·갈색)을 쓰면 시작할 때 목록에 더해 줍니다.
//   EV3 센서는 빛이 약해 색 구별이 SPIKE 보다 거칠어, 고를 수 있는 색을 EV3 가 예전부터 알아보던 7가지로 둡니다 (최대 8가지 = 펌웨어 한도).
const EV3_COLORS = ['BLACK', 'BLUE', 'GREEN', 'YELLOW', 'RED', 'WHITE', 'BROWN', 'NONE'];
const SPIKE_DEFAULT_COLORS = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE', 'NONE'];
const isEv3 = () => hub().devices.includes('ev3');
def('rm_color_is', C.sensor, null, [dd('PORT', sensorPorts), dd('COLOR', () => opts('color', isEv3() ? EV3_COLORS : COLOR_KEYS))], 'bool');
G.forBlock['rm_color_is'] = (b) => {
  const s = sensor(isEv3() ? 'ev3color' : 'color', b.getFieldValue('PORT'));
  const c = b.getFieldValue('COLOR');
  imp('pybricks.parameters', 'Color');
  const used = (G.rmColors_[s] ||= new Set());
  used.add(c);
  if ([...used].some((k) => !SPIKE_DEFAULT_COLORS.includes(k))) {
    const list = `(${detectList(used).map((k) => 'Color.' + k).join(', ')})`;
    // EV3 펌웨어 4.0 에는 detectable_colors 가 없음 (센서가 스스로 7가지 색을 고름) → 있을 때만
    setup('dc_' + s, isEv3() ? `if hasattr(${s}, "detectable_colors"): ${s}.detectable_colors(${list})` : `${s}.detectable_colors(${list})`, true);
  }
  (G.rmColorUse_[s] ||= new Set()).add('color');
  return [`${s}.color() == Color.${c}`, O.RELATIONAL];
};
// 펌웨어는 색을 최대 8가지까지만 받습니다 (PBIO_COLOR_MAP_NUM_COLORS = 8, 넘으면 실행할 때 오류).
// 순서: 없음 → 블록에서 쓴 색 → 남는 자리에 기본 색. 쓴 색이 8가지를 넘으면 앞의 8가지만.
export function detectList(used) {
  const list = ['NONE'];
  for (const k of used) if (!list.includes(k)) list.push(k);
  for (const k of SPIKE_DEFAULT_COLORS) if (list.length < 8 && !list.includes(k)) list.push(k);
  return list.slice(0, 8);
}

def('rm_color_value', C.sensor, null, [dd('PORT', sensorPorts),
  dd('WHAT', () => opts('cval', ['reflection', 'ambient']))], 'num');
G.forBlock['rm_color_value'] = (b) => {
  const s = sensor(hub().devices.includes('ev3') ? 'ev3color' : 'color', b.getFieldValue('PORT'));
  (G.rmColorUse_[s] ||= new Set()).add(b.getFieldValue('WHAT'));
  return [`${s}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];
};

// 컬러센서 색 학습 (hublib/rm_colorlearn.py): 지금 색을 학습 색 1~6 으로 기억하고, 가장 가까운 학습 색을 알아봄
const LEARN_N = () => ['1', '2', '3', '4', '5', '6'].map((n) => [t('o.learn', n), n]);
function colorLearner(p) {
  const s = sensor(isEv3() ? 'ev3color' : 'color', p);
  imp('rm_colorlearn', 'ColorLearn');
  setup('cl_' + p, `cl_${p} = ColorLearn(${s})`);
  return 'cl_' + p;
}
def('rm_color_learn', C.sensor, null, [dd('PORT', sensorPorts), dd('N', LEARN_N)], 'stmt');
G.forBlock['rm_color_learn'] = (b) => `${colorLearner(b.getFieldValue('PORT'))}.learn(${b.getFieldValue('N')})\n`;
def('rm_color_learned_is', C.sensor, null, [dd('PORT', sensorPorts), dd('N', LEARN_N)], 'bool');
G.forBlock['rm_color_learned_is'] = (b) => [`${colorLearner(b.getFieldValue('PORT'))}.is_(${b.getFieldValue('N')})`, O.FUNCTION_CALL];
def('rm_color_learned', C.sensor, null, [dd('PORT', sensorPorts)], 'num');
G.forBlock['rm_color_learned'] = (b) => [`${colorLearner(b.getFieldValue('PORT'))}.nearest()`, O.FUNCTION_CALL];

def('rm_ultra_distance', C.sensor, null, [dd('PORT', sensorPorts)], 'num');
G.forBlock['rm_ultra_distance'] = (b) => {
  const s = sensor(hub().devices.includes('ev3') ? 'ev3ultrasonic' : 'ultrasonic', b.getFieldValue('PORT'));
  return [`${s}.distance()`, O.FUNCTION_CALL];
};

def('rm_force_pressed', C.sensor, null, [dd('PORT', sensorPorts)], 'bool');
G.forBlock['rm_force_pressed'] = (b) => [`${sensor('force', b.getFieldValue('PORT'))}.pressed()`, O.FUNCTION_CALL];

def('rm_force_value', C.sensor, null, [dd('PORT', sensorPorts)], 'num');
G.forBlock['rm_force_value'] = (b) => [`${sensor('force', b.getFieldValue('PORT'))}.force()`, O.FUNCTION_CALL];

def('rm_touch_pressed', C.sensor, null, [dd('PORT', sensorPorts)], 'bool');
G.forBlock['rm_touch_pressed'] = (b) => [`${sensor('touch', b.getFieldValue('PORT'))}.pressed()`, O.FUNCTION_CALL];

def('rm_gyro_value', C.sensor, null, [dd('PORT', sensorPorts), dd('WHAT', () => opts('gval', ['angle', 'speed']))], 'num');
G.forBlock['rm_gyro_value'] = (b) => [`${sensor('gyro', b.getFieldValue('PORT'))}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

def('rm_gyro_reset', C.sensor, null, [dd('PORT', sensorPorts)], 'stmt');
G.forBlock['rm_gyro_reset'] = (b) => `${sensor('gyro', b.getFieldValue('PORT'))}.reset_angle(0)\n`;

// 허브 IMU
def('rm_imu_value', C.sensor, null, [dd('WHAT', () => opts('imu', ['heading', 'pitch', 'roll']))], 'num');
G.forBlock['rm_imu_value'] = (b) => {
  const h = hubObj();
  const w = b.getFieldValue('WHAT');
  if (w === 'heading') return [`${h}.imu.heading()`, O.FUNCTION_CALL];
  return [`${h}.imu.tilt()[${w === 'pitch' ? 0 : 1}]`, O.MEMBER];
};
def('rm_imu_reset', C.sensor, null, [], 'stmt');
G.forBlock['rm_imu_reset'] = () => `${hubObj()}.imu.reset_heading(0)\n`;

def('rm_hub_button', C.sensor, null, [dd('BTN', hubButtons)], 'bool');
G.forBlock['rm_hub_button'] = (b) => {
  imp('pybricks.parameters', 'Button');
  return [`Button.${b.getFieldValue('BTN')} in ${hubObj()}.buttons.pressed()`, O.RELATIONAL];
};

def('rm_timer_value', C.sensor, null, [], 'num');
G.forBlock['rm_timer_value'] = () => {
  imp('pybricks.tools', 'StopWatch');
  setup('timer', 'timer = StopWatch()');
  return ['timer.time() / 1000', O.MULTIPLICATIVE];
};
def('rm_timer_reset', C.sensor, null, [], 'stmt');
G.forBlock['rm_timer_reset'] = () => {
  imp('pybricks.tools', 'StopWatch');
  setup('timer', 'timer = StopWatch()');
  return 'timer.reset()\n';
};

// ════════════════════════ 허브: 화면 / 빛 / 소리 ════════════════════════
def('rm_display_text', C.hub, null, [{ type: 'input_value', name: 'TEXT' }], 'stmt');
// 허브 화면 글꼴은 영어·숫자·기호(32~126번 글자)뿐 — 다른 글자가 들어간 글 상자를 붙이면 경고 표시
{
  const init = Blockly.Blocks['rm_display_text'].init;
  Blockly.Blocks['rm_display_text'].init = function () {
    init.call(this);
    this.setOnChange(function (e) {
      if (!this.workspace || this.isInFlyout || (e && e.type === Blockly.Events.UI)) return;
      const tb = this.getInputTargetBlock('TEXT');
      const txt = tb && tb.type === 'text' ? String(tb.getFieldValue('TEXT') || '') : '';
      this.setWarningText(/[^\x20-\x7e]/.test(txt) ? t('warn.ascii') : null);
    });
  };
}
G.forBlock['rm_display_text'] = (b) => {
  const h = hubObj();
  const t = val(b, 'TEXT', O.NONE, '""');
  if (hub().display === 'screen') return `${h}.screen.print(${t})\n`;
  return `${h}.display.text(str(${t}))\n`;
};
def('rm_display_number', C.hub, null, [num('NUM')], 'stmt');
G.forBlock['rm_display_number'] = (b) => {
  const h = hubObj();
  const n = val(b, 'NUM', O.NONE, '0');
  if (hub().display === 'screen') return `${h}.screen.print(${n})\n`;
  return `${h}.display.number(${n})\n`;
};
def('rm_display_icon', C.hub, null, [dd('ICON', ICONS)], 'stmt');
G.forBlock['rm_display_icon'] = (b) => {
  imp('pybricks.parameters', 'Icon');
  return `${hubObj()}.display.icon(Icon.${b.getFieldValue('ICON')})\n`;
};
def('rm_display_pixel', C.hub, null, [num('ROW'), num('COL'), num('BRIGHT')], 'stmt');
G.forBlock['rm_display_pixel'] = (b) =>
  `${hubObj()}.display.pixel(${val(b, 'ROW')}, ${val(b, 'COL')}, ${val(b, 'BRIGHT', O.NONE, '100')})\n`;
def('rm_display_clear', C.hub, null, [], 'stmt');
G.forBlock['rm_display_clear'] = () => {
  const h = hubObj();
  return hub().display === 'screen' ? `${h}.screen.clear()\n` : `${h}.display.off()\n`;
};
// EV3 상태등은 빨강·초록 LED 뿐이라 (펌웨어 platform/ev3: 파랑 없음) 파랑·하늘·보라는 꺼지거나 다른 색으로 보임 → EV3 는 4가지만
const EV3_LIGHTS = ['RED', 'ORANGE', 'YELLOW', 'GREEN'];
def('rm_light', C.hub, null, [dd('COLOR', () => COLORS().filter((c) => (isEv3() ? EV3_LIGHTS.includes(c[1]) : !['BLACK', 'BROWN', 'NONE'].includes(c[1]))))], 'stmt');
G.forBlock['rm_light'] = (b) => {
  imp('pybricks.parameters', 'Color');
  return `${hubObj()}.light.on(Color.${b.getFieldValue('COLOR')})\n`;
};
def('rm_light_off', C.hub, null, [], 'stmt');
G.forBlock['rm_light_off'] = () => `${hubObj()}.light.off()\n`;
def('rm_beep', C.sound, null, [num('FREQ'), num('SEC')], 'stmt');
G.forBlock['rm_beep'] = (b) => `${hubObj()}.speaker.beep(${val(b, 'FREQ', O.NONE, '500')}, ${times(val(b, 'SEC', O.MULTIPLICATIVE, '0.2'), 1000)})\n`;
def('rm_print', C.text, null, [{ type: 'input_value', name: 'TEXT' }], 'stmt');
G.forBlock['rm_print'] = (b) => `print(${val(b, 'TEXT', O.NONE, '""')})\n`;

// ════════════════════════ 제어 ════════════════════════
def('rm_wait', C.control, null, [num('SEC')], 'stmt');
G.forBlock['rm_wait'] = (b) => `${waitImp()}(${times(val(b, 'SEC', O.MULTIPLICATIVE, '1'), 1000)})\n`;

def('rm_forever', C.control, null, [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], null,
  { previousStatement: null, inputsInline: false });
G.forBlock['rm_forever'] = (b) => {
  const body = G.statementToCode(b, 'DO') || G.INDENT + 'pass\n';
  return `while True:\n${body}${G.INDENT}${waitImp()}(10)\n`;
};

def('rm_wait_until', C.control, null, [{ type: 'input_value', name: 'COND', check: 'Boolean' }], 'stmt');
// 「변수를 ~만큼 바꾸기」: Blockly 기본 코드는 `from numbers import Number` 를 쓰는데
// Pybricks(MicroPython)에는 numbers 모듈이 없어 허브에서 ImportError 가 납니다 → (int, float) 로 검사
// 계산 블록의 log10: Pybricks umath 에는 log10 이 없음 → log(x) / log(10)
{
  const single = G.forBlock['math_single'];
  G.forBlock['math_single'] = function (b, g) {
    const r = single.call(this, b, g);
    if (Array.isArray(r) && /^math\.log10\(/.test(r[0])) return [`(math.log(${r[0].slice(11, -1)}) / math.log(10))`, O.ATOMIC];
    return r;
  };
}
// ───────────────────────── 리스트 (스크래치처럼 번호는 1부터) ─────────────────────────
// 리스트는 보통 변수에 담습니다. 변수에 아직 리스트가 없으면(처음 값 None·숫자 등) 빈 리스트로 보고 시작하므로
// 「빈 리스트로 만들기」를 빼먹어도 멈추지 않습니다. 없는 번호를 읽으면 0, 바꾸기·지우기는 아무 일도 안 함.
const C_LIST = '#FF661A';
const LIST_DEF = `def _rl(l):
    return l if isinstance(l, list) else []
def _rlget(l, i):
    l = _rl(l)
    i = int(i)
    return l[i - 1] if 1 <= i <= len(l) else 0
def _rlset(l, i, x):
    l = _rl(l)
    i = int(i)
    if 1 <= i <= len(l):
        l[i - 1] = x
    return l
def _rlins(l, i, x):
    l = _rl(l)
    l.insert(max(0, min(len(l), int(i) - 1)), x)
    return l
def _rldel(l, i):
    l = _rl(l)
    i = int(i)
    if 1 <= i <= len(l):
        l.pop(i - 1)
    return l
def _rlpos(l, x):
    l = _rl(l)
    return l.index(x) + 1 if x in l else 0
def _rlstat(l, k):
    l = [v for v in _rl(l) if isinstance(v, (int, float))]
    if not l:
        return 0
    if k == 0:
        return sum(l)
    if k == 1:
        return sum(l) / len(l)
    return max(l) if k == 2 else min(l)
def _rlparse(s):
    out = []
    for w in str(s).split(','):
        w = w.strip()
        if not w:
            continue
        try:
            out.append(int(w))
        except ValueError:
            try:
                out.append(float(w))
            except ValueError:
                out.append(w)
    return out`;
const listVar = () => ({ type: 'field_variable', name: 'VAR', variable: t('list.name') });
const lv = (b) => {
  G.definitions_['rm_list'] = LIST_DEF;
  return G.getVariableName(b.getFieldValue('VAR'));
};
const lval = (b, name, dflt = '0') => G.valueToCode(b, name, O.NONE) || dflt;
def('rm_list_clear', C_LIST, null, [listVar()], 'stmt');
G.forBlock['rm_list_clear'] = (b) => `${lv(b)} = []\n`;
def('rm_list_setall', C_LIST, null, [listVar(), { type: 'input_value', name: 'TEXT' }], 'stmt');
G.forBlock['rm_list_setall'] = (b) => {
  const v = lv(b);
  const tb = b.getInputTargetBlock('TEXT');
  // 글자 칸에 바로 쓴 「1, 2, 3」은 코드를 만들 때 리스트로 바꾸고, 다른 블록이면 실행할 때 나눕니다
  if (tb && tb.type === 'text') {
    const items = String(tb.getFieldValue('TEXT')).split(',').map((w) => w.trim()).filter((w) => w !== '');
    return `${v} = [${items.map((w) => (/^-?\d+(\.\d+)?$/.test(w) ? String(Number(w)) : JSON.stringify(w))).join(', ')}]\n`;
  }
  return `${v} = _rlparse(${lval(b, 'TEXT', "''")})\n`;
};
def('rm_list_add', C_LIST, null, [{ type: 'input_value', name: 'X' }, listVar()], 'stmt');
G.forBlock['rm_list_add'] = (b) => {
  const v = lv(b);
  return `${v} = _rl(${v})\n${v}.append(${lval(b, 'X')})\n`;
};
def('rm_list_insert', C_LIST, null, [listVar(), num('I'), { type: 'input_value', name: 'X' }], 'stmt');
G.forBlock['rm_list_insert'] = (b) => { const v = lv(b); return `${v} = _rlins(${v}, ${lval(b, 'I', '1')}, ${lval(b, 'X')})\n`; };
def('rm_list_set', C_LIST, null, [listVar(), num('I'), { type: 'input_value', name: 'X' }], 'stmt');
G.forBlock['rm_list_set'] = (b) => { const v = lv(b); return `${v} = _rlset(${v}, ${lval(b, 'I', '1')}, ${lval(b, 'X')})\n`; };
def('rm_list_delete', C_LIST, null, [listVar(), num('I')], 'stmt');
G.forBlock['rm_list_delete'] = (b) => { const v = lv(b); return `${v} = _rldel(${v}, ${lval(b, 'I', '1')})\n`; };
def('rm_list_get', C_LIST, null, [listVar(), num('I')], 'any');
G.forBlock['rm_list_get'] = (b) => [`_rlget(${lv(b)}, ${lval(b, 'I', '1')})`, O.FUNCTION_CALL];
def('rm_list_length', C_LIST, null, [listVar()], 'num');
G.forBlock['rm_list_length'] = (b) => [`len(_rl(${lv(b)}))`, O.FUNCTION_CALL];
def('rm_list_contains', C_LIST, null, [listVar(), { type: 'input_value', name: 'X' }], 'bool');
G.forBlock['rm_list_contains'] = (b) => [`(${lval(b, 'X')} in _rl(${lv(b)}))`, O.RELATIONAL];
def('rm_list_index', C_LIST, null, [listVar(), { type: 'input_value', name: 'X' }], 'num');
G.forBlock['rm_list_index'] = (b) => [`_rlpos(${lv(b)}, ${lval(b, 'X')})`, O.FUNCTION_CALL];
def('rm_list_stat', C_LIST, null, [listVar(), dd('K', () => opts('liststat', ['0', '1', '2', '3']))], 'num');
G.forBlock['rm_list_stat'] = (b) => [`_rlstat(${lv(b)}, ${b.getFieldValue('K')})`, O.FUNCTION_CALL];
def('rm_list_foreach', C_LIST, null, [{ type: 'field_variable', name: 'ITEM', variable: t('list.item') }, listVar(), { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], 'stmt', { inputsInline: false });
G.forBlock['rm_list_foreach'] = (b) => {
  const v = lv(b);
  const it = G.getVariableName(b.getFieldValue('ITEM'));
  let body = G.statementToCode(b, 'DO');
  body = G.addLoopTrap(body, b) || G.INDENT + 'pass\n';
  return `for ${it} in list(_rl(${v})):\n${body}`;
};

G.forBlock['math_change'] = (b) => {
  const d = G.valueToCode(b, 'DELTA', O.ADDITIVE) || '0';
  const v = G.getVariableName(b.getFieldValue('VAR'));
  return `${v} = (${v} if isinstance(${v}, (int, float)) else 0) + ${d}\n`;
};
G.forBlock['rm_wait_until'] = (b) => `while not (${val(b, 'COND', O.NONE, 'True')}):\n${G.INDENT}${waitImp()}(10)\n`;

def('rm_end', C.control, null, [], null, { previousStatement: null });
G.forBlock['rm_end'] = () => 'raise SystemExit\n';

// ════════════════════════ AI 카메라 ════════════════════════
const GESTURES = () => [['FIST', 1], ['OPEN', 2], ['POINT_UP', 3], ['THUMB_UP', 5], ['THUMB_DOWN', 4], ['VICTORY', 6], ['LOVE', 7]].map(([k, n]) => [t('g.' + n), k]);
def('rm_ai_gesture', C.ai, null, [dd('G', GESTURES)], 'bool');
G.forBlock['rm_ai_gesture'] = (b) => {
  impModule('rm_aicam');
  return [`rm_aicam.is_gesture(rm_aicam.${b.getFieldValue('G')})`, O.FUNCTION_CALL];
};
def('rm_ai_hand_detected', C.ai, null, [], 'bool');
G.forBlock['rm_ai_hand_detected'] = () => {
  impModule('rm_aicam');
  return ['rm_aicam.hand_detected()', O.FUNCTION_CALL];
};
def('rm_ai_hand_value', C.ai, null, [dd('WHAT', () => opts('hand', ['hand_x', 'hand_y', 'finger_count', 'gesture']))], 'num');
G.forBlock['rm_ai_hand_value'] = (b) => {
  impModule('rm_aicam');
  return [`rm_aicam.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];
};
def('rm_ai_pose_bool', C.ai, null, [dd('WHAT', () => opts('poseb', ['pose_detected', 'left_hand_up', 'right_hand_up', 'both_hands_up', 'arms_spread']))], 'bool');
G.forBlock['rm_ai_pose_bool'] = (b) => {
  impModule('rm_aicam');
  return [`rm_aicam.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];
};
def('rm_ai_pose_value', C.ai, null, [dd('WHAT', () => opts('posev', ['body_x', 'nose_x', 'nose_y', 'shoulder_tilt']))], 'num');
G.forBlock['rm_ai_pose_value'] = (b) => {
  impModule('rm_aicam');
  return [`rm_aicam.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];
};

// ── 사물 인식 · 사물 학습 · 색 인식 · 색 학습 ──
const objOptions = () => [[t('coco.any'), '0'], ...OBJ_PICK.map((n) => [cocoLabel(cocoId(n) - 1), String(cocoId(n))])];
export function teachNames() {
  try {
    return JSON.parse(localStorage.getItem('rm-teach-names') || '[]');
  } catch (e) {
    return [];
  }
}
const teachOptions = () => {
  const names = teachNames();
  return Array.from({ length: TEACH_CLASSES }, (_, i) => [names[i] || t('teach.class', i + 1), String(i + 1)]);
};
export function poseNames() {
  try {
    return JSON.parse(localStorage.getItem('rm-posel-names') || '[]');
  } catch (e) {
    return [];
  }
}
const poseOptions = () => {
  const names = poseNames();
  return Array.from({ length: POSE_CLASSES }, (_, i) => [names[i] || t('posel.class', i + 1), String(i + 1)]);
};
export function handNames() {
  try {
    return JSON.parse(localStorage.getItem('rm-handl-names') || '[]');
  } catch (e) {
    return [];
  }
}
const handOptions = () => {
  const names = handNames();
  return Array.from({ length: HANDL_CLASSES }, (_, i) => [names[i] || t('handl.class', i + 1), String(i + 1)]);
};
const colorSlotOptions = () => Array.from({ length: COLOR_SLOTS }, (_, i) => [t('color.slot', i + 1), String(i + 1)]);
const aicam = () => {
  impModule('rm_aicam');
  return 'rm_aicam';
};

def('rm_ai_obj_seen', C.ai, null, [dd('OBJ', objOptions)], 'bool');
G.forBlock['rm_ai_obj_seen'] = (b) => [`${aicam()}.object_seen(${b.getFieldValue('OBJ')})`, O.FUNCTION_CALL];
def('rm_ai_obj_value', C.ai, null, [dd('OBJ', objOptions), dd('WHAT', () => [
  [t('o.objv.x'), '1'], [t('o.objv.y'), '2'], [t('o.objv.size'), '3'], [t('o.objv.score'), '4'], [t('o.objv.id'), '0']])], 'num');
G.forBlock['rm_ai_obj_value'] = (b) => [`${aicam()}.object_value(${b.getFieldValue('OBJ')}, ${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];

def('rm_ai_teach_is', C.ai, null, [dd('N', teachOptions)], 'bool');
G.forBlock['rm_ai_teach_is'] = (b) => [`${aicam()}.taught_is(${b.getFieldValue('N')})`, O.FUNCTION_CALL];
def('rm_ai_teach_value', C.ai, null, [dd('WHAT', () => opts('teachv', ['taught', 'taught_conf']))], 'num');
G.forBlock['rm_ai_teach_value'] = (b) => [`${aicam()}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

def('rm_ai_handl_is', C.ai, null, [dd('N', handOptions)], 'bool');
G.forBlock['rm_ai_handl_is'] = (b) => [`${aicam()}.learned_hand_is(${b.getFieldValue('N')})`, O.FUNCTION_CALL];
def('rm_ai_handl_value', C.ai, null, [dd('WHAT', () => opts('handlv', ['learned_hand', 'learned_hand_conf']))], 'num');
G.forBlock['rm_ai_handl_value'] = (b) => [`${aicam()}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

def('rm_ai_posel_is', C.ai, null, [dd('N', poseOptions)], 'bool');
G.forBlock['rm_ai_posel_is'] = (b) => [`${aicam()}.learned_pose_is(${b.getFieldValue('N')})`, O.FUNCTION_CALL];
def('rm_ai_posel_value', C.ai, null, [dd('WHAT', () => opts('poselv', ['learned_pose', 'learned_pose_conf']))], 'num');
G.forBlock['rm_ai_posel_value'] = (b) => [`${aicam()}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

def('rm_ai_color_is', C.ai, null, [dd('COLOR', () => opts('color', ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'CYAN', 'BLUE', 'VIOLET', 'MAGENTA', 'WHITE', 'BLACK']))], 'bool');
G.forBlock['rm_ai_color_is'] = (b) => [`${aicam()}.center_color_is(rm_aicam.${b.getFieldValue('COLOR')})`, O.FUNCTION_CALL];
def('rm_ai_color_value', C.ai, null, [dd('WHAT', () => [[t('o.colorv.id'), 'id'], [t('o.colorv.r'), '0'], [t('o.colorv.g'), '1'], [t('o.colorv.b'), '2']])], 'num');
G.forBlock['rm_ai_color_value'] = (b) => {
  const w = b.getFieldValue('WHAT');
  return [w === 'id' ? `${aicam()}.center_color()` : `${aicam()}.center_rgb(${w})`, O.FUNCTION_CALL];
};

def('rm_ai_lcolor_seen', C.ai, null, [dd('N', colorSlotOptions)], 'bool');
G.forBlock['rm_ai_lcolor_seen'] = (b) => [`${aicam()}.learned_color_seen(${b.getFieldValue('N')})`, O.FUNCTION_CALL];
def('rm_ai_lcolor_value', C.ai, null, [dd('N', colorSlotOptions), dd('WHAT', () => [[t('o.objv.x'), '1'], [t('o.objv.y'), '2'], [t('o.lcolv.size'), '3']])], 'num');
G.forBlock['rm_ai_lcolor_value'] = (b) => [`${aicam()}.learned_color_value(${b.getFieldValue('N')}, ${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];

// ════════════════════════ 게임패드 ════════════════════════
def('rm_pad_setup', C.pad, null, [dd('SRC', padSources), dd('PORT', lpfPorts)], 'stmt');
G.forBlock['rm_pad_setup'] = (b) => {
  imp('rm_pad', 'Gamepad');
  const src = b.getFieldValue('SRC');
  if (src === 'esp32') {
    impModule('bluepad'); // LMS-ESP32 BluePad32 (안톤 마인드스톰)
    setup('pad', `pad = Gamepad("esp32", ${port(b.getFieldValue('PORT'))})`, true);
  }
  else setup('pad', `pad = Gamepad("${src}")`, true);
  return '';
};
def('rm_pad_stick', C.pad, null, [dd('AXIS', () => opts('axis', ['LY', 'LX', 'RY', 'RX']))], 'num');
G.forBlock['rm_pad_stick'] = (b) => [`${pad()}.stick("${b.getFieldValue('AXIS')}")`, O.FUNCTION_CALL];
def('rm_pad_trigger', C.pad, null, [dd('SIDE', () => opts('side', ['L', 'R']))], 'num');
G.forBlock['rm_pad_trigger'] = (b) => [`${pad()}.trigger("${b.getFieldValue('SIDE')}")`, O.FUNCTION_CALL];
def('rm_pad_pressed', C.pad, null, [dd('BTN', () => [['A / ✕', 'A'], ['B / ○', 'B'], ['X / □', 'X'], ['Y / △', 'Y'], ['LB / L1', 'LB'], ['RB / R1', 'RB'],
  ...opts('pbtn', ['UP', 'DOWN', 'LEFT', 'RIGHT']), ['VIEW / SHARE', 'VIEW'], ['MENU / OPTIONS', 'MENU']])], 'bool');
G.forBlock['rm_pad_pressed'] = (b) => [`${pad()}.pressed("${b.getFieldValue('BTN')}")`, O.FUNCTION_CALL];
def('rm_pad_tank', C.pad, null, [dd('L', motorPorts), dd('R', motorPorts)], 'stmt');
G.forBlock['rm_pad_tank'] = (b) => {
  const p = pad();
  const L = motor(b.getFieldValue('L'));
  const R = motor(b.getFieldValue('R'));
  return `left_power, right_power = ${p}.tank()\n${L}.dc(left_power)\n${R}.dc(right_power)\n`;
};
def('rm_pad_connected', C.pad, null, [], 'bool');
G.forBlock['rm_pad_connected'] = () => [`${pad()}.connected()`, O.FUNCTION_CALL];
def('rm_pad_rumble', C.pad, null, [num('POWER'), num('SEC')], 'stmt');
G.forBlock['rm_pad_rumble'] = (b) => `${pad()}.rumble(${val(b, 'POWER', O.NONE, '50')}, ${times(val(b, 'SEC', O.MULTIPLICATIVE, '0.2'), 1000)})\n`;

// ════════════════════════ 허스키렌즈 ════════════════════════
const husky = (p) => {
  imp('rm_husky', 'HuskyLens');
  setup('husky_' + p, `husky_${p} = HuskyLens(${port(p)})`);
  return 'husky_' + p;
};
def('rm_husky_detected', C.husky, null, [dd('PORT', lpfPorts), num('ID')], 'bool');
G.forBlock['rm_husky_detected'] = (b) => [`${husky(b.getFieldValue('PORT'))}.detected(${val(b, 'ID', O.NONE, '0')})`, O.FUNCTION_CALL];
def('rm_husky_value', C.husky, null, [dd('PORT', lpfPorts), dd('WHAT', () => opts('husky', ['id', 'x', 'y', 'width', 'height', 'offset', 'count']))], 'num');
G.forBlock['rm_husky_value'] = (b) => [`${husky(b.getFieldValue('PORT'))}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];
// 여러 대상 중 ID 로 고르기 (새 브리지 펌웨어: 앞의 3개 중에서 · 없으면 -1)
def('rm_husky_of_id', C.husky, null, [dd('PORT', lpfPorts), num('ID'), dd('WHAT', () => opts('huskyof', ['0', '1', '2', '3']))], 'num');
G.forBlock['rm_husky_of_id'] = (b) => [`${husky(b.getFieldValue('PORT'))}.of_id(${val(b, 'ID', O.NONE, '1')}, ${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];
def('rm_husky_line', C.husky, null, [dd('PORT', lpfPorts), dd('WHAT', () => opts('line', ['line_start_x', 'line_end_x', 'line_end_y']))], 'num');
G.forBlock['rm_husky_line'] = (b) => [`${husky(b.getFieldValue('PORT'))}.${b.getFieldValue('WHAT')}()`, O.FUNCTION_CALL];

// ════════════════════════ ESP32 (안톤 마인드스톰 PUPRemote) ════════════════════════
const esp = (p) => {
  imp('rm_esp32', 'ESP32');
  setup('esp32_' + p, `esp32_${p} = ESP32(${port(p)}${G.rmEspIo_?.has(p) ? ', io=True' : ''})`);
  return 'esp32_' + p;
};
def('rm_esp_channel', C.esp, null, [dd('PORT', lpfPorts),
  { type: 'field_input', name: 'NAME', text: 'line' }, { type: 'field_input', name: 'FMT', text: 'hhb' }], 'stmt');
G.forBlock['rm_esp_channel'] = (b) => `${esp(b.getFieldValue('PORT'))}.add_channel(${str(b.getFieldValue('NAME'))}, ${str(b.getFieldValue('FMT'))})\n`;
def('rm_esp_command', C.esp, null, [dd('PORT', lpfPorts),
  { type: 'field_input', name: 'NAME', text: 'led' }, { type: 'field_input', name: 'TO', text: 'b' }, { type: 'field_input', name: 'FROM', text: 'b' }], 'stmt');
G.forBlock['rm_esp_command'] = (b) =>
  `${esp(b.getFieldValue('PORT'))}.add_command(${str(b.getFieldValue('NAME'))}, ${str(b.getFieldValue('TO'))}, ${str(b.getFieldValue('FROM'))})\n`;
def('rm_esp_value', C.esp, null, [dd('PORT', lpfPorts), { type: 'field_input', name: 'NAME', text: 'line' }, num('IDX')], 'num');
G.forBlock['rm_esp_value'] = (b) => [`${esp(b.getFieldValue('PORT'))}.value(${str(b.getFieldValue('NAME'))}, ${val(b, 'IDX')})`, O.FUNCTION_CALL];
def('rm_esp_call', C.esp, null, [dd('PORT', lpfPorts), { type: 'field_input', name: 'NAME', text: 'led' }, { type: 'input_value', name: 'ARG' }], 'stmt');
G.forBlock['rm_esp_call'] = (b) => {
  const a = G.valueToCode(b, 'ARG', O.NONE);
  return `${esp(b.getFieldValue('PORT'))}.call(${str(b.getFieldValue('NAME'))}${a ? ', ' + a : ''})\n`;
};

// ── ESP32 핀 (GPIO·PWM·서보·네오픽셀) — ESP32 쪽 rm_io.py 필요 ──
const pinIn = { type: 'input_value', name: 'PIN', check: 'Number' };
const RGB = [num('R'), num('G'), num('B')];
// 네오픽셀 색 (허브 포트 전원을 아끼도록 밝기를 낮춘 값)
const NP_COLORS = { RED: [60, 0, 0], ORANGE: [60, 20, 0], YELLOW: [50, 40, 0], GREEN: [0, 60, 0], CYAN: [0, 45, 45], BLUE: [0, 0, 60], VIOLET: [30, 0, 60], MAGENTA: [60, 0, 35], WHITE: [40, 40, 40], BLACK: [0, 0, 0] };
const npColors = () => Object.keys(NP_COLORS).map((k) => [t('o.color.' + (k === 'BLACK' ? 'OFF' : k)), k]);
export const ESP_IO_BLOCKS = ['rm_eio_dout', 'rm_eio_din', 'rm_eio_ain', 'rm_eio_pwm', 'rm_eio_servo', 'rm_eio_np_init', 'rm_eio_np_set', 'rm_eio_np_setc', 'rm_eio_np_fill', 'rm_eio_np_fillc',
  'rm_es_setup', 'rm_es_oled_clear', 'rm_es_oled_text', 'rm_es_voice_id', 'rm_es_voice_is', 'rm_es_voice_set', 'rm_es_color', 'rm_es_color_is', 'rm_es_tof',
  'rm_es_us', 'rm_es_dht', 'rm_es_imu', 'rm_es_lux', 'rm_es_env', 'rm_es_ain', 'rm_es_din'];
const pinOf = (b) => val(b, 'PIN', O.NONE, '0');
def('rm_eio_dout', C.esp, null, [dd('PORT', lpfPorts), pinIn, dd('ON', () => opts('onoff', ['1', '0']))], 'stmt');
G.forBlock['rm_eio_dout'] = (b) => `${esp(b.getFieldValue('PORT'))}.digital_write(${pinOf(b)}, ${b.getFieldValue('ON') === '1' ? 'True' : 'False'})\n`;
def('rm_eio_din', C.esp, null, [dd('PORT', lpfPorts), pinIn, dd('PULL', () => opts('pull', ['2', '3', '1']))], 'bool');
G.forBlock['rm_eio_din'] = (b) => [`${esp(b.getFieldValue('PORT'))}.digital_read(${pinOf(b)}, ${b.getFieldValue('PULL')})`, O.FUNCTION_CALL];
def('rm_eio_ain', C.esp, null, [dd('PORT', lpfPorts), pinIn], 'num');
G.forBlock['rm_eio_ain'] = (b) => [`${esp(b.getFieldValue('PORT'))}.analog_read(${pinOf(b)})`, O.FUNCTION_CALL];
def('rm_eio_pwm', C.esp, null, [dd('PORT', lpfPorts), pinIn, num('VAL')], 'stmt');
G.forBlock['rm_eio_pwm'] = (b) => `${esp(b.getFieldValue('PORT'))}.pwm(${pinOf(b)}, ${val(b, 'VAL')})\n`;
def('rm_eio_servo', C.esp, null, [dd('PORT', lpfPorts), pinIn, num('ANGLE')], 'stmt');
G.forBlock['rm_eio_servo'] = (b) => `${esp(b.getFieldValue('PORT'))}.servo(${pinOf(b)}, ${val(b, 'ANGLE')})\n`;
def('rm_eio_np_init', C.esp, null, [dd('PORT', lpfPorts), pinIn, num('COUNT')], 'stmt');
G.forBlock['rm_eio_np_init'] = (b) => `${esp(b.getFieldValue('PORT'))}.neopixel_init(${pinOf(b)}, ${val(b, 'COUNT', O.NONE, '1')})\n`;
def('rm_eio_np_set', C.esp, null, [dd('PORT', lpfPorts), num('N'), ...RGB], 'stmt');
G.forBlock['rm_eio_np_set'] = (b) => `${esp(b.getFieldValue('PORT'))}.neopixel_set(${val(b, 'N', O.NONE, '1')}, ${val(b, 'R')}, ${val(b, 'G')}, ${val(b, 'B')})\n`;
def('rm_eio_np_setc', C.esp, null, [dd('PORT', lpfPorts), num('N'), dd('COLOR', npColors)], 'stmt');
G.forBlock['rm_eio_np_setc'] = (b) => `${esp(b.getFieldValue('PORT'))}.neopixel_set(${val(b, 'N', O.NONE, '1')}, ${NP_COLORS[b.getFieldValue('COLOR')].join(', ')})\n`;
def('rm_eio_np_fill', C.esp, null, [dd('PORT', lpfPorts), ...RGB], 'stmt');
G.forBlock['rm_eio_np_fill'] = (b) => `${esp(b.getFieldValue('PORT'))}.neopixel_fill(${val(b, 'R')}, ${val(b, 'G')}, ${val(b, 'B')})\n`;
def('rm_eio_np_fillc', C.esp, null, [dd('PORT', lpfPorts), dd('COLOR', npColors)], 'stmt');
G.forBlock['rm_eio_np_fillc'] = (b) => `${esp(b.getFieldValue('PORT'))}.neopixel_fill(${NP_COLORS[b.getFieldValue('COLOR')].join(', ')})\n`;

// ── ESP32 I2C 센서·화면 (OLED · 음성 인식 · 컬러 · 레이저 거리) — ESP32 쪽 rm_i2cdev.py · rm_vl53.py ──
const espPort = (b) => esp(b.getFieldValue('PORT'));
def('rm_es_setup', C.esp, null, [dd('PORT', lpfPorts), dd('KIND', () => opts('eskind', ['1', '5', '2', '3', '4', '9', '10', '11'])), num('SDA'), num('SCL')], 'stmt');
G.forBlock['rm_es_setup'] = (b) => `${espPort(b)}.sensor_setup(${b.getFieldValue('KIND')}, ${val(b, 'SDA', O.NONE, '255')}, ${val(b, 'SCL', O.NONE, '255')})\n`;
def('rm_es_oled_clear', C.esp, null, [dd('PORT', lpfPorts)], 'stmt');
G.forBlock['rm_es_oled_clear'] = (b) => `${espPort(b)}.oled_clear()\n`;
def('rm_es_oled_text', C.esp, null, [dd('PORT', lpfPorts), num('ROW'), { type: 'input_value', name: 'TEXT' }, dd('SIZE', () => opts('essize', ['1', '2', '3']))], 'stmt');
G.forBlock['rm_es_oled_text'] = (b) => `${espPort(b)}.oled_text(${val(b, 'ROW', O.NONE, '1')}, ${G.valueToCode(b, 'TEXT', O.NONE) || "''"}, ${b.getFieldValue('SIZE')})\n`;
def('rm_es_voice_id', C.esp, null, [dd('PORT', lpfPorts)], 'num');
G.forBlock['rm_es_voice_id'] = (b) => [`${espPort(b)}.voice_id()`, O.FUNCTION_CALL];
def('rm_es_voice_is', C.esp, null, [dd('PORT', lpfPorts), num('N')], 'bool');
G.forBlock['rm_es_voice_is'] = (b) => [`${espPort(b)}.voice_heard(${val(b, 'N', O.NONE, '5')})`, O.FUNCTION_CALL];
def('rm_es_voice_set', C.esp, null, [dd('PORT', lpfPorts), dd('WHAT', () => opts('esvoice', ['0', '1', '2', '3'])), num('VAL')], 'stmt');
G.forBlock['rm_es_voice_set'] = (b) => `${espPort(b)}.voice_set(${b.getFieldValue('WHAT')}, ${val(b, 'VAL', O.NONE, '0')})\n`;
def('rm_es_color', C.esp, null, [dd('PORT', lpfPorts), dd('WHAT', () => opts('escolor', ['0', '1', '2', '3']))], 'num');
G.forBlock['rm_es_color'] = (b) => [`${espPort(b)}.color_rgb(${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];
def('rm_es_color_is', C.esp, null, [dd('PORT', lpfPorts), dd('COLOR', () => ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE', 'BLACK', 'NONE'].map((k) => [t('o.color.' + k), k]))], 'bool');
G.forBlock['rm_es_color_is'] = (b) => [`${espPort(b)}.color_is(${str(b.getFieldValue('COLOR'))})`, O.FUNCTION_CALL];
def('rm_es_tof', C.esp, null, [dd('PORT', lpfPorts)], 'num');
G.forBlock['rm_es_tof'] = (b) => [`${espPort(b)}.tof_mm()`, O.FUNCTION_CALL];
// 추가 센서
def('rm_es_us', C.esp, null, [dd('PORT', lpfPorts), num('TRIG'), num('ECHO')], 'num');
G.forBlock['rm_es_us'] = (b) => [`${espPort(b)}.ultrasonic_cm(${val(b, 'TRIG', O.NONE, '13')}, ${val(b, 'ECHO', O.NONE, '14')})`, O.FUNCTION_CALL];
def('rm_es_dht', C.esp, null, [dd('PORT', lpfPorts), dd('KIND', () => [['DHT11', '7'], ['DHT22', '8']]), num('PIN'), dd('WHAT', () => opts('esdht', ['0', '1']))], 'num');
G.forBlock['rm_es_dht'] = (b) => [`${espPort(b)}.dht(${b.getFieldValue('KIND')}, ${val(b, 'PIN', O.NONE, '15')}, ${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];
def('rm_es_imu', C.esp, null, [dd('PORT', lpfPorts), dd('WHAT', () => opts('esimu', ['0', '1', '2', '3', '4', '5']))], 'num');
G.forBlock['rm_es_imu'] = (b) => [`${espPort(b)}.imu(${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];
def('rm_es_lux', C.esp, null, [dd('PORT', lpfPorts)], 'num');
G.forBlock['rm_es_lux'] = (b) => [`${espPort(b)}.lux()`, O.FUNCTION_CALL];
def('rm_es_env', C.esp, null, [dd('PORT', lpfPorts), dd('WHAT', () => opts('esenv', ['0', '1', '2', '3']))], 'num');
G.forBlock['rm_es_env'] = (b) => [`${espPort(b)}.env(${b.getFieldValue('WHAT')})`, O.FUNCTION_CALL];
def('rm_es_ain', C.esp, null, [dd('PORT', lpfPorts), num('PIN'), dd('KIND', () => opts('esain', ['light', 'soil', 'pot', 'gas', 'sound', 'other']))], 'num');
G.forBlock['rm_es_ain'] = (b) => [`${espPort(b)}.analog_pct(${val(b, 'PIN', O.NONE, '34')})`, O.FUNCTION_CALL];
def('rm_es_din', C.esp, null, [dd('PORT', lpfPorts), num('PIN'), dd('KIND', () => opts('esdin', ['0', '1', '2', '3', '4']))], 'bool');
G.forBlock['rm_es_din'] = (b) => [`${espPort(b)}.detect(${val(b, 'PIN', O.NONE, '4')}, ${b.getFieldValue('KIND')})`, O.FUNCTION_CALL];

// ════════════════════════ 코드 생성 ════════════════════════

/** 시작 블록 아래와 함수 정의만 파이썬으로 만듭니다. */
// 실행 중인 블록 표시(trace): 문장 블록마다 _t(번호) 를 앞에 넣고, 허브가 「@BK:번호」 를 보내면 에디터가 그 블록을 밝힘.
//   빠른 반복에서 블루투스가 넘치지 않게 35 ms 에 한 번만 보내되, 오래 걸리는 블록(기다리기·주행 등)은 항상 보냄.
const TRACE_SLOW = /^(rm_wait|rm_wait_until|rm_drive_straight|rm_drive_turn|rm_drive_curve|rm_motor_run_for|rm_motor_target|rm_beep|rm_eio_servo|rm_say|rm_sound|rm_display)/;
const TRACE_DEF = `_tw = StopWatch()
_tl = -1
_tt = -100
def _t(n, f=0):
    global _tl, _tt
    if n != _tl:
        m = _tw.time()
        if f or m - _tt > 35:
            _tl = n
            _tt = m
            print("@BK:" + str(n))`;

// 모니터(변수 · 컬러센서): 0.1초마다 값이 바뀐 것만 「@VR:번호:값」 으로 보냄
//   블록 하나 실행할 때(_t) · 기다리는 동안(wait 를 감쌈) · 시작 블록 여러 개면 rm_tasks 가 쉴 때 확인
const COLOR_NAMES = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'CYAN', 'BLUE', 'VIOLET', 'MAGENTA', 'WHITE', 'GRAY', 'BLACK', 'BROWN', 'NONE'];
const WATCH_DEF = (watch, tasks) => `_vl = [None] * ${watch.length}
_vm = -1000
${watch.some((w) => w.kind === 'color') ? `_CN = (${COLOR_NAMES.map((c) => `'${c}'`).join(', ')})
def _cname(c):
    if c is None:
        return 'NONE'
    for k in _CN:
        if c == getattr(Color, k, None):
            return k
    return str(c)
` : ''}def _v(f=0):
    global _vm
    m = _tw.time()
    if not f and m - _vm < 100:
        return
    _vm = m
    i = 0
    for x in (${watch.map((w) => w.py).join(', ')},):
        if isinstance(x, list):
            x = "[%d] %s" % (len(x), str(x)[1:-1])
        if x != _vl[i] or type(x) != type(_vl[i]):
            _vl[i] = x
            print("@VR:%d:%s" % (i, str(x)[:40]))
        i += 1
_w0 = wait
def wait(ms):
    _v()
    while ms > 100:
        _w0(100)
        ms -= 100
        _v()
    _w0(ms)${tasks ? '\nrm_tasks.IDLE = _v' : ''}`;

/**
 * 시작 블록 아래와 함수 정의만 파이썬으로 만듭니다.
 * opts.trace = true 이면 실행 중인 블록 표시용 코드를 넣고 traceIds(번호 → 블록 id)를 함께 돌려줍니다.
 */
export function generatePython(workspace, opts = {}) {
  const trace = !!opts.trace;
  const traceIds = [];
  G.STATEMENT_PREFIX = trace ? '_t(%1)\n' : null;
  try {
    return generate_(workspace, trace, traceIds);
  } finally {
    G.STATEMENT_PREFIX = null;
  }
}
function generate_(workspace, trace, traceIds) {
  G.init(workspace);
  G.rmImports_ = new Map();
  G.rmPlainImports_ = new Set();
  G.rmSetup_ = new Map();
  G.rmColors_ = {};
  G.rmColorUse_ = {}; // 센서 변수 → 프로그램이 쓰는 값 { color, reflection, ambient } (EV3 모니터용)
  G.rmEspIo_ = new Set(workspace.getAllBlocks(false).filter((b) => ESP_IO_BLOCKS.includes(b.type) && b.isEnabled()).map((b) => b.getFieldValue('PORT')));
  hubObj();
  // 「시작」 블록이 둘 이상이면 줄기를 동시에 실행 (js/tasks.js) — 하나면 null 이고 코드는 예전 그대로
  const tasks = beginTasks(G, workspace, { trace });
  // 변수 모니터(▶ 실행 때만): 쓰이는 변수의 (보이는 이름, 파이썬 이름) — 이름표가 지워지기 전에
  const watch = [];
  if (trace) {
    try {
      for (const v of Blockly.Variables.allUsedVarModels(workspace)) watch.push({ name: v.getName ? v.getName() : v.name, py: G.getVariableName(v.getId ? v.getId() : v.id) });
    } catch (e) { /* 변수 모니터 없이 실행 */ }
  }

  let main = '';
  let hasStart = false;
  for (const block of workspace.getTopBlocks(true)) {
    if (!block.isEnabled()) continue;
    if (block.type === 'rm_start') {
      hasStart = true;
      const code = G.blockToCode(block);
      main += tasks ? tasks.stack(code) : code;
    } else if (block.type.startsWith('procedures_def')) {
      G.blockToCode(block);
    }
  }

  // import 정리
  const lines = [];
  const order = ['pybricks.hubs', 'pybricks.pupdevices', 'pybricks.ev3devices', 'pybricks.parameters', 'pybricks.robotics', 'pybricks.tools'];
  const mods = [...G.rmImports_.keys()].sort((a, b) => {
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  for (const m of mods) lines.push(`from ${m} import ${[...G.rmImports_.get(m)].sort().join(', ')}`);
  for (const m of G.rmPlainImports_) lines.push(`import ${m}`);

  const header = t('gen.header');
  const setupCode = [...G.rmSetup_.values()].join('\n');

  // Blockly 기본 정의(변수 초기화, 함수)를 꺼내 순서를 정합니다.
  const defs = [];
  let varInit = '';
  for (const [k, v] of Object.entries(G.definitions_)) {
    if (k === 'variables') varInit = v;
    // Pybricks 의 모듈 이름은 umath · urandom (문서 기준) — 코드는 math.·random. 그대로 쓰도록 별명으로
    else if (/^(from\s+\S+\s+)?import\s/.test(v)) lines.push(v === 'import math' ? 'import umath as math' : v === 'import random' ? 'import urandom as random' : v);
    else defs.push(tasks ? tasks.def(k, v) : v);
  }
  G.definitions_ = Object.create(null);
  G.finish('');

  let out = header + '\n\n' + [...new Set(lines)].join('\n') + '\n\n';
  out += t('gen.setup') + '\n' + setupCode + '\n\n';
  if (varInit) out += varInit + '\n\n';
  if (defs.length) out += defs.join('\n\n') + '\n\n';
  if (trace) {
    imp('pybricks.tools', 'StopWatch');
    out = out.replace(/\n\n/, '\nfrom pybricks.tools import StopWatch\n\n');
    let def = tasks ? TRACE_DEF_TASKS(tasks.count) : TRACE_DEF;
    // 장치도 모니터에 (프로그램에 쓰인 것만, 장치 설정 순서대로)
    //   모터 각도 · 컬러센서 색·반사광 · 초음파 거리 · 자이로(EV3 자이로 센서 각도 / SPIKE 허브 방향)
    for (const [k, line] of G.rmSetup_) {
      const p = k.slice(k.indexOf('_') + 1);
      if (/^motor_\w+ = Motor\(/.test(line)) watch.push({ name: t('vm.motor', p), py: `${k}.angle()`, kind: 'num' });
      else if (/^color_\w+ = ColorSensor\(/.test(line)) {
        // EV3 펌웨어 4.0 은 색(COLOR 모드)과 반사광(REFLECT 모드)이 다른 모드라, 모니터가 둘 다 읽으면 매번 모드가 바뀌어
        // 프로그램이 느려지고 불빛이 깜빡임 → EV3 는 프로그램이 쓰는 값만 봄 (둘 다 안 쓰면 반사광)
        const use = G.rmColorUse_[k] || new Set();
        const ev3 = isEv3();
        if (!ev3 || use.has('color')) watch.push({ name: t('vm.color', p), py: `_cname(${k}.color())`, kind: 'color' });
        if (!ev3 || use.has('reflection') || !use.has('color')) watch.push({ name: t('vm.refl', p), py: `${k}.reflection()`, kind: 'num' });
      }
      else if (/^cl_\w+ = ColorLearn\(/.test(line))
        watch.push({ name: t('vm.learn', p), py: `${k}.nearest()`, kind: 'num' }, { name: t('vm.hsv', p), py: `${k}.raw()`, kind: 'num' });
      else if (/^ultra_\w+ = UltrasonicSensor\(/.test(line)) watch.push({ name: t('vm.ultra', p), py: `${k}.distance()`, kind: 'num' });
      else if (/^gyro_\w+ = GyroSensor\(/.test(line)) watch.push({ name: t('vm.gyro', p), py: `${k}.angle()`, kind: 'num' });
    }
    const usesImu = workspace.getAllBlocks(false).some((b) => b.isEnabled() && (/^rm_imu_/.test(b.type) || (b.type === 'rm_drive_setup' && b.getFieldValue('GYRO') === 'TRUE')));
    if (usesImu && hub().imu && G.rmSetup_.has('hub')) watch.push({ name: t('vm.heading'), py: 'int(hub.imu.heading())', kind: 'num' });
    watch.splice(16);
    if (watch.length) {
      def = WATCH_DEF(watch, tasks) + '\n' + def.replace(/^(def _t\(.*\):\n)/m, '$1    _v()\n');
      out = out.replace(/\n\n/, '\nfrom pybricks.tools import wait\n' + (watch.some((w) => w.kind === 'color') ? 'from pybricks.parameters import Color\n' : '') + '\n');
    }
    out += def + '\n\n';
  }
  out += t('gen.start') + '\n' + (tasks ? t('gen.tasks', tasks.count) + '\n' + tasks.main() : main.trim() ? main : 'pass\n');
  if (watch.length) out += '_v(1)\n'; // 끝날 때 마지막 값
  if (trace) {
    // 줄기 모드에서는 _t('id', 줄기번호) — 줄기마다 따로 밝힘
    out = out.replace(/_t\('([^']+)'(?:, (\d+))?\)/g, (m, id, k) => {
      const b = workspace.getBlockById(id);
      if (!b) return '_t(0)';
      let n = traceIds.indexOf(id);
      if (n < 0) n = traceIds.push(id) - 1;
      const slow = TRACE_SLOW.test(b.type);
      if (tasks) return `_t(${n}, ${slow ? 1 : 0}, ${k || 0})`;
      return slow ? `_t(${n}, 1)` : `_t(${n})`;
    });
  }
  return { code: out.replace(/\n{3,}/g, '\n\n'), hasStart, traceIds, tasks: tasks ? tasks.count : 0, watch: watch.map((w) => ({ name: w.name, kind: w.kind || 'var' })) };
}
