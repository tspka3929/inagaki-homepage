// ご予約・お取り寄せ ③入力フォーム
// 商品は products.js（xlsxから自動作成）をそのまま使います。送信は FormSubmit 経由でメールに届きます。
(function () {
  // 受信用メールアドレス（トップページのお問い合わせと同じ宛先）※仮の宛先
  const MAIL_TO = 'tspka3929@gmail.com';

  // お客様への自動返信と注文の記録（Google Apps Script のウェブアプリのURL）。空なら使わない
  const REPLY_URL = 'https://script.google.com/macros/s/AKfycbz2Ehi_TsKKqBYHxoVQhs9PfoO40TbI0ERENr7vpzayTEsOWw_yvp3fIAxrDCCsHtFAHA/exec';

  const form = document.getElementById('of');
  if (!form || typeof PRODUCTS === 'undefined') return;
  const body = document.getElementById('of-body');
  const sum = document.getElementById('of-sum');
  const note = document.getElementById('of-note');

  // 入力フォームの画面を開く・閉じる（閉じても入力内容は残る）
  const win = document.getElementById('of-dlg');
  document.getElementById('of-open').addEventListener('click', () => { win.showModal(); win.scrollTop = 0; guard(); });
  win.querySelector('.of-x').addEventListener('click', () => { byX = true; win.close(); });

  // 右フリックやスマホの「戻る」で、フォームから前の画面に戻らないようにする（閉じるのは「閉じる」ボタンだけ）
  // ・iPhoneなど：開くときに履歴を1つ足しておき、戻されたらすぐに進めて、フォームに留まる
  // ・Android：「戻る」が画面を閉じる操作になるので、閉じさせない（閉じられたら同じ位置で開き直す）
  const touch = matchMedia('(pointer:coarse)');
  let byX = false;      // 「閉じる」ボタンで閉じたとき
  let winTop = 0;       // 開き直すときのために、見ていた位置を覚えておく
  const guarded = () => !!(history.state && history.state.ofGuard);
  function guard() { if (!guarded()) history.pushState({ ofGuard: true }, ''); }
  window.addEventListener('popstate', () => { if (win.open && !guarded()) history.forward(); });
  win.addEventListener('scroll', () => { if (win.open) winTop = win.scrollTop; }, { passive: true });
  win.addEventListener('cancel', (e) => { if (e.target === win && touch.matches) e.preventDefault(); });
  win.addEventListener('close', (e) => {
    if (e.target !== win) return;
    if (!byX && touch.matches) { const top = winTop; win.showModal(); win.scrollTop = top; return; }
    byX = false;
    if (guarded()) history.back();   // 足しておいた履歴を片付ける
  });

  // スマホ：上に固定したボタンで「選択中の商品」まで移動する
  const jump = document.getElementById('of-jump');
  jump.addEventListener('click', () => {
    if (document.activeElement) document.activeElement.blur();   // 数字のキーボードを閉じる
    const head = win.querySelector('.of-dlg-head').offsetHeight;
    const top = win.scrollTop + sum.getBoundingClientRect().top - win.getBoundingClientRect().top - head - 10;
    win.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  });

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
      // 1個あたりの金額が決まっている商品には、備考欄を付けない
      let memo = null;
      if (typeof p.price !== 'number') {
        memo = document.createElement('input');
        memo.type = 'text'; memo.maxLength = 100;
        memo.placeholder = kg ? '約○kg（必須）' : '備考';
        memo.setAttribute('aria-label', p.name + 'の備考' + (kg ? '（おおよその重さ）' : ''));
        nc.appendChild(memo);
      }
      rows.push({ p, kg, tr, qty, memo });
    });
  });

  const memoText = (r) => (r.memo ? r.memo.value.trim() : '');

  const count = (r) => {
    const n = Math.floor(Number(r.qty.value));
    return Number.isFinite(n) && n > 0 ? Math.min(n, r.kg ? 1 : 99) : 0;
  };

  function update() {
    const picked = rows.filter((r) => count(r) > 0);
    rows.forEach((r) => {
      const on = count(r) > 0;
      r.tr.classList.toggle('on', on);
      if (!r.memo) return;
      // 重さで金額が決まる商品は、備考におおよその重さ（数字）が必須
      const need = r.kg && on;
      r.memo.required = need;
      r.memo.setCustomValidity(need && !/[0-9０-９]/.test(r.memo.value) ? 'おおよその重さを入力してください（例：約1.5kg）' : '');
    });
    jump.disabled = !picked.length;
    jump.textContent = picked.length ? '選択中の商品を見る（' + picked.length + '点）↓' : '選択中の商品はまだありません';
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
      if (memoText(r)) { const m = document.createElement('small'); m.textContent = '備考：' + memoText(r); li.appendChild(m); }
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
      if (memoText(r)) s += ' ／ 備考：' + memoText(r);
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

  // 自動返信と表への記録を頼む。時間がかかるので待たない（失敗しても、お店への注文メールは届いている）
  function askReply(data) {
    if (!REPLY_URL) return;
    // keepalive：お客様がすぐにページを閉じても、送信を最後まで続ける
    fetch(REPLY_URL, { method: 'POST', body: JSON.stringify(data), keepalive: true }).catch(() => {});
  }

  // 送信中・送信結果の画面
  const wait = document.getElementById('of-wait');
  const waitTitle = wait.querySelector('h4');
  const waitText = wait.querySelector('.of-wait-text');
  const waitNo = wait.querySelector('.of-wait-no');
  const waitClose = wait.querySelector('.of-wait-close');
  const waitCancel = wait.querySelector('.of-wait-cancel');
  let sending = false;
  let cancelSend = null;   // 送信中だけ、送信を止める関数が入る
  waitCancel.addEventListener('click', () => { if (cancelSend) cancelSend(); });
  // 送信中は、Escキーやスマホの「戻る」で閉じさせない（閉じられたら開き直す）
  document.addEventListener('keydown', (e) => { if (sending && e.key === 'Escape') e.preventDefault(); }, true);
  wait.addEventListener('cancel', (e) => { if (sending) e.preventDefault(); });
  wait.addEventListener('close', () => { if (sending) wait.showModal(); });
  waitClose.addEventListener('click', () => wait.close());

  function showWait(state, title, text, no) {
    sending = state === 'sending';
    wait.dataset.state = state;
    waitTitle.textContent = title;
    waitText.textContent = text;
    waitNo.hidden = !no;
    waitNo.querySelector('b').textContent = no || '';
    waitClose.hidden = sending;
    waitCancel.hidden = state !== 'sending';
    if (!wait.open) wait.showModal();
    // 送信中はボタンに合わせない（Enterキーの押しすぎでキャンセルされないように）
    (sending ? wait : waitClose).focus();
  }

  // お店あてに FormSubmit で送る
  async function postShop(data, signal) {
    const r = await fetch('https://formsubmit.co/ajax/' + MAIL_TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
      signal: signal,
      keepalive: true   // 途中でページを閉じても、送信を最後まで続ける
    });
    const j = await r.json();
    if (j.success !== 'true' && j.success !== true) throw new Error();
  }

  // キャンセル：送信を止めても注文が届いている場合があるので、お店に取り消しを知らせる
  // 画面はすぐに「キャンセルしました」を出し、お店への連絡は裏で送る
  async function sendCancel(data) {
    const no = data['受付番号'];
    const done = 'ご注文を取り消しました。入力内容は残っていますので、直してからもう一度送信できます。';
    note.textContent = 'キャンセルしました。' + done;
    showWait('canceled', 'キャンセルしました', done);
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 45000);
    try {
      await postShop({
        '受付番号': no, 'お名前': data['お名前'], '電話番号': data['電話番号'],
        'ご連絡': 'お客様が送信中にキャンセルしました。この受付番号の注文メールが届いていても、無効としてください。',
        _subject: '【キャンセル】' + no + ' ' + data['お名前'],
        _captcha: 'false', _template: 'table'
      }, stop.signal);
    } catch (e) {
      // お店に知らせられなかったときだけ案内する（次の送信中や、別の結果を表示中なら終わるまで待つ）
      while (sending || (wait.open && wait.dataset.state !== 'canceled')) await new Promise((r) => setTimeout(r, 300));
      showWait('error', 'キャンセルをお店に連絡できませんでした',
        '先ほどキャンセルしたご注文が、お店に届いている場合があります。お手数ですが、この受付番号のキャンセルを、お電話かショートメールでお知らせください。', no);
    } finally { clearTimeout(timer); }
  }

  // 確認画面の「この内容で送信する」
  dlg.querySelector('.of-go').addEventListener('click', async () => {
    if (!pending) return;
    const now = new Date();
    const no = receiptNo(now);
    const data = Object.assign({ '受付番号': no, '送信日時': stamp(now) }, pending);
    data._subject = '【HPご予約・お取り寄せ】' + no + ' ' + data['お名前'];
    data._captcha = 'false';
    data._template = 'table';
    data._honey = String(new FormData(form).get('_honey') || '');
    // FormSubmit の自動返信（_autoresponse）は、この送り方（AJAX・reCAPTCHAなし）では動かないので使わない
    const hasMail = !!data.email;
    dlg.close(); pending = null;
    const btn = form.querySelector('.of-send');
    btn.disabled = true; note.textContent = '';
    showWait('sending', '送信しています…', 'このまま少しお待ちください。画面を閉じたり、戻ったりしないでください。');
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 45000);
    let canceled = false;
    cancelSend = () => { canceled = true; cancelSend = null; stop.abort(); };
    try {
      await postShop(data, stop.signal);
      if (canceled) throw new Error();
      cancelSend = null;
      askReply(data);
      form.reset(); update();
      const text = (hasMail && REPLY_URL
        ? '受付番号とご注文内容を、ご入力のメールアドレスにお送りします。届かない場合は、迷惑メールフォルダをご確認ください。' : '') +
        'ご用意と金額が確定しましたら、お振込先とあわせて' + (hasMail ? 'メール・' : '') + 'ショートメールまたはお電話でご連絡します。';
      note.textContent = '送信しました（受付番号：' + no + '）。受付番号をお控えください。' + text;
      showWait('done', '送信しました', text, no);
    } catch (e) {
      cancelSend = null;
      if (canceled) { sendCancel(data); return; }
      // 時間切れのときは届いている場合もあるので、二重のご注文にならないよう言い分ける
      const text = stop.signal.aborted
        ? '送信できたか確認できませんでした。二重のご注文を防ぐため、もう一度送信する前に、お電話かショートメールでお問い合わせください。'
        : '送信に失敗しました。お手数ですが、お電話かショートメールでご連絡ください。';
      note.textContent = text;
      showWait('error', stop.signal.aborted ? '送信を確認できませんでした' : '送信できませんでした', text);
    } finally {
      clearTimeout(timer); btn.disabled = false;
    }
  });

  update();
})();
