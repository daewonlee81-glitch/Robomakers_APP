# Pybricks v4.2 EV3 빌드 기준
class _E:
    def __init__(s, cls, name): s.cls, s.name = cls, name
    def __repr__(s): return s.cls + "." + s.name
def _mk(cls, names):
    t = type(cls, (), {"__slots__": ()})
    for n in names.split(): setattr(t, n, _E(cls, n))
    return t
Port = _mk("Port", "A B C D S1 S2 S3 S4")
Direction = _mk("Direction", "CLOCKWISE COUNTERCLOCKWISE")
Stop = _mk("Stop", "COAST COAST_SMART BRAKE HOLD NONE")
Button = _mk("Button", "LEFT RIGHT CENTER UP DOWN LEFT_UP")
Side = _mk("Side", "TOP BOTTOM LEFT RIGHT FRONT BACK")
Axis = _mk("Axis", "X Y Z")
class Color:
    __slots__ = ("h", "s", "v", "name")
    def __init__(self, h, s=100, v=100, name=None): self.h, self.s, self.v, self.name = h, s, v, name
    def __eq__(self, o): return isinstance(o, Color) and (self.h, self.s, self.v) == (o.h, o.s, o.v)
    def __hash__(self): return hash((self.h, self.s, self.v))
    def __repr__(self): return "Color." + (self.name or "(%d,%d,%d)" % (self.h, self.s, self.v))
for _n, _hsv in dict(RED=(0, 100, 100), BROWN=(30, 100, 50), ORANGE=(30, 100, 100), YELLOW=(60, 100, 100), GREEN=(120, 100, 100),
                     CYAN=(180, 100, 100), BLUE=(240, 100, 100), VIOLET=(270, 100, 100), MAGENTA=(300, 100, 100),
                     NONE=(0, 0, 0), BLACK=(0, 0, 10), GRAY=(0, 0, 50), WHITE=(0, 0, 100)).items():
    setattr(Color, _n, Color(*_hsv, name=_n))
Icon = _mk("Icon", "UP DOWN LEFT RIGHT HEART HAPPY SAD")
def _chk(v, cls):
    if not (isinstance(v, _E) and v.cls == cls): raise TypeError("expected %s, got %r" % (cls, v))
def _num(*a):
    for x in a:
        if isinstance(x, bool) or not isinstance(x, (int, float)): raise TypeError("number expected, got %r" % (x,))
