import os
from pybricks import log
from pybricks.parameters import Port, Direction, Stop, Color, _chk, _num
MOTOR_PORTS = "A B C D".split(); SENSOR_PORTS = "S1 S2 S3 S4".split()
class _Control:
    __slots__ = ()
    def limits(self, speed=None, acceleration=None, torque=None):
        if speed is None and acceleration is None and torque is None: return (1000, 2000, 400)
        for v in (speed, acceleration, torque):
            if v is not None: _num(v)
        if speed is not None and speed > 1000: raise ValueError("speed limit")
        if acceleration is not None and not (50 <= acceleration <= 20000): raise ValueError("acceleration limit")
        log("limits", speed, acceleration)
    def pid(self, kp=None, ki=None, kd=None, integral_deadzone=None, integral_rate=None): pass
    def target_tolerances(self, speed=None, position=None): pass
    def stall_tolerances(self, speed=None, time=None): pass
    def trajectory(self): pass
    def done(self): return True
    def load(self): return 0
    def stalled(self): return False
class Motor:
    __slots__ = ("p", "control", "a")
    def __init__(self, port, positive_direction=Direction.CLOCKWISE, gears=None, reset_angle=True, profile=None):
        _chk(port, "Port"); _chk(positive_direction, "Direction")
        if port.name not in MOTOR_PORTS: raise ValueError("motor on sensor port %s" % port.name)
        self.p = port.name; self.control = _Control(); self.a = 0
    def dc(self, duty): _num(duty); log(self.p, "dc", duty)
    def stop(self): log(self.p, "stop")
    def brake(self): log(self.p, "brake")
    def hold(self): log(self.p, "hold")
    def settings(self, *a, **k): pass
    def close(self): pass
    def angle(self): return self.a
    def speed(self, window=100): return 0
    def reset_angle(self, angle=None): self.a = 0 if angle is None else angle
    def run(self, speed): _num(speed); log(self.p, "run", speed)
    def run_time(self, speed, time, then=Stop.HOLD, wait=True): _num(speed, time); _chk(then, "Stop"); assert isinstance(wait, bool); log(self.p, "run_time", speed, time)
    def run_until_stalled(self, speed, then=Stop.COAST, duty_limit=None): _num(speed); return 0
    def run_angle(self, speed, rotation_angle, then=Stop.HOLD, wait=True): _num(speed, rotation_angle); _chk(then, "Stop"); assert isinstance(wait, bool); self.a += rotation_angle; log(self.p, "run_angle", speed, rotation_angle)
    def run_target(self, speed, target_angle, then=Stop.HOLD, wait=True): _num(speed, target_angle); _chk(then, "Stop"); assert isinstance(wait, bool); self.a = target_angle
    def track_target(self, target_angle): _num(target_angle)
    def stalled(self): return False
    def done(self): return True
    def load(self): return 0
class _Dev:
    __slots__ = ("p",)
    def __init__(self, port):
        _chk(port, "Port")
        if port.name not in SENSOR_PORTS: raise ValueError("sensor on motor port %s" % port.name)
        self.p = port.name
_DEFAULT = [Color.RED, Color.YELLOW, Color.GREEN, Color.BLUE, Color.WHITE, Color.NONE]
class _Reading:  # color() 결과: 감지 목록에 없는 색과 비교하면 알림
    __slots__ = ("dc",)
    def __init__(self, dc): self.dc = dc
    def __eq__(self, o):
        import sys
        if isinstance(o, Color) and o not in self.dc and sys._getframe(1).f_code.co_name != '_cname': raise AssertionError("EV3 color() can never be %r: detectable_colors = %r" % (o, self.dc))
        return False
    def __ne__(self, o): return not self.__eq__(o)
    def __hash__(self): return 0
    def __repr__(self): return "Color.NONE"
import os as _os
# EV3_FW=4.0 → 펌웨어 4.0 처럼: hsv()·detectable_colors() 없음, 색은 COLOR 모드 · 반사광은 REFLECT 모드 (int)
#   모드가 바뀐 횟수를 MODE_SWITCHES 에 셈. 4.1 이상(기본): 모두 RGB 모드, 반사광은 소수
_FW40 = _os.environ.get("EV3_FW") == "4.0"
MODE_SWITCHES = [0]
class _ColorSensor41:
    __slots__ = ("p", "dc")
    def __init__(self, port): _Dev.__init__(self, port); self.dc = list(_DEFAULT)
    def reflection(self): return 42.5
    def ambient(self): return 5.0
    def color(self): return _Reading(self.dc)
    def hsv(self): return Color(200, 50, 40)
    def rgb(self): return (310, 402, 512)
    def detectable_colors(self, colors=None):
        if colors is None: return tuple(self.dc)
        colors = list(colors)
        if len(colors) > 8: raise ValueError("too many colors")
        for c in colors:
            if not isinstance(c, Color): raise TypeError("Color expected")
        self.dc = colors
class _ColorSensor40:
    __slots__ = ("p", "m")
    def __init__(self, port): _Dev.__init__(self, port); self.m = None
    def _mode(self, m):
        if self.m is not None and self.m != m: MODE_SWITCHES[0] += 1
        self.m = m
    def reflection(self): self._mode("REFLECT"); return 42
    def ambient(self): self._mode("AMBIENT"); return 5
    def color(self): self._mode("COLOR"); return Color.BROWN
    def rgb(self): self._mode("RGB"); return (20, 60, 30)
ColorSensor = _ColorSensor40 if _FW40 else _ColorSensor41
class UltrasonicSensor:
    __slots__ = ("p",)
    def __init__(self, port): _Dev.__init__(self, port)
    def distance(self, silent=False): return 250
    def presence(self): return False
class TouchSensor:
    __slots__ = ("p",)
    def __init__(self, port): _Dev.__init__(self, port)
    def pressed(self): return False
class GyroSensor:
    __slots__ = ("p",)
    def __init__(self, port, direction=Direction.CLOCKWISE): _Dev.__init__(self, port); _chk(direction, "Direction")
    def angle(self): return 0
    def speed(self): return 0
    def reset_angle(self, angle): _num(angle)
    def calibrate(self): pass
class InfraredSensor:
    __slots__ = ("p",)
    def __init__(self, port): _Dev.__init__(self, port)
    def distance(self): return 50
    def beacon(self, channel): return (None, None)
    def buttons(self, channel): return []
    def keypad(self): return []
