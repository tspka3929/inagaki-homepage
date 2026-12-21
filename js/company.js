// 受信用メールアドレス（FormSubmit経由で届きます）※仮の宛先
// 最初の送信で、このアドレスにFormSubmitから確認メールが届くので、有効化してください
var MAIL_TO = "tspka3929@gmail.com";

var f = document.getElementById("f");
var note = document.getElementById("note");
// 電話連絡「可」のときは、電話番号と電話可能な曜日（1つ以上）を必須にする
function toggleTel() {
  var ok = f.querySelector("input[name='電話連絡']:checked").value === "可";
  document.getElementById("telbox").style.display = ok ? "block" : "none";
  f.querySelector("input[name='電話番号']").required = ok;
  var days = f.querySelectorAll("input[name='曜日']");
  var any = f.querySelector("input[name='曜日']:checked");
  days[0].setCustomValidity(ok && !any ? "電話可能な曜日を1つ以上選んでください。" : "");
}
f.addEventListener("change", toggleTel);
toggleTel();

// 電話可能な曜日：「いつでも」を選んだら、ほかの曜日は外す（ほかの曜日を選んだら「いつでも」を外す）
f.addEventListener("change", function (e) {
  var t = e.target;
  if (t.name !== "曜日" || !t.checked) return;
  f.querySelectorAll("input[name='曜日']").forEach(function (c) {
    if (c !== t && (t.value === "いつでも" || c.value === "いつでも")) c.checked = false;
  });
});

f.addEventListener("submit", function (e) {
  e.preventDefault();
  var d = new FormData(f), data = {};
  d.forEach(function (v, k) { if (k !== "曜日") data[k] = v; });
  data["曜日"] = d.getAll("曜日").join("・") || "指定なし";
  if (data["電話連絡"] !== "可") { delete data["電話番号"]; delete data["時間帯"]; delete data["曜日"]; }
  data["_subject"] = "【HPお問い合わせ】" + data["お名前"];
  data["_captcha"] = "false";
  data["_template"] = "table";
  var btn = f.querySelector("button");
  btn.disabled = true; note.textContent = "送信中です…";
  fetch("https://formsubmit.co/ajax/" + MAIL_TO, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(data)
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (j.success === "true" || j.success === true) {
      note.textContent = "送信しました。お問い合わせありがとうございます。";
      f.reset(); toggleTel();
    } else { throw new Error(); }
  }).catch(function () {
    note.textContent = "送信に失敗しました。時間をおいて再度お試しください。";
  }).then(function () { btn.disabled = false; });
});

