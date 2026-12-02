#!/usr/bin/env python3
"""EV3 에서 LMS-ESP32 · 허스키렌즈 브리지 연결 안내 — 7개 언어.   python3 tools/ev3bridge_text.py
배선은 Pybricks 펌웨어 lib/pbio/src/port_dcm/port_dcm_ev3.c 의 「EV3 UART 센서」 판정
(핀 1 < 100 mV · 핀 2 high · 핀 5 high · 핀 6 은 센서 TX) 을 따릅니다."""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:help\.ev3bridge\.\w+)"
TEXT = {
 'ko': {'help.ev3bridge.title': 'EV3 에서 ESP32 · 허스키렌즈 쓰기',
        'help.ev3bridge.body': '<p>EV3 (Pybricks 4) 센서 포트 <b>S1~S4</b> 는 SPIKE 와 같은 방식(LPF2·LUMP)으로 ESP32 를 읽습니다. 블록·ESP32 파일은 SPIKE 와 같고, 포트만 S1~S4 를 고르면 됩니다.</p><ol><li><b>배선</b> (EV3 케이블 쪽 핀 번호): 핀 1 → <b>GND</b> (EV3 가 「UART 센서」로 알아보는 표시) · 핀 2 → <b>연결하지 않음</b> · 핀 3 → GND · 핀 5 → ESP32 <b>RX</b> · 핀 6 → ESP32 <b>TX</b>.</li><li><b>전원</b>: EV3 핀 4(4.3 V)는 전류가 작아 ESP32 와 허스키렌즈를 함께 켜기에 부족합니다. ESP32 는 USB 나 배터리로 따로 전원을 주고 GND 만 이어 주세요.</li><li>상태 탭 「▶ 상태 확인」에서 그 포트에 📡 ESP32 가 보이면 연결된 것입니다.</li></ol><p>⚠ 이 배선은 Pybricks 펌웨어의 EV3 포트 판정 코드를 보고 정했습니다. 실제 보드에서 아직 확인하지 않았으니, 처음에는 하나씩 확인하며 연결하세요.</p>'},
 'en': {'help.ev3bridge.title': 'Using ESP32 · HuskyLens on EV3',
        'help.ev3bridge.body': '<p>EV3 (Pybricks 4) sensor ports <b>S1–S4</b> read the ESP32 the same way as SPIKE (LPF2/LUMP). Blocks and ESP32 files are the same as on SPIKE; just choose a port S1–S4.</p><ol><li><b>Wiring</b> (pin numbers on the EV3 cable): pin 1 → <b>GND</b> (marks it as a “UART sensor” for the EV3) · pin 2 → <b>not connected</b> · pin 3 → GND · pin 5 → ESP32 <b>RX</b> · pin 6 → ESP32 <b>TX</b>.</li><li><b>Power</b>: EV3 pin 4 (4.3 V) cannot supply enough current for an ESP32 plus HuskyLens. Power the ESP32 separately (USB or battery) and connect only GND.</li><li>If the Status tab “▶ Check status” shows 📡 ESP32 on that port, it is connected.</li></ol><p>⚠ This wiring follows the EV3 port detection code in the Pybricks firmware and has not been tested on a real board yet, so connect it carefully step by step.</p>'},
 'ja': {'help.ev3bridge.title': 'EV3 で ESP32 · HuskyLens を使う',
        'help.ev3bridge.body': '<p>EV3 (Pybricks 4) のセンサーポート <b>S1〜S4</b> は SPIKE と同じ方式 (LPF2・LUMP) で ESP32 を読みます。ブロックと ESP32 ファイルは SPIKE と同じで、ポートを S1〜S4 にするだけです。</p><ol><li><b>配線</b> (EV3 ケーブル側のピン番号): ピン 1 → <b>GND</b> (EV3 が「UART センサー」と判断する印) · ピン 2 → <b>つながない</b> · ピン 3 → GND · ピン 5 → ESP32 の <b>RX</b> · ピン 6 → ESP32 の <b>TX</b>。</li><li><b>電源</b>: EV3 のピン 4 (4.3 V) は電流が小さく、ESP32 と HuskyLens を一緒に動かすには足りません。ESP32 は USB か電池で別に給電し、GND だけつないでください。</li><li>状態タブ「▶ 状態を確認」でそのポートに 📡 ESP32 と出れば接続できています。</li></ol><p>⚠ この配線は Pybricks ファームウェアの EV3 ポート判定コードをもとに決めたもので、実機ではまだ確かめていません。最初は一つずつ確かめながらつないでください。</p>'},
 'zh-CN': {'help.ev3bridge.title': '在 EV3 上使用 ESP32 · HuskyLens',
        'help.ev3bridge.body': '<p>EV3（Pybricks 4）传感器端口 <b>S1~S4</b> 以与 SPIKE 相同的方式（LPF2·LUMP）读取 ESP32。积木和 ESP32 文件与 SPIKE 相同，只需选择端口 S1~S4。</p><ol><li><b>接线</b>（EV3 线缆一侧的针脚编号）：针脚 1 → <b>GND</b>（让 EV3 识别为“UART 传感器”）· 针脚 2 → <b>不连接</b> · 针脚 3 → GND · 针脚 5 → ESP32 <b>RX</b> · 针脚 6 → ESP32 <b>TX</b>。</li><li><b>电源</b>：EV3 针脚 4（4.3 V）电流小，不足以同时带动 ESP32 和 HuskyLens。请用 USB 或电池单独给 ESP32 供电，只连接 GND。</li><li>在状态页点击“▶ 检查状态”，该端口显示 📡 ESP32 即表示已连接。</li></ol><p>⚠ 此接线根据 Pybricks 固件中的 EV3 端口识别代码确定，尚未在实物上验证，请第一次连接时逐一确认。</p>'},
 'zh-TW': {'help.ev3bridge.title': '在 EV3 上使用 ESP32 · HuskyLens',
        'help.ev3bridge.body': '<p>EV3（Pybricks 4）感測器連接埠 <b>S1~S4</b> 以與 SPIKE 相同的方式（LPF2·LUMP）讀取 ESP32。積木和 ESP32 檔案與 SPIKE 相同，只需選擇連接埠 S1~S4。</p><ol><li><b>接線</b>（EV3 線材一側的針腳編號）：針腳 1 → <b>GND</b>（讓 EV3 識別為「UART 感測器」）· 針腳 2 → <b>不連接</b> · 針腳 3 → GND · 針腳 5 → ESP32 <b>RX</b> · 針腳 6 → ESP32 <b>TX</b>。</li><li><b>電源</b>：EV3 針腳 4（4.3 V）電流小，不足以同時帶動 ESP32 和 HuskyLens。請用 USB 或電池另外給 ESP32 供電，只連接 GND。</li><li>在狀態頁點擊「▶ 檢查狀態」，該連接埠顯示 📡 ESP32 即表示已連接。</li></ol><p>⚠ 此接線根據 Pybricks 韌體中的 EV3 連接埠識別程式碼決定，尚未在實物上驗證，請第一次連接時逐一確認。</p>'},
 'es': {'help.ev3bridge.title': 'Usar ESP32 · HuskyLens en EV3',
        'help.ev3bridge.body': '<p>Los puertos de sensor <b>S1–S4</b> del EV3 (Pybricks 4) leen el ESP32 igual que SPIKE (LPF2/LUMP). Los bloques y los archivos del ESP32 son los mismos que en SPIKE; solo elige un puerto S1–S4.</p><ol><li><b>Cableado</b> (números de pin del cable EV3): pin 1 → <b>GND</b> (indica al EV3 que es un «sensor UART») · pin 2 → <b>sin conectar</b> · pin 3 → GND · pin 5 → <b>RX</b> del ESP32 · pin 6 → <b>TX</b> del ESP32.</li><li><b>Alimentación</b>: el pin 4 del EV3 (4,3 V) no da corriente suficiente para un ESP32 y una HuskyLens. Alimenta el ESP32 aparte (USB o batería) y conecta solo GND.</li><li>Si en la pestaña Estado «▶ Comprobar estado» aparece 📡 ESP32 en ese puerto, está conectado.</li></ol><p>⚠ Este cableado sigue el código de detección de puertos EV3 del firmware Pybricks y aún no se ha probado en una placa real; conéctalo con cuidado, paso a paso.</p>'},
 'th': {'help.ev3bridge.title': 'ใช้ ESP32 · HuskyLens กับ EV3',
        'help.ev3bridge.body': '<p>พอร์ตเซนเซอร์ <b>S1–S4</b> ของ EV3 (Pybricks 4) อ่าน ESP32 แบบเดียวกับ SPIKE (LPF2·LUMP) บล็อกและไฟล์ ESP32 เหมือน SPIKE แค่เลือกพอร์ต S1–S4</p><ol><li><b>การต่อสาย</b> (หมายเลขขาฝั่งสาย EV3): ขา 1 → <b>GND</b> (ให้ EV3 รู้ว่าเป็น «เซนเซอร์ UART») · ขา 2 → <b>ไม่ต่อ</b> · ขา 3 → GND · ขา 5 → <b>RX</b> ของ ESP32 · ขา 6 → <b>TX</b> ของ ESP32</li><li><b>ไฟเลี้ยง</b>: ขา 4 ของ EV3 (4.3 V) จ่ายกระแสได้น้อย ไม่พอสำหรับ ESP32 กับ HuskyLens ให้จ่ายไฟ ESP32 แยก (USB หรือแบตเตอรี่) แล้วต่อแค่ GND</li><li>ถ้าในแท็บสถานะ «▶ ตรวจสถานะ» เห็น 📡 ESP32 ที่พอร์ตนั้น แสดงว่าเชื่อมต่อแล้ว</li></ol><p>⚠ การต่อสายนี้กำหนดจากโค้ดตรวจพอร์ต EV3 ในเฟิร์มแวร์ Pybricks และยังไม่ได้ทดสอบกับบอร์ดจริง ให้ค่อย ๆ ตรวจทีละขั้นตอนตอนต่อครั้งแรก</p>'},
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
