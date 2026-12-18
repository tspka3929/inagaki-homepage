// ご予約・お取り寄せ ③入力フォーム
// 商品は products.js（xlsxから自動作成）をそのまま使います。送信は FormSubmit 経由でメールに届きます。
(function () {
  // 受信用メールアドレス（トップページのお問い合わせと同じ宛先）※仮の宛先
  const MAIL_TO = 'tspka3929@gmail.com';

  const form = document.getElementById('of');
  if (!form || typeof PRODUCTS === 'undefined') return;
  const body = document.getElementById('of-body');
  const sum = document.getElementById('of-sum');
  const note = document.getElementById('of-note');

  // 入力フォームの画面を開く・閉じる（閉じても入力内容は残る）
  const win = document.getElementById('of-dlg');
  document.getElementById('of-open').addEventListener('click', () => { win.showModal(); win.scrollTop = 0; });
  win.querySelector('.of-x').addEventListener('click', () => win.close());

  const yen = (n) => n.toLocaleString('ja-JP') + '円';
  const isKg = (p) => typeof p.price === 'string' && /\/\s*kg/i.test(p.price);
  const priceText = (p) => {
    if (typeof p.price === 'number') return yen(p.price);
    if (p.price === null || p.price === undefined || p.price === '') return 'お問い合わせ';
    return String(p.price);
  };

  // タブの順に並べる（どのタブにも入っていない商品は最後に）
  const tabs = typeof PRODUCT_TABS === 'undefined' ? [] : PRODUCT_TABS;
  const groups = tabs.map((t) => [t, PRODUCTS.filter((p) => p.cat === t)]);
  const rest = PRODUCTS.filter((p) => !tabs.includes(p.cat));
  if (rest.length) groups.push(['その他', rest]);

  const rows = [];
  groups.forEach(([cat, items]) => {
    if (!items.length) return;
    const ct = body.insertRow(); ct.className = 'of-cat';
    const th = document.createElement('th'); th.colSpan = 4; th.textContent = cat; ct.appendChild(th);
    items.forEach((p) => {
      const kg = isKg(p);
      const tr = body.insertRow();
      const name = tr.insertCell(); name.className = 'of-name'; name.textContent = p.label || p.name;
      const price = tr.insertCell(); price.className = 'of-price'; price.textContent = priceText(p);
      if (p.unit) { const u = document.createElement('small'); u.textContent = p.unit; price.appendChild(u); }
      const qc = tr.insertCell(); qc.className = 'of-qty';
      const qty = document.createElement('input');
      qty.type = 'number'; qty.min = '0'; qty.max = kg ? '1' : '99'; qty.step = '1';
      qty.inputMode = 'numeric'; qty.placeholder = '0';
      qty.setAttribute('aria-label', p.name + 'の数量' + (kg ? '（0か1）' : ''));
      qc.appendChild(qty);
      const nc = tr.insertCell(); nc.className = 'of-memo';
      const memo = document.createElement('input');
      memo.type = 'text'; memo.maxLength = 100;
      memo.placeholder = kg ? '約○kg（必須）' : '備考';
      memo.setAttribute('aria-label', p.name + 'の備考' + (kg ? '（おおよその重さ）' : ''));
      nc.appendChild(memo);
      rows.push({ p, kg, tr, qty, memo });
    });
  });

  const count = (r) => {
    const n = Math.floor(Number(r.qty.value));
    return Number.isFinite(n) && n > 0 ? Math.min(n, r.kg ? 1 : 99) : 0;
  };

  function update() {
    const picked = rows.filter((r) => count(r) > 0);
    rows.forEach((r) => {
      const on = count(r) > 0;
      r.tr.classList.toggle('on', on);
      // 重さで金額が決まる商品は、備考におおよその重さ（数字）が必須
      const need = r.kg && on;
      r.memo.required = need;
      r.memo.setCustomValidity(need && !/[0-9０-９]/.test(r.memo.value) ? 'おおよその重さを入力してください（例：約1.5kg）' : '');
    });
    sum.textContent = '';
    if (!picked.length) {
      const p = document.createElement('p'); p.className = 'of-empty';
      p.textContent = '選択中の商品はありません。上の表に数量を入力してください。';
      sum.appendChild(p); return;
    }
    const h = document.createElement('p'); h.className = 'of-sum-h';
    h.textContent = '選択中の商品（' + picked.length + '点）';
    sum.appendChild(h);
    const ul = document.createElement('ul');
    let total = 0;
    picked.forEach((r) => {
      const n = count(r);
      const li = document.createElement('li');
      const a = document.createElement('span'); a.className = 'of-l';
      a.textContent = r.p.name + (r.kg ? '' : '　× ' + n);
      const b = document.createElement('span'); b.className = 'of-r';
      if (typeof r.p.price === 'number') { total += r.p.price * n; b.textContent = yen(r.p.price * n); }
      else { b.textContent = r.kg ? '重さにより決定' : 'お問い合わせ'; }
      li.append(a, b);
      if (r.memo.value.trim()) { const m = document.createElement('small'); m.textContent = '備考：' + r.memo.value.trim(); li.appendChild(m); }
      ul.appendChild(li);
    });
    sum.appendChild(ul);
    const t = document.createElement('p'); t.className = 'of-total';
    t.innerHTML = '<span>合計金額（目安）</span><b></b>';
    t.querySelector('b').textContent = yen(total);
    sum.appendChild(t);
    // 大事な注意：送料は常に合計に含まれないので、商品を選んでいる間はいつも表示する
    const s = document.createElement('p'); s.className = 'of-aside';
    s.textContent = '※ 重さで金額が決まる商品・お問い合わせの商品、および、送料は、合計に含まれていません。金額は折り返しのご連絡でお伝えします。';
    sum.appendChild(s);
  }

  body.addEventListener('input', () => { update(); if (typeof recv === 'function') recv(); });
  // 数量は整数に、kg単価の商品は 0 か 1 にそろえる
  body.addEventListener('change', (e) => {
    const r = rows.find((x) => x.qty === e.target);
    if (!r) return;
    r.qty.value = r.qty.value === '' ? '' : String(count(r));
    update();
  });

  // 受け取り方法：店頭なら受け取り希望日（必須）、配送なら配送先住所（必須）とお届け希望日（任意）
  const SHOP = 'inagaki-shoten';
  const SD = window.ShopDays;
  const dateBox = form.querySelector('.of-date');
  const dateIn = dateBox.querySelector('input');
  const dateNote = dateBox.querySelector('.of-date-note');
  const addrBox = form.querySelector('.of-addr');
  const meatAlert = form.querySelector('.of-meat-alert');
  const addrIn = addrBox.querySelector('input');
  const method = () => (form.querySelector("input[name='受け取り方法']:checked") || {}).value || '';
  function recv() {
    const m = method();
    dateBox.hidden = !m;
    addrBox.hidden = m !== '配送';
    addrIn.required = m === '配送';
    dateIn.required = m === '店頭受け取り';
    dateBox.querySelector('.of-date-t').textContent = m === '配送' ? 'お届け希望日' : '受け取り希望日';
    const tag = dateBox.querySelector('.of-date-req');
    tag.className = (m === '配送' ? 'opt' : 'req') + ' of-date-req';
    tag.textContent = m === '配送' ? '任意' : '必須';
    if (SD) dateIn.min = SD.iso(earliest());
    const notes = [];
    if (m === '店頭受け取り') notes.push('※ 定休日はお選びいただけません。');
    if (m === '配送') notes.push('※ 地域によってはご希望に添えない場合があります。');
    dateNote.textContent = notes.join('');
    // 国産牛・国産ハーブ豚を選んでいるときは、色付きの囲みで知らせる
    const meat = !!SD && meatPicked();
    meatAlert.hidden = !meat;
    if (meat) {
      meatAlert.textContent = '';
      const p1 = document.createElement('p');
      p1.textContent = '※ 国産牛・国産ハーブ豚はご用意に1週間ほどかかります。' + SD.label(earliest()) + '以降をお選びください。';
      const p2 = document.createElement('p');
      p2.textContent = 'キムチなど、すぐにご用意できる商品をお早めに受け取りたい場合は、国産牛・国産ハーブ豚とは別々にご注文いただくとスムーズです。';
      meatAlert.append(p1, p2);
    }
    checkDate();
  }
  // 店頭受け取りの日が定休日なら、送信できないようにする
  // 国産牛・国産ハーブ豚はすぐに用意できないので、希望日は1週間先から（ほかは明日から）
  const MEAT_TABS = ['国産牛', '国産ハーブ豚'];
  const MEAT_DAYS = 7;
  const meatPicked = () => rows.some((r) => count(r) > 0 && MEAT_TABS.includes(r.p.cat));
  const earliest = () => SD.add(SD.now(), meatPicked() ? MEAT_DAYS : 1);
  async function checkDate() {
    dateIn.setCustomValidity('');
    if (!SD || !method() || !dateIn.value) return;
    const day = SD.parse(dateIn.value);
    const min = earliest();
    if (SD.iso(day) < SD.iso(min)) {
      dateIn.setCustomValidity(meatPicked()
        ? '国産牛・国産ハーブ豚はご用意に1週間ほどかかります。' + SD.label(min) + '以降をお選びください。'
        : SD.label(min) + '以降をお選びください。');
      return;
    }
    if (method() === '店頭受け取り' && await SD.isClosed(SHOP, day)) dateIn.setCustomValidity(SD.label(day) + 'は定休日です。別の日をお選びください。');
  }
  form.addEventListener('change', (e) => {
    if (e.target.name === '受け取り方法') recv();
    if (e.target === dateIn) checkDate();
  });
  form.addEventListener('reset', () => setTimeout(recv));
  recv();

  form.querySelector('.of-clear').addEventListener('click', () => {
    if (!confirm('入力した内容をすべて消しますか？')) return;
    form.reset(); note.textContent = ''; update();
  });

  // 商品が1つも選ばれていないときは、お客様情報の入力チェックより先に知らせる
  form.querySelector('.of-send').addEventListener('click', (e) => {
    if (rows.some((r) => count(r) > 0)) return;
    e.preventDefault();
    note.textContent = '商品の数量を1つ以上入力してください。';
    rows[0].qty.focus();
  });

  const dlg = document.getElementById('of-confirm');
  const dlgBody = dlg.querySelector('.of-confirm-body');
  let pending = null;

  // 受付番号（例：20261211-1432-7K3Q）…メールの件名にも入れて、受信メールを記録として探しやすくする
  const receiptNo = (d) => {
    const z = (n) => String(n).padStart(2, '0');
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + '-' + rnd;
  };
  const stamp = (d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
    String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');

  // 送信ボタン → 入力チェック → 確認画面
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await checkDate();
    const picked = rows.filter((r) => count(r) > 0);
    if (!picked.length) {
      note.textContent = '商品の数量を1つ以上入力してください。';
      rows[0].qty.focus(); return;
    }
    if (!form.reportValidity()) return;
    note.textContent = '';
    const f = new FormData(form);
    let total = 0;
    const lines = picked.map((r) => {
      const n = count(r);
      let s = '・' + r.p.name + '（' + priceText(r.p) + (r.p.unit || '') + '）';
      if (r.kg) s += ' 希望';
      else s += ' × ' + n;
      if (typeof r.p.price === 'number') { total += r.p.price * n; s += ' ＝ ' + yen(r.p.price * n); }
      if (r.memo.value.trim()) s += ' ／ 備考：' + r.memo.value.trim();
      return s;
    });
    const data = {
      'お名前': f.get('お名前'),
      '電話番号': f.get('電話番号'),
      '受け取り方法': method() === '配送' ? '配送' : '店頭で受け取り（稲垣商店）',
      'ご注文内容': lines.join('\n'),
      '合計金額（目安）': yen(total) + (picked.some((r) => typeof r.p.price !== 'number') ? '（重さで決まる商品・お問い合わせの商品、送料は含まず）' : '（送料は含まず）')
    };
    const dateKey = method() === '配送' ? 'お届け希望日' : '受け取り希望日';
    const day = dateIn.value && SD ? SD.parse(dateIn.value) : null;
    data[dateKey] = day ? day.y + '年' + SD.label(day) : (dateIn.value || '（指定なし）');
    if (method() === '配送') data['配送先住所'] = f.get('配送先住所');
    const mail = String(f.get('email') || '').trim();
    data['メールアドレス'] = mail || '（なし）';
    data['その他（備考）'] = String(f.get('その他') || '').trim() || '（なし）';
    if (mail) data.email = mail;
    pending = data;

    // 確認画面の中身（商品とお客様情報）
    dlgBody.textContent = '';
    const sec = (title) => { const h = document.createElement('h5'); h.textContent = title; dlgBody.appendChild(h); };
    sec('選択した商品（' + picked.length + '点）');
    dlgBody.appendChild(sum.querySelector('ul').cloneNode(true));
    dlgBody.appendChild(sum.querySelector('.of-total').cloneNode(true));
    dlgBody.appendChild(sum.querySelector('.of-aside').cloneNode(true));
    sec('お客様情報');
    const dl = document.createElement('dl');
    ['お名前', '電話番号', '受け取り方法', dateKey, '配送先住所', 'メールアドレス', 'その他（備考）'].filter((k) => k in data).forEach((k) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = data[k];
      dl.append(dt, dd);
    });
    dlgBody.appendChild(dl);
    dlgBody.appendChild(form.querySelector('.of-cust-alert').cloneNode(true));
    dlg.showModal();
    dlg.querySelector('.of-back').focus();
  });

  dlg.querySelector('.of-back').addEventListener('click', () => dlg.close());

  // お客様への自動返信メールの本文
  function autoReply(d) {
    const keys = ['受け取り方法', '受け取り希望日', 'お届け希望日', '配送先住所', 'その他（備考）'];
    return [
      d['お名前'] + ' 様',
      '',
      'このたびは稲垣商店へのご予約・お取り寄せのお申し込み、ありがとうございます。',
      '以下の内容で受け付けました。',
      '',
      '■ 受付番号：' + d['受付番号'],
      '■ 受付日時：' + d['送信日時'],
      '',
      '■ ご注文内容',
      d['ご注文内容'],
      '■ 合計金額（目安）：' + d['合計金額（目安）'],
      '',
      keys.filter((k) => k in d).map((k) => '■ ' + k + '：' + d[k]).join('\n'),
      '',
      '※ 時期や入荷状況により、ご期待に添えない場合や、ご用意できない場合がございます。',
      '※ 重さで金額が決まる商品・お問い合わせの商品、および送料は、合計に含まれていません。',
      '',
      'ご用意と金額が確定しましたら、お振込先とあわせて、メール・ショートメール・お電話のいずれかでご連絡します。',
      'お問い合わせの際は、受付番号をお伝えください。',
      '',
      '稲垣商店（横浜南部市場 食の専門店街）',
      'TEL 090-6396-2498（営業時間 7:00〜17:00／水曜定休）',
      '※ ご不明な点は、お電話またはショートメールでお問い合わせください。'
    ].join('\n');
  }

  // 確認画面の「この内容で送信する」
  dlg.querySelector('.of-go').addEventListener('click', () => {
    if (!pending) return;
    const now = new Date();
    const no = receiptNo(now);
    const data = Object.assign({ '受付番号': no, '送信日時': stamp(now) }, pending);
    data._subject = '【HPご予約・お取り寄せ】' + no + ' ' + data['お名前'];
    data._captcha = 'false';
    data._template = 'table';
    data._honey = String(new FormData(form).get('_honey') || '');
    // メールアドレスを入れたお客様には、受付番号とご注文内容を自動で返信する（振込先は書かない）
    if (data.email) data._autoresponse = autoReply(data);
    const hasMail = !!data.email;
    dlg.close(); pending = null;
    const btn = form.querySelector('.of-send');
    btn.disabled = true; note.textContent = '送信中です…';
    fetch('https://formsubmit.co/ajax/' + MAIL_TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then((r) => r.json()).then((j) => {
      if (j.success === 'true' || j.success === true) {
        form.reset(); update();
        note.textContent = '送信しました（受付番号：' + no + '）。' + (hasMail
          ? 'ご入力のメールアドレスに、受付番号とご注文内容をお送りしました。'
          : '受付番号をお控えください。') +
          'ご用意と金額が確定しましたら、お振込先とあわせて' + (hasMail ? 'メール・' : '') + 'ショートメールまたはお電話でご連絡します。';
      } else { throw new Error(); }
    }).catch(() => {
      note.textContent = '送信に失敗しました。お手数ですが、お電話かショートメールでご連絡ください。';
    }).then(() => { btn.disabled = false; });
  });

  update();
})();
