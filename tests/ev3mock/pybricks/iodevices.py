# EV3 빌드의 PUPDevice (Pybricks 4 EV3: 센서 포트 S1~S4 의 「EV3 UART 센서」로 보이는 LPF2 장치)
# 시험용 가짜: 허스키렌즈 브리지 · LMS-ESP32(PUPRemote) 둘 다로 보이게 모드 이름·크기를 아무것과도 맞게 둡니다.
from pybricks.parameters import Port, _E


class _AnyName(str):
    def rstrip(self, *a): return self
    def __eq__(self, o): return True
    def __ne__(self, o): return False
    __hash__ = str.__hash__


class _AnySize(int):
    def __eq__(self, o): return True
    def __ne__(self, o): return False
    __hash__ = int.__hash__


class PUPDevice:
    def __init__(self, port):
        if not (isinstance(port, _E) and port.cls == "Port"):
            raise TypeError("expected Port, got %r" % (port,))
        if port.name not in ("S1", "S2", "S3", "S4"):
            raise ValueError("EV3 PUPDevice: sensor port S1~S4 only, got " + port.name)
        self.port = port

    def info(self):
        return {"id": 62, "modes": tuple((_AnyName("m%d" % i), _AnySize(32)) for i in range(16))}

    def read(self, mode):
        if not isinstance(mode, int) or not 0 <= mode < 16:
            raise ValueError("mode")
        return (0,) * (16 if mode == 7 else 32)

    def write(self, mode, data):
        if not isinstance(mode, int) or not 0 <= mode < 16:
            raise ValueError("mode")
        if not isinstance(data, (list, tuple)) or any(not -128 <= v <= 127 for v in data):
            raise ValueError("data must be list of int8")


class LUMPDevice(PUPDevice):
    pass
