"""定休日ツールのローカルサーバー（標準ライブラリ + reportlab）。

  python server.py            →  http://127.0.0.1:8765 をブラウザで開く
  環境変数 TEIKYUBI_NO_PUSH=1  →  commit まででpushしない（試運転用）
  環境変数 TEIKYUBI_PORT=8800  →  ポート変更

このサーバーは自分のPC(127.0.0.1)からしか接続できません。
"""
import calendar
import json
import os
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import generator  # noqa: E402

PORT = int(os.environ.get("TEIKYUBI_PORT", "8765"))
NO_PUSH = os.environ.get("TEIKYUBI_NO_PUSH") == "1"

with open(os.path.join(HERE, "config.json"), encoding="utf-8") as f:
    CONFIG = json.load(f)
SHOPS = CONFIG["shops"]


def git(*args, timeout=120):
    r = subprocess.run(["git", *args], cwd=REPO_ROOT, capture_output=True, text=True,
                       encoding="utf-8", timeout=timeout)
    return r.returncode, (r.stdout + r.stderr).strip()


def _find_repo_root():
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=HERE, capture_output=True,
                       text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit("このフォルダはGitリポジトリの中にありません。")
    return os.path.normpath(r.stdout.strip())


REPO_ROOT = _find_repo_root()


class BadRequest(Exception):
    pass


def parse_request(data):
    """ブラウザから来た値を検証して、生成用の値にそろえる。"""
    try:
        shop_id = str(data["shop"])
        year, month = int(data["year"]), int(data["month"])
        days = sorted({int(d) for d in data["days"]})
        variant = int(data.get("variant", 0))
    except (KeyError, TypeError, ValueError):
        raise BadRequest("入力が正しくありません")
    if shop_id not in SHOPS:
        raise BadRequest("店舗が不明です")
    if not (2000 <= year <= 2100 and 1 <= month <= 12):
        raise BadRequest("年月が範囲外です")
    last = calendar.monthrange(year, month)[1]
    if any(d < 1 or d > last for d in days):
        raise BadRequest("その月にない日付が含まれています")
    if len(days) > 31 or variant < 0 or variant > 1000:
        raise BadRequest("入力が正しくありません")

    def text(key, limit):
        v = str(data.get(key, "") or "").replace("\r", "")
        return v[:limit]

    shop = SHOPS[shop_id]
    opts = {
        "year": year, "month": month, "days": days,
        "name": text("name", 30).strip() or shop["name"],
        "tel": text("tel", 30).strip(),
        "tel_note": text("tel_note", 30).strip(),
        "note": text("note", 120),
    }
    return shop_id, opts, variant


def make_pdf(data):
    shop_id, opts, variant = parse_request(data)
    return shop_id, opts, variant, generator.render(opts, variant)


def publish(data):
    shop_id, opts, variant, pdf = make_pdf(data)
    if not opts["days"]:
        raise BadRequest("定休日が1日も選ばれていません")
    shop = SHOPS[shop_id]
    rel = f"{shop['dir']}/{opts['year']}-{opts['month']:02d}.pdf"
    path = os.path.join(REPO_ROOT, *rel.split("/"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(pdf)

    log = []
    code, out = git("add", "--", rel)
    if code:
        raise RuntimeError("git add に失敗: " + out)
    code, _ = git("diff", "--cached", "--quiet", "--", rel)
    changed = code != 0
    branch = git("rev-parse", "--abbrev-ref", "HEAD")[1]
    if changed:
        msg = f"{shop['label']} {opts['year']}年{opts['month']}月 定休日のお知らせPDFを追加"
        code, out = git("commit", "-m", msg, "--", rel)
        if code:
            raise RuntimeError("git commit に失敗: " + out)
        log.append("コミットしました")
    else:
        log.append("前回と同じ内容のため、コミットは不要でした")

    pushed = False
    if NO_PUSH:
        log.append("試運転モードのため push は行っていません")
    else:
        code, out = git("push", "origin", "HEAD")
        if code and branch != "HEAD":
            # 先に誰かが更新していた場合に備えて、取り込んでからもう一度だけ試す
            c2, o2 = git("pull", "--rebase", "--autostash", "origin", branch)
            if c2 == 0:
                code, out = git("push", "origin", "HEAD")
            else:
                git("rebase", "--abort")
                out = out + "\n" + o2
        if code:
            raise RuntimeError("git push に失敗しました（PDFの保存とコミットは済んでいます）:\n" + out)
        pushed = True
        log.append("GitHub に push しました")
    return {"ok": True, "file": rel, "branch": branch, "pushed": pushed,
            "changed": changed, "log": log}


class Handler(BaseHTTPRequestHandler):
    server_version = "Teikyubi/1.0"

    def _send(self, code, body, ctype, extra=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, obj):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"),
                   "application/json; charset=utf-8")

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/", "/index.html"):
            with open(os.path.join(HERE, "index.html"), "rb") as f:
                self._send(200, f.read(), "text/html; charset=utf-8")
        elif path == "/api/config":
            info = {k: {"label": v["label"], "name": v["name"], "tel": v["tel"],
                        "tel_note": v.get("tel_note", ""), "dir": v["dir"]} for k, v in SHOPS.items()}
            self._json(200, {"shops": info, "no_push": NO_PUSH,
                             "branch": git("rev-parse", "--abbrev-ref", "HEAD")[1]})
        else:
            self._json(404, {"ok": False, "error": "not found"})

    def do_POST(self):
        path = self.path.split("?")[0]
        # 他のサイトからの送信を弾く（ローカル専用ツールのため）
        host = (self.headers.get("Host") or "").split(":")[0]
        if host not in ("127.0.0.1", "localhost"):
            return self._json(403, {"ok": False, "error": "forbidden"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > 100_000:
                raise BadRequest("データが大きすぎます")
            data = json.loads(self.rfile.read(n) or b"{}")
            if path == "/api/preview":
                _, opts, variant, pdf = make_pdf(data)
                info = generator.describe(opts["month"], variant)
                self._send(200, pdf, "application/pdf", {
                    "X-Design": quote(json.dumps(info, ensure_ascii=False)),
                    "Access-Control-Expose-Headers": "X-Design"})
            elif path == "/api/publish":
                self._json(200, publish(data))
            else:
                self._json(404, {"ok": False, "error": "not found"})
        except BadRequest as e:
            self._json(400, {"ok": False, "error": str(e)})
        except subprocess.TimeoutExpired:
            self._json(500, {"ok": False, "error": "gitの応答がありませんでした（通信やログイン状態を確認してください）"})
        except Exception as e:  # noqa: BLE001
            self._json(500, {"ok": False, "error": str(e)})

    def log_message(self, fmt, *args):
        sys.stderr.write("[teikyubi] " + (fmt % args) + "\n")


def main():
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://127.0.0.1:{PORT}/"
    print(f"定休日ツールを起動しました: {url}  (終了は Ctrl+C)")
    print(f"リポジトリ: {REPO_ROOT}" + ("  [試運転: pushしません]" if NO_PUSH else ""))
    if os.environ.get("TEIKYUBI_NO_BROWSER") != "1":
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n終了します")


if __name__ == "__main__":
    main()
