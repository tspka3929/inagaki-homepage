"""季節のワンポイントイラスト（カラー）。

どの関数も「原点＝中央下」「幅 ±90・高さ 0〜130」のローカル座標に描く。
"""
import math
from reportlab.lib.colors import HexColor as H


def _poly(c, pts, fill=None, stroke=None, lw=1):
    p = c.beginPath()
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close()
    _paint(c, p, fill, stroke, lw)


def _paint(c, p, fill, stroke, lw=1):
    if fill:
        c.setFillColor(H(fill))
    if stroke:
        c.setStrokeColor(H(stroke))
        c.setLineWidth(lw)
    c.drawPath(p, stroke=1 if stroke else 0, fill=1 if fill else 0)


def _circ(c, x, y, r, fill=None, stroke=None, lw=1):
    if fill:
        c.setFillColor(H(fill))
    if stroke:
        c.setStrokeColor(H(stroke))
        c.setLineWidth(lw)
    c.circle(x, y, r, stroke=1 if stroke else 0, fill=1 if fill else 0)


def _ell(c, x, y, rx, ry, fill=None, stroke=None, lw=1):
    if fill:
        c.setFillColor(H(fill))
    if stroke:
        c.setStrokeColor(H(stroke))
        c.setLineWidth(lw)
    c.ellipse(x - rx, y - ry, x + rx, y + ry, stroke=1 if stroke else 0, fill=1 if fill else 0)


def _line(c, x1, y1, x2, y2, col, lw=1, cap=1):
    c.setStrokeColor(H(col))
    c.setLineWidth(lw)
    c.setLineCap(cap)
    c.line(x1, y1, x2, y2)


def _star(c, x, y, R, r, fill, n=5, rot=90):
    pts = []
    for k in range(n * 2):
        a = math.radians(rot) + k * math.pi / n
        rad = R if k % 2 == 0 else r
        pts.append((x + rad * math.cos(a), y + rad * math.sin(a)))
    _poly(c, pts, fill=fill)


def _flower(c, x, y, r, petal, center, n=5):
    for k in range(n):
        a = math.radians(90 + k * 360 / n)
        _circ(c, x + r * 0.9 * math.cos(a), y + r * 0.9 * math.sin(a), r * 0.62, fill=petal)
    _circ(c, x, y, r * 0.42, fill=center)


def _dots(c, pts, col="#9ecbe8", r=3):
    for x, y in pts:
        _circ(c, x, y, r, fill=col)


# ---------------------------------------------------------------- 冬
def tree(c):
    _dots(c, [(-80, 90), (78, 100), (-62, 118), (66, 60), (-86, 50), (84, 120)])
    _circ(c, 0, 0, 0)
    c.setFillColor(H("#7a4a20")); c.rect(-7, 0, 14, 16, stroke=0, fill=1)
    for w, y, h in [(62, 12, 44), (50, 40, 42), (38, 68, 40)]:
        _poly(c, [(-w, y), (w, y), (0, y + h)], fill="#2e8b3d")
    _star(c, 0, 112, 15, 6.5, "#f2b705")
    for x, y, col in [(-26, 26, "#d62828"), (30, 30, "#f2b705"), (-8, 52, "#d62828"),
                      (16, 66, "#2a6fdb"), (-14, 84, "#f2b705"), (-42, 18, "#2a6fdb"),
                      (46, 18, "#d62828"), (6, 36, "#2a6fdb")]:
        _circ(c, x, y, 5, fill=col)


