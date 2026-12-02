#!/usr/bin/env python3
"""주행 설정의 모터 방향(정방향·역방향) 글 — 7개 언어.   python3 tools/drivedir_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:b\.rm_drive_setup(?:\.tip)?|o\.mdir\.\w+)"
TEXT = {
 'ko': {'b.rm_drive_setup': '주행 설정 왼쪽 %1 %2 오른쪽 %3 %4 바퀴 %5 mm 간격 %6 mm 자이로 %7',
        'b.rm_drive_setup.tip': '로봇이 뒤로 가거나 제자리에서 돌면 왼쪽·오른쪽 모터 방향을 바꿔 보세요. 기본값: SPIKE 는 왼쪽 역방향·오른쪽 정방향, EV3 기본 로봇은 둘 다 정방향. SPIKE 기본 바퀴 지름 56mm. 자이로는 Prime/Essential 에서만 사용할 수 있습니다.',
        'o.mdir.CLOCKWISE': '정방향', 'o.mdir.COUNTERCLOCKWISE': '역방향'},
 'en': {'b.rm_drive_setup': 'drive setup left %1 %2 right %3 %4 wheel %5 mm track %6 mm gyro %7',
        'b.rm_drive_setup.tip': 'If the robot drives backward or spins in place, switch the left/right motor direction. Defaults: SPIKE left reverse, right forward; the standard EV3 robot uses forward for both. SPIKE standard wheel diameter is 56 mm. Gyro works only on Prime/Essential.',
        'o.mdir.CLOCKWISE': 'forward', 'o.mdir.COUNTERCLOCKWISE': 'reverse'},
 'ja': {'b.rm_drive_setup': '走行設定 左 %1 %2 右 %3 %4 車輪 %5 mm 車輪間隔 %6 mm ジャイロ %7',
        'b.rm_drive_setup.tip': 'ロボットが後ろに進んだりその場で回ったりするときは、左右のモーターの向きを変えてください。初期値: SPIKE は左が逆方向・右が正方向、EV3 の標準ロボットは両方とも正方向。SPIKE 標準の車輪直径は 56 mm。ジャイロは Prime/Essential のみ使えます。',
        'o.mdir.CLOCKWISE': '正方向', 'o.mdir.COUNTERCLOCKWISE': '逆方向'},
 'zh-CN': {'b.rm_drive_setup': '行驶设置 左 %1 %2 右 %3 %4 轮径 %5 mm 轮距 %6 mm 陀螺仪 %7',
        'b.rm_drive_setup.tip': '机器人后退或原地打转时，请调换左右电机的方向。默认：SPIKE 左反向、右正向；EV3 标准机器人两侧都是正向。SPIKE 标准轮径 56 mm。陀螺仪仅 Prime/Essential 可用。',
        'o.mdir.CLOCKWISE': '正向', 'o.mdir.COUNTERCLOCKWISE': '反向'},
 'zh-TW': {'b.rm_drive_setup': '行駛設定 左 %1 %2 右 %3 %4 輪徑 %5 mm 輪距 %6 mm 陀螺儀 %7',
        'b.rm_drive_setup.tip': '機器人後退或原地打轉時，請調換左右馬達的方向。預設：SPIKE 左反向、右正向；EV3 標準機器人兩側都是正向。SPIKE 標準輪徑 56 mm。陀螺儀僅 Prime/Essential 可用。',
        'o.mdir.CLOCKWISE': '正向', 'o.mdir.COUNTERCLOCKWISE': '反向'},
 'es': {'b.rm_drive_setup': 'conducción izq. %1 %2 der. %3 %4 rueda %5 mm separación %6 mm giroscopio %7',
        'b.rm_drive_setup.tip': 'Si el robot va hacia atrás o gira sobre sí mismo, cambia el sentido del motor izquierdo o derecho. Por defecto: SPIKE izquierdo inverso y derecho normal; el robot EV3 estándar usa normal en los dos. La rueda estándar de SPIKE mide 56 mm. El giroscopio solo funciona en Prime/Essential.',
        'o.mdir.CLOCKWISE': 'normal', 'o.mdir.COUNTERCLOCKWISE': 'inverso'},
 'th': {'b.rm_drive_setup': 'ตั้งค่าขับเคลื่อน ซ้าย %1 %2 ขวา %3 %4 ล้อ %5 มม. ระยะล้อ %6 มม. ไจโร %7',
        'b.rm_drive_setup.tip': 'ถ้าหุ่นยนต์ถอยหลังหรือหมุนอยู่กับที่ ให้สลับทิศมอเตอร์ซ้าย/ขวา ค่าเริ่มต้น: SPIKE ซ้ายทิศกลับ ขวาทิศปกติ หุ่นยนต์ EV3 มาตรฐานใช้ทิศปกติทั้งสองข้าง ล้อมาตรฐาน SPIKE ขนาด 56 มม. ไจโรใช้ได้เฉพาะ Prime/Essential',
        'o.mdir.CLOCKWISE': 'ทิศปกติ', 'o.mdir.COUNTERCLOCKWISE': 'ทิศกลับ'},
}

def main():
    keys = list(TEXT['ko'])
    for lang, d in TEXT.items():
        assert list(d) == keys, lang
        p = os.path.join(ROOT, 'js', 'lang', lang + '.js')
        s = open(p, encoding='utf-8').read()
        s = re.sub(r"\n  ['\"]" + KEYS_RE + r"['\"]: .*", '', s)
        # 한 줄에 여러 키가 있는 경우(예: 'a': '..', 'b.rm_drive_setup': '..',) 도 빼기
        s = re.sub(r"\s*['\"]" + KEYS_RE + r"['\"]:\s*('(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"),", '', s)
        m = re.search(r"\n};\s*$", s)
        s = s[:m.start()] + ''.join(f'\n  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},' for k, v in d.items()) + s[m.start():]
        open(p, 'w', encoding='utf-8').write(s)
    print(f'{len(TEXT)}개 언어 × {len(keys)}개 키')

if __name__ == '__main__':
    main()
