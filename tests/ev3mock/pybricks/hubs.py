from pybricks import log
from pybricks.parameters import Color, Button, _num
class _Light:
    __slots__ = ()
    def on(self, color):
        if not isinstance(color, Color): raise TypeError("light.on needs Color")
        log("light", color)
    def off(self): log("light off")
    def blink(self, color, durations): pass
    def animate(self, colors, interval): pass
class _Screen:  # Image
    __slots__ = ()
    def clear(self): log("screen clear")
    def print(self, *args, sep=" ", end="\n"): log("screen", *args)
    def draw_text(self, x, y, text, text_color=None, background_color=None): _num(x, y); log("text", text)
    def draw_pixel(self, x, y, color=None): _num(x, y)
    def draw_line(self, x1, y1, x2, y2, width=1, color=None): _num(x1, y1, x2, y2)
    def draw_box(self, x1, y1, x2, y2, r=0, fill=False, color=None): _num(x1, y1, x2, y2)
    def draw_circle(self, x, y, r, fill=False, color=None): _num(x, y, r)
    def draw_image(self, x, y, source, transparent=None): pass
    def load_image(self, source): pass
    def set_font(self, font): pass
    def empty(self, width=None, height=None): pass
class _Speaker:
    __slots__ = ()
    def beep(self, frequency=500, duration=100): _num(frequency, duration); log("beep", frequency, duration)
    def play_notes(self, notes, tempo=120): list(notes); log("notes")
    def volume(self, volume=None): pass
class _Keypad:
    __slots__ = ()
    def pressed(self): return set()
class _Battery:
    __slots__ = ()
    def voltage(self): return 7800
    def current(self): return 200
    def type(self): return "Alkaline"
    def temperature(self): return 25
class _System:
    __slots__ = ()
    def set_stop_button(self, button): pass
    def name(self): return "EV3"
    def info(self): return {}
    def shutdown(self): pass
    def storage(self, offset, read=None, write=None): pass
    def reset_storage(self): pass
class EV3Brick:
    __slots__ = ("battery", "buttons", "light", "screen", "speaker", "system")
    def __init__(self):
        self.battery = _Battery(); self.buttons = _Keypad(); self.light = _Light(); self.screen = _Screen(); self.speaker = _Speaker(); self.system = _System()
PrimeHub = EV3Brick  # 펌웨어 별명