def snowman(c):
    _dots(c, [(-78, 100), (80, 90), (-64, 40), (70, 30), (-30, 126), (40, 124)])
    _line(c, -26, 70, -62, 88, "#7a4a20", 3); _line(c, 26, 70, 60, 84, "#7a4a20", 3)
    _circ(c, 0, 32, 32, fill="#ffffff", stroke="#5a7fa8", lw=2)
    _circ(c, 0, 76, 23, fill="#ffffff", stroke="#5a7fa8", lw=2)
    _circ(c, 0, 112, 17, fill="#ffffff", stroke="#5a7fa8", lw=2)
    c.setFillColor(H("#2b3a55")); c.rect(-16, 124, 32, 5, stroke=0, fill=1)
    c.rect(-10, 128, 20, 16, stroke=0, fill=1)
    c.setFillColor(H("#d62828")); c.rect(-18, 96, 36, 7, stroke=0, fill=1)
    c.rect(8, 80, 8, 18, stroke=0, fill=1)
    _circ(c, -6, 115, 2, fill="#222222"); _circ(c, 6, 115, 2, fill="#222222")
    _poly(c, [(0, 110), (14, 107), (0, 106)], fill="#f08a1c")
    for y in (80, 66):
        _circ(c, 0, y - 10 if y == 66 else y - 20, 2.6, fill="#222222")
    for y in (40, 26):
        _circ(c, 0, y, 2.8, fill="#222222")


def wreath(c):
    _circ(c, 0, 68, 42, stroke="#2e8b3d", lw=24)
    for k in range(14):
        a = math.radians(k * 360 / 14)
        _circ(c, 42 * math.cos(a), 68 + 42 * math.sin(a), 8, fill="#3a9d4a" if k % 2 else "#24763a")
    for a in (30, 100, 160, 250, 320):
        r = math.radians(a)
        _circ(c, 42 * math.cos(r), 68 + 42 * math.sin(r), 4.5, fill="#d62828")
    _poly(c, [(0, 28), (-26, 44), (-26, 12)], fill="#d62828")
    _poly(c, [(0, 28), (26, 44), (26, 12)], fill="#d62828")
    _circ(c, 0, 28, 6, fill="#a81818")
    _dots(c, [(-80, 100), (80, 108), (-76, 36), (78, 44)])


def snowflake(c):
    def flake(cx, cy, R, lw):
        for k in range(6):
            a = math.radians(k * 60 + 90)
            ex, ey = cx + R * math.cos(a), cy + R * math.sin(a)
            _line(c, cx, cy, ex, ey, "#5aa7d8", lw)
            for t in (0.55, 0.8):
                bx, by = cx + R * t * math.cos(a), cy + R * t * math.sin(a)
                for s in (-1, 1):
                    b = a + s * math.radians(50)
                    _line(c, bx, by, bx + R * 0.25 * math.cos(b), by + R * 0.25 * math.sin(b), "#5aa7d8", lw)
    flake(0, 66, 56, 3.5)
    flake(-72, 100, 18, 2); flake(74, 34, 20, 2); flake(70, 108, 12, 1.6)


def kagami(c):
    c.setFillColor(H("#c03a2b")); c.rect(-58, 0, 116, 10, stroke=0, fill=1)
    _ell(c, 0, 30, 54, 22, fill="#ffffff", stroke="#9aa6b2", lw=2)
    _ell(c, 0, 60, 38, 17, fill="#ffffff", stroke="#9aa6b2", lw=2)
    _circ(c, 0, 86, 14, fill="#f08a1c", stroke="#d0700c", lw=1.5)
    _poly(c, [(-2, 98), (-18, 112), (-6, 116)], fill="#2e8b3d")
    _poly(c, [(2, 98), (20, 110), (8, 118)], fill="#3a9d4a")
    _line(c, -54, 40, -54, 10, "#d62828", 3); _line(c, 54, 40, 54, 10, "#d62828", 3)
    _dots(c, [(-76, 100), (78, 92)], col="#f2b705", r=4)


# ---------------------------------------------------------------- 春
def _branch(c, pts, col="#7a4a20", lw=5):
    p = c.beginPath()
    p.moveTo(*pts[0])
    p.curveTo(*pts[1], *pts[2], *pts[3])
    c.setStrokeColor(H(col)); c.setLineWidth(lw); c.setLineCap(1)
    c.drawPath(p, stroke=1, fill=0)


def ume(c):
    _branch(c, [(-84, 12), (-40, 20), (10, 60), (78, 112)])
    _line(c, -20, 34, 0, 8, "#7a4a20", 3)
    _line(c, 30, 76, 66, 76, "#7a4a20", 3)
    for x, y, r in [(-56, 30, 16), (-16, 46, 18), (28, 70, 17), (66, 100, 15), (60, 78, 12), (0, 12, 12)]:
        _flower(c, x, y, r, "#e9577f", "#f2c230")
    for x, y in [(-30, 82), (48, 40)]:
        _circ(c, x, y, 5, fill="#d63a66")


