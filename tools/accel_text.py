#!/usr/bin/env python3
"""모터·주행 가속 설정 블록 글 — 7개 언어.   python3 tools/accel_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:b\.rm_(?:motor|drive)_accel(?:\.tip)?|o\.accel\.\d)"

TEXT = {
'ko': {
 'b.rm_motor_accel': '모터 %1 가속 %2',
 'b.rm_motor_accel.tip': '모터는 속도를 천천히 올렸다가 내리므로, 짧게 움직이면(예: 60도) 속도 50과 100이 같은 빠르기로 움직입니다. 「빠르게」로 바꾸면 짧은 동작에서도 속도 차이가 나고, 「부드럽게」는 출발·정지가 천천히 됩니다. 「보통」은 처음 설정으로 돌아갑니다. 이 블록 다음의 모터 동작부터 적용됩니다.',
 'b.rm_drive_accel': '주행 가속 %1',
 'b.rm_drive_accel.tip': '직진·회전의 출발·정지를 얼마나 빨리 할지 정합니다. 「빠르게」는 짧은 거리도 빨리 가지만 바퀴가 미끄러지거나 로봇이 흔들릴 수 있습니다. 「보통」은 처음 설정으로 돌아갑니다.',
 'o.accel.0': '부드럽게', 'o.accel.1': '보통', 'o.accel.2': '빠르게',
},
'en': {
 'b.rm_motor_accel': 'motor %1 acceleration %2',
 'b.rm_motor_accel.tip': 'Motors ramp their speed up and down, so in short moves (e.g. 60°) speed 50 and 100 move equally fast. “fast” makes short moves follow the speed you set; “smooth” starts and stops gently; “normal” restores the original setting. Applies to motor commands after this block.',
 'b.rm_drive_accel': 'driving acceleration %1',
 'b.rm_drive_accel.tip': 'Sets how quickly straight moves and turns start and stop. “fast” covers short distances quickly but wheels may slip or the robot may wobble. “normal” restores the original setting.',
 'o.accel.0': 'smooth', 'o.accel.1': 'normal', 'o.accel.2': 'fast',
},
'ja': {
 'b.rm_motor_accel': 'モーター %1 の加速 %2',
 'b.rm_motor_accel.tip': 'モーターは速度をゆっくり上げ下げするので、短い動き(例:60度)では速度50と100が同じ速さになります。「速く」にすると短い動きでも速度の差が出て、「なめらか」は発進・停止がゆっくりになります。「ふつう」は最初の設定に戻します。このブロックの後のモーター動作から使われます。',
 'b.rm_drive_accel': '走行の加速 %1',
 'b.rm_drive_accel.tip': '直進・回転の発進と停止の速さを決めます。「速く」は短い距離も速く進みますが、タイヤが滑ったりロボットが揺れたりすることがあります。「ふつう」は最初の設定に戻します。',
 'o.accel.0': 'なめらか', 'o.accel.1': 'ふつう', 'o.accel.2': '速く',
},
'zh-CN': {
 'b.rm_motor_accel': '电机 %1 加速 %2',
 'b.rm_motor_accel.tip': '电机会慢慢加速再减速,所以短距离动作(例如 60 度)时速度 50 和 100 一样快。选「快速」后短动作也会体现速度差,「平稳」让启动和停止变慢,「普通」恢复初始设置。从这个积木之后的电机动作开始生效。',
 'b.rm_drive_accel': '行驶加速 %1',
 'b.rm_drive_accel.tip': '设置直行和转弯的启动、停止有多快。「快速」短距离也走得快,但轮子可能打滑或机器人晃动。「普通」恢复初始设置。',
 'o.accel.0': '平稳', 'o.accel.1': '普通', 'o.accel.2': '快速',
},
'zh-TW': {
 'b.rm_motor_accel': '馬達 %1 加速 %2',
 'b.rm_motor_accel.tip': '馬達會慢慢加速再減速,所以短距離動作(例如 60 度)時速度 50 和 100 一樣快。選「快速」後短動作也會呈現速度差,「平穩」讓啟動和停止變慢,「普通」恢復初始設定。從這個積木之後的馬達動作開始生效。',
 'b.rm_drive_accel': '行駛加速 %1',
 'b.rm_drive_accel.tip': '設定直行和轉彎的啟動、停止有多快。「快速」短距離也走得快,但輪子可能打滑或機器人晃動。「普通」恢復初始設定。',
 'o.accel.0': '平穩', 'o.accel.1': '普通', 'o.accel.2': '快速',
},
'es': {
 'b.rm_motor_accel': 'aceleración del motor %1 %2',
 'b.rm_motor_accel.tip': 'Los motores suben y bajan la velocidad poco a poco, así que en movimientos cortos (p. ej. 60°) la velocidad 50 y 100 van igual de rápido. «rápida» hace que los movimientos cortos sigan la velocidad elegida; «suave» arranca y frena despacio; «normal» vuelve al ajuste inicial. Se aplica a los movimientos posteriores.',
 'b.rm_drive_accel': 'aceleración de conducción %1',
 'b.rm_drive_accel.tip': 'Define lo rápido que arrancan y frenan los avances y giros. «rápida» recorre distancias cortas antes, pero las ruedas pueden patinar o el robot tambalearse. «normal» vuelve al ajuste inicial.',
 'o.accel.0': 'suave', 'o.accel.1': 'normal', 'o.accel.2': 'rápida',
},
'th': {
 'b.rm_motor_accel': 'ความเร่งมอเตอร์ %1 %2',
 'b.rm_motor_accel.tip': 'มอเตอร์จะค่อยๆ เร่งและลดความเร็ว จึงทำให้การหมุนสั้นๆ (เช่น 60 องศา) ที่ความเร็ว 50 กับ 100 เร็วเท่ากัน เลือก “เร็ว” เพื่อให้การหมุนสั้นๆ ต่างกันตามความเร็ว “นุ่มนวล” ออกตัวและหยุดช้าลง “ปกติ” กลับไปค่าเริ่มต้น ใช้กับคำสั่งมอเตอร์หลังบล็อกนี้',
 'b.rm_drive_accel': 'ความเร่งการขับเคลื่อน %1',
 'b.rm_drive_accel.tip': 'กำหนดว่าการวิ่งตรงและการเลี้ยวจะออกตัวและหยุดเร็วแค่ไหน “เร็ว” ไปถึงเร็วแม้ระยะสั้น แต่ล้ออาจลื่นหรือหุ่นยนต์อาจโยก “ปกติ” กลับไปค่าเริ่มต้น',
 'o.accel.0': 'นุ่มนวล', 'o.accel.1': 'ปกติ', 'o.accel.2': 'เร็ว',
},
}

def main():
    keys = list(TEXT['ko'])
    for lang, d in TEXT.items():
        assert list(d) == keys, lang
        p = os.path.join(ROOT, 'js', 'lang', lang + '.js')
        s = open(p, encoding='utf-8').read()
        s = re.sub(r"\n  ['\"]" + KEYS_RE + r"['\"]: .*", '', s)
        m = re.search(r"\n};\s*$", s)
        s = s[:m.start()] + ''.join(f'\n  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},' for k, v in d.items()) + s[m.start():]
        open(p, 'w', encoding='utf-8').write(s)
    print(f'{len(TEXT)}개 언어 × {len(keys)}개 키')

if __name__ == '__main__':
    main()
