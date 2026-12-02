// hubs.js — 허브별 설정 (포트, 클래스, 연결 방식, 지원 기능)

export const HUBS = {
  prime: {
    label: 'SPIKE Prime',
    cls: 'PrimeHub',
    devices: 'pybricks.pupdevices',
    transport: ['ble', 'usb'],
    motorPorts: ['A', 'B', 'C', 'D', 'E', 'F'],
    sensorPorts: ['A', 'B', 'C', 'D', 'E', 'F'],
    sensors: ['color', 'ultrasonic', 'force'],
    display: 'matrix',
    imu: true,
    speaker: true,
    buttons: [['왼쪽', 'LEFT'], ['오른쪽', 'RIGHT'], ['블루투스', 'BLUETOOTH']],
    xbox: true,
    lpf2: true,
  },
  essential: {
    label: 'SPIKE Essential',
    cls: 'EssentialHub',
    devices: 'pybricks.pupdevices',
    transport: ['ble', 'usb'],
    motorPorts: ['A', 'B'],
    sensorPorts: ['A', 'B'],
    sensors: ['color', 'ultrasonic', 'force'],
    display: null,
    imu: true,
    speaker: false,
    buttons: [],
    xbox: true,
    lpf2: true,
  },
  ev3: {
    label: 'EV3',
    cls: 'EV3Brick',
    devices: 'pybricks.ev3devices',
    // usb = USB 시리얼 (Pybricks 펌웨어 4.1 이상) · btc = 클래식 블루투스 시리얼 (4.1 이상, 페어링 필요)
    // usbold = 예전 Pybricks USB (펌웨어 4.0)
    transport: ['usb', 'btc', 'usbold'],
    motorPorts: ['A', 'B', 'C', 'D'],
    sensorPorts: ['S1', 'S2', 'S3', 'S4'],
    sensors: ['ev3color', 'ev3ultrasonic', 'touch', 'gyro'],
    display: 'screen',
    imu: false,
    speaker: true,
    buttons: [['왼쪽', 'LEFT'], ['오른쪽', 'RIGHT'], ['위', 'UP'], ['아래', 'DOWN']],
    xbox: false,
    // EV3 센서 포트(S1~S4)도 「EV3 UART 센서」로 알아본 장치를 PUPDevice 로 읽음 (Pybricks 4 EV3: PYBRICKS_PY_IODEVICES_PUP_DEVICE)
    //   → 허스키렌즈 브리지 · LMS-ESP32 를 EV3 케이블로 연결 (핀 1 GND · 핀 2 비움 · 핀 5 — ESP32 RX · 핀 6 — ESP32 TX)
    lpf2: true,
  },
};

let current = 'prime';

export function getHubKey() {
  return current;
}
export function setHubKey(k) {
  if (HUBS[k]) current = k;
}
export function hub() {
  return HUBS[current];
}