def sakura(c):
    _branch(c, [(-86, 20), (-40, 10), (20, 60), (82, 104)])
    for x, y, r in [(-58, 22, 15), (-24, 34, 17), (12, 56, 17), (46, 80, 16), (74, 106, 13), (30, 38, 12), (-6, 70, 12)]:
        _flower(c, x, y, r, "#f7b6c8", "#e0527a")
    for x, y in [(-40, 100), (-70, 70), (60, 24), (88, 60)]:
        _ell(c, x, y, 5, 3.4, fill="#f7b6c8")


def tulip(c):
    for x, h, col in [(-44, 74, "#e03b3b"), (0, 94, "#f2b705"), (44, 70, "#ee7fb0")]:
        _line(c, x, 0, x, h - 14, "#2e8b3d", 4)
        _poly(c, [(x, 8), (x - 26, 52), (x - 8, 34)], fill="#3a9d4a")
        _poly(c, [(x, 8), (x + 26, 46), (x + 8, 30)], fill="#2e8b3d")
        _ell(c, x, h - 8, 15, 18, fill=col)
        _poly(c, [(x - 15, h), (x - 10, h + 18), (x - 3, h + 4)], fill=col)
        _poly(c, [(x - 5, h + 4), (x, h + 20), (x + 5, h + 4)], fill=col)
        _poly(c, [(x + 15, h), (x + 10, h + 18), (x + 3, h + 4)], fill=col)


def koinobori(c):
    _line(c, -66, 0, -66, 126, "#7a4a20", 5)
    _circ(c, -66, 128, 7, fill="#f2b705")
    for y, col, L in [(104, "#d62828", 110), (74, "#2a6fdb", 100), (46, "#2e8b3d", 92)]:
        _ell(c, -66 + L / 2 + 6, y, L / 2, 14, fill=col)
        _poly(c, [(-66 + L + 2, y), (-66 + L + 24, y + 13), (-66 + L + 24, y - 13)], fill=col)
        _circ(c, -66 + 18, y + 3, 4, fill="#ffffff"); _circ(c, -66 + 17, y + 3, 1.8, fill="#222222")
        for k in range(4):
            _circ(c, -66 + 46 + k * 14, y - 2, 4, fill="#ffffff")


# ---------------------------------------------------------------- 梅雨・夏
def umbrella(c):
    cols = ["#d62828", "#ffffff", "#d62828", "#ffffff", "#d62828"]
    for k, col in enumerate(cols):
        c.setFillColor(H(col)); c.setStrokeColor(H("#9a1c1c")); c.setLineWidth(1.5)
        c.wedge(-60, 40, 60, 160, 36 * k, 36, stroke=1, fill=1)
    p = c.beginPath(); p.moveTo(0, 100)
    p.lineTo(0, 22); p.curveTo(0, 6, 16, 6, 16, 18)
    c.setStrokeColor(H("#555555")); c.setLineWidth(3.5); c.setLineCap(1)
    c.drawPath(p, stroke=1, fill=0)
    for x, y in [(-72, 70), (-50, 30), (70, 78), (52, 36), (84, 40), (-82, 40)]:
        _poly(c, [(x, y + 9), (x - 4, y), (x + 4, y)], fill="#4aa3e0")
        _circ(c, x, y, 4, fill="#4aa3e0")


def furin(c):
    _line(c, 0, 118, 0, 100, "#d62828", 3)
    _circ(c, 0, 120, 5, stroke="#d62828", lw=2)
    p = c.beginPath(); p.moveTo(-42, 52)
    p.curveTo(-42, 112, 42, 112, 42, 52); p.close()
    _paint(c, p, "#bfe6f5", "#3a8fb7", 2.5)
    _ell(c, 0, 52, 44, 7, fill="#9ed5ea", stroke="#3a8fb7", lw=2.5)
    for x in (-24, 0, 24):
        _line(c, x, 70, x, 94, "#ffffff", 2.5)
    _line(c, 0, 52, 0, 34, "#555555", 1.6)
    _circ(c, 0, 34, 3.5, fill="#555555")
    c.setFillColor(H("#f7c6d0")); c.setStrokeColor(H("#d6708a")); c.setLineWidth(1.5)
    c.rect(-12, -2, 24, 34, stroke=1, fill=1)
    _line(c, -6, 20, 6, 20, "#d6708a", 1.5); _line(c, -6, 10, 6, 10, "#d6708a", 1.5)
    _dots(c, [(-74, 80), (76, 96), (-66, 30), (70, 40)], col="#bfe6f5", r=4)


