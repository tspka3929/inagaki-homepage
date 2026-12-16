"""商品ポップ（印刷用）.xlsx から ../js/products.js を作成します。

使い方（xlsxを更新したあと）:
    cd data
    python build_products.py

必要なもの: Python 3 と openpyxl（pip install openpyxl）
元データは「ポップ一覧」シートの 種別・商品名・金額・単価 の各列です。
タブの並びは TABS の順、タブ内の並びはxlsxの行の順になります。
種別が「肉系」の商品は、商品名の先頭（国産牛／国産ハーブ豚）でタブを分け、
タブの中では先頭の「国産牛」「国産ハーブ豚」を外した名前（label）で表示します。
（メールや写真の割り当てには、元の商品名 name を使います）
最後に build_photos.py も実行し、商品の写真（サムネイル）の一覧も作り直します。
"""
import glob, json, os, sys
import openpyxl

TABS = ["野菜系", "その他①", "その他②", "国産牛", "国産ハーブ豚", "肉系"]
MEAT = ("国産牛", "国産ハーブ豚")   # 肉系の商品を、この先頭の名前ごとのタブに分ける
HERE = os.path.dirname(os.path.abspath(__file__))
files = [f for f in glob.glob(os.path.join(HERE, "*.xlsx")) if not os.path.basename(f).startswith("~$")]
if not files:
    sys.exit("data フォルダに xlsx がありません")
wb = openpyxl.load_workbook(files[0], data_only=True)
ws = wb["ポップ一覧"] if "ポップ一覧" in wb.sheetnames else wb.worksheets[0]

head = {c.value: c.column - 1 for c in ws[1] if c.value}
for need in ("種別", "商品名", "金額", "単価"):
    if need not in head:
        sys.exit(f"1行目に「{need}」列が見つかりません")

FW = str.maketrans("０１２３４５６７８９", "0123456789")
def clean(v):
    return str(v).replace("#", "").translate(FW).strip()

items = []
for row in ws.iter_rows(min_row=2, values_only=True):
    cat = row[head["種別"]]
    name = row[head["商品名"]]
    if not cat or not name:
        continue
    if cat not in TABS:
        print("未対応の種別をスキップ:", cat, name)
        continue
    price = row[head["金額"]]
    if isinstance(price, float) and price.is_integer():
        price = int(price)
    unit = row[head["単価"]]
    name = clean(name)
    item = {"cat": cat, "name": name,
            "price": price if price not in ("", None) else None,
            "unit": clean(unit) if unit else ""}
    for m in MEAT:
        if cat in ("肉系", m) and name.startswith(m):
            item["cat"] = m
            item["label"] = name[len(m):].strip(" 　")
            break
    items.append(item)

# 商品のあるタブだけを、TABS の順に出す
tabs = [t for t in TABS if any(i["cat"] == t for i in items)]

out = os.path.join(HERE, "..", "js", "products.js")
with open(out, "w", encoding="utf-8") as f:
    f.write("// data/build_products.py が自動作成するファイルです。直接編集せず、xlsxを更新して作り直してください。\n")
    f.write("const PRODUCT_TABS = " + json.dumps(tabs, ensure_ascii=False) + ";\n")
    f.write("const PRODUCTS = " + json.dumps(items, ensure_ascii=False, indent=1) + ";\n")
print(f"{len(items)} 件を書き出しました: {os.path.normpath(out)}")

# 商品名に合う写真の一覧（js/product-photos.js）も作り直す
import build_photos
build_photos.build()
