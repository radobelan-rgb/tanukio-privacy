// Print your life: asks six questions, works out a receipt and draws it. Everything runs in the browser.
// Answers are kept in sessionStorage only (so a refresh doesn't lose the receipt) and are never sent anywhere.
(function () {
  'use strict';
  // Safari before 16 has no roundRect
  const C2D = CanvasRenderingContext2D.prototype;
  if (!C2D.roundRect) C2D.roundRect = function (x, y, w, h, r) { r = Math.min(+r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
  const $ = (id) => document.getElementById(id), body = document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang = navigator.language || 'en', US = /^en-(US|CA|PH)/i.test(lang), MUM = US ? 'Mom' : 'Mum';
  const YEAR = new Date().getFullYear();

  // ---------- prices and assumptions (shown to the visitor under "How the maths works") ----------
  const CUR = {
    '€': { coffee: 3.5, shop: 60, take: 16, night: 45, cig: 0.45, sub: 11, parcel: 38, gym: 35, wedding: 16000, car: 12000, rent: 700, max: 3000 },
    '£': { coffee: 3.6, shop: 55, take: 15, night: 45, cig: 0.8, sub: 10, parcel: 35, gym: 32, wedding: 20000, car: 11000, rent: 750, max: 3000 },
    '$': { coffee: 5, shop: 85, take: 22, night: 60, cig: 0.45, sub: 13, parcel: 45, gym: 40, wedding: 30000, car: 20000, rent: 1100, max: 4500 },
  };
  const COFFEE = [['None', 0], ['A few a week', 3 / 7], ['One a day', 1], ['Two a day', 2], ['Three a day', 3], ['I am coffee', 5]];
  const PHONE = [['2 hours', 2], ['3 hours', 3], ['4 hours', 4], ['5 hours', 5], ['6 hours', 6], ['8 or more', 8]];
  // Average years left at a given age, both sexes, rounded.
  const LEFT_EU = [[18, 64], [20, 62], [30, 52], [40, 42.5], [50, 33], [60, 24.5], [70, 16.5], [80, 9.5], [90, 4.5], [99, 2.5]];
  const LEFT_US = [[18, 61], [20, 59], [30, 50], [40, 41], [50, 32], [60, 23.5], [70, 16], [80, 9], [90, 4.5], [99, 2.5]];
  const BILL = {
    take: ['Takeaways', 'once a week', '3 times a week'], night: ['Nights out', 'twice a month', 'every weekend'],
    parcel: ['Online shopping', 'once a month', 'every week'], sub: ['Subscriptions', '4 of them', '9 of them'],
    cig: ['Cigarettes', '5 a day', '20 a day'], gym: ['Gym, unused', '1 year', '5 years'],
    car: ['Cars', 'one so far', 'three so far'],
    love: ['Love', 'once', 'more than once'], heart: ['Heartbreak', 'once', 'more than once'],
    wedding: ['Weddings (mine)', 'one', 'two'],
    kid: ['Kids', 'one', 'more than one'], pet: ['Pets', 'one', 'a few'],
  };

  const fresh = () => ({ age: 30, cur: /^en-GB/i.test(lang) ? '£' : US ? '$' : '€', coffee: null, home: '', rent: null, since: null, phone: null, bill: {}, name: '' });
  let A = fresh(), step = 0, hideMoney = false;

  const num = (n) => Math.round(n).toLocaleString('en-US');
  const cash = (n) => A.cur + num(n);
  const rows = (n, one, many) => num(n) + ' ' + (Math.round(n) === 1 ? one : many);
  const yrs = (y) => (y < 10 ? y.toFixed(1) : num(y));
  const days = () => Math.floor(A.age * 365.25);
  const since = (from, cap = 99) => Math.max(0, Math.min(A.age - from, cap));
  const yearsLeft = () => { const LEFT = A.cur === '$' ? LEFT_US : LEFT_EU; for (let i = 1; i < LEFT.length; i++) if (A.age <= LEFT[i][0]) { const [a, y] = LEFT[i - 1], [b, z] = LEFT[i]; return y + (z - y) * (A.age - a) / (b - a); } return 2.5; };
  const coffees = () => Math.round(since(16) * 365 * (A.coffee || 0));
  const phoneYears = () => since(12, YEAR - 2012) * (A.phone || 0) / 24;
  const homeYears = () => Math.max(1, A.age - A.since);
  const adult = (cap) => Math.max(1, since(18, cap));

  // ---------- the receipt: one list of lines, used by the page and by the pictures ----------
  // k: kind, l: left, r: right (text), m: money amount, n: note, free: costs nothing, w: weight for the short picture
  function build() {
    const P = CUR[A.cur], L = [], items = [], B = A.bill;
    const pay = (l, m, n, w = 1) => items.push({ k: 'r', l, m, n, w });
    const free = (l, n, w = 1, r) => items.push({ k: 'r', l, r, m: r ? undefined : 0, n, w, free: true });
    free('1 being born', 'Not your idea', 1);
    free(Math.min(18, A.age) + ' years of childhood', 'Someone else paid', 6);
    if (coffees()) pay(rows(coffees(), 'coffee', 'coffees'), coffees() * P.coffee, A.coffee >= 5 ? 'Please see a doctor' : 'And still tired', 9);
    if (A.home === 'pay' && homeYears()) {
      pay(rows(homeYears() * 12, 'month of home', 'months of home'), homeYears() * 12 * A.rent, 'Tap still drips', 9);
      pay(rows(homeYears() * 52, 'weekly shop', 'weekly shops'), homeYears() * 52 * P.shop, 'Went in for milk', 3);
    } else if (A.home === 'parents') {
      free("1 room at parents'", 'Tab still open', 8);
    }
    if (B.car) pay(B.car > 1 ? '3 cars' : '1 car', P.car * (B.car > 1 ? 3 : 1), 'Smelled new for a week', 4);
    if (B.take) { const n = adult(40) * 52 * (B.take > 1 ? 3 : 1); if (n) pay(num(n) + ' takeaways', n * P.take, '"Just this once"', 7); }
    if (B.night) { const n = adult(20) * (B.night > 1 ? 52 : 24); if (n) pay(num(n) + ' nights out', n * P.night, 'Some of them remembered', 7); }
    if (B.cig) { const n = adult(40) * 365 * (B.cig > 1 ? 20 : 5); if (n) pay(num(n) + ' cigarettes', n * P.cig, 'Each one the last', 7); }
    if (B.sub) { const y = since(16, YEAR - 2014), n = B.sub > 1 ? 9 : 4; if (y) pay(n + ' subscriptions', y * 12 * n * P.sub, 'In use: 2', 6); }
    if (B.parcel) { const n = since(16, YEAR - 2012) * (B.parcel > 1 ? 52 : 12); if (n) pay(num(n) + ' parcels', n * P.parcel, 'It was on sale', 6); }
    if (B.gym) pay((B.gym > 1 ? 60 : 12) + ' months of gym', (B.gym > 1 ? 60 : 12) * P.gym, 'Used 4 times', 7);
    if (B.wedding) pay(B.wedding > 1 ? '2 weddings' : '1 wedding', P.wedding * (B.wedding > 1 ? 1.5 : 1), B.wedding > 1 ? 'Second one half price' : 'Cake was dry', 6);
    if (B.love) free(B.love > 1 ? 'Being in love, again' : '1 being in love', B.love > 1 ? 'Regular customer' : 'Not as advertised. Better', 8);
    if (B.heart) free(B.heart > 1 ? 'Heartbreak, assorted' : '1 heartbreak', 'In instalments', 7, 'Still paying');
    if (B.pet) free(B.pet > 1 ? 'Several very good pets' : '1 very good pet', '', 7, "Who's counting");
    if (B.kid) free(B.kid > 1 ? 'Kids' : '1 kid', 'Would buy again', 9, 'Everything');
    free('1 thing you said in ' + (YEAR - A.age + 15), 'Replayed nightly', 5, 'Overdue');
    if (A.phone && phoneYears()) free(yrs(phoneYears()) + ' years on your phone', 'Day and night, back to back', 5);
    free(yrs(A.age / 3) + ' years asleep', 'Best value on this receipt', 4);
    free(num(days()) + ' sunsets', 'Most not collected', 7);
    pay('1 bag for life', 0.1, '', 0);
    if (A.name) free('1 call to ' + A.name, 'Paid. Not collected', 20);

    const total = items.reduce((s, i) => s + (i.m || 0), 0);
    const sat = Math.round(yearsLeft() * 365.25 / 7), lost = Math.round(sat * (A.phone || 0) / 16);
    const d = new Date(), two = (n) => String(n).padStart(2, '0');
    const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getMonth()];
    L.push({ k: 'logo', l: 'LIFE' }, { k: 'c', l: 'One per customer' }, { k: 'c', l: 'No refunds' }, { k: 'rule' },
      { k: 'p', l: d.getDate() + ' ' + M + ' ' + d.getFullYear() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()), r: 'Till 1' },
      { k: 'p', l: 'Served by Tanuki', r: 'Customer, ' + A.age }, { k: 'rule' });
    L.push(...items, { k: 'rule' }, { k: 't', l: 'Total so far', m: total }, { k: 'p', l: 'Paid with', r: num(days()) + ' days' });
    const change = [{ k: 'gap' }, { k: 'rule' }, { k: 'big1', l: 'Change due' }, { k: 'huge', l: num(sat) }, { k: 'huge2', l: 'Saturdays' }];
    if (lost) change.push({ k: 'p', l: 'Awake, but on phone', r: '−' + num(lost) }, { k: 'p', l: 'Left to spend', r: num(sat - lost) });
    change.push({ k: 'big1', l: 'Please count your change before leaving the counter.' }, { k: 'rule' }, { k: 'bar' }, { k: 'c', l: 'tanukio.app/life' });
    return { lines: L, change, items, total, sat, lost };
  }
  const right = (x) => (x.m === undefined ? x.r : A.cur + (x.m && x.m < 1 ? x.m.toFixed(2) : x.m === 0 ? '0.00' : num(x.m)));
  const secret = (x) => hideMoney && x.m > 0;
  const BARS = Array.from({ length: 44 }, (_, i) => 1 + ((i * 7 + (i * i) % 5) % 3));

  function el(x) {
    const d = document.createElement('div'); d.className = 'l ' + x.k + (x.free ? ' free' : '');
    const add = (tag, text, to = d) => { const e = document.createElement(tag); e.textContent = text; to.appendChild(e); return e; };
    if (x.k === 'r') { const s = add('span', ''); add('span', x.l, s); add('i', '', s); add('b', right(x), s); if (x.n) add('em', x.n); }
    else if (x.k === 't' || x.k === 'p') { add('span', x.l); add('b', right(x)); }
    else if (x.k === 'bar') { let p = '', at = 0; BARS.forEach((w, i) => { if (i % 2 === 0) p += `M${at} 0h${w}v10h-${w}z`; at += w; }); d.innerHTML = `<svg viewBox="0 0 ${at} 10" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="${p}"/></svg>`; }
    else if (x.l) d.textContent = x.l;
    return d;
  }

  // ---------- pictures for sharing ----------
  const INK = '#2B2622', PAPER = '#FBF8F1', FADED = '#6F675E', AMBER = '#A65A00';
  // Draws lines at width W; with dry = true only measures. Returns the height.
  function paint(c, lines, x0, y0, W, fs, dry) {
    const pad = fs * 1.2, R = x0 + W - pad, X = x0 + pad, mid = x0 + W / 2; let y = y0;
    const font = (s, f) => { c.font = Math.round(s) + 'px ' + (f || 'Departure'); };
    const text = (s, x, yy, al, col) => { if (dry) return; c.textAlign = al; c.fillStyle = col || INK; c.fillText(s, x, yy); };
    const fit = (s, size, f, max) => { font(size, f); const w = c.measureText(s).width; if (w > max) font(size * max / w, f); };
    c.textBaseline = 'alphabetic';
    for (const q of lines) {
      const l = (q.l || '').toUpperCase(), r = (right(q) || '').toUpperCase();
      if (q.k === 'logo') { fit(l, fs * 4.6, 'Dela', W * 0.8); y += fs * 4.6; text(l, mid, y, 'center'); y += fs * 0.7; }
      else if (q.k === 'c') { font(fs); y += fs * 1.45; text(l, mid, y, 'center'); }
      else if (q.k === 'gap') y += fs * 1.6;
      else if (q.k === 'rule') { y += fs * 0.9; if (!dry) { c.fillStyle = '#8F867A'; for (let x = X; x < R; x += fs * 0.7) c.fillRect(x, y, fs * 0.4, Math.max(2, fs * 0.09)); } y += fs * 0.5; }
      else if (q.k === 'huge') { fit(l, fs * 5.2, 'Dela', W * 0.86); y += fs * 4.6; text(l, mid, y, 'center'); y += fs * 0.5; }
      else if (q.k === 'huge2') { fit(l, fs * 2.3, 'Dela', W * 0.8); y += fs * 2; text(l, mid, y, 'center'); y += fs * 0.7; }
      else if (q.k === 'big1') {
        font(fs * 1.12); const words = l.split(' '); let row = ''; y += fs * 0.4;
        for (const w of [...words, null]) { if (w === null || c.measureText(row + ' ' + w).width > W * 0.84) { y += fs * 1.55; text(row, mid, y, 'center'); row = w || ''; } else row = row ? row + ' ' + w : w; }
        y += fs * 0.4;
      }
      else if (q.k === 'bar') { y += fs * 0.9; if (!dry) { const sum = BARS.reduce((a, b) => a + b, 0), u = W * 0.7 / sum; let x = mid - W * 0.35; c.fillStyle = INK; BARS.forEach((w, i) => { if (i % 2 === 0) c.fillRect(x, y, w * u, fs * 3); x += w * u; }); } y += fs * 3.4; }
      else {
        const tot = q.k === 't', col = q.free ? AMBER : INK; y += fs * (tot ? 2.1 : 1.55);
        font(fs * (tot ? 1.8 : 1), tot ? 'Dela' : ''); let rw = c.measureText(r).width;
        if (secret(q)) { rw = Math.max(rw, fs * 3.4); if (!dry) { c.fillStyle = INK; c.fillRect(R - rw, y - fs * (tot ? 1.45 : 0.86), rw, fs * (tot ? 1.65 : 1.06)); } } else text(r, R, y, 'right', col);
        fit(l, fs * (tot ? 1.12 : 1), '', R - X - rw - fs * 0.6); text(l, X, y, 'left', col);
        if (q.k === 'r' && !dry) { const a = X + c.measureText(l).width + fs * 0.4; c.fillStyle = '#B8AFA2'; for (let x = R - rw - fs * 0.6; x > a; x -= fs * 0.42) c.fillRect(x, y - fs * 0.1, Math.max(2, fs * 0.11), Math.max(2, fs * 0.11)); }
        if (q.n) { font(fs); y += fs * 1.25; text(q.n.toUpperCase(), X + fs * 1.2, y, 'left', FADED); y += fs * 0.12; }
      }
    }
    return y - y0;
  }
  function sheet(c, lines, x, y, W, fs) {
    const h = paint(c, lines, x, y, W, fs, true) + fs * 2.6, n = 24, t = W / n;
    c.fillStyle = PAPER; c.beginPath(); c.moveTo(x, y); c.lineTo(x + W, y); c.lineTo(x + W, y + h);
    for (let i = n; i > 0; i--) { c.lineTo(x + (i - 0.5) * t, y + h + t * 0.55); c.lineTo(x + (i - 1) * t, y + h); }
    c.closePath(); c.fill(); paint(c, lines, x, y + fs * 0.6, W, fs); return h;
  }
  const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')]; };

  function picture(kind) {
    const d = build(); let cv, c;
    if (kind === 'full') {
      const lines = [...d.lines, ...d.change], W = 900, fs = 27; [cv, c] = canvas(1, 1);
      const h = paint(c, lines, 0, 0, W, fs, true); [cv, c] = canvas(W, Math.ceil(h + fs * 4.4)); sheet(c, lines, 0, 0, W, fs); return cv;
    }
    // Stories crop the top and bottom, so the text stays between y = 230 and y = 1640.
    [cv, c] = canvas(1080, 1920);
    if (kind === 'bill') {
      c.fillStyle = '#FFC629'; c.fillRect(0, 0, 1080, 1920);
      const keep = new Set([...d.items].sort((a, b) => b.w - a.w).slice(0, 8));
      const rest = d.items.filter((i) => !keep.has(i)), more = { k: 'r', l: '+ ' + rows(rest.length, 'more line', 'more lines'), m: rest.reduce((a, i) => a + (i.m || 0), 0) };
      const lines = [d.lines[0], { k: 'c', l: 'One per customer. No refunds.' }, { k: 'rule' }, ...d.items.filter((i) => keep.has(i)), more, { k: 'rule' }, { k: 't', l: 'Total so far', m: d.total },
        { k: 'p', l: 'Change due', r: num(d.sat) + ' Saturdays' }];
      let fs = 38; const W = 860; while (paint(c, lines, 0, 0, W, fs, true) > 1210) fs--;
      const h = paint(c, lines, 0, 0, W, fs, true) + fs * 2.6, y = Math.max(215, 1480 - h);
      Ch.tanukiNovy(c, { x: 800, y: 2160, s: 0.92, expr: 'sly', pose: 'neutral', look: -0.6, lookY: -0.5, turn: -0.3 });
      c.save(); c.translate(540, y + h / 2); c.rotate(-0.022); c.translate(-540, -y - h / 2); sheet(c, lines, 540 - W / 2 - 20, y, W, fs); c.restore();
      c.fillStyle = '#2B2440'; c.font = '54px Dela'; c.textAlign = 'left'; c.fillText('Print yours:', 70, 1650); c.font = '42px Departure'; c.fillText('tanukio.app/life', 70, 1715);
    } else {
      c.fillStyle = '#2B2440'; c.fillRect(0, 0, 1080, 1920);
      const lines = [{ k: 'big1', l: 'Change due' }, { k: 'huge', l: num(d.sat) }, { k: 'huge2', l: 'Saturdays' }, { k: 'rule' }];
      if (d.lost) lines.push({ k: 'p', l: 'Awake, but on phone', r: '−' + num(d.lost) }, { k: 'p', l: 'Left to spend', r: num(d.sat - d.lost) }, { k: 'rule' });
      if (A.name) lines.push({ k: 'r', l: '1 call to ' + A.name, m: 0, n: 'Paid. Not collected', free: true });
      lines.push({ k: 'big1', l: 'Please count your change before leaving the counter.' });
      const h = paint(c, lines, 0, 0, 860, 42, true) + 42 * 2.6, y = 1390 - h;
      Ch.tanukiNovy(c, { x: 540, y: 2062, s: 0.94, expr: 'proud', pose: 'neutral', turn: 0 });
      c.fillStyle = '#5E5480'; c.fillRect(0, 1730, 1080, 16); c.fillStyle = '#3B3350'; c.fillRect(0, 1746, 1080, 174);
      sheet(c, lines, 110, Math.max(200, y - 160), 860, 42);
      c.fillStyle = '#fff'; c.font = '46px Departure'; c.textAlign = 'center'; c.fillText('tanukio.app/life', 540, 1850);
    }
    return cv;
  }

  // ---------- sound: a small thermal printer ----------
  let ac = null, muted = false, noise = null;
  function sound() {
    if (ac || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * ((i / ac.sampleRate * 95) % 1 < 0.55 ? 1 : 0.15);
      $('mute').hidden = false;
    } catch (e) { ac = null; }
  }
  function zip(len) {
    if (!ac || muted) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 2300 + Math.random() * 300; f.Q.value = 1.4; g.gain.setValueAtTime(0.13, t); g.gain.setTargetAtTime(0, t + len * 0.8, 0.012);
    s.connect(f).connect(g).connect(ac.destination); s.start(t, 0, Math.min(0.29, len + 0.05));
  }
  function tone(freq, len, vol = 0.12, at = 0) {
    if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  const speaker = () => { $('mute').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/>' + (muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9v6M21 6v12"/>') + '</svg>'; $('mute').setAttribute('aria-pressed', muted); };
  speaker(); $('mute').onclick = () => { muted = !muted; speaker(); };

  // ---------- Tanuki and the shop ----------
  const mood = { expr: 'deadpan', pose: 'neutral', look: 0.2, until: 0 };
  let tally = 0, shown = 0;
  function fitCanvas(cv) { const r = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return cv.getContext('2d'); }
  const SHELF = '#F0AC0A';
  function shelves(c) {
    // things you can buy in a life, as shapes on the shelves behind the till
    c.fillStyle = SHELF; c.strokeStyle = SHELF; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round';
    c.fillRect(-60, 92, 520, 7); c.fillRect(-60, 190, 520, 7);
    c.fillRect(14, 58, 26, 34); c.beginPath(); c.arc(42, 73, 9, -1.4, 1.4); c.stroke(); // mug
    c.beginPath(); c.moveTo(226, 92); c.lineTo(226, 62); c.lineTo(250, 40); c.lineTo(274, 62); c.lineTo(274, 92); c.fill(); // house
    c.beginPath(); c.arc(306, 77, 12, 0, 7); c.stroke(); c.beginPath(); c.moveTo(297, 58); c.lineTo(315, 58); c.lineTo(306, 68); c.fill(); // ring
    c.fillRect(342, 48, 15, 44); c.fillRect(346, 34, 7, 16); // bottle
    c.beginPath(); c.moveTo(372, 92); c.lineTo(376, 52); c.lineTo(396, 52); c.lineTo(400, 92); c.fill(); c.beginPath(); c.arc(386, 52, 8, Math.PI, 0); c.stroke(); // bag
    c.beginPath(); c.arc(20, 172, 14, 0, 7); c.arc(20, 172, 14, 0, 7); c.stroke(); c.beginPath(); c.arc(62, 172, 14, 0, 7); c.moveTo(20, 172); c.lineTo(34, 146); c.lineTo(54, 146); c.lineTo(62, 172); c.moveTo(34, 146); c.lineTo(42, 172); c.lineTo(54, 146); c.stroke(); // bicycle
  }
  function scene(t) {
    const cv = $('scene'), c = fitCanvas(cv), k = Math.min(cv.width / 400, cv.height / 268); if (!k) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, (cv.width - 400 * k) / 2, cv.height - 268 * k); shelves(c);
    const br = calm ? 0 : Math.sin(t / 900), bl = !calm && t % 3900 < 130 ? 1 : 0;
    Ch.tanukiNovy(c, { x: 138, y: 318 + br * 0.8, s: 0.405, expr: mood.expr, pose: mood.pose, look: mood.look, lookY: body.dataset.stage === 'intro' ? 0 : 0.35, blink: bl, turn: 0.1, headRot: br * 0.008, tail: calm ? 0 : Math.sin(t / 700) * 0.25 });
    // till
    c.fillStyle = '#1C1730'; c.fillRect(286, 172, 22, 46); c.fillStyle = '#3B3350'; c.beginPath(); c.roundRect(214, 122, 170, 60, 7); c.fill(); c.beginPath(); c.moveTo(232, 268); c.lineTo(244, 208); c.lineTo(362, 208); c.lineTo(378, 268); c.fill();
    c.fillStyle = '#5E5480'; for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) { c.beginPath(); c.roundRect(253 - r * 4 + q * (20 + r * 1.6), 217 + r * 15, 14, 9, 2); c.fill(); }
    c.fillStyle = '#0D1F1C'; c.fillRect(222, 130, 154, 44); c.fillStyle = '#7DF5C8'; c.textAlign = 'right'; c.textBaseline = 'middle'; const s = cash(shown); c.font = (s.length > 9 ? 22 : 27) + 'px Departure'; c.fillText(s, 368, 153);
    c.fillStyle = '#FBF8F1'; c.save(); c.translate(326, 208); c.fillRect(-26, -22 + br, 42, 24); c.fillStyle = '#B8AFA2'; c.fillRect(-20, -15 + br, 26, 2.5); c.fillRect(-20, -8 + br, 18, 2.5); c.restore();
  }
  function peek(t) {
    const cv = $('peek'), c = fitCanvas(cv), k = cv.width / 200; if (!k) return; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 200, 280);
    const br = calm ? 0 : Math.sin(t / 700), up = Math.min(1, (t - peekFrom) / 500);
    Ch.tanukiNovy(c, { x: 42 - (1 - up) * 60, y: 374 + br, s: 0.42, expr: mood.expr, pose: 'neutral', look: mood.look, lookY: mood.lookY || 0, blink: t % 3300 < 130 ? 1 : 0, turn: 0.3, headRot: 0.05 + br * 0.01 });
  }
  let peekFrom = 0, lastT = 0;
  function loop(t) {
    requestAnimationFrame(loop); if (t - lastT < 30) return; lastT = t;
    const st = body.dataset.stage; if (st === 'done') return;
    if (Math.abs(shown - tally) > 0.5) shown += (tally - shown) * (calm ? 1 : 0.22); else shown = tally;
    if (st === 'printing') { $('tally').textContent = body.classList.contains('dusk') ? $('tally').dataset.end : cash(shown); peek(t); } else scene(t);
  }

  // ---------- questions ----------
  const say = (s, expr) => { $('say').textContent = s; if (expr) mood.expr = expr; };
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; };
  const quick = () => { try { tally = build().total; } catch (e) { /* not enough answers yet */ } };
  const press = () => { tone(740, 0.07, 0.07); if (navigator.vibrate) navigator.vibrate(6); };
  const picks = (list, value, cls = '') => `<div class="opts ${cls}">` + list.map(([l, v]) => `<button type="button" class="opt" data-v="${v}" aria-pressed="${v === value}">${l}</button>`).join('') + '</div>';

  const Q = [
    { title: 'How old are you?', html: () => `<div class="big"><button type="button" class="step" data-d="-1" aria-label="One year younger">−</button><output id="v"></output><button type="button" class="step" data-d="1" aria-label="One year older">+</button></div><input type="range" id="r" min="18" max="99" aria-label="Age"><div class="row2"><span>I pay in</span><div class="cur">${['€', '£', '$'].map((c) => `<button type="button" class="opt" data-c="${c}">${c}</button>`).join('')}</div></div>`,
      wire(f) {
        const up = () => { f.querySelector('#v').textContent = A.age; f.querySelector('#r').value = A.age; f.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === A.cur)); };
        f.querySelector('#r').oninput = (e) => { A.age = +e.target.value; up(); };
        f.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => { A.age = Math.max(18, Math.min(99, A.age + +b.dataset.d)); press(); up(); });
        f.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { A.cur = b.dataset.c; A.rent = null; press(); up(); }); up();
      }, after: () => [`${num(days())} days old. No warranty left.`, 'confident'] },
    { title: 'Coffees you buy?', html: () => picks(COFFEE, A.coffee), wire: (f) => choose(f, (v) => { A.coffee = v; }), ok: () => A.coffee !== null,
      after: () => { const n = coffees(), tubs = Math.round(n * 0.25 / 150); return n ? [n < 600 ? `${num(n)} coffees. Not even one bathtub. Yet.` : `${num(n)} coffees. That is ${tubs > 1 ? tubs + ' bathtubs' : 'one bathtub'} full.`, 'realization'] : ['No coffee. I don’t trust you, but fine.', 'sly']; } },
    { title: 'Rent or mortgage?', html: () => `<div class="opts"><button type="button" class="opt" data-v="pay">I pay for it</button><button type="button" class="opt" data-v="parents">I’m at my parents’</button></div><div id="pay" style="margin-top:16px"><div class="big"><button type="button" class="step" data-d="-50" aria-label="Less">−</button><output class="money" id="v"></output><button type="button" class="step" data-d="50" aria-label="More">+</button></div><input type="range" id="r" min="0" step="50" aria-label="Your share of rent or mortgage per month"><div class="row2"><span>Paying since age</span><div class="mini"><button type="button" class="step" data-s="-1" aria-label="Earlier">−</button><output id="s"></output><button type="button" class="step" data-s="1" aria-label="Later">+</button></div></div></div>`,
      wire(f) {
        const P = CUR[A.cur]; A.home = A.home || 'pay'; if (A.rent === null) A.rent = P.rent; A.since = Math.min(A.since || Math.min(24, A.age - 1), A.age);
        const up = () => { f.querySelector('#v').innerHTML = cash(A.rent) + '<small>a month</small>'; f.querySelector('#r').max = P.max; f.querySelector('#r').value = A.rent; f.querySelector('#s').textContent = A.since; f.querySelector('#pay').hidden = A.home !== 'pay'; f.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === A.home)); quick(); };
        f.querySelector('#r').oninput = (e) => { A.rent = +e.target.value; up(); };
        f.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => { A.rent = Math.max(0, Math.min(P.max, A.rent + +b.dataset.d)); press(); up(); });
        f.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { A.since = Math.max(16, Math.min(A.age, A.since + +b.dataset.s)); press(); up(); });
        f.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { A.home = b.dataset.v; press(); up(); }); up();
      }, after: () => (A.home === 'pay' && homeYears() * A.rent ? [`${cash(homeYears() * 12 * A.rent)}. And the tap still drips.`, 'disappointed'] : ['Free room, free fridge. Say thanks tonight.', 'sly']) },
    { title: 'Hours a day on your phone?', html: () => picks(PHONE, A.phone), wire: (f) => choose(f, (v) => { A.phone = v; }), ok: () => A.phone !== null,
      after: () => [phoneYears() >= 1 ? `${yrs(phoneYears())} years, day and night. You’re doing it now.` : 'You’re doing it now.', 'deadpan'] },
    { title: 'What else is on the bill?', cls: 'bill', html: () => '<p class="fine">Tap once for some, twice for lots.</p><div class="opts">' + Object.keys(BILL).map((k) => `<button type="button" class="opt" data-k="${k}"></button>`).join('') + '</div>',
      wire(f) {
        f.querySelectorAll('[data-k]').forEach((b) => { const k = b.dataset.k, up = () => { const n = A.bill[k] || 0; b.innerHTML = BILL[k][0] + (n ? `<small>${BILL[k][n]}</small>` : ''); b.setAttribute('aria-pressed', n > 0); }; up(); b.onclick = () => { A.bill[k] = ((A.bill[k] || 0) + 1) % 3; press(); up(); quick(); }; });
      }, after: () => (Object.values(A.bill).some(Boolean) ? ['I’ve seen worse. Not today, though.', 'sly'] : ['Nothing? It’s just the two of us here.', 'sly']) },
    { title: 'Who do you keep meaning to call?', cls: 'call', html: () => `<p class="fine">A name is enough. You can leave it empty.</p><input type="text" id="name" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="Name" placeholder="Name"><div class="names">${[MUM, 'Dad', 'Grandma', 'An old friend'].map((n) => `<button type="button" class="opt" data-n="${n}">${n}</button>`).join('')}</div>`,
      wire(f) { const i = f.querySelector('#name'); i.value = A.name; i.oninput = () => { A.name = i.value.trim().slice(0, 14); }; f.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { i.value = A.name = b.dataset.n; press(); }); } },
  ];
  function choose(f, set) { f.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { set(+b.dataset.v); press(); f.querySelectorAll('[data-v]').forEach((o) => o.setAttribute('aria-pressed', o === b)); quick(); f.querySelector('.go').disabled = false; clearTimeout(choose.t); const at = step; choose.t = setTimeout(() => { if (step === at) next(); }, 260); }); }

  function ask() {
    const q = Q[step], f = $('form'), last = step === Q.length - 1; f.innerHTML = '';
    f.append(h(`<fieldset class="${q.cls || ''}"><legend tabindex="-1">${q.title}</legend>${q.html()}</fieldset><div class="nav"><button type="button" class="key back" aria-label="Back">←</button><button class="key go">${last ? 'Print my life' : 'Next'}</button></div>`));
    q.wire(f); f.querySelector('.go').disabled = !!(q.ok && !q.ok()); f.querySelector('.go').style.opacity = q.ok && !q.ok() ? 0.35 : 1;
    f.querySelector('.back').onclick = () => { press(); if (step) { step--; ask(); } else { stage('intro'); } };
    f.querySelector('legend').focus({ preventScroll: true }); scrollTo(0, 0);
  }
  function next() { const q = Q[step]; if (q.ok && !q.ok()) return; clearTimeout(choose.t); if (step === Q.length - 1) return print(); if (q.after) say(...q.after()); quick(); step++; ask(); }
  $('form').onsubmit = (e) => { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); press(); next(); };
  function stage(s) { body.dataset.stage = s; document.querySelector('.intro').hidden = s !== 'intro'; $('form').hidden = s !== 'ask'; $('counter').hidden = s === 'printing' || s === 'done'; $('printing').hidden = s !== 'printing'; $('done').hidden = s !== 'done'; if (s !== 'printing') $('mute').hidden = true; else if (ac) $('mute').hidden = false; }
  function start() { sound(); A = fresh(); step = 0; tally = shown = 0; hideMoney = $('hide').checked = false; body.classList.remove('dusk'); say('Next, please.', 'deadpan'); stage('ask'); ask(); scrollTo(0, 0); }
  $('start').onclick = () => { track('life_start'); start(); };
  $('again').onclick = start;

  // ---------- printing ----------
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let hurry = 1, run = 0;
  async function feed(box, x, ms) {
    const e = el(x); box.appendChild(e); const hgt = e.offsetHeight; ms /= hurry;
    if (calm) return; box.style.transition = 'none'; box.style.transform = `translateY(${hgt}px)`; box.offsetHeight; // eslint-disable-line no-unused-expressions
    const n = Math.max(2, Math.round(hgt / 7)); box.style.transition = `transform ${ms}ms steps(${n}, end)`; box.style.transform = 'none';
    zip(ms / 1000); if (navigator.vibrate && x.k !== 'gap') navigator.vibrate(Math.min(18, ms / 8)); await wait(ms);
  }
  async function print() {
    const me = ++run, d = build(), box = $('feed'); save(); track('life_print');
    box.innerHTML = ''; hurry = 1; shown = tally = 0; $('skip').textContent = 'Tap to print faster'; $('tally').dataset.end = 'Change'; mood.expr = 'deadpan'; mood.look = 1; mood.lookY = 0.6; stage('printing'); peekFrom = performance.now();
    if (calm) return finish();
    await wait(650); let i = 0;
    for (const x of d.lines) {
      if (me !== run) return; const item = x.k === 'r'; if (item) i++;
      if (x.m && item) tally += x.m;
      if (x.free) mood.expr = 'confident'; else if (x.m > 20000) mood.expr = 'realization'; else if (x.m) mood.expr = 'sly';
      if (x.k === 't') { mood.expr = 'deadpan'; await wait(500 / hurry); }
      await feed(box, x, item ? 300 : 170); if (x.k === 't') { tone(1319, 0.5); tone(1760, 0.9, 0.12, 0.09); }
      await wait((item ? Math.max(170, 620 - i * 45) : x.k === 't' ? 1100 : 40) / hurry); // starts slow enough to read, then rattles
    }
    if (me !== run) return; hurry = Math.min(hurry, 1.6);
    await wait(900); body.classList.add('dusk'); mood.expr = 'confident'; mood.look = 0.2; mood.lookY = 0; tone(220, 1.6, 0.08); await wait(1500);
    for (const x of d.change) {
      if (me !== run) return; if (x.k === 'huge2') $('tally').dataset.end = num(d.sat); await feed(box, x, x.k === 'huge' ? 1000 : x.k === 'gap' ? 420 : 280);
      await wait((x.k === 'huge2' ? 2100 : x.k === 'big1' && x.l.length > 20 ? 1500 : x.k === 'p' ? 850 : 90) / hurry);
    }
    if (me !== run) return; await wait(700); finish();
  }
  $('printing').onclick = () => { if (hurry < 5) { hurry = hurry === 1 ? 2.6 : 5; $('skip').textContent = hurry < 5 ? 'Tap again to rush it' : 'Rushing it'; } };

  function teeth(e) { const n = 26, p = ['0 0', '100% 0']; for (let i = n; i > 0; i--) p.push(`${(i / n * 100).toFixed(2)}% calc(100% - 9px)`, `${((i - 0.5) / n * 100).toFixed(2)}% 100%`); p.push('0 calc(100% - 9px)'); e.style.clipPath = `polygon(${p.join(',')})`; }
  function finish() {
    run++; const d = build(), box = $('receipt'); box.innerHTML = ''; for (const x of [...d.lines, ...d.change]) box.appendChild(el(x)); teeth(box);
    body.classList.add('dusk'); stage('done'); scrollTo(0, 0); zip(0.25); $('doneh').focus({ preventScroll: true });
    $('callbox').hidden = !A.name; const friend = /^an old friend$/i.test(A.name), who = friend ? 'your old friend' : A.name;
    $('callh').textContent = `Now call ${who}.`; $('callbtn').textContent = 'Or start with a text';
    $('callbtn').href = 'sms:?&body=' + encodeURIComponent('I just printed my life as a receipt and you’re on it. Can I call you? (tanukio.app/life)');
    maths(); card('change');
  }

  // ---------- sharing ----------
  let kind = 'change', file = null, cardUrl = '';
  async function card(k) {
    kind = k; file = null; $('sharemsg').textContent = ''; document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.card === k)); document.querySelector('.card').classList.toggle('tall', k === 'full'); document.querySelector('.hide').hidden = k === 'change';
    try { await Promise.all([document.fonts.load('40px Dela'), document.fonts.load('40px Departure')]); } catch (e) { /* draw with the fallback font */ }
    const blob = await new Promise((r) => picture(k).toBlob(r, 'image/png')); if (kind !== k || !blob) return;
    file = new File([blob], 'my-life-receipt.png', { type: 'image/png' }); if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(blob);
    $('card').src = cardUrl; $('card').alt = k === 'change' ? 'Picture of your change in Saturdays' : 'Picture of your life receipt';
  }
  $('tabs').onclick = (e) => { const k = e.target.dataset.card; if (k) card(k); };
  $('hide').onchange = (e) => { hideMoney = e.target.checked; card(kind); };
  $('share').onclick = async () => {
    if (!file) return; track('life_share'); const msg = $('sharemsg'), text = `I have ${num(build().sat)} Saturdays left. Yours? tanukio.app/life`;
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    // Browsers inside Instagram, TikTok or Facebook can't share or download files, but a long press or a screenshot works.
    if (/Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Threads|Barcelona|; wv\)/i.test(navigator.userAgent)) { msg.textContent = 'Press and hold the picture to save it. If nothing happens, take a screenshot.'; document.querySelector('.card').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); return; }
    const a = document.createElement('a'); a.href = cardUrl; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); msg.textContent = 'Saved as a picture. Send it to someone.';
  };

  function maths() {
    const P = CUR[A.cur], c = A.cur, li = [
      'It’s an estimate at today’s prices, not your accounts. Items marked ' + c + '0.00 are not in the total.',
      `Coffee ${c}${P.coffee.toFixed(2)} since age 16. Weekly shop ${c}${P.shop} for as long as you’ve paid for home.`,
      `Takeaway ${c}${P.take} and cigarette ${c}${P.cig.toFixed(2)} since 18, for 40 years at most. Night out ${c}${P.night}, for 20.`,
      `Subscription ${c}${P.sub} a month since 2014. Parcel ${c}${P.parcel} since 2012. Gym ${c}${P.gym} a month. Car ${c}${num(P.car)}. Wedding ${c}${num(P.wedding)}.`,
      'Phone time counts from age 12, or from 2012. Sleep is a third of your life.',
      'Saturdays left come from rounded averages for your age (US if you pay in $, otherwise EU). Nobody knows your real number, me included.',
      '“Awake, but on phone” takes your daily hours out of 16 waking hours.',
      'We count that a receipt was printed or shared. We never see what is on it.'];
    $('maths').innerHTML = '<ul>' + li.map((x) => `<li>${x}</li>`).join('') + '</ul>';
  }

  // ---------- anonymous counts (same endpoint and rules as /stats.js; no answers are sent) ----------
  function track(event) {
    if (location.hostname !== 'tanukio.app' || navigator.webdriver) return; const q = new URLSearchParams(location.search), g = (k) => q.get('utm_' + k) || '';
    const data = JSON.stringify({ event, source: g('source'), medium: g('medium'), campaign: g('campaign') || 'print_your_life', lang: 'en' });
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/e', new Blob([data], { type: 'application/json' })))) fetch('/api/e', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'application/json' } });
  }
  window.tanukioTrack = track; track('life_view');
  document.querySelectorAll('a.js-play').forEach((a) => a.addEventListener('click', () => { if (a.classList.contains('js-play')) track('play_click'); }, true));

  const save = () => { try { sessionStorage.setItem('life', JSON.stringify(A)); } catch (e) { /* private mode */ } };
  let old = null; try { old = JSON.parse(sessionStorage.getItem('life')); } catch (e) { /* nothing saved */ }
  if (old && old.age) { A = Object.assign(fresh(), old); finish(); }
  requestAnimationFrame(loop);
  window.lifeTest = { set: (o) => { A = Object.assign(fresh(), o); }, build, picture, finish, print };
})();
