# rm_status.py — 로봇 상태 확인 (배터리 · 포트마다 연결된 장치 · 방향)
#
# 웹 에디터의 「상태」 탭에서 「▶ 상태 확인」을 누르면 이 모듈을 쓰는 작은 프로그램이 허브에서 돕니다.
# 0.25초마다 한 줄을 출력하고, 에디터는 이 줄을 터미널에서 숨기고 표로 보여 줍니다.
#
#   @ST:<전압 mV>,<전류 mA>,<방향>,<앞뒤 기울기>,<좌우 기울기>|A=<종류>:<값1>:<값2>|B=...
#   종류: m 모터(각도, 속도) · c 색 센서(반사광, 색 번호: 0 모름 · 1 없음 2 검정 3 흰색 4 빨강 5 노랑 6 초록 7 파랑 8 갈색) · u 거리 센서(mm) · f 힘 센서(힘 0.1N, 눌림)
#         e LMS-ESP32(워드블럭 ESP32 파일 · 센서 상태 비트) — 이때는 "@ES:..." 줄로 I2C 센서 값도 보냄
#         g 자이로(EV3, 각도) · t 터치(EV3, 눌림) · i 적외선(EV3, 거리 %) · d 그 밖의 장치(장치 번호) · - 없음
#         EV3 센서 포트에 EV3 케이블로 연결한 LMS-ESP32 · 허스키렌즈 브리지도 e · d 로 보임
#
# 빈 포트는 2초마다 하나씩 다시 살펴서, 실행 중에 꽂은 장치도 나타납니다.

from pybricks.parameters import Port, Color
from pybricks.tools import wait

# 상태 탭에 보여 줄 색 (블록 기본 색 + 검정 · 갈색 = EV3 가 예전부터 알아보던 7가지 + 없음). 줄의 색 번호 = 이 순서 + 1
_COLORS = (Color.NONE, Color.BLACK, Color.WHITE, Color.RED, Color.YELLOW, Color.GREEN, Color.BLUE, Color.BROWN)


