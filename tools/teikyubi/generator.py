"""定休日のお知らせ（A4縦・文字はモノクロ・ワンポイントだけカラー）のPDFを作る。"""
import datetime
import io
import os

from reportlab.lib.colors import black, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from motifs import MONTH_MOTIFS, MOTIFS

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = A4
FONT = "TeikyubiGothic"
WEEK = "月火水木金土日"
LAYOUT_NAMES = ["シンプル枠", "二重枠＋帯タイトル", "上下ライン＋囲み日付"]

_font_ready = False


def _register_font():
    global _font_ready
    if _font_ready:
        return
    candidates = [
        os.path.join(HERE, "fonts", "ipag.ttf"),
        "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            pdfmetrics.registerFont(TTFont(FONT, path))
            _font_ready = True
            return
    raise RuntimeError("日本語フォント(fonts/ipag.ttf)が見つかりません")


def weekday(y, m, d):
    return WEEK[datetime.date(y, m, d).weekday()]


def date_lines(y, m, days, per_line=2):
    """連続する日は1行にまとめる（例: 17日（火）、18日（水））。"""
    days = sorted(set(days))
    runs, cur = [], []
    for d in days:
        if cur and d == cur[-1] + 1:
            cur.append(d)
        else:
            if cur:
                runs.append(cur)
            cur = [d]
    if cur:
        runs.append(cur)
    lines = []
    for run in runs:
        for i in range(0, len(run), per_line):
            chunk = run[i:i + per_line]
            lines.append("、".join(f"{d}日（{weekday(y, m, d)}）" for d in chunk))
    return lines


def motif_for(month, variant):
    names = MONTH_MOTIFS[month]
    return names[variant % len(names)]


def layout_for(month, variant):
    n = len(MONTH_MOTIFS[month])
    return (variant + variant // n) % 3


def describe(month, variant):
    key = motif_for(month, variant)
    return {"motif": MOTIFS[key][0], "layout": LAYOUT_NAMES[layout_for(month, variant)]}


# ------------------------------------------------------------------ 描画部品
class Pen:
    def __init__(self, c):
        self.c = c

    def text(self, cx, y, s, size, space=0.0, bold=True, color=black, align="c", x=None):
        c = self.c
        w = pdfmetrics.stringWidth(s, FONT, size) + space * (len(s) - 1)
        left = cx - w / 2 if align == "c" else x
        t = c.beginText(left, y)
        t.setFont(FONT, size)
        t.setCharSpace(space)
        t.setFillColor(color)
        if bold:
            c.setStrokeColor(color)
            c.setLineWidth(size * 0.035)
            t.setTextRenderMode(2)
        t.textOut(s)
        c.drawText(t)
        return w

    def width(self, s, size, space=0.0):
        return pdfmetrics.stringWidth(s, FONT, size) + space * (len(s) - 1)

    def dashed(self, y, x1=75, x2=None):
        c = self.c
        c.setStrokeColor(black)
        c.setLineWidth(1)
        c.setDash(3, 3)
        c.line(x1, y, (x2 or W - 75), y)
        c.setDash()

    def illustration(self, key, cx, y_bottom, height):
        c = self.c
        k = height / 140.0
        c.saveState()
        c.translate(cx, y_bottom)
        c.scale(k, k)
        MOTIFS[key][1](c)
        c.restoreState()


def _fit_size(pen, lines, size, max_w, space):
    widest = max(pen.width(s, size, space) for s in lines) if lines else 0
    return size if widest <= max_w else size * max_w / widest


# ------------------------------------------------------------------ 本体
def render(opts, variant=0):
    """opts: year, month, days, name, tel, tel_note, note  →  PDFのbytes"""
    _register_font()
    y, m = opts["year"], opts["month"]
    days = sorted(set(opts["days"]))
    name = opts.get("name", "")
    tel = opts.get("tel", "")
    tel_note = opts.get("tel_note", "")
    note_lines = [s for s in (opts.get("note", "") or "").splitlines() if s.strip()][:3]
    lay = layout_for(m, variant)
    motif = motif_for(m, variant)

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4, invariant=1)  # 同じ内容なら同じバイト列にする
    c.setTitle(f"{name} {m}月定休日のお知らせ")
    c.setAuthor(name)
    pen = Pen(c)
    cx = W / 2

    # --- 枠
    if lay == 0:
        c.setStrokeColor(black); c.setLineWidth(1.5); c.rect(30, 34, W - 60, H - 64)
        top, bottom = H - 30, 34
    elif lay == 1:
        c.setStrokeColor(black); c.setLineWidth(4); c.rect(26, 30, W - 52, H - 56)
        c.setLineWidth(0.8); c.rect(36, 40, W - 72, H - 76)
        top, bottom = H - 40, 40
    else:
        c.setFillColor(black)
        c.rect(30, H - 52, W - 60, 14, stroke=0, fill=1)
        c.rect(30, 40, W - 60, 14, stroke=0, fill=1)
        top, bottom = H - 52, 54

    lines = date_lines(y, m, days)
    n = max(len(lines), 1)

    # --- ブロックの高さ（s=1 のとき）
    blocks = []  # (kind, height)
    blocks.append(("header", 34))
    blocks.append(("title", 74))
    blocks.append(("illus", 150))
    blocks.append(("sep", 30))
    blocks.append(("dates", n * 40 + 52 + (14 if lay == 2 else 0)))
    blocks.append(("sep", 30))
    if note_lines:
        blocks.append(("note", 40 + 34 * len(note_lines) + 20))
    blocks.append(("shop", 66))
    if tel:
        blocks.append(("tel", 30 + (26 if tel_note else 0)))

    avail = top - bottom - 44
    base = sum(h for _, h in blocks)
    s = min(1.0, avail / base)
    extra = 0 if s < 1 else min((avail - base) / len(blocks), 26)
    y_cur = top - 22

    max_w = W - 150
    date_size = _fit_size(pen, lines, 26 * s, max_w, 2) if lines else 26 * s

    for kind, h0 in blocks:
        h = h0 * s + extra
        y0 = y_cur
        mid = y0 - h / 2

        if kind == "header":
            pen.text(cx, y0 - h * 0.62, "― お知らせ ―", 15 * s, 3)

        elif kind == "title":
            title = f"{m}月定休日"
            size = 46 * s
            if lay == 1:
                bw = pen.width(title, size, 5) + 70 * s
                c.setFillColor(black)
                c.roundRect(cx - bw / 2, y0 - h + 6 * s, bw, h - 12 * s, 12, stroke=0, fill=1)
                pen.text(cx, mid - size * 0.34, title, size, 5, color=white)
            else:
                pen.text(cx, mid - size * 0.2, title, size, 5)
                c.setStrokeColor(black)
                c.setLineWidth(2.2 if lay == 0 else 1.2)
                half = 175 * s + 20
                c.line(cx - half, y0 - h + 8 * s, cx + half, y0 - h + 8 * s)

        elif kind == "illus":
            ih = max(h - 14 * s, 40)
            pen.illustration(motif, cx, y0 - h + 7 * s, ih)

        elif kind == "sep":
            if lay == 0:
                pen.dashed(mid)
            elif lay == 1:
                c.setStrokeColor(black); c.setLineWidth(1.2); c.line(75, mid, W - 75, mid)
                c.setLineWidth(0.5); c.line(75, mid - 3, W - 75, mid - 3)
            # lay == 2 は線なし（囲みで区切る）

        elif kind == "dates":
            if lay == 2:
                c.setStrokeColor(black); c.setLineWidth(2.5)
                c.roundRect(70, y0 - h + 4 * s, W - 140, h - 8 * s, 14)
            step = 40 * s + (extra * 0.1)
            inner_top = y0 - (14 * s if lay == 2 else 4 * s)
            yy = inner_top - 26 * s
            for line in (lines or ["（日付が選ばれていません）"]):
                pen.text(cx, yy, line, date_size, 2)
                yy -= step
            pen.text(cx, yy - 2 * s, "お休みさせて頂きます。", 22 * s, 2)

        elif kind == "note":
            bw = W - 170
            c.setStrokeColor(black); c.setLineWidth(2)
            c.roundRect(cx - bw / 2, y0 - h + 10 * s, bw, h - 20 * s, 10)
            size = _fit_size(pen, note_lines, 28 * s, bw - 36, 2)
            yy = y0 - 10 * s - (h - 20 * s) / 2 + (len(note_lines) - 1) * 17 * s - size * 0.32
            for line in note_lines:
                pen.text(cx, yy, line, size, 2)
                yy -= 34 * s

        elif kind == "shop":
            size = _fit_size(pen, [name], 40 * s, W - 140, 6)
            pen.text(cx, y0 - h * 0.7, name, size, 6)

        elif kind == "tel":
            pen.text(cx, y0 - 22 * s, f"TEL：{tel}", 17 * s, 2)
            if tel_note:
                pen.text(cx, y0 - 22 * s - 24 * s, f"（{tel_note}）", 12 * s, 1, bold=False)

        y_cur -= h

    pen.text(cx, 20 if lay != 2 else 24, f"{name} {m}月定休日のお知らせ", 8, 0, bold=False)
    c.showPage()
    c.save()
    return buf.getvalue()
