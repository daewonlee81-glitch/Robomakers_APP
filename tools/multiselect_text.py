#!/usr/bin/env python3
"""여러 블록 선택 (Shift) 글 — 7개 언어.   python3 tools/multiselect_text.py"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS_RE = r"(?:ms\.\w+)"
TEXT = {
 'ko': {'ms.copy': '복사', 'ms.copyN': '블록 %1개 복사', 'ms.paste': '붙여넣기', 'ms.pasteN': '%1개 붙여넣기', 'ms.dupN': '블록 %1개 복제',
        'ms.tip': '여러 블록 선택: Shift 를 누른 채 블록을 클릭하거나, Shift 를 누른 채 빈 곳을 끌어 상자로 고르세요. 고른 블록은 함께 끌고, Ctrl+C·Ctrl+V 로 복사·붙여넣기, Delete 로 지울 수 있습니다.'},
 'en': {'ms.copy': 'Copy', 'ms.copyN': 'Copy %1 blocks', 'ms.paste': 'Paste', 'ms.pasteN': 'Paste %1 items', 'ms.dupN': 'Duplicate %1 blocks',
        'ms.tip': 'Select several blocks: hold Shift and click blocks, or hold Shift and drag on empty space to draw a box. Move them together, copy and paste with Ctrl+C / Ctrl+V, or delete with Delete.'},
 'ja': {'ms.copy': 'コピー', 'ms.copyN': 'ブロック %1 個をコピー', 'ms.paste': '貼り付け', 'ms.pasteN': '%1 個を貼り付け', 'ms.dupN': 'ブロック %1 個を複製',
        'ms.tip': '複数のブロックを選ぶ: Shift を押したままブロックをクリックするか、Shift を押したまま何もない所をドラッグして囲みます。まとめて動かし、Ctrl+C・Ctrl+V でコピー・貼り付け、Delete で削除できます。'},
 'zh-CN': {'ms.copy': '复制', 'ms.copyN': '复制 %1 个积木', 'ms.paste': '粘贴', 'ms.pasteN': '粘贴 %1 项', 'ms.dupN': '复制出 %1 个积木',
        'ms.tip': '选择多个积木：按住 Shift 点击积木，或按住 Shift 在空白处拖出方框。选中的积木可以一起拖动，用 Ctrl+C / Ctrl+V 复制粘贴，用 Delete 删除。'},
 'zh-TW': {'ms.copy': '複製', 'ms.copyN': '複製 %1 個積木', 'ms.paste': '貼上', 'ms.pasteN': '貼上 %1 項', 'ms.dupN': '複製出 %1 個積木',
        'ms.tip': '選取多個積木：按住 Shift 點擊積木，或按住 Shift 在空白處拖出方框。選取的積木可以一起拖動，用 Ctrl+C / Ctrl+V 複製貼上，用 Delete 刪除。'},
 'es': {'ms.copy': 'Copiar', 'ms.copyN': 'Copiar %1 bloques', 'ms.paste': 'Pegar', 'ms.pasteN': 'Pegar %1 elementos', 'ms.dupN': 'Duplicar %1 bloques',
        'ms.tip': 'Seleccionar varios bloques: mantén Shift y haz clic en los bloques, o mantén Shift y arrastra en un espacio vacío para dibujar un recuadro. Muévelos juntos, copia y pega con Ctrl+C / Ctrl+V o bórralos con Supr.'},
 'th': {'ms.copy': 'คัดลอก', 'ms.copyN': 'คัดลอก %1 บล็อก', 'ms.paste': 'วาง', 'ms.pasteN': 'วาง %1 รายการ', 'ms.dupN': 'ทำซ้ำ %1 บล็อก',
        'ms.tip': 'เลือกหลายบล็อก: กด Shift ค้างแล้วคลิกบล็อก หรือกด Shift ค้างแล้วลากบนที่ว่างเพื่อตีกรอบ ย้ายไปพร้อมกันได้ คัดลอกและวางด้วย Ctrl+C / Ctrl+V หรือลบด้วย Delete'},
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
