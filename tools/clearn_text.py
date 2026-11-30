#!/usr/bin/env python3
"""컬러센서 색 학습 블록 글 — 7개 언어.   python3 tools/clearn_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:b\.rm_color_learn(?:ed|ed_is)?(?:\.tip)?|o\.learn|tb\.clearn|vm\.(?:learn|hsv|rgb)|ex\.clearn(?:\.hint)?)"

TEXT = {
'ko': {
 'tb.clearn': '색 학습 (내 물체 색 기억하기)',
 'o.learn': '학습 색 {0}',
 'b.rm_color_learn': '컬러 센서 %1 지금 색을 %2 (으)로 기억하기',
 'b.rm_color_learn.tip': '센서 앞에 물체를 대고 이 블록을 실행하면 그 색을 기억합니다. 버튼과 함께 쓰면 편합니다(예: 왼쪽 버튼을 누르면 기억). 기억한 값은 터미널에 찍힙니다. 프로그램을 다시 시작하면 지워집니다. 학습할 때와 같은 거리·조명에서 쓰세요.',
 'b.rm_color_learned_is': '컬러 센서 %1 색이 %2 인가?',
 'b.rm_color_learned_is.tip': '지금 색과 가장 가까운 학습 색이 고른 색이면 참입니다. 아직 학습하지 않았거나 학습 색과 거리가 멀면 거짓입니다.',
 'b.rm_color_learned': '컬러 센서 %1 가장 가까운 학습 색 번호',
 'b.rm_color_learned.tip': '지금 색과 가장 가까운 학습 색 번호(1~6)입니다. 학습 색이 아니면 0. 여러 색으로 물건을 나눌 때 편합니다.',
 'vm.learn': '컬러 {0} 학습 색', 'vm.hsv': '컬러 {0} H S V', 'vm.rgb': '컬러 {0} R G B',
 'ex.clearn': '색 학습: 버튼으로 두 색을 가르치고 알아보기',
 'ex.clearn.hint': '왼쪽 버튼: 학습 색 1, 오른쪽 버튼: 학습 색 2',
},
'en': {
 'tb.clearn': 'Color learning (remember your own object colors)',
 'o.learn': 'learned color {0}',
 'b.rm_color_learn': 'color sensor %1 remember the current color as %2',
 'b.rm_color_learn.tip': 'Hold an object in front of the sensor and run this block to remember its color. Handy with a button (e.g. remember when the left button is pressed). The value is printed in the terminal and is cleared when the program restarts. Use the same distance and lighting as when learning.',
 'b.rm_color_learned_is': 'color sensor %1 color is %2 ?',
 'b.rm_color_learned_is.tip': 'True when the learned color closest to the current color is the one you picked. False if nothing was learned yet or the color is far from every learned color.',
 'b.rm_color_learned': 'color sensor %1 nearest learned color number',
 'b.rm_color_learned.tip': 'Number (1–6) of the learned color closest to the current color, or 0 if none. Useful for sorting objects by several colors.',
 'vm.learn': 'color {0} learned', 'vm.hsv': 'color {0} H S V', 'vm.rgb': 'color {0} R G B',
 'ex.clearn': 'Color learning: teach two colors with the buttons, then recognize them',
 'ex.clearn.hint': 'Left button: learned color 1, right button: learned color 2',
},
'ja': {
 'tb.clearn': '色の学習(自分の物の色をおぼえる)',
 'o.learn': '学習色 {0}',
 'b.rm_color_learn': 'カラーセンサー %1 いまの色を %2 としておぼえる',
 'b.rm_color_learn.tip': 'センサーの前に物を置いてこのブロックを実行すると、その色をおぼえます。ボタンと組み合わせると便利です(例:左ボタンでおぼえる)。値はターミナルに表示され、プログラムを再起動すると消えます。学習したときと同じ距離・明るさで使ってください。',
 'b.rm_color_learned_is': 'カラーセンサー %1 色が %2 ?',
 'b.rm_color_learned_is.tip': 'いまの色にいちばん近い学習色が選んだ色なら真です。まだ学習していないか、どの学習色とも遠ければ偽です。',
 'b.rm_color_learned': 'カラーセンサー %1 いちばん近い学習色の番号',
 'b.rm_color_learned.tip': 'いまの色にいちばん近い学習色の番号(1〜6)、学習色でなければ0です。いくつかの色で物を分けるときに便利です。',
 'vm.learn': 'カラー {0} 学習色', 'vm.hsv': 'カラー {0} H S V', 'vm.rgb': 'カラー {0} R G B',
 'ex.clearn': '色の学習:ボタンで2色を教えて見分ける',
 'ex.clearn.hint': '左ボタン:学習色1、右ボタン:学習色2',
},
'zh-CN': {
 'tb.clearn': '颜色学习(记住自己物体的颜色)',
 'o.learn': '学习色 {0}',
 'b.rm_color_learn': '颜色传感器 %1 把当前颜色记为 %2',
 'b.rm_color_learn.tip': '把物体放在传感器前并执行这个积木,就会记住它的颜色。配合按钮使用很方便(例如按左键时记住)。记住的值会显示在终端,程序重新开始后会清除。请在与学习时相同的距离和光照下使用。',
 'b.rm_color_learned_is': '颜色传感器 %1 颜色是 %2 ?',
 'b.rm_color_learned_is.tip': '与当前颜色最接近的学习色是所选颜色时为真。还没学习或离所有学习色都很远时为假。',
 'b.rm_color_learned': '颜色传感器 %1 最接近的学习色编号',
 'b.rm_color_learned.tip': '与当前颜色最接近的学习色编号(1~6),都不是时为 0。适合按多种颜色分类物体。',
 'vm.learn': '颜色 {0} 学习色', 'vm.hsv': '颜色 {0} H S V', 'vm.rgb': '颜色 {0} R G B',
 'ex.clearn': '颜色学习:用按钮教两种颜色再识别',
 'ex.clearn.hint': '左键:学习色 1,右键:学习色 2',
},
'zh-TW': {
 'tb.clearn': '顏色學習(記住自己物體的顏色)',
 'o.learn': '學習色 {0}',
 'b.rm_color_learn': '顏色感測器 %1 把目前顏色記為 %2',
 'b.rm_color_learn.tip': '把物體放在感測器前並執行這個積木,就會記住它的顏色。搭配按鈕使用很方便(例如按左鍵時記住)。記住的值會顯示在終端,程式重新開始後會清除。請在與學習時相同的距離和光線下使用。',
 'b.rm_color_learned_is': '顏色感測器 %1 顏色是 %2 ?',
 'b.rm_color_learned_is.tip': '與目前顏色最接近的學習色是所選顏色時為真。還沒學習或離所有學習色都很遠時為假。',
 'b.rm_color_learned': '顏色感測器 %1 最接近的學習色編號',
 'b.rm_color_learned.tip': '與目前顏色最接近的學習色編號(1~6),都不是時為 0。適合按多種顏色分類物體。',
 'vm.learn': '顏色 {0} 學習色', 'vm.hsv': '顏色 {0} H S V', 'vm.rgb': '顏色 {0} R G B',
 'ex.clearn': '顏色學習:用按鈕教兩種顏色再辨識',
 'ex.clearn.hint': '左鍵:學習色 1,右鍵:學習色 2',
},
'es': {
 'tb.clearn': 'Aprender colores (recordar los colores de tus objetos)',
 'o.learn': 'color aprendido {0}',
 'b.rm_color_learn': 'sensor de color %1 recordar el color actual como %2',
 'b.rm_color_learn.tip': 'Pon un objeto delante del sensor y ejecuta este bloque para recordar su color. Útil con un botón (p. ej. recordar al pulsar el botón izquierdo). El valor aparece en la terminal y se borra al reiniciar el programa. Usa la misma distancia y luz que al aprender.',
 'b.rm_color_learned_is': 'sensor de color %1 ¿el color es %2 ?',
 'b.rm_color_learned_is.tip': 'Verdadero si el color aprendido más cercano al actual es el elegido. Falso si aún no se aprendió nada o el color está lejos de todos los aprendidos.',
 'b.rm_color_learned': 'sensor de color %1 número del color aprendido más cercano',
 'b.rm_color_learned.tip': 'Número (1–6) del color aprendido más cercano al actual, o 0 si ninguno. Útil para clasificar objetos por varios colores.',
 'vm.learn': 'color {0} aprendido', 'vm.hsv': 'color {0} H S V', 'vm.rgb': 'color {0} R G B',
 'ex.clearn': 'Aprender colores: enseña dos colores con los botones y reconócelos',
 'ex.clearn.hint': 'Botón izquierdo: color aprendido 1, botón derecho: color aprendido 2',
},
'th': {
 'tb.clearn': 'เรียนรู้สี (จำสีของวัตถุของเรา)',
 'o.learn': 'สีที่เรียนรู้ {0}',
 'b.rm_color_learn': 'เซนเซอร์สี %1 จำสีตอนนี้เป็น %2',
 'b.rm_color_learn.tip': 'วางวัตถุหน้าเซนเซอร์แล้วเรียกบล็อกนี้เพื่อจำสีนั้น ใช้คู่กับปุ่มจะสะดวก (เช่น จำเมื่อกดปุ่มซ้าย) ค่าที่จำจะแสดงในเทอร์มินัล และจะหายเมื่อเริ่มโปรแกรมใหม่ ควรใช้ในระยะและแสงเดียวกับตอนเรียนรู้',
 'b.rm_color_learned_is': 'เซนเซอร์สี %1 สีเป็น %2 ไหม?',
 'b.rm_color_learned_is.tip': 'เป็นจริงเมื่อสีที่เรียนรู้ซึ่งใกล้สีปัจจุบันที่สุดคือสีที่เลือก เป็นเท็จถ้ายังไม่ได้เรียนรู้หรือสีห่างจากสีที่เรียนรู้ทั้งหมด',
 'b.rm_color_learned': 'เซนเซอร์สี %1 หมายเลขสีที่เรียนรู้ที่ใกล้ที่สุด',
 'b.rm_color_learned.tip': 'หมายเลข (1–6) ของสีที่เรียนรู้ซึ่งใกล้สีปัจจุบันที่สุด หรือ 0 ถ้าไม่มี เหมาะสำหรับแยกวัตถุตามหลายสี',
 'vm.learn': 'สี {0} สีที่เรียนรู้', 'vm.hsv': 'สี {0} H S V', 'vm.rgb': 'สี {0} R G B',
 'ex.clearn': 'เรียนรู้สี: สอนสองสีด้วยปุ่มแล้วจดจำ',
 'ex.clearn.hint': 'ปุ่มซ้าย: สีที่เรียนรู้ 1, ปุ่มขวา: สีที่เรียนรู้ 2',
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
