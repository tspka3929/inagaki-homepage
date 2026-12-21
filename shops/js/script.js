const toggleMapBtn = document.getElementById('toggleMapBtn');
const inabMapBox = document.getElementById('inabMapBox');
if (toggleMapBtn && inabMapBox) {
  toggleMapBtn.addEventListener('click', () => {
    const isOpen = toggleMapBtn.getAttribute('aria-expanded') === 'true';
    toggleMapBtn.setAttribute('aria-expanded', String(!isOpen));
    inabMapBox.hidden = isOpen;
    toggleMapBtn.querySelector('span').textContent = isOpen ? '地図を見る' : '地図を閉じる';
  });
}

// 商品一覧のタブ切替（js/products.js のデータを表示）
(function () {
  const root = document.getElementById('productTabs');
  if (!root || typeof PRODUCTS === 'undefined') return;
  const list = root.querySelector('.tab-list');
  const panels = root.querySelector('.tab-panels');
  const yen = (p) => {
    if (p === null || p === undefined || p === '') return null;
    if (typeof p === 'number') return p.toLocaleString('ja-JP') + '円';
    const m = String(p).match(/^([\d,]+)\s*[～〜~]$/);
    return m ? Number(m[1].replace(/,/g, '')).toLocaleString('ja-JP') + '円〜' : String(p);
  };
  const tabs = [];
  PRODUCT_TABS.forEach((name, i) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'tab'; btn.setAttribute('role', 'tab');
    btn.id = 'tab-' + i; btn.setAttribute('aria-controls', 'panel-' + i);
    btn.textContent = name;
    const panel = document.createElement('div');
    panel.className = 'tab-panel'; panel.setAttribute('role', 'tabpanel');
    panel.id = 'panel-' + i; panel.setAttribute('aria-labelledby', btn.id);
    const wrap = document.createElement('div'); wrap.className = 'table-scroll';
    const table = document.createElement('table');
    const photos = typeof PRODUCT_PHOTOS === 'undefined' ? {} : PRODUCT_PHOTOS;
    const items = PRODUCTS.filter((p) => p.cat === name);
    // タブ内に写真つきの商品が1つでもあれば、写真のない商品にも同じ幅の空きを入れて名前をそろえる
    const anyPhoto = items.some((p) => photos[p.name]);
    items.forEach((p) => {
      const tr = table.insertRow();
      const nameCell = tr.insertCell();
      if (anyPhoto) {
        const src = photos[p.name];
        if (src) {
          const a = document.createElement('a');
          a.className = 'zoom thumb'; a.href = src; a.dataset.caption = p.name;
          a.setAttribute('aria-label', p.name + 'の写真を拡大');
          const im = document.createElement('img');
          im.src = src; im.alt = ''; im.loading = 'lazy'; im.width = 48; im.height = 36;
          a.appendChild(im); nameCell.appendChild(a);
        } else {
          const sp = document.createElement('span'); sp.className = 'thumb'; sp.setAttribute('aria-hidden', 'true');
          nameCell.appendChild(sp);
        }
      }
      nameCell.appendChild(document.createTextNode(p.label || p.name));
      const td = tr.insertCell();
      const v = yen(p.price);
      if (v) { td.textContent = v; } else { const s = document.createElement('span'); s.className = 'ask'; s.textContent = 'お問い合わせください'; td.appendChild(s); }
      if (p.unit) { const u = document.createElement('span'); u.className = 'unit'; u.textContent = p.unit; td.appendChild(u); }
    });
    wrap.appendChild(table); panel.appendChild(wrap);
    btn.addEventListener('click', () => select(i));
    btn.addEventListener('keydown', (e) => {
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault();
      const n = (k + tabs.length) % tabs.length;
      select(n); tabs[n].btn.focus();
    });
    list.appendChild(btn); panels.appendChild(panel); tabs.push({ btn, panel });
  });
  function select(n) {
    tabs.forEach((t, i) => {
      t.btn.setAttribute('aria-selected', String(i === n));
      t.btn.tabIndex = i === n ? 0 : -1;
      t.panel.hidden = i !== n;
    });
  }
  select(0);
})();

// 写真のクリックで拡大表示（定休日のお知らせも、この重ね表示を使う）
// openLightbox(画像のURL, 説明, 代わりの文字, PDFのURL) … PDFのURLがあれば「PDFで開く」を表示
// openVideo(動画のURL, 説明, 最初に見せる画像) … 動画を重ねて再生（data-video の付いたリンク）
let openLightbox = null;
let openVideo = null;
(function () {
  if (typeof HTMLDialogElement === 'undefined') return;
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.innerHTML = '<button type="button" class="lb-close" aria-label="閉じる">×</button><img alt=""><video controls playsinline muted preload="none" hidden></video><p class="lb-cap"></p>' +
    '<p class="lb-more" hidden><a class="lb-pdf" target="_blank" rel="noopener">PDFで開く</a></p>';
  document.body.appendChild(dlg);
  const img = dlg.querySelector('img');
  const cap = dlg.querySelector('.lb-cap');
  const more = dlg.querySelector('.lb-more');
  const pdf = dlg.querySelector('.lb-pdf');
  const video = dlg.querySelector('video');
  const stopVideo = () => { video.pause(); video.removeAttribute('src'); video.load(); };
  openLightbox = function (src, caption, alt, pdfUrl) {
    stopVideo(); video.hidden = true; img.hidden = false;
    img.src = src;
    cap.textContent = caption || '';
    img.alt = alt || caption || '';
    more.hidden = !pdfUrl;
    if (pdfUrl) pdf.href = pdfUrl; else pdf.removeAttribute('href');
    dlg.classList.toggle('doc', !!pdfUrl);
    dlg.showModal();
  };
  openVideo = function (src, caption, poster) {
    img.hidden = true; img.removeAttribute('src');
    cap.textContent = caption || '';
    more.hidden = true; dlg.classList.remove('doc');
    video.hidden = false;
    if (poster) video.poster = poster; else video.removeAttribute('poster');
    video.src = src;
    dlg.showModal();
    const p = video.play(); // 押した直後なので、そのまま再生できる（音声なし）
    if (p && p.catch) p.catch(() => {}); // 再生できなければ ▶ を押してもらう
  };
  dlg.addEventListener('close', stopVideo);
  document.querySelectorAll('a[data-video]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const t = a.querySelector('img');
      openVideo(a.getAttribute('href'), a.dataset.caption || '', t ? t.currentSrc || t.src : '');
    });
  });
  document.querySelectorAll('a.zoom').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const t = a.querySelector('img');
      const fig = a.closest('figure');
      const fc = fig ? fig.querySelector('figcaption') : null;
      openLightbox(a.getAttribute('href'), a.dataset.caption || (fc ? fc.textContent : ''), t ? t.alt : '');
    });
  });
  // 写真と「PDFで開く」以外（背景・×ボタン）のクリックで閉じる
  dlg.addEventListener('click', (e) => { if (e.target !== img && e.target !== pdf && e.target !== video) dlg.close(); });
  pdf.addEventListener('click', () => dlg.close());
})();

