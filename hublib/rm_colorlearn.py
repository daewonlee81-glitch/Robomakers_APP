# 로보메이커스 워드블럭 — 컬러센서 색 학습
#
#   cl_A = ColorLearn(color_A, ev3=False)
#   cl_A.learn(1)        # 지금 센서 앞의 색을 「학습 색 1」로 기억 (1~6)
#   cl_A.nearest()       # 가장 가까운 학습 색 번호, 학습 색이 아니면 0
#   cl_A.is_(1)          # 지금 색이 학습 색 1 인가
#
# SPIKE: hsv() 를 기억했다가 색 원뿔(색상 = 각도, 채도×밝기 = 반지름, 밝기 = 높이)에서 가장 가까운 색을 고릅니다.
# EV3:   센서에 hsv() 가 없어 rgb() 를 기억했다가 가장 가까운 색을 고릅니다.
# 어느 학습 색과도 멀면(FAR) 0. 센서의 detectable_colors 는 건드리지 않아 「색이 ~인가?」 블록과 함께 써도 됩니다.
# 학습한 색은 프로그램을 다시 시작하면 사라집니다. 기억할 때 값이 터미널에 찍힙니다.

import umath

N = 6
FAR = 15       # SPIKE: 이보다 멀면(색 원뿔 거리, 0~100 단위) 학습 색이 아님
EV3_FAR = 30   # EV3: 이보다 멀면(RGB 거리) 학습 색이 아님
EV3_DARK = 3   # EV3: 가장 센 빛이 이보다 작으면 아무것도 없음


def _cone(c):
    r = c.s * c.v / 100
    a = c.h * umath.pi / 180
    return (r * umath.cos(a), r * umath.sin(a), c.v)


class ColorLearn:
    def __init__(self, sensor, ev3=False):
        self.s = sensor
        self.ev3 = ev3
        self.c = [None] * (N + 1)

    def learn(self, n):
        n = int(n)
        if n < 1 or n > N:
            return
        if self.ev3:
            v = self.s.rgb()
            self.c[n] = (v[0], v[1], v[2])
            print("learn %d: r=%d g=%d b=%d" % (n, v[0], v[1], v[2]))
            return
        v = self.s.hsv()
        self.c[n] = _cone(v)
        print("learn %d: h=%d s=%d v=%d" % (n, v.h, v.s, v.v))

    def nearest(self):
        if self.ev3:
            v = self.s.rgb()
            if max(v[0], v[1], v[2]) < EV3_DARK:
                return 0
            far = EV3_FAR
        else:
            v = _cone(self.s.hsv())
            far = FAR
        best, bd = 0, far * far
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
        """모니터용: SPIKE 는 「h s v」, EV3 는 「r g b」."""
        if self.ev3:
            v = self.s.rgb()
            return "%d %d %d" % (v[0], v[1], v[2])
        v = self.s.hsv()
        return "%d %d %d" % (v.h, v.s, v.v)