def himawari(c):
    _line(c, 0, 0, 0, 74, "#2e8b3d", 6)
    _poly(c, [(0, 24), (-46, 44), (-20, 20)], fill="#3a9d4a")
    _poly(c, [(0, 34), (46, 56), (20, 30)], fill="#2e8b3d")
    cx, cy = 0, 92
    for k in range(16):
        a = math.radians(k * 360 / 16)
        c.saveState(); c.translate(cx, cy); c.rotate(math.degrees(a))
        _ell(c, 38, 0, 15, 7, fill="#f6c21c"); c.restoreState()
    for k in range(16):
        a = math.radians(k * 360 / 16 + 11)
        c.saveState(); c.translate(cx, cy); c.rotate(math.degrees(a))
        _ell(c, 33, 0, 13, 6, fill="#f2a900"); c.restoreState()
    _circ(c, cx, cy, 21, fill="#7a4a20")
    _circ(c, cx, cy, 13, fill="#5a3416")


def suika(c):
    cx, cy = 0, 64
    c.setFillColor(H("#2e8b3d")); c.wedge(cx - 74, cy - 74, cx + 74, cy + 74, 180, 180, stroke=0, fill=1)
    c.setFillColor(H("#f4f1d0")); c.wedge(cx - 66, cy - 66, cx + 66, cy + 66, 180, 180, stroke=0, fill=1)
    c.setFillColor(H("#e8333f")); c.wedge(cx - 60, cy - 60, cx + 60, cy + 60, 180, 180, stroke=0, fill=1)
    c.setFillColor(H("#e8333f")); c.rect(-60, cy - 1, 120, 2, stroke=0, fill=1)
    for x, y in [(-34, 38), (-12, 22), (14, 30), (36, 40), (-4, 44), (-44, 52), (24, 52)]:
        c.saveState(); c.translate(x, y); c.rotate(-25)
        _ell(c, 0, 0, 2.6, 4.4, fill="#2a1a12"); c.restoreState()
    _dots(c, [(-80, 100), (82, 96)], col="#f2b705", r=4)


# ---------------------------------------------------------------- 秋
def tsukimi(c):
    _circ(c, 44, 96, 30, fill="#f6d661"); _circ(c, 36, 104, 6, fill="#efc844"); _circ(c, 54, 88, 4, fill="#efc844")
    for k, (dx, dy, h, cur) in enumerate([(-74, 0, 100, 12), (-58, 0, 84, -10), (-86, 0, 76, -14)]):
        p = c.beginPath(); p.moveTo(dx, dy); p.curveTo(dx, h * 0.5, dx + cur, h * 0.8, dx + cur * 2, h)
        c.setStrokeColor(H("#c9a35a")); c.setLineWidth(3); c.setLineCap(1); c.drawPath(p, stroke=1, fill=0)
        _ell(c, dx + cur * 2, h + 3, 3.4, 10, fill="#e7d3a0")
    c.setFillColor(H("#b5774a")); c.rect(-34, 0, 68, 9, stroke=0, fill=1)
    for row, n in enumerate((4, 3, 2, 1)):
        y = 21 + row * 17
        for i in range(n):
            _circ(c, (i - (n - 1) / 2) * 19, y, 9, fill="#ffffff", stroke="#c8b49a", lw=1.2)