class _EV3Color:
    """EV3 컬러센서: 펌웨어에 따라 색과 반사광을 읽는 방법이 다릅니다.
    · 4.1 이상: 색 · 반사광 모두 RGB 모드 한 가지로 잼 (hsv() 가 있음) → 둘을 같이 읽어도 됨.
    · 4.0: 색은 COLOR 모드, 반사광은 빨간 불 REFLECT 모드 → 번갈아 읽으면 매번 모드를 바꿔 느리고 불빛이 깜빡임.
      그래서 1초씩 한 가지만 읽고, 다른 값은 마지막 값을 보여 줍니다."""

    def __init__(self, s):
        self.s = s
        self.one = hasattr(s, "hsv")
        self.r = 0
        self.c = 0
        self.n = 0

    def read(self):
        if self.one:
            return int(self.s.reflection()), _color_id(self.s)
        if (self.n // 4) % 2 == 0:
            self.r = int(self.s.reflection())
        else:
            self.c = _color_id(self.s)
        self.n += 1
        return self.r, self.c


def _color_setup(s):
    try:
        s.detectable_colors(_COLORS)
    except Exception:
        pass
    return s


def _color_id(s):
    c = s.color()
    for i in range(len(_COLORS)):
        if c == _COLORS[i]:
            return i + 1
    return 0


def _pup_probe(port):
    from pybricks.pupdevices import Motor
    try:
        return ["m", Motor(port)]
    except Exception:
        pass
    return _bridge_probe(port, True)


def _bridge_probe(port, pup):
    """PUPDevice 로 장치 번호를 읽어 LMS-ESP32 · 허스키렌즈 브리지 · 그 밖의 LPF2 장치를 알아봄.
    pup=False(EV3): pybricks.pupdevices 가 없어 장치 번호만 보여 줌 (ESP32 는 그대로 「e」)."""
    try:
        from pybricks.iodevices import PUPDevice
        d = PUPDevice(port)
        i = d.info()["id"]
    except Exception:
        return ["-", None]
    if i == 62:
        # LMS-ESP32 (PUPRemote) 도 거리 센서 번호로 보입니다. 워드블럭 ESP32 파일이면 I2C 센서까지 켭니다.
        try:
            m = d.info()["modes"]
            if len(m) > 6 and m[0][0].rstrip() == "pmode" and m[6][0].rstrip() == "sinit":
                from rm_esp32 import ESP32, S_OLED, S_VOICE, S_COLOR, S_TOF, S_IMU, S_LUX, S_ENV
                e = ESP32(port, io=True)
                for k in (S_TOF, S_COLOR, S_VOICE, S_OLED):
                    e.sensor_setup(k, wait_ready=False)
                if e._sens2:
                    # I2C 로 찾을 수 있는 추가 센서 (초음파·DHT 는 핀을 알아야 해서 프로그램에서 켭니다)
                    for k in (S_IMU, S_LUX, S_ENV):
                        e.sensor_setup(k, wait_ready=False)
                return ["e", e]
        except Exception as ex:
            print("ESP32?", ex)
    if pup:
        from pybricks.pupdevices import UltrasonicSensor, ForceSensor
        try:
            if i == 62:
                return ["u", UltrasonicSensor(port)]
            if i == 63:
                return ["f", ForceSensor(port)]
        except Exception:
            pass
    if i == 61:
        # 색 센서 — 진짜 색 센서(mode 5 = "RGB I")면 색·반사광을 함께 읽음 (둘 다 같은 모드라 깜빡이지 않음).
        # 허스키렌즈·LMS-ESP32 브리지도 이 번호로 보일 수 있어, 아니거나 읽기에 실패하면 PUPDevice 로 반사값만
        if pup:
            try:
                if d.info()["modes"][5][0].rstrip() == "RGB I":
                    from pybricks.pupdevices import ColorSensor
                    s = _color_setup(ColorSensor(port))
                    _color_id(s)
                    s.reflection()
                    return ["c", s]
            except Exception:
                pass
        return ["c", d]
    return ["d", i]


def _ev3_probe(port, motor_port):
    # 허브의 MicroPython 은 「from pybricks import ev3devices」(패키지에서 모듈 꺼내기)를 못 함 → 이름을 직접 가져옴
    from pybricks.ev3devices import Motor, ColorSensor, UltrasonicSensor, GyroSensor, InfraredSensor, TouchSensor
    if motor_port:
        try:
            return ["m", Motor(port)]
        except Exception:
            return ["-", None]
    for kind, cls in (("c", ColorSensor), ("u", UltrasonicSensor), ("g", GyroSensor),
                      ("i", InfraredSensor), ("t", TouchSensor)):
        try:
            s = cls(port)
            return [kind, _EV3Color(_color_setup(s)) if kind == "c" else s]
        except Exception:
            pass
    # EV3 센서가 아니면: EV3 케이블로 연결한 LMS-ESP32 · 허스키렌즈 브리지 (EV3 UART 센서처럼 보임)
    return _bridge_probe(port, False)


def _read(kind, dev):
    if kind == "m":
        return dev.angle(), dev.speed()
    if kind == "c":
        if isinstance(dev, _EV3Color):
            return dev.read()
        if hasattr(dev, "reflection"):
            return int(dev.reflection()), _color_id(dev)   # SPIKE 색 센서: 반사광 + 색 (같은 RGB I 모드)
        return dev.read(1)[0], 0                # PUPDevice (브리지일 수 있음): mode 1 = 반사값만
    if kind == "u":
        return dev.distance(), 0
    if kind == "f":
        return int(dev.force() * 10), 1 if dev.pressed() else 0
    if kind == "g":
        return dev.angle(), dev.speed()
    if kind == "t":
        return 1 if dev.pressed() else 0, 0
    if kind == "i":
        return dev.distance(), 0
    if kind == "d":
        return dev, 0
    if kind == "e":
        v = dev._sget(True)
        if dev._sens2:
            dev._sget2(True)
        dev.monitor(True)
        return v[4], v[6]
    return 0, 0


def run(hub, ev3=False):
    names = ["A", "B", "C", "D", "S1", "S2", "S3", "S4"] if ev3 else ["A", "B", "C", "D", "E", "F"]
    ports = []
    for n in names:
        p = getattr(Port, n, None)
        if p is not None:
            ports.append([n, p, "-", None])

    def probe(item):
        n, p = item[0], item[1]
        k, d = _ev3_probe(p, len(n) == 1) if ev3 else _pup_probe(p)
        item[2], item[3] = k, d

    print("RoboMakers status:", ", ".join(x[0] for x in ports))
    for item in ports:
        print("@ST:SCAN," + item[0])
        probe(item)

    tick = 0
    nxt = 0
    while True:
        try:
            v, c = hub.battery.voltage(), hub.battery.current()
        except Exception:
            v = c = 0
        try:
            h = int(hub.imu.heading())
            pitch, roll = hub.imu.tilt()
        except Exception:
            h = pitch = roll = 0
        parts = ["@ST:%d,%d,%d,%d,%d" % (v, c, h, pitch, roll)]
        for item in ports:
            k = item[2]
            if k != "-":
                try:
                    a, b = _read(k, item[3])
                except Exception:
                    item[2], item[3] = "-", None    # 빠짐
                    k, a, b = "-", 0, 0
            else:
                a = b = 0
            parts.append("%s=%s:%d:%d" % (item[0], k, a, b))
        print("|".join(parts))
        tick += 1
        if tick % 8 == 0:
            # 빈 포트를 하나씩 다시 살펴보기 (2초마다)
            empty = [x for x in ports if x[2] == "-"]
            if empty:
                probe(empty[nxt % len(empty)])
                nxt += 1
        wait(250)
