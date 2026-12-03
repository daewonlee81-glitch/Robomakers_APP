#!/usr/bin/env python3
"""AI 카메라 「손 모양 학습」 문구 — 7개 언어.   python3 tools/handl_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:cam\.chip\.handl|cam\.handl|tb\.handl|handl\.\w+|o\.handlv\.\w+|b\.rm_ai_handl_\w+(?:\.tip)?|ex\.handl)"
TEXT = {
 'ko': {
  'cam.chip.handl': '🖐 손 모양 학습', 'cam.handl': '학습 손 모양', 'tb.handl': '손 모양 학습',
  'handl.heading': '🖐 손 모양 학습',
  'handl.help': '카메라에 손 모양(예: 손가락 하나 · 둘 · 셋, OK, 가위·바위·보)을 보여 주고 🖐 를 누르고 있으면 그 모양이 모입니다 (모양마다 30개 이상 권장, 손을 조금씩 움직여 주세요). AI 는 사진이 아니라 손 관절 21곳의 위치를 보고, 가장 비슷한 학습 모양 5개로 투표합니다. 손이 화면 어디에 있든, 가깝든 멀든 같은 모양으로 알아봅니다. 손이 가리키는 방향(위 · 옆)은 다른 모양으로 봅니다.',
  'handl.class': '손 모양 {0}', 'handl.samples': '{0}개', 'handl.hold': '🖐 누르고 있기',
  'handl.confirmClear': '학습한 손 모양을 모두 지울까요?',
  'o.handlv.learned_hand': '손 모양 번호 (0 = 손 없음)', 'o.handlv.learned_hand_conf': '확신도 (%)',
  'b.rm_ai_handl_is': '📷 학습한 손 모양이 %1 인가?',
  'b.rm_ai_handl_is.tip': 'AI 카메라 탭에서 「손 모양 학습」을 켜고 모양마다 먼저 모으세요.',
  'b.rm_ai_handl_value': '📷 학습한 손 모양 %1',
  'ex.handl': '손 모양 학습: 모양 1 앞으로 · 2 왼쪽 · 3 오른쪽',
 },
 'en': {
  'cam.chip.handl': '🖐 Teach hand shapes', 'cam.handl': 'Taught hand shape', 'tb.handl': 'Hand shape learning',
  'handl.heading': '🖐 Hand shape learning',
  'handl.help': 'Show a hand shape to the camera (e.g. one, two, three fingers, OK, rock-paper-scissors) and hold 🖐 to collect it (30+ per shape recommended; move your hand a little). The AI looks at 21 hand joints instead of the photo, and the 5 most similar taught shapes vote. It recognizes the same shape wherever the hand is, near or far. The direction the hand points (up or sideways) counts as a different shape.',
  'handl.class': 'Hand shape {0}', 'handl.samples': '{0}', 'handl.hold': '🖐 Hold',
  'handl.confirmClear': 'Delete all taught hand shapes?',
  'o.handlv.learned_hand': 'hand shape number (0 = no hand)', 'o.handlv.learned_hand_conf': 'confidence (%)',
  'b.rm_ai_handl_is': '📷 taught hand shape is %1 ?',
  'b.rm_ai_handl_is.tip': 'Turn on “Teach hand shapes” in the AI camera tab and collect each shape first.',
  'b.rm_ai_handl_value': '📷 taught hand shape %1',
  'ex.handl': 'Hand shape learning: shape 1 forward · 2 left · 3 right',
 },
 'ja': {
  'cam.chip.handl': '🖐 手の形を学習', 'cam.handl': '学習した手の形', 'tb.handl': '手の形の学習',
  'handl.heading': '🖐 手の形の学習',
  'handl.help': 'カメラに手の形 (例: 指 1 本・2 本・3 本、OK、グー・チョキ・パー) を見せて 🖐 を押し続けると、その形が集まります (形ごとに 30 個以上がおすすめ。手を少しずつ動かしてください)。AI は写真ではなく手の関節 21 か所の位置を見て、いちばん似ている学習した形 5 個で投票します。手が画面のどこにあっても、近くても遠くても同じ形として認識します。手が指す向き (上・横) は別の形として扱います。',
  'handl.class': '手の形 {0}', 'handl.samples': '{0} 個', 'handl.hold': '🖐 押し続ける',
  'handl.confirmClear': '学習した手の形をすべて消しますか?',
  'o.handlv.learned_hand': '手の形の番号 (0 = 手なし)', 'o.handlv.learned_hand_conf': '確信度 (%)',
  'b.rm_ai_handl_is': '📷 学習した手の形が %1 ?',
  'b.rm_ai_handl_is.tip': 'AI カメラタブで「手の形を学習」をオンにし、先に形ごとに集めてください。',
  'b.rm_ai_handl_value': '📷 学習した手の形の %1',
  'ex.handl': '手の形の学習: 形 1 前進 · 2 左 · 3 右',
 },
 'zh-CN': {
  'cam.chip.handl': '🖐 手势学习', 'cam.handl': '学习的手势', 'tb.handl': '手势学习',
  'handl.heading': '🖐 手势学习',
  'handl.help': '向摄像头展示手势（如伸一根、两根、三根手指，OK，石头剪刀布）并按住 🖐，就会收集这个手势（每个手势建议 30 个以上，请稍微移动手）。AI 看的不是照片，而是手部 21 个关节的位置，由最相似的 5 个学习手势投票。无论手在画面哪里、远近，同样的手势都能识别。手指的方向（向上·向旁边）会被当作不同的手势。',
  'handl.class': '手势 {0}', 'handl.samples': '{0} 个', 'handl.hold': '🖐 按住',
  'handl.confirmClear': '要删除所有学习的手势吗？',
  'o.handlv.learned_hand': '手势编号 (0 = 没有手)', 'o.handlv.learned_hand_conf': '置信度 (%)',
  'b.rm_ai_handl_is': '📷 学习的手势是 %1 ?',
  'b.rm_ai_handl_is.tip': '请在 AI 摄像头页打开“手势学习”，先收集每个手势。',
  'b.rm_ai_handl_value': '📷 学习手势的 %1',
  'ex.handl': '手势学习：手势 1 前进 · 2 左转 · 3 右转',
 },
 'zh-TW': {
  'cam.chip.handl': '🖐 手勢學習', 'cam.handl': '學習的手勢', 'tb.handl': '手勢學習',
  'handl.heading': '🖐 手勢學習',
  'handl.help': '向攝影機展示手勢（如伸一根、兩根、三根手指，OK，剪刀石頭布）並按住 🖐，就會收集這個手勢（每個手勢建議 30 個以上，請稍微移動手）。AI 看的不是照片，而是手部 21 個關節的位置，由最相似的 5 個學習手勢投票。無論手在畫面哪裡、遠近，同樣的手勢都能辨識。手指的方向（向上·向旁邊）會被當作不同的手勢。',
  'handl.class': '手勢 {0}', 'handl.samples': '{0} 個', 'handl.hold': '🖐 按住',
  'handl.confirmClear': '要刪除所有學習的手勢嗎？',
  'o.handlv.learned_hand': '手勢編號 (0 = 沒有手)', 'o.handlv.learned_hand_conf': '信心度 (%)',
  'b.rm_ai_handl_is': '📷 學習的手勢是 %1 ?',
  'b.rm_ai_handl_is.tip': '請在 AI 攝影機頁開啟「手勢學習」，先收集每個手勢。',
  'b.rm_ai_handl_value': '📷 學習手勢的 %1',
  'ex.handl': '手勢學習：手勢 1 前進 · 2 左轉 · 3 右轉',
 },
 'es': {
  'cam.chip.handl': '🖐 Enseñar formas de mano', 'cam.handl': 'Forma de mano enseñada', 'tb.handl': 'Aprender formas de mano',
  'handl.heading': '🖐 Aprender formas de mano',
  'handl.help': 'Muestra una forma de mano a la cámara (p. ej. uno, dos, tres dedos, OK, piedra-papel-tijera) y mantén 🖐 para recogerla (se recomiendan 30+ por forma; mueve un poco la mano). La IA no mira la foto sino 21 articulaciones de la mano, y votan las 5 formas enseñadas más parecidas. Reconoce la misma forma esté donde esté la mano, cerca o lejos. La dirección a la que apunta la mano (arriba o de lado) cuenta como otra forma.',
  'handl.class': 'Forma de mano {0}', 'handl.samples': '{0}', 'handl.hold': '🖐 Mantener',
  'handl.confirmClear': '¿Borrar todas las formas de mano enseñadas?',
  'o.handlv.learned_hand': 'número de forma (0 = sin mano)', 'o.handlv.learned_hand_conf': 'confianza (%)',
  'b.rm_ai_handl_is': '📷 ¿la forma de mano enseñada es %1 ?',
  'b.rm_ai_handl_is.tip': 'Activa «Enseñar formas de mano» en la pestaña de cámara IA y recoge primero cada forma.',
  'b.rm_ai_handl_value': '📷 forma de mano enseñada %1',
  'ex.handl': 'Formas de mano: forma 1 avanzar · 2 izquierda · 3 derecha',
 },
 'th': {
  'cam.chip.handl': '🖐 สอนท่ามือ', 'cam.handl': 'ท่ามือที่สอน', 'tb.handl': 'เรียนรู้ท่ามือ',
  'handl.heading': '🖐 เรียนรู้ท่ามือ',
  'handl.help': 'ทำท่ามือให้กล้องดู (เช่น ชูหนึ่ง สอง สามนิ้ว, OK, เป่ายิ้งฉุบ) แล้วกด 🖐 ค้างไว้เพื่อเก็บท่านั้น (แนะนำท่าละ 30 ขึ้นไป ขยับมือเล็กน้อย) AI ไม่ได้ดูภาพ แต่ดูตำแหน่งข้อต่อมือ 21 จุด แล้วให้ท่าที่สอนซึ่งคล้ายที่สุด 5 ท่าโหวต ไม่ว่ามือจะอยู่ตรงไหนของภาพ ใกล้หรือไกล ก็จำท่าเดียวกันได้ ทิศที่มือชี้ (ขึ้นหรือด้านข้าง) นับเป็นคนละท่า',
  'handl.class': 'ท่ามือ {0}', 'handl.samples': '{0}', 'handl.hold': '🖐 กดค้าง',
  'handl.confirmClear': 'ลบท่ามือที่สอนทั้งหมดไหม?',
  'o.handlv.learned_hand': 'หมายเลขท่ามือ (0 = ไม่มีมือ)', 'o.handlv.learned_hand_conf': 'ความมั่นใจ (%)',
  'b.rm_ai_handl_is': '📷 ท่ามือที่สอนคือ %1 ?',
  'b.rm_ai_handl_is.tip': 'เปิด «สอนท่ามือ» ในแท็บกล้อง AI แล้วเก็บแต่ละท่าก่อน',
  'b.rm_ai_handl_value': '📷 ท่ามือที่สอน %1',
  'ex.handl': 'เรียนรู้ท่ามือ: ท่า 1 เดินหน้า · 2 ซ้าย · 3 ขวา',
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
