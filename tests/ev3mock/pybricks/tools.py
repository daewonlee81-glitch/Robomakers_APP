import time
from pybricks.parameters import _num
class StopProgram(Exception): pass
_w = [0]
MAX_WAITS = 300
def wait(time):
    _num(time)
    _w[0] += 1
    if _w[0] > MAX_WAITS: raise StopProgram()
class StopWatch:
    __slots__ = ("t0", "ms")
    def __init__(self): self.ms = 0
    def time(self): self.ms += 7; return self.ms
    def reset(self): self.ms = 0
    def pause(self): pass
    def resume(self): pass
def run_task(task=None): return None
def multitask(*a, race=False): return None
_INPUT = list(__import__("os").environ.get("EV3_STDIN", "").encode())   # 시험용 입력 (rm_link 프레임)
def read_input_byte(last=False, chr=False):
    return _INPUT.pop(0) if _INPUT else None
def hub_menu(*a): raise NotImplementedError("hub_menu disabled on EV3")
