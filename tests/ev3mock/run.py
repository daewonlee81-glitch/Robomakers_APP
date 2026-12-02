# 엄격한 가짜 EV3 (Pybricks v4.2 EV3 빌드 설정과 C 소스에서 뽑은 API만 허용)
#   python3 tests/ev3mock/run.py main.py
# 없는 메서드·인자, 모터 포트에 센서(또는 반대), pupdevices·use_gyro·imu 사용,
# detectable_colors 목록에 없는 색과 color() 비교(그 색은 절대 나오지 않음)를 오류로 알려 줍니다.
import sys, os, runpy, io
here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, "..", "..", "hublib")]
import pybricks.ev3devices  # noqa
sys.modules["pybricks.pupdevices"] = None   # EV3 빌드에는 없음 → ImportError
import pybricks.iodevices  # noqa  (PUPDevice: 허스키렌즈 · ESP32 브리지)
import math, random, select
import struct, types
sys.modules["ustruct"] = struct
sys.modules.setdefault("micropython", types.SimpleNamespace(const=lambda x: x))
# 실제 EV3 (Pybricks 4): poll.register(stdin) → OverflowError: small int overflow
class _EV3Poll:
    def register(self, *a): raise OverflowError("small int overflow")
    def poll(self, *a): return []
_sel = types.SimpleNamespace(poll=_EV3Poll)
sys.modules["select"] = _sel
sys.modules["umath"] = math; sys.modules["urandom"] = random; sys.modules["usys"] = sys; sys.modules["uselect"] = _sel
class RawStdin:
    def fileno(self): return 0
    def read(self, n=1): return os.read(0, n).decode()
    buffer = None
sys.stdin = RawStdin()
import pybricks
from pybricks.tools import StopProgram
# 허브 MicroPython 처럼: 「from pybricks import ev3devices」(패키지에서 하위 모듈 꺼내기)는 ImportError
import builtins
_imp = builtins.__import__
def _mp_import(name, globals=None, locals=None, fromlist=(), level=0):
    if name == "pybricks" and fromlist:
        for f in fromlist:
            if f in ("hubs", "ev3devices", "pupdevices", "parameters", "robotics", "tools", "iodevices", "media", "geometry"):
                raise ImportError("can't import name " + f)
    return _imp(name, globals, locals, fromlist, level)
builtins.__import__ = _mp_import
code = "ok"
try:
    runpy.run_path(sys.argv[1], run_name="__main__")
except StopProgram: code = "ok(loop)"
except SystemExit: code = "ok(exit)"
except BaseException as e:
    import traceback; tb = traceback.extract_tb(e.__traceback__)[-1]; code = "FAIL %s: %s  @%s:%d %s" % (type(e).__name__, e, os.path.basename(tb.filename), tb.lineno, tb.line)
print("RESULT", code)
