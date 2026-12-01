from pybricks import log
from pybricks.parameters import Stop, _chk, _num
class DriveBase:  # EV3: PYBRICKS_PY_ROBOTICS_DRIVEBASE_GYRO = 0 → use_gyro 없음
    __slots__ = ("d",)
    def __init__(self, left_motor, right_motor, wheel_diameter, axle_track):
        assert type(left_motor).__name__ == "Motor" and left_motor is not right_motor; _num(wheel_diameter, axle_track); self.d = 0
    def arc(self, radius, angle=None, distance=None, then=Stop.HOLD, wait=True): _num(radius)
    def curve(self, radius, angle, then=Stop.HOLD, wait=True): _num(radius, angle)
    def straight(self, distance, then=Stop.HOLD, wait=True): _num(distance); _chk(then, "Stop"); self.d += distance; log("straight", distance)
    def turn(self, angle, then=Stop.HOLD, wait=True, absolute=False): _num(angle); _chk(then, "Stop"); log("turn", angle)
    def drive(self, speed, turn_rate): _num(speed, turn_rate); log("drive", speed, turn_rate)
    def stop(self): log("db stop")
    def brake(self): pass
    def hold(self): pass
    def distance(self): return self.d
    def angle(self): return 0
    def done(self): return True
    def state(self): return (self.d, 0, 0, 0)
    def reset(self, distance=0, angle=0): self.d = distance
    def settings(self, straight_speed=None, straight_acceleration=None, turn_rate=None, turn_acceleration=None):
        if all(v is None for v in (straight_speed, straight_acceleration, turn_rate, turn_acceleration)): return (300, 1000, 200, 800)
        for v in (straight_speed, straight_acceleration, turn_rate, turn_acceleration):
            if v is not None: _num(v)
    def stalled(self): return False
    def move_by(self, dx, dy, then=Stop.HOLD): pass
