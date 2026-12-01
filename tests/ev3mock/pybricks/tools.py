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
def read_input_byte(last=False, chr=False): return None
def hub_menu(*a): raise NotImplementedError("hub_menu disabled on EV3")
