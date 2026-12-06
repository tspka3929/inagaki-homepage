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
      nameCell.appendChild(document.createTextNode(p.name));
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

// 写真のクリックで拡大表示
(function () {
  const links = document.querySelectorAll('a.zoom');
  if (!links.length || typeof HTMLDialogElement === 'undefined') return;
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.innerHTML = '<button type="button" class="lb-close" aria-label="閉じる">×</button><img alt=""><p class="lb-cap"></p>';
  document.body.appendChild(dlg);
  const img = dlg.querySelector('img');
  const cap = dlg.querySelector('.lb-cap');
  links.forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const t = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = t ? t.alt : '';
      const fig = a.closest('figure');
      const fc = fig ? fig.querySelector('figcaption') : null;
      cap.textContent = a.dataset.caption || (fc ? fc.textContent : '');
      if (!img.alt) img.alt = cap.textContent;
      dlg.showModal();
    });
  });
  // 写真以外（背景・×ボタン）のクリックで閉じる
  dlg.addEventListener('click', (e) => { if (e.target !== img) dlg.close(); });
})();
