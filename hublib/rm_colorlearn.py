# 로보메이커스 워드블럭 — 컬러센서 색 학습
#
#   cl_A = ColorLearn(color_A)
#   cl_A.learn(1)        # 지금 센서 앞의 색을 「학습 색 1」로 기억 (1~6)
#   cl_A.nearest()       # 가장 가까운 학습 색 번호, 학습 색이 아니면 0
#   cl_A.is_(1)          # 지금 색이 학습 색 1 인가
#
# hsv() 를 기억했다가 색 원뿔(색상 = 각도, 채도×밝기 = 반지름, 밝기 = 높이)에서 가장 가까운 색을 고릅니다.
# SPIKE 와 EV3(펌웨어 4.1 이상)는 hsv() 를 씁니다. EV3 펌웨어 4.0 에는 hsv() 가 없어 rgb()(0~100)로 계산합니다.
# 어느 학습 색과도 멀면(FAR) 0. 센서의 detectable_colors 는 건드리지 않아 「색이 ~인가?」 블록과 함께 써도 됩니다.
# 학습한 색은 프로그램을 다시 시작하면 사라집니다. 기억할 때 값이 터미널에 찍힙니다.

import umath

N = 6
FAR = 15       # 이보다 멀면(색 원뿔 거리, 0~100 단위) 학습 색이 아님


def _hsv(sensor):
    """(색상 0~359, 채도 0~100, 밝기 0~100)"""
    if hasattr(sensor, "hsv"):
        c = sensor.hsv()
        return c.h, c.s, c.v
    r, g, b = sensor.rgb()                 # EV3 펌웨어 4.0: 0~100
    mx, mn = max(r, g, b), min(r, g, b)
    d = mx - mn
    if d == 0:
        h = 0
    elif mx == r:
        h = (60 * (g - b) / d) % 360
    elif mx == g:
        h = 60 * (b - r) / d + 120
    else:
        h = 60 * (r - g) / d + 240
    return int(h), (100 * d // mx) if mx else 0, mx


def _cone(c):
    h, s, v = c
    r = s * v / 100
    a = h * umath.pi / 180
    return (r * umath.cos(a), r * umath.sin(a), v)


class ColorLearn:
    def __init__(self, sensor, ev3=False):  # ev3: 예전 코드와 맞추려고 남겨 둔 인자 (쓰지 않음)
        self.s = sensor
        self.c = [None] * (N + 1)

    def learn(self, n):
        n = int(n)
        if n < 1 or n > N:
            return
        v = _hsv(self.s)
        self.c[n] = _cone(v)
        print("learn %d: h=%d s=%d v=%d" % (n, v[0], v[1], v[2]))

    def nearest(self):
        v = _cone(_hsv(self.s))
        best, bd = 0, FAR * FAR
        for i in range(1, N + 1):
            x = self.c[i]
            if x is None:
                continue
            d = (v[0] - x[0]) ** 2 + (v[1] - x[1]) ** 2 + (v[2] - x[2]) ** 2
            if d < bd:
                best, bd = i, d
        return best

    def is_(self, n):
        return self.nearest() == int(n)

    def raw(self):
        """모니터용: 「h s v」"""
        return "%d %d %d" % _hsv(self.s)
