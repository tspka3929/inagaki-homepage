"""商品名と同じ（似た）名前の写真を探して ../js/product-photos.js を作成します。

使い方（写真を追加・名前変更したあと）:
    cd data
    python build_photos.py
（build_products.py を実行したときも、最後に自動で実行されます）

写真の置き場所: ../images/inagaki-shoten/
写真の名前の付け方:
    「白菜.jpg」           … 「白菜キムチ（小）」など、白菜で始まる商品すべてに使う
    「白菜（大）.jpg」     … 「白菜キムチ（大）」に優先して使う
    「白菜２.jpg」         … 番号付きは、番号なしと同じ扱い（番号の小さいほうを優先）
商品名の先頭の「国産牛」「国産ハーブ豚」は無視して比べます（例: オトシ.jpg → 国産牛 オトシ）。
読みの違う名前は ALIAS で同じものとして扱います（例: 長いも → ながいも）。
"""
import json, os, re, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO_DIR = os.path.join(HERE, "..", "images", "inagaki-shoten")
PHOTO_URL = "images/inagaki-shoten/"
PRODUCTS_JS = os.path.join(HERE, "..", "js", "products.js")
OUT = os.path.join(HERE, "..", "js", "product-photos.js")

ALIAS = {"長いも": "ながいも", "長芋": "ながいも"}
PREFIXES = ("国産牛", "国産ハーブ豚")
EXTS = (".jpg", ".jpeg", ".png", ".webp")


def norm(s):
    s = unicodedata.normalize("NFKC", s).replace(" ", "").replace("　", "")
    for a, b in ALIAS.items():
        s = s.replace(a, b)
    return s


def split_size(s):
    """「白菜キムチ（大）」→（"白菜キムチ", "大"）"""
    m = re.match(r"^(.*?)\((.+?)\)", s)
    return (m.group(1), m.group(2)) if m else (s, "")


def product_base(name):
    base, size = split_size(norm(name))
    for p in PREFIXES:
        if base.startswith(p):
            base = base[len(p):]
    return base, size


def photo_key(filename):
    stem = norm(os.path.splitext(filename)[0])
    base, size = split_size(stem)
    m = re.match(r"^(.*?)(\d*)$", base)
    return m.group(1), size, int(m.group(2) or 0)


def load_products():
    with open(PRODUCTS_JS, encoding="utf-8") as f:
        s = f.read()
    return json.loads(re.search(r"const PRODUCTS = (.*?);\s*$", s, re.S).group(1))


def build():
    photos = [f for f in sorted(os.listdir(PHOTO_DIR))
              if f.lower().endswith(EXTS) and not f.upper().startswith("IMG_")]
    keys = [(f,) + photo_key(f) for f in photos]
    result = {}
    for p in load_products():
        base, size = product_base(p["name"])
        best = None
        for f, pbase, psize, num in keys:
            if not pbase or not base.startswith(pbase):
                continue
            # 優先順: サイズ一致 > サイズ指定なし > 別サイズ、同じなら長い名前・小さい番号
            rank = 0 if (psize and psize == size) else (1 if not psize else 2)
            score = (rank, -len(pbase), num)
            if best is None or score < best[0]:
                best = (score, f)
        if best:
            result[p["name"]] = PHOTO_URL + best[1]
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("// data/build_photos.py が自動作成するファイルです。写真を追加・名前変更したら作り直してください。\n")
        f.write("const PRODUCT_PHOTOS = " + json.dumps(result, ensure_ascii=False, indent=1) + ";\n")
    print(f"写真つきの商品 {len(result)} 件を書き出しました: {os.path.normpath(OUT)}")
    for k, v in result.items():
        print(f"  {k} → {v.split('/')[-1]}")


if __name__ == "__main__":
    build()