// 定休日の横に「今月の定休日」「来月の定休日」のリンクを表示
// teikyubi/（店ごとのフォルダ）/YYYY-MM.pdf がある月だけ表示する
// （PDFと表示用の画像 YYYY-MM.png は、定休日のお知らせ作成画面 inagaki-teikyubi で作成・配置）
// 画像があれば、押したときに写真と同じように重ねて表示する。画像がなければPDFを開く。
(function () {
  const boxes = document.querySelectorAll('[data-hol]');
  if (!boxes.length || !window.fetch) return;
  // 日本時間での今月・来月
  const p = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric' })
    .formatToParts(new Date());
  const y = Number(p.find((x) => x.type === 'year').value);
  const m = Number(p.find((x) => x.type === 'month').value);
  const months = [
    { label: '今月の定休日', y: y, m: m },
    { label: '来月の定休日', y: m === 12 ? y + 1 : y, m: m === 12 ? 1 : m + 1 },
  ];
  boxes.forEach((box) => {
    const base = box.dataset.hol;
    const checks = months.map((mo) => {
      const name = mo.y + '-' + String(mo.m).padStart(2, '0');
      const url = base + name + '.pdf';
      const img = base + name + '.png';
      const head = (u) => fetch(u, { method: 'HEAD', cache: 'no-cache' }).then((r) => r.ok).catch(() => false);
      return head(url).then((ok) => (ok ? head(img).then((hasImg) => ({ mo: mo, url: url, img: hasImg ? img : '' })) : null));
    });
    Promise.all(checks).then((found) => {
      found.forEach((f) => {
        if (!f) return;
        const a = document.createElement('a');
        a.className = 'hol-link';
        a.href = f.url; a.target = '_blank'; a.rel = 'noopener';
        a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
        a.appendChild(document.createTextNode(f.mo.label + '（' + f.mo.m + '月）'));
        a.setAttribute('aria-label', f.mo.label + '（' + f.mo.y + '年' + f.mo.m + '月）');
        if (f.img) {
          a.addEventListener('click', (e) => {
            if (!openLightbox) return; // 重ね表示が使えないブラウザでは、そのままPDFを開く
            e.preventDefault();
            const title = box.closest('.shop, section');
            const h = title ? title.querySelector('h2, h3') : null;
            const shopName = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
            openLightbox(f.img + '?v=' + Date.now(), f.mo.y + '年' + f.mo.m + '月の定休日',
              (shopName ? shopName + ' ' : '') + f.mo.y + '年' + f.mo.m + '月 定休日のお知らせ', f.url);
          });
        }
        box.appendChild(a);
      });
    });
  });
})();

// 営業時間の横に「営業中」「本日定休日」などを表示（日本時間・定休日は hours.js）
(function () {
  const SD = window.ShopDays;
  const boxes = document.querySelectorAll('[data-today]');
  if (!SD || !boxes.length || !window.fetch) return;
  async function show(box) {
    const shop = box.dataset.today;
    if (!SD.SHOPS[shop]) return;
    const t = SD.now();
    const cfg = SD.hours(shop, t);   // 曜日ごとの営業時間
    const open = SD.toMin(cfg.open), close = SD.toMin(cfg.close);
    let cls, text, sub = '';
    if (await SD.isClosed(shop, t)) {
      cls = 'is-closed'; text = '本日定休日';
    } else if (t.min < open) {
      cls = 'is-off'; text = '本日 ' + cfg.open.replace(/^0/, '') + 'から営業';
    } else if (t.min < close) {
      cls = 'is-open'; text = '営業中'; sub = '（' + cfg.close + 'まで）';
    } else {
      cls = 'is-off'; text = '本日の営業は終了しました';
    }
    // 定休日・営業終了後は、次の営業日も出す
    if (cls === 'is-closed' || t.min >= close) {
      const n = await SD.nextOpen(shop, t);
      if (n) sub = '次の営業日 ' + SD.label(n);
    }
    box.className = 'today-status ' + cls;
    box.textContent = text;
    if (sub) { const s = document.createElement('small'); s.textContent = sub; box.appendChild(s); }
    box.hidden = false;
  }
  const run = () => boxes.forEach(show);
  run();
  setInterval(run, 60 * 1000);
})();