def momiji(c):
    def leaf(x, y, R, col, rot):
        pts = []
        for k in range(20):
            a = math.radians(90 + k * 18)
            lobe = abs(math.cos(a * 2.5 - math.radians(90) * 2.5))
            rad = R * (0.46 + 0.54 * (lobe ** 0.7)) * (1.0 if k % 2 == 0 else 0.84)
            pts.append((rad * math.cos(a), rad * math.sin(a)))
        c.saveState(); c.translate(x, y); c.rotate(rot)
        _poly(c, pts, fill=col)
        _line(c, 0, -R * 0.35, 0, -R * 0.78, "#8a3a12", 3)
        for a in (90, 18, 162):
            r = math.radians(a)
            _line(c, 0, -R * 0.1, R * 0.55 * math.cos(r), R * 0.55 * math.sin(r) - R * 0.1, "#a8321a", 1.2)
        c.restoreState()
    leaf(-30, 78, 52, "#d6401e", 8)
    leaf(46, 46, 34, "#f08a1c", -24)
    leaf(60, 108, 22, "#e7b01c", 30)


def kabocha(c):
    _ell(c, -30, 38, 38, 32, fill="#e07a10", stroke="#b85f08", lw=1.5)
    _ell(c, 30, 38, 38, 32, fill="#e07a10", stroke="#b85f08", lw=1.5)
    _ell(c, 0, 38, 36, 34, fill="#f08a1c", stroke="#b85f08", lw=1.5)
    _ell(c, 0, 38, 15, 34, fill="#f79a2c")
    c.setFillColor(H("#6b8a2c")); c.rect(-5, 68, 10, 20, stroke=0, fill=1)
    p = c.beginPath(); p.moveTo(6, 78); p.curveTo(40, 100, 70, 80, 60, 108)
    c.setStrokeColor(H("#3a9d4a")); c.setLineWidth(2.5); c.drawPath(p, stroke=1, fill=0)
    _poly(c, [(40, 92), (62, 100), (50, 80)], fill="#3a9d4a")
    _dots(c, [(-80, 90), (80, 20)], col="#f2b705", r=4)


def ichou(c):
    def leaf(x, y, s, rot, col):
        c.saveState(); c.translate(x, y); c.rotate(rot); c.scale(s, s)
        c.setFillColor(H(col)); c.setStrokeColor(H("#c99a10")); c.setLineWidth(1.5)
        c.wedge(-80, -76, 80, 84, 45, 90, stroke=1, fill=1)
        _poly(c, [(0, 50), (-5, 90), (5, 90)], fill="#ffffff")
        for a in (-24, 0, 24):
            r = math.radians(90 + a)
            _line(c, 0, 8, 62 * math.cos(r), 4 + 62 * math.sin(r), "#d9a92a", 1.2)
        _line(c, 0, 6, 0, -14, "#8a6a1c", 3)
        c.restoreState()
    leaf(-24, 30, 1.25, 12, "#f2c230")
    leaf(52, 24, 0.8, -26, "#f6d861")
    _dots(c, [(-80, 100), (80, 108), (74, 70)], col="#f2c230", r=4)


MOTIFS = {
    "tree": ("クリスマスツリー", tree), "snowman": ("雪だるま", snowman), "wreath": ("リース", wreath),
    "snowflake": ("雪の結晶", snowflake), "kagami": ("鏡餅", kagami), "ume": ("梅", ume),
    "sakura": ("桜", sakura), "tulip": ("チューリップ", tulip), "koinobori": ("こいのぼり", koinobori),
    "umbrella": ("傘", umbrella), "furin": ("風鈴", furin), "himawari": ("ひまわり", himawari),
    "suika": ("すいか", suika), "tsukimi": ("お月見", tsukimi), "momiji": ("もみじ", momiji),
    "kabocha": ("かぼちゃ", kabocha), "ichou": ("いちょう", ichou),
}

MONTH_MOTIFS = {
    1: ["kagami", "ume", "snowflake"], 2: ["ume", "snowflake"],
    3: ["sakura", "tulip"], 4: ["sakura", "tulip"], 5: ["koinobori", "tulip"],
    6: ["umbrella", "furin"], 7: ["furin", "himawari", "suika"], 8: ["himawari", "suika", "furin"],
    9: ["tsukimi", "momiji"], 10: ["momiji", "kabocha"], 11: ["ichou", "momiji", "kabocha"],
    12: ["tree", "snowman", "wreath", "snowflake"],
}
