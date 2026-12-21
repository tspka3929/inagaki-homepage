// 店の営業日・定休日（日本時間）
// 定休日は、定休日のお知らせ作成画面（inagaki-teikyubi）で作った teikyubi/店/YYYY-MM.json の days を使う。
// その月の json がなければ、SHOPS の weekly（毎週の定休曜日）で判断する。
window.ShopDays = (function () {
  const SHOPS = {
    // byDay: 営業時間がちがう曜日だけ書く（番号は weekly と同じ）
    // weekly: 0=日 1=月 2=火 3=水 4=木 5=金 6=土
    'inagaki-shoten': { open: '09:00', close: '16:00', weekly: [3], byDay: { 6: { open: '08:00', close: '17:00' } } },
    'and-ryu': { open: '17:00', close: '23:00', weekly: [1, 2] }
  };
  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  const pad = (n) => String(n).padStart(2, '0');
  let cache = {};
  const reload = () => { cache = {}; };   // 次に使うとき、カレンダーを読み込み直す

  // その月の内容。まだ作られていない月は null、読み込めなかったときは undefined
  function load(shop, y, m) {
    const key = shop + y + '-' + m;
    if (!cache[key]) {
      cache[key] = fetch('teikyubi/' + shop + '/' + y + '-' + pad(m) + '.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : r.status === 404 ? null : undefined)).catch(() => undefined);
    }
    return cache[key];
  }

  // 日本時間の今 { y, m, d, min（0時からの分） }
  function now() {
    const p = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    const g = (t) => Number(p.find((x) => x.type === t).value);
    return { y: g('year'), m: g('month'), d: g('day'), min: g('hour') * 60 + g('minute') };
  }

  // { y, m, d } に n 日足す
  function add(day, n) {
    const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  const weekday = (day) => new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
  const label = (day) => day.m + '月' + day.d + '日（' + WD[weekday(day)] + '）';
  const iso = (day) => day.y + '-' + pad(day.m) + '-' + pad(day.d);
  const parse = (s) => { const a = String(s).split('-').map(Number); return { y: a[0], m: a[1], d: a[2] }; };
  const toMin = (hhmm) => { const a = hhmm.split(':').map(Number); return a[0] * 60 + a[1]; };

  // その日の営業時間 { open, close }
  function hours(shop, day) {
    const s = SHOPS[shop];
    return (s.byDay && s.byDay[weekday(day)]) || { open: s.open, close: s.close };
  }

  async function isClosed(shop, day) {
    const j = await load(shop, day.y, day.m);
    if (j && Array.isArray(j.days)) return j.days.includes(day.d);
    return SHOPS[shop].weekly.includes(weekday(day));
  }

  // day の次の日から数えて、最初の営業日
  async function nextOpen(shop, day) {
    for (let i = 1; i <= 40; i++) {
      const t = add(day, i);
      if (!(await isClosed(shop, t))) return t;
    }
    return null;
  }

  return { SHOPS, load, reload, now, add, label, iso, parse, toMin, hours, isClosed, nextOpen };
})();
