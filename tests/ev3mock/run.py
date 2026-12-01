# 엄격한 가짜 EV3 (Pybricks v4.2 EV3 빌드 설정과 C 소스에서 뽑은 API만 허용)
#   python3 tests/ev3mock/run.py main.py
# 없는 메서드·인자, 모터 포트에 센서(또는 반대), pupdevices·use_gyro·imu 사용,
# detectable_colors 목록에 없는 색과 color() 비교(그 색은 절대 나오지 않음)를 오류로 알려 줍니다.
import sys, os, runpy, io
here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, "..", "..", "hublib")]
import pybricks.ev3devices  # noqa
sys.modules["pybricks.pupdevices"] = None   # EV3 빌드에는 없음 → ImportError
sys.modules["pybricks.iodevices"] = None    # 시험에서 쓰지 않음
import math, random, select
sys.modules["umath"] = math; sys.modules["urandom"] = random; sys.modules["usys"] = sys; sys.modules["uselect"] = select
class RawStdin:
    def fileno(self): return 0
    def read(self, n=1): return os.read(0, n).decode()
    buffer = None
sys.stdin = RawStdin()
import pybricks
from pybricks.tools import StopProgram
code = "ok"
try:
    runpy.run_path(sys.argv[1], run_name="__main__")
except StopProgram: code = "ok(loop)"
except SystemExit: code = "ok(exit)"
except BaseException as e:
    import traceback; tb = traceback.extract_tb(e.__traceback__)[-1]; code = "FAIL %s: %s  @%s:%d %s" % (type(e).__name__, e, os.path.basename(tb.filename), tb.lineno, tb.line)
print("RESULT", code)
