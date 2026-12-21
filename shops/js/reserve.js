// 焼肉 アンドリュウ ご予約 ②入力フォーム
// 予約できる日は、お店のカレンダー（定休日のお知らせ作成画面で作る teikyubi/and-ryu/YYYY-MM.json）に合わせる（hours.js）。
// 送信は FormSubmit 経由でメールに届きます。確定の連絡は、お店から別に行う。
(function () {
  const MAIL_TO = 'tspka3929@gmail.com';   // 受信用メールアドレス（稲垣商店の入力フォームと同じ宛先）
  const SHOP = 'and-ryu';
  const TEL = '090-5762-1343';
  const FROM_DAYS = 7;                     // 予約できる最初の日：今日から7日後
  const TO_MONTHS = 2;                     // 予約できる最後の日：2ヶ月後の同じ日
  const TIME_FROM = '17:00', TIME_TO = '21:00', TIME_STEP = 30;   // 選べる来店時間（分きざみ）

  const SD = window.ShopDays;
  const form = document.getElementById('rv');
  if (!SD || !form) return;
  const win = document.getElementById('rv-dlg');
  const cal = document.getElementById('rv-cal');
  const pickedText = document.getElementById('rv-picked');
  const note = document.getElementById('rv-note');
  const el = (tag, cls, text) => {
    const x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text !== undefined) x.textContent = text;
    return x;
  };

  // 2ヶ月後の同じ日。その日がない月は月末にする（12月31日 → 2月28日）
  function addMonths(day, n) {
    const first = new Date(Date.UTC(day.y, day.m - 1 + n, 1));
    const y = first.getUTCFullYear(), m = first.getUTCMonth() + 1;
    return { y: y, m: m, d: Math.min(day.d, new Date(Date.UTC(y, m, 0)).getUTCDate()) };
  }
  const range = () => { const t = SD.now(); return { from: SD.add(t, FROM_DAYS), to: addMonths(t, TO_MONTHS) }; };
  const fullLabel = (day) => day.y + '年' + SD.label(day);

  // 選べる日か（期間内で、お店のカレンダーが休みでない）
  async function canReserve(day) {
    const r = range(), s = SD.iso(day);
    if (s < SD.iso(r.from) || s > SD.iso(r.to)) return false;
    if ((await SD.load(SHOP, day.y, day.m)) === undefined) return false;   // カレンダーを読み込めない
    return !(await SD.isClosed(SHOP, day));
  }

  // 来店時間の選択肢
  const timeSel = form.elements['来店時間'];
  for (let t = SD.toMin(TIME_FROM); t <= SD.toMin(TIME_TO); t += TIME_STEP) {
    timeSel.add(new Option(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')));
  }

  // カレンダー
  let selected = '';   // YYYY-MM-DD
  let drawing = 0;
  function showPicked() {
    pickedText.textContent = selected ? 'ご希望日：' + fullLabel(SD.parse(selected)) : 'ご希望日：未選択（○の日を押してください）';
    cal.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === selected)));
  }
  async function draw() {
    const turn = ++drawing;
    const r = range();
    document.getElementById('rv-range').textContent = fullLabel(r.from) + ' 〜 ' + fullLabel(r.to);
    const months = [];
    for (let y = r.from.y, m = r.from.m; y * 12 + m <= r.to.y * 12 + r.to.m; m === 12 ? (y++, m = 1) : m++) months.push({ y: y, m: m });
    const data = await Promise.all(months.map((mo) => SD.load(SHOP, mo.y, mo.m)));
    const out = [];
    for (let i = 0; i < months.length; i++) {
      const mo = months[i];
      const box = el('div', 'rv-month');
      const table = el('table');
      table.appendChild(el('caption', '', mo.y + '年' + mo.m + '月'));
      const head = table.createTHead().insertRow();
      ['日', '月', '火', '水', '木', '金', '土'].forEach((w) => { const th = el('th', '', w); th.scope = 'col'; head.appendChild(th); });
      const tb = table.createTBody();
      const lead = new Date(Date.UTC(mo.y, mo.m - 1, 1)).getUTCDay();
      const last = new Date(Date.UTC(mo.y, mo.m, 0)).getUTCDate();
      let tr = tb.insertRow();
      for (let k = 0; k < lead; k++) tr.insertCell();
      for (let d = 1; d <= last; d++) {
        if (tr.cells.length === 7) tr = tb.insertRow();
        const day = { y: mo.y, m: mo.m, d: d }, s = SD.iso(day);
        const td = tr.insertCell();
        const inRange = s >= SD.iso(r.from) && s <= SD.iso(r.to);
        if (await canReserve(day)) {
          const b = el('button', '', String(d));
          b.type = 'button'; b.dataset.day = s;
          b.setAttribute('aria-label', SD.label(day) + ' 予約可');
          b.appendChild(el('small', '', '○'));
          td.appendChild(b);
        } else {
          const off = inRange && data[i] !== undefined;
          const x = el('span', off ? 'is-off' : 'is-out', String(d));
          x.appendChild(el('small', '', off ? '休' : '−'));
          td.appendChild(x);
        }
      }
      while (tr.cells.length < 7) tr.insertCell();
      box.appendChild(table);
      if (data[i] === undefined) box.appendChild(el('p', 'rv-mnote', '※ お店のカレンダーを読み込めませんでした。お電話（' + TEL + '）でお問い合わせください。'));
      else if (data[i] === null) box.appendChild(el('p', 'rv-mnote', '※ ' + mo.m + '月のお休みは予定です。変わる場合があります。'));
      out.push(box);
    }
    if (turn !== drawing) return;
    cal.replaceChildren(...out);
    // 選んだ日が、読み込み直したら選べなくなっていたとき
    if (selected && !cal.querySelector('[data-day="' + selected + '"]')) selected = '';
    showPicked();
  }
  cal.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    selected = b.dataset.day; note.textContent = ''; showPicked();
  });

  // 開くたびにお店のカレンダーを読み込み直す
  document.getElementById('rv-open').addEventListener('click', () => {
    SD.reload(); draw(); win.showModal(); win.scrollTop = 0;
  });
  win.querySelector('.of-x').addEventListener('click', () => win.close());

  form.querySelector('.of-clear').addEventListener('click', () => {
    if (!confirm('入力した内容をすべて消しますか？')) return;
    form.reset(); selected = ''; note.textContent = ''; showPicked();
  });

  // 希望日が未選択なら、ほかの入力チェックより先に知らせる
  function askDate(text) {
    note.textContent = text;
    pickedText.scrollIntoView({ block: 'center' });
    const b = cal.querySelector('button');
    if (b) b.focus({ preventScroll: true });
  }
  form.querySelector('.of-send').addEventListener('click', (e) => {
    if (selected) return;
    e.preventDefault();
    askDate('カレンダーからご希望日を選んでください。');
  });

  // 送信ボタン → 入力チェック → 確認画面
  const dlg = document.getElementById('rv-confirm');
  const dlgBody = dlg.querySelector('.of-confirm-body');
  let pending = null;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selected) { askDate('カレンダーからご希望日を選んでください。'); return; }
    const chosen = selected, day = SD.parse(chosen);
    SD.reload();   // 画面を開いている間にお店が休みを変えた場合に備える
    if (!(await canReserve(day))) {
      await draw();
      askDate(SD.label(day) + 'は、ご予約をお受けできなくなりました。別の日をお選びください。');
      return;
    }
    if (dlg.open) return;
    const f = new FormData(form);
    const v = (k) => String(f.get(k) || '').trim();
    if (!v('お名前') || !v('電話番号')) { note.textContent = 'お名前と電話番号を入力してください。'; return; }
    note.textContent = '';
    pending = {
      'ご希望日': fullLabel(day),
      '来店時間': v('来店時間'),
      '人数': v('人数') + '名',
      'お名前': v('お名前'),
      '電話番号': v('電話番号'),
      'メールアドレス': v('email') || '（なし）',
      'その他（備考）': v('その他') || '（なし）'
    };
    const dl = el('dl');
    Object.keys(pending).forEach((k) => dl.append(el('dt', '', k), el('dd', '', pending[k])));
    if (v('email')) pending.email = v('email');
    dlgBody.replaceChildren(dl);
    dlg.showModal();
    dlg.querySelector('.of-back').focus();
  });
  dlg.querySelector('.of-back').addEventListener('click', () => dlg.close());

  // 送信中・送信結果の画面
  const wait = document.getElementById('rv-wait');
  const waitClose = wait.querySelector('.of-wait-close');
  let sending = false;
  document.addEventListener('keydown', (e) => { if (sending && e.key === 'Escape') e.preventDefault(); }, true);
  wait.addEventListener('cancel', (e) => { if (sending) e.preventDefault(); });
  wait.addEventListener('close', () => { if (sending) wait.showModal(); });
  waitClose.addEventListener('click', () => { wait.close(); if (wait.dataset.state === 'done') win.close(); });
  function showWait(state, title, text, no) {
    sending = state === 'sending';
    wait.dataset.state = state;
    wait.querySelector('h4').textContent = title;
    wait.querySelector('.of-wait-text').textContent = text;
    const n = wait.querySelector('.of-wait-no');
    n.hidden = !no; n.querySelector('b').textContent = no || '';
    waitClose.hidden = sending;
    if (!wait.open) wait.showModal();
    (sending ? wait : waitClose).focus();
  }

  // 受付番号（例：R20270110-1432-7K3Q）。R は予約の印
  function receipt() {
    const t = SD.now(), z = (n) => String(n).padStart(2, '0');
    const time = z(Math.floor(t.min / 60)) + z(t.min % 60);
    return {
      no: 'R' + SD.iso(t).replace(/-/g, '') + '-' + time + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      at: t.y + '/' + t.m + '/' + t.d + ' ' + time.slice(0, 2) + ':' + time.slice(2)
    };
  }

  dlg.querySelector('.of-go').addEventListener('click', async () => {
    if (!pending) return;
    const r = receipt();
    const data = Object.assign({ '受付番号': r.no, '送信日時': r.at }, pending, {
      _subject: '【アンドリュウ ご予約希望】' + pending['ご希望日'] + ' ' + pending['来店時間'] + ' ' + pending['人数'] + ' ' + pending['お名前'] + ' 様（' + r.no + '）',
      _captcha: 'false', _template: 'table',
      _honey: String(new FormData(form).get('_honey') || '')
    });
    pending = null; dlg.close();
    showWait('sending', '送信しています…', 'このまま少しお待ちください。画面を閉じたり、戻ったりしないでください。');
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 45000);
    try {
      const res = await fetch('https://formsubmit.co/ajax/' + MAIL_TO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data), signal: stop.signal, keepalive: true
      });
      const j = await res.json();
      if (j.success !== 'true' && j.success !== true) throw new Error();
      form.reset(); selected = ''; showPicked();
      const text = 'まだご予約は確定していません。お店で予約状況を確認し、確定した場合は、お店から別途ご連絡します。';
      note.textContent = '送信しました（受付番号：' + r.no + '）。' + text;
      showWait('done', 'ご予約の希望を受け付けました', text, r.no);
    } catch (e) {
      // 時間切れのときは届いている場合もあるので、二重にならないよう言い分ける
      const late = stop.signal.aborted;
      const text = late
        ? '送信できたか確認できませんでした。二重のご予約を防ぐため、もう一度送信する前に、お電話（' + TEL + '）でお問い合わせください。'
        : '送信に失敗しました。お手数ですが、お電話（' + TEL + '）でご連絡ください。';
      note.textContent = text;
      showWait('error', late ? '送信を確認できませんでした' : '送信できませんでした', text);
    } finally { clearTimeout(timer); }
  });
})();