// 背景の矢印：手に持ったコンテナから右へ、いろいろな店舗・倉庫へ伸びる（今風デザインのとき）
// 「市場から、まっすぐ。」を押すと、もう一度伸びる
(function () {
  var WAIT = 2200; // 最初の表示だけ、赤い丸を待つ時間（ミリ秒）。押したときは待たずに伸ばす
  // [角度, 長さの目安（画面の端までの割合）, 出るまでの遅れ（秒）, 濃さ, 太さ, 行き先の絵, 絵の大きさ]
  // 行き先の絵が文字やロゴに重なるときは、重ならない場所まで角度と長さを自動でずらす。場所がなければその矢印は出さない
  var RAYS = [
    [0, .90, 0, .26, 8, "yard", 1.15], [-32, .95, .12, .22, 7, "store", 1.25], [33, .94, .16, .22, 7, "depot", 1.2],
    [-9, .97, .28, .20, 6, "shop", 1.2], [-20, .72, .42, .17, 5, "grill", 1.05], [10, .97, .34, .20, 6, "house", 1.1],
    [-60, .95, .22, .20, 6, "house", 1.15], [-45, .80, .62, .16, 4, "tower", .95], [21, .64, .55, .17, 5, "shop", .9],
    [48, .72, .46, .16, 4, "grill", 1.15], [64, .93, .26, .20, 6, "yard", 1], [79, .60, .58, .16, 4, "shop", 1.1], [-77, .78, .50, .16, 4, "house", .9]
  ];
  var LINE = '<g stroke="#7fb4cd" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">';
  var P = 'fill="#d9ecf4"', F = 'fill="#fff"', N = 'fill="none" stroke-width="1.6"';
  // 行き先の絵：[幅, 高さ, 絵]
  var PLACES = {
    // 日よけのある小さな店
    shop: [44, 41, "<path " + F + ' d="M4 15V40H40V15Z"/><path ' + P + ' d="M6 3H38L43 16H1Z"/><path ' + N + ' d="M14 3L12 16M22 3V16M30 3L32 16"/><path ' + P + ' stroke-width="1.6" d="M9 22H21V31H9ZM26 22H35V40H26Z"/>'],
    // のれんとちょうちんの焼肉店
    grill: [42, 43, "<path " + F + ' d="M4 12H38V42H4Z"/><path ' + P + ' d="M7 3H35L41 12H1Z"/><path ' + N + ' d="M12 27V42M26 27V42"/><path ' + P + ' stroke-width="1.6" d="M10 18H28V27H10ZM16 18V27M22 18V27"/><ellipse cx="33" cy="24" rx="2.6" ry="4" ' + P + ' stroke-width="1.6"/>'],
    // 大きめのスーパー
    store: [76, 40, "<path " + F + ' d="M2 11H74V39H2Z"/><rect x="21" y="2" width="34" height="12" rx="2" ' + P + "/><path " + P + ' stroke-width="1.6" d="M8 20H27V31H8ZM49 20H68V31H49Z"/><path ' + N + ' d="M32 39V20H44V39M38 20V39"/>'],
    // 倉庫
    depot: [72, 47, "<path " + F + ' d="M2 46V16L36 3L70 16V46Z"/><path ' + P + ' stroke-width="1.6" d="M16 22H56V46H16ZM16 30H56M16 38H56"/><path ' + N + ' d="M32 13H40"/>'],
    // ストックヤード（屋根の下にコンテナ）
    yard: [66, 45, "<path " + P + ' d="M8 3H58L65 12H1Z"/><path ' + N + ' stroke-width="2.2" d="M6 12V44M60 12V44M2 44H64"/><path ' + F + ' stroke-width="1.8" d="M11 33H31V44H11ZM11 22H31V33H11ZM35 33H55V44H35Z"/><path ' + N + ' d="M17 37V40M21 37V40M25 37V40M17 26V29M21 26V29M25 26V29M41 37V40M45 37V40M49 37V40"/>'],
    // ビル
    tower: [38, 58, "<path " + F + ' d="M3 2H35V57H3Z"/><path ' + P + ' stroke-width="1.6" d="M9 9H16V16H9ZM22 9H29V16H22ZM9 22H16V29H9ZM22 22H29V29H22ZM9 35H29V40H9ZM14 46H24V57H14Z"/>'],
    // 小さな店
    house: [30, 32, "<path " + F + ' d="M4 31V13H26V31Z"/><path ' + P + ' d="M15 2L29 13H1Z"/><path ' + P + ' stroke-width="1.6" d="M12 20H19V31H12Z"/>']
  };
  // 始まりの点に置くイラスト：コンテナの山と、コンテナを持つ人（地面は縦66）
  // 肉のパックが入った網目のコンテナ3段
  var CARGO = LINE +
    '<path fill="#d9ecf4" stroke-width="1.8" d="M-51 27V24Q-51 21 -48 21H-35Q-32 21 -32 24V27ZM-28 27V24Q-28 21 -25 21H-12Q-9 21 -9 24V27Z"/>' + // 肉のパック
    [27, 40, 53].map(function (y) { // コンテナ（1段の高さ13）
      var slits = [-49, -45, -41, -19, -15, -11].map(function (x) { return "M" + x + " " + (y + 5) + "V" + (y + 9); }).join("");
      return '<rect x="-55" y="' + y + '" width="50" height="13" rx="2" fill="#fff"/><path fill="none" stroke-width="1.6" d="' + slits + '"/>' +
        '<rect x="-36" y="' + (y + 4.5) + '" width="12" height="5" rx="1" fill="#d9ecf4" stroke="none"/>';
    }).join("") + "</g>";
  // コンテナを持つ人（帽子と前かけ）
  var ARM = "M108 30L114 41H131";
  var HAND = LINE +
    "<path " + P + ' d="M101 44H115V66H109.5V51H106.5V66H101Z"/>' + // 足
    "<path " + F + ' d="M100 46V31Q100 23 108 23Q116 23 116 31V46Z"/>' + // 体
    '<circle cx="108" cy="14" r="6.5" ' + F + "/><path " + P + ' d="M101.5 12Q102 6 108 6Q114 6 114.5 12H119"/>' + // 頭と帽子
    "<path " + P + ' stroke="none" d="M107 33H114.9V44.9H107Z"/>' + // 前かけ
    '<g transform="translate(-4 0)"><path ' + P + ' stroke-width="1.8" d="M127 30V27.5Q127 25 129.5 25H134Q136.5 25 136.5 27.5V30ZM139.5 30V27.5Q139.5 25 142 25H146.5Q149 25 149 27.5V30Z"/>' + // 肉のパック
    '<rect x="123" y="30" width="30" height="13" rx="2" ' + F + "/><path " + N + ' d="M131 34.5V38.5M134.5 34.5V38.5M138 34.5V38.5M141.5 34.5V38.5M145 34.5V38.5"/></g>' +
    '<path fill="none" stroke-width="7" d="' + ARM + '"/><path fill="none" stroke="#fff" stroke-width="3" d="' + ARM + '"/></g>';
  var SCENE_W = 113, OX = 97, OY = 36; // イラスト全体の幅と、矢印の始まり（持っているコンテナ）の位置
  var hero = document.querySelector(".hero");
  var svg = document.querySelector(".hero .rays");
  var go = document.querySelector(".t-hand .go");
  if (!hero || !svg || !go) return;

  function anims() { return svg.getAnimations ? svg.getAnimations({ subtree: true }) : []; }

  // 絵を重ねたくない場所（見出し・ロゴ・説明文・ボタン）の四角。[左, 上, 右, 下]
  function blocks(b) {
    var out = [];
    function add(r, p) { if (r.width) out.push([r.left - b.left - p, r.top - b.top - p, r.right - b.left + p, r.bottom - b.top + p]); }
    var l1 = hero.querySelector(".t-big .l1"), ch = l1 ? l1.querySelectorAll(".ch") : [];
    if (ch.length) { // 1文字ずつ動いている途中でも、止まったときの位置で測る
      var r = l1.getBoundingClientRect(), z = ch[ch.length - 1];
      add({ left: r.left, top: r.top, right: r.left + z.offsetLeft + z.offsetWidth - ch[0].offsetLeft, bottom: r.bottom, width: 1 }, 6);
    }
    hero.querySelectorAll(".scrib, .t-hand .go, .company .brush, .company .seal, .btn").forEach(function (e) { add(e.getBoundingClientRect(), 8); });
    hero.querySelectorAll("small, .catch, .in > p:not([class])").forEach(function (e) {
      var g = document.createRange(); g.selectNodeContents(e);
      Array.prototype.forEach.call(g.getClientRects(), function (q) { add(q, 8); });
    });
    return out;
  }
  function hit(a, c) { return a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]; }
  // 始点から d まで伸びる線が、四角 c を通るか
  function cross(x, y, cx, sy, d, c) {
    for (var i = 0; i <= d; i += 6) { var px = x + cx * i, py = y + sy * i; if (px > c[0] && px < c[2] && py > c[1] && py < c[3]) return true; }
    return false;
  }

  function draw() {
    var b = hero.getBoundingClientRect(), t = go.getBoundingClientRect();
    if (!t.width) return; // 「いつもの」デザインのときは描かない
    var W = b.width, H = b.height, M = 12;
    // イラストの位置：パソコンは文字のすぐ右、スマホは画面の左はし（文字に当たらない大きさにする）
    var sp = window.matchMedia("(max-width:760px)").matches;
    var left = sp ? 14 : t.right - b.left + 14;
    var vs = sp ? Math.min(.9, (t.left - b.left - left - 12) / SCENE_W) : Math.max(.7, Math.min(1.05, W / 1140));
    var x = left + OX * vs;
    var y = (t.top + t.bottom) / 2 - b.top;
    var size = Math.max(.55, Math.min(1, W / 1100));
    var now = anims().reduce(function (m, a) { return Math.max(m, a.currentTime || 0); }, 0); // いちばん進んでいる動きの時刻
    var ng = blocks(b), put = [];
    ng.push([left - 6, y - 40 * vs, left + SCENE_W * vs + 10, y + 34 * vs]);

    // 矢印ごとに、行き先の絵が重ならない場所を探す
    RAYS.forEach(function (r) {
      var pl = PLACES[r[5]], w = pl[0] * r[6] * size, h = pl[1] * r[6] * size;
      [0, 3, -3, 6, -6, 9, -9].some(function (da) {
        var a = (r[0] + da) * Math.PI / 180, cx = Math.cos(a), sy = Math.sin(a);
        // 絵の中心が行ける、いちばん遠い所
        var far = Math.min((W - M - w / 2 - x) / cx, sy > 0 ? (H - M - h / 2 - y) / sy : sy < 0 ? (y - M - h / 2) / -sy : Infinity);
        var tries = [];
        for (var f = .3; f <= 1.001; f += .02) tries.push(f);
        tries.sort(function (p, q) { return Math.abs(p - r[1]) - Math.abs(q - r[1]); });
        return tries.some(function (f) {
          var d = far * f, px = x + cx * d, py = y + sy * d, box = [px - w / 2, py - h / 2, px + w / 2, py + h / 2];
          // 矢印の先は、絵の手前で止める
          var len = d - Math.min(w / 2 / Math.max(cx, .001), h / 2 / Math.max(Math.abs(sy), .001)) - 7 * size;
          if (len < 110 * size) return false;
          if (ng.some(function (c) { return hit(box, c); })) return false;
          var pad = [box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 8];
          if (put.some(function (o) { return hit(pad, o.box) || cross(x, y, cx, sy, len, o.box) || cross(x, y, o.cx, o.sy, o.len, box); })) return false;
          put.push({ r: r, deg: r[0] + da, cx: cx, sy: sy, len: Math.round(len), box: box, pl: pl, s: r[6] * size });
          return true;
        });
      });
    });

    var out = '<defs><linearGradient id="ray-g"><stop offset="0" stop-opacity=".15"/><stop offset="1"/></linearGradient></defs>', shops = "";
    put.forEach(function (o) {
      var r = o.r, w = r[4] * size / 2, hl = (16 + r[4] * 3) * size, hw = (7 + r[4] * 1.3) * size, body = o.len - hl * .7;
      out += '<g transform="translate(' + x + " " + y + ") rotate(" + o.deg + ')" opacity="' + r[3] + '">' +
        '<g class="ray" style="--len:' + o.len + "px;--dl:" + r[2] + 's">' +
        '<path class="ln" fill="url(#ray-g)" d="M0 -.4L' + body + " " + -w + "V" + w + 'L0 .4Z"/>' +
        '<path class="hd" d="M0 0L' + -hl + " " + -hw + "L" + -hl * .7 + " 0L" + -hl + " " + hw + 'Z"/></g></g>';
      shops += '<g transform="translate(' + o.box[0] + " " + o.box[1] + ") scale(" + o.s + ')"><g class="place" style="--dl:' + r[2] + 's">' + LINE + o.pl[2] + "</g></g></g>";
    });
    svg.innerHTML = out + shops + '<g transform="translate(' + left + " " + (y - OY * vs) + ") scale(" + vs + ')">' +
      '<g class="cargo"><g transform="translate(56 0)">' + CARGO + '</g><g transform="translate(-37 0)">' + HAND + "</g></g></g>";
    // 画面の大きさが変わって描き直したときは、動きの続きから
    if (now) anims().forEach(function (a) { a.currentTime = now; });
  }

  draw();
  if ("ResizeObserver" in window) new ResizeObserver(draw).observe(hero);
  else window.addEventListener("resize", draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  go.addEventListener("click", function () {
    anims().forEach(function (a) { a.currentTime = WAIT; });
  });
})();
