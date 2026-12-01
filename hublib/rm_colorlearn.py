# 로보메이커스 워드블럭 — 컬러센서 색 학습
#
#   cl_A = ColorLearn(color_A)
#   cl_A.learn(1)        # 지금 센서 앞의 색을 「학습 색 1」로 기억 (1~6)
#   cl_A.nearest()       # 가장 가까운 학습 색 번호, 학습 색이 아니면 0
#   cl_A.is_(1)          # 지금 색이 학습 색 1 인가
#
# hsv() 를 기억했다가 색 원뿔(색상 = 각도, 채도×밝기 = 반지름, 밝기 = 높이)에서 가장 가까운 색을 고릅니다.
# SPIKE 와 EV3 모두 같습니다 (Pybricks v4 부터 EV3 컬러센서에도 hsv() 가 있음).
# 어느 학습 색과도 멀면(FAR) 0. 센서의 detectable_colors 는 건드리지 않아 「색이 ~인가?」 블록과 함께 써도 됩니다.
# 학습한 색은 프로그램을 다시 시작하면 사라집니다. 기억할 때 값이 터미널에 찍힙니다.

import umath

N = 6
FAR = 15       # 이보다 멀면(색 원뿔 거리, 0~100 단위) 학습 색이 아님


def _cone(c):
    r = c.s * c.v / 100
    a = c.h * umath.pi / 180
    return (r * umath.cos(a), r * umath.sin(a), c.v)


class ColorLearn:
    def __init__(self, sensor, ev3=False):  # ev3: 예전 코드와 맞추려고 남겨 둔 인자 (쓰지 않음)
        self.s = sensor
        self.c = [None] * (N + 1)

    def learn(self, n):
        n = int(n)
        if n < 1 or n > N:
            return
        v = self.s.hsv()
        self.c[n] = _cone(v)
        print("learn %d: h=%d s=%d v=%d" % (n, v.h, v.s, v.v))

    def nearest(self):
        v = _cone(self.s.hsv())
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
        v = self.s.hsv()
        return "%d %d %d" % (v.h, v.s, v.v)
