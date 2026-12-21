// デザインの切り替え（いつもの／今風）と、今風デザインで使う動き
// トップページ・店舗ページの両方で読み込みます。選んだデザインはブラウザに記憶します。
(function () {
  var KEY = "inagaki-design";
  var root = document.documentElement;

  // ページ上部の切り替えボタン
  var bar = document.createElement("div");
  bar.className = "ds-bar";
  bar.innerHTML = '<span class="ds-lbl">デザイン</span>' +
    '<div class="ds-sw" role="group" aria-label="デザインの切り替え">' +
    '<i class="ds-knob" aria-hidden="true"></i>' +
    '<button type="button" data-v="classic">いつもの</button>' +
    '<button type="button" data-v="trend">今風</button></div>';
  document.body.insertBefore(bar, document.body.firstChild);
  var btns = bar.querySelectorAll("button");

  // 見出しの文字を1文字ずつに分ける（今風のとき、1文字ずつ現れる演出に使う）
  var splits = document.querySelectorAll("[data-split]");
  splits.forEach(function (el) {
    var n = 0;
    var sr = document.createElement("span");
    sr.className = "ds-sr";
    sr.textContent = el.textContent.replace(/\s+/g, " ").trim();
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 1 && c.tagName.toLowerCase() !== "svg") return walk(c);
        if (c.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        Array.from(c.textContent).forEach(function (ch) {
          if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
          var s = document.createElement("span");
          s.className = "ch"; s.textContent = ch; s.setAttribute("aria-hidden", "true");
          s.style.setProperty("--n", n++);
          frag.appendChild(s);
        });
        node.replaceChild(frag, c);
      });
    })(el);
    el.insertBefore(sr, el.firstChild);
  });
  function replay() {
    splits.forEach(function (el) { el.classList.remove("play"); void el.offsetWidth; el.classList.add("play"); });
  }

  function set(v, save) {
    root.classList.toggle("trend", v === "trend");
    btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === v)); });
    if (save) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    if (v === "trend") replay();
  }
  btns.forEach(function (b) { b.addEventListener("click", function () { set(b.dataset.v, true); }); });
  // 最初は「今風」。前に「いつもの」を選んだ人だけ「いつもの」で開く（各ページの <head> の1行も同じ決まり）
  var cur = "trend";
  try { if (localStorage.getItem(KEY) === "classic") cur = "classic"; } catch (e) {}
  set(cur, false);

  // スクロールで、ふわっと表示（見た目が変わるのは今風のときだけ）
  var sel = "h2, section > .w > .lead, .card, .note, a.shop, #company table, form, .half, .shop-head, .facts, .pic, .photos > .ph, .tabs, .way, .bank, .job";
  var els = Array.prototype.slice.call(document.querySelectorAll(sel));
  els.forEach(function (el) {
    el.classList.add("rv");
    // 同じ並びの要素は、少しずつ遅らせる
    var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.matches(sel); });
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 90 + "ms");
  });
  if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("on"); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach(function (el) { io.observe(el); });
})();
