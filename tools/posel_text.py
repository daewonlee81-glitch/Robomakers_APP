#!/usr/bin/env python3
"""AI 카메라 「자세 학습」 문구 — 7개 언어.   python3 tools/posel_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:cam\.chip\.posel|cam\.posel|tb\.posel|posel\.\w+|o\.poselv\.\w+|b\.rm_ai_posel_\w+(?:\.tip)?|ex\.posel)"
TEXT = {
 'ko': {
  'cam.chip.posel': '🤸 자세 학습', 'cam.posel': '학습 자세', 'tb.posel': '자세 학습',
  'posel.heading': '🤸 자세 학습',
  'posel.help': '카메라 앞에서 자세를 잡고 🤸 를 누르고 있으면 그 자세가 모입니다 (자세마다 30개 이상 권장, 조금씩 움직여 주세요). AI 는 사진이 아니라 관절 13곳(코·어깨·팔꿈치·손목·엉덩이·무릎·발목)의 위치를 보고, 가장 비슷한 학습 자세 5개로 투표합니다. 화면 어디에 서 있든, 가깝든 멀든 같은 자세로 알아봅니다.',
  'posel.class': '자세 {0}', 'posel.samples': '{0}개', 'posel.hold': '🤸 누르고 있기',
  'posel.confirmClear': '학습한 자세를 모두 지울까요?',
  'o.poselv.learned_pose': '자세 번호 (0 = 사람 없음)', 'o.poselv.learned_pose_conf': '확신도 (%)',
  'b.rm_ai_posel_is': '📷 학습한 자세가 %1 인가?',
  'b.rm_ai_posel_is.tip': 'AI 카메라 탭에서 「자세 학습」을 켜고 자세마다 먼저 모으세요.',
  'b.rm_ai_posel_value': '📷 학습한 자세 %1',
  'ex.posel': '자세 학습: 자세 1 앞으로 · 2 왼쪽 · 3 오른쪽',
 },
 'en': {
  'cam.chip.posel': '🤸 Teach poses', 'cam.posel': 'Taught pose', 'tb.posel': 'Pose learning',
  'posel.heading': '🤸 Pose learning',
  'posel.help': 'Strike a pose in front of the camera and hold 🤸 to collect it (30+ per pose recommended; move a little). The AI looks at 13 joints (nose, shoulders, elbows, wrists, hips, knees, ankles) instead of the photo, and the 5 most similar taught poses vote. It recognizes the same pose wherever you stand, near or far.',
  'posel.class': 'Pose {0}', 'posel.samples': '{0}', 'posel.hold': '🤸 Hold',
  'posel.confirmClear': 'Delete all taught poses?',
  'o.poselv.learned_pose': 'pose number (0 = no person)', 'o.poselv.learned_pose_conf': 'confidence (%)',
  'b.rm_ai_posel_is': '📷 taught pose is %1 ?',
  'b.rm_ai_posel_is.tip': 'Turn on “Teach poses” in the AI camera tab and collect each pose first.',
  'b.rm_ai_posel_value': '📷 taught pose %1',
  'ex.posel': 'Pose learning: pose 1 forward · 2 left · 3 right',
 },
 'ja': {
  'cam.chip.posel': '🤸 ポーズを学習', 'cam.posel': '学習したポーズ', 'tb.posel': 'ポーズの学習',
  'posel.heading': '🤸 ポーズの学習',
  'posel.help': 'カメラの前でポーズをとり 🤸 を押し続けるとそのポーズが集まります (ポーズごとに 30 個以上がおすすめ。少しずつ動いてください)。AI は写真ではなく関節 13 か所 (鼻・肩・ひじ・手首・腰・ひざ・足首) の位置を見て、いちばん似ている学習ポーズ 5 個で投票します。画面のどこに立っても、近くても遠くても同じポーズとして認識します。',
  'posel.class': 'ポーズ {0}', 'posel.samples': '{0} 個', 'posel.hold': '🤸 押し続ける',
  'posel.confirmClear': '学習したポーズをすべて消しますか?',
  'o.poselv.learned_pose': 'ポーズ番号 (0 = 人なし)', 'o.poselv.learned_pose_conf': '確信度 (%)',
  'b.rm_ai_posel_is': '📷 学習したポーズが %1 ?',
  'b.rm_ai_posel_is.tip': 'AI カメラタブで「ポーズを学習」をオンにし、先にポーズごとに集めてください。',
  'b.rm_ai_posel_value': '📷 学習したポーズの %1',
  'ex.posel': 'ポーズの学習: ポーズ 1 前進 · 2 左 · 3 右',
 },
 'zh-CN': {
  'cam.chip.posel': '🤸 姿势学习', 'cam.posel': '学习的姿势', 'tb.posel': '姿势学习',
  'posel.heading': '🤸 姿势学习',
  'posel.help': '在摄像头前摆好姿势并按住 🤸，就会收集这个姿势（每个姿势建议 30 个以上，请稍微动一动）。AI 看的不是照片，而是 13 个关节（鼻子·肩·肘·手腕·髋·膝·脚踝）的位置，由最相似的 5 个学习姿势投票。无论站在画面哪里、远近，同样的姿势都能识别。',
  'posel.class': '姿势 {0}', 'posel.samples': '{0} 个', 'posel.hold': '🤸 按住',
  'posel.confirmClear': '要删除所有学习的姿势吗？',
  'o.poselv.learned_pose': '姿势编号 (0 = 没有人)', 'o.poselv.learned_pose_conf': '置信度 (%)',
  'b.rm_ai_posel_is': '📷 学习的姿势是 %1 ?',
  'b.rm_ai_posel_is.tip': '请在 AI 摄像头页打开“姿势学习”，先收集每个姿势。',
  'b.rm_ai_posel_value': '📷 学习姿势的 %1',
  'ex.posel': '姿势学习：姿势 1 前进 · 2 左转 · 3 右转',
 },
 'zh-TW': {
  'cam.chip.posel': '🤸 姿勢學習', 'cam.posel': '學習的姿勢', 'tb.posel': '姿勢學習',
  'posel.heading': '🤸 姿勢學習',
  'posel.help': '在攝影機前擺好姿勢並按住 🤸，就會收集這個姿勢（每個姿勢建議 30 個以上，請稍微動一動）。AI 看的不是照片，而是 13 個關節（鼻子·肩·肘·手腕·髖·膝·腳踝）的位置，由最相似的 5 個學習姿勢投票。無論站在畫面哪裡、遠近，同樣的姿勢都能辨識。',
  'posel.class': '姿勢 {0}', 'posel.samples': '{0} 個', 'posel.hold': '🤸 按住',
  'posel.confirmClear': '要刪除所有學習的姿勢嗎？',
  'o.poselv.learned_pose': '姿勢編號 (0 = 沒有人)', 'o.poselv.learned_pose_conf': '信心度 (%)',
  'b.rm_ai_posel_is': '📷 學習的姿勢是 %1 ?',
  'b.rm_ai_posel_is.tip': '請在 AI 攝影機頁開啟「姿勢學習」，先收集每個姿勢。',
  'b.rm_ai_posel_value': '📷 學習姿勢的 %1',
  'ex.posel': '姿勢學習：姿勢 1 前進 · 2 左轉 · 3 右轉',
 },
 'es': {
  'cam.chip.posel': '🤸 Enseñar posturas', 'cam.posel': 'Postura enseñada', 'tb.posel': 'Aprender posturas',
  'posel.heading': '🤸 Aprender posturas',
  'posel.help': 'Ponte en una postura frente a la cámara y mantén 🤸 para recogerla (se recomiendan 30+ por postura; muévete un poco). La IA no mira la foto sino 13 articulaciones (nariz, hombros, codos, muñecas, caderas, rodillas, tobillos) y votan las 5 posturas enseñadas más parecidas. Reconoce la misma postura estés donde estés, cerca o lejos.',
  'posel.class': 'Postura {0}', 'posel.samples': '{0}', 'posel.hold': '🤸 Mantener',
  'posel.confirmClear': '¿Borrar todas las posturas enseñadas?',
  'o.poselv.learned_pose': 'número de postura (0 = sin persona)', 'o.poselv.learned_pose_conf': 'confianza (%)',
  'b.rm_ai_posel_is': '📷 ¿la postura enseñada es %1 ?',
  'b.rm_ai_posel_is.tip': 'Activa «Enseñar posturas» en la pestaña de cámara IA y recoge primero cada postura.',
  'b.rm_ai_posel_value': '📷 postura enseñada %1',
  'ex.posel': 'Aprender posturas: postura 1 avanzar · 2 izquierda · 3 derecha',
 },
 'th': {
  'cam.chip.posel': '🤸 สอนท่าทาง', 'cam.posel': 'ท่าที่สอน', 'tb.posel': 'เรียนรู้ท่าทาง',
  'posel.heading': '🤸 เรียนรู้ท่าทาง',
  'posel.help': 'ทำท่าหน้ากล้องแล้วกด 🤸 ค้างไว้เพื่อเก็บท่านั้น (แนะนำท่าละ 30 ขึ้นไป ขยับเล็กน้อย) AI ไม่ได้ดูภาพ แต่ดูตำแหน่งข้อต่อ 13 จุด (จมูก ไหล่ ข้อศอก ข้อมือ สะโพก เข่า ข้อเท้า) แล้วให้ท่าที่สอนซึ่งคล้ายที่สุด 5 ท่าโหวต ไม่ว่าจะยืนตรงไหนของภาพ ใกล้หรือไกล ก็จำท่าเดียวกันได้',
  'posel.class': 'ท่า {0}', 'posel.samples': '{0}', 'posel.hold': '🤸 กดค้าง',
  'posel.confirmClear': 'ลบท่าที่สอนทั้งหมดไหม?',
  'o.poselv.learned_pose': 'หมายเลขท่า (0 = ไม่มีคน)', 'o.poselv.learned_pose_conf': 'ความมั่นใจ (%)',
  'b.rm_ai_posel_is': '📷 ท่าที่สอนคือ %1 ?',
  'b.rm_ai_posel_is.tip': 'เปิด «สอนท่าทาง» ในแท็บกล้อง AI แล้วเก็บแต่ละท่าก่อน',
  'b.rm_ai_posel_value': '📷 ท่าที่สอน %1',
  'ex.posel': 'เรียนรู้ท่าทาง: ท่า 1 เดินหน้า · 2 ซ้าย · 3 ขวา',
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
