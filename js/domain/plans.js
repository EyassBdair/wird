// A wird and its schedule: kinds, units (half pages), sessions, progress, labels, ready-made wirds.

const INTS = [5, 10, 15, 20, 30, 60],
  AMTS = [
    [1, '½'],
    [2, '١'],
    [4, '٢'],
    [6, '٣'],
    [10, '٥'],
  ];
const KH = (p) => p.k === 'k',
  HZ = (p) => p.k === 'h',
  DR = (p) => KH(p) || HZ(p);
const DAYS = (p) => +p.days || (HZ(p) ? 7 : 30);
/* memorise/review: the same pages every day for p.days days, p.times times a day */
const hzN = (p) => (+p.np || 1) * 2;
const dayN = (p, d) => {
  const a = new Date(...p.date.split('-').map((v, i) => (i === 1 ? v - 1 : +v))),
    b = new Date(d || new Date());
  b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 864e5);
};
/* a khatma changed part way (p.kseg): from day `at` it goes on from page `pa`, to finish on day `days`
   (each part keeps the length it was set with, so earlier days keep their pages).
   Before any change it is one part: page 1 from day 0. Days are counted from p.date. */
const khSeg = (p, d) => {
  const n = dayN(p, d);
  let g = { at: 0, pa: 1, days: DAYS(p) };
  for (const x of p.kseg || []) if (x.at <= n) g = x;
  return g;
};
/* a khatma's new length from today: today's share keeps its first page, the rest of the Quran
   is shared over the days left (what was read stays read, nothing is skipped or read twice) */
function khRelen(p, days) {
  const n = dayN(p);
  if (!KH(p) || n <= 0 || n >= DAYS(p) || days === DAYS(p)) return Object.assign({}, p, { days });
  const pa = rng(p)[0];
  days = Math.max(n + 1, days);
  const kept = p.kseg && p.kseg.length ? p.kseg.filter((x) => x.at < n) : [{ at: 0, pa: 1, days: DAYS(p) }];
  return Object.assign({}, p, { days, kseg: kept.concat([{ at: n, pa, days }]) });
}
/* a khatma goes on from where you really are: on a new day, before anything is read that day, if the first page
   not fully read is not where today's share starts (a day was missed or read part way), the rest of the Quran is
   shared again from that page. How, the reader chooses (p.kl):
   - default: over the days left, so it still ends on its day (more pages a day);
   - 'days': at the same pages a day, so the end moves (days added at the end; fewer if read ahead).
   Kept in p.kseg with `back` (unread pages it brought back) and `add` (days it added),
   so earlier days keep their pages. Returns true if it changed the wird (the caller saves). */
function khCatch(p) {
  const n = dayN(p);
  if (!KH(p) || n <= 0 || n >= DAYS(p)) return false;
  if (((st.prog[p.id] || {})[today()] || []).length || (p.kseg || []).some((x) => x.at === n)) return false;
  const h = khRead(p);
  let pa = 1;
  while (pa <= 604 && (h.get(pa) || 0) >= 2) pa++;
  const was = rng(p)[0];
  if (pa > 604 || pa === was) return false;
  let back = 0;
  for (let pg = pa; pg < was; pg++) if ((h.get(pg) || 0) < 2) back++;
  const kept = p.kseg && p.kseg.length ? p.kseg : [{ at: 0, pa: 1, days: DAYS(p) }];
  let days = DAYS(p);
  if (p.kl === 'days') {
    const g = khSeg(p),
      perDay = (605 - g.pa) / Math.max(1, g.days - g.at);
    days = n + Math.max(1, Math.round((605 - pa) / perDay));
  }
  const part = { at: n, pa, days, back };
  if (days !== DAYS(p)) part.add = days - DAYS(p);
  p.kseg = kept.concat([part]);
  p.days = days;
  return true;
}
/* today's catch-up on a khatma, if there was one: how many pages it brought back, and days it added */
const khBack = (p) => {
  const g = KH(p) && khSeg(p);
  return g && g.at === dayN(p) ? g.back || 0 : 0;
};
const khAdd = (p) => {
  const g = KH(p) && khSeg(p);
  return g && g.at === dayN(p) ? g.add || 0 : 0;
};
/* the mushaf pages a wird covers on a day: a surah's pages, or that day's share of the 604 pages */
function rng(p, d) {
  if (p.free) return [p.pa, p.pb];
  if (HZ(p)) {
    const a = +p.pa || 1;
    return [a, Math.min(604, a + (+p.np || 1) - 1)];
  }
  if (KH(p)) {
    /* from the segment's first page to 604, shared evenly over the days left in it */
    const g = khSeg(p, d),
      R = Math.max(1, g.days - g.at),
      n = Math.max(0, Math.min(R - 1, dayN(p, d) - g.at)),
      N = 605 - g.pa;
    return [g.pa + Math.floor((n * N) / R), g.pa + Math.floor(((n + 1) * N) / R) - 1];
  }
  const s = sur(p.s);
  return s ? [s[3], s[4]] : [1, 1];
}
const units = (p, d) => {
  const [a, b] = rng(p, d);
  return (b - a + 1) * 2 * (HZ(p) ? Math.max(1, +p.times || 1) : 1);
};
const ttl = (p) =>
  p.free
    ? p.fk === 'j'
      ? 'الجزء ' + ar(p.fn)
      : (sur(p.fn) || [])[1] || ''
    : KH(p)
      ? 'الختمة'
      : HZ(p)
        ? 'الحفظ'
        : (sur(p.s) || [])[1] || '';
const short = (p) =>
  HZ(p)
    ? 'حفظ ومراجعة · ص ' + (([a, b]) => (a === b ? ar(a) : ar(a) + '–' + ar(b)))(rng(p))
    : KH(p)
      ? 'ختمة القرآن'
      : 'سورة ' + ((sur(p.s) || [])[1] || '');
const autoName = (p) =>
  HZ(p)
    ? 'حفظ ' + (([a, b]) => (a === b ? 'صفحة ' + ar(a) : 'ص ' + ar(a) + '–' + ar(b)))(rng(p))
    : KH(p)
      ? 'ختمة بـ ' + ar(+p.days || 30) + ' يوم'
      : 'ورد ' + ((sur(p.s) || [])[1] || '');
/* how a day's sessions are timed: every p.int minutes from p.start, or (p.end set) spread evenly
   from p.start to p.end, on 5-minute marks, so nothing falls while you sleep */
const winOf = (p) => (p.end && toMin(p.end) > toMin(p.start) ? toMin(p.end) : 0);
const gapOf = (p, d) => {
  const e = winOf(p),
    n = Math.ceil(units(p, d) / p.amt);
  return e ? (n > 1 ? (e - toMin(p.start)) / (n - 1) : 0) : p.int;
};
function plan0(p, d) {
  const U = units(p, d),
    n = Math.ceil(U / p.amt),
    s = toMin(p.start),
    g = gapOf(p, d),
    o = [];
  for (let i = 0; i < n; i++) {
    const a = i * p.amt;
    o.push({ i, a, b: Math.min(a + p.amt, U) - 1, t: winOf(p) ? Math.round((s + i * g) / 5) * 5 : s + i * g });
  }
  return o;
}
/* the last minute of a day (23:59): what is read after midnight counts for the next day */
const DAY_END = 23 * 60 + 59;
/* the wird's own schedule runs past midnight (the editor warns about it) */
const pastMidnight = (p) => plan0(p).some((x) => x.t > DAY_END);
/* st.re[id]={d,t}: on day d the reader was closed part way at minute t */
function sessions(p, d) {
  const o = plan0(p, d),
    key = dk(d || new Date()),
    re = (st.re || {})[p.id];
  if (!re || re.d !== key) return o;
  const D = (st.prog[p.id] || {})[key] || [],
    has = (j) => D.includes(j),
    out = [];
  /* what was read keeps its place and time */
  for (const x of o) {
    let a = -1;
    for (let j = x.a; j <= x.b + 1; j++) {
      if (j <= x.b && has(j)) {
        if (a < 0) a = j;
      } else if (a >= 0) {
        out.push({ a, b: j - 1, t: x.t });
        a = -1;
      }
    }
  }
  /* the rest: p.amt half pages each, one gap apart, starting one gap after the stop,
     but never earlier than the rest would have started anyway (reading ahead early keeps the day's schedule) */
  const left = [],
    rest = [];
  for (let j = 0; j < units(p, d); j++) if (!has(j)) left.push(j);
  for (let k = 0; k < left.length;) {
    let a = left[k],
      b = a;
    k++;
    while (k < left.length && left[k] === b + 1 && b - a + 1 < p.amt) {
      b = left[k];
      k++;
    }
    rest.push({ a, b });
  }
  if (rest.length) {
    const step = Math.max(5, Math.round(gapOf(p, d))),
      planned = (o.find((x) => x.b >= rest[0].a) || o[o.length - 1]).t,
      first = Math.max(re.t + step, planned),
      /* with a time window, the rest is spread over what is left of it; otherwise it stays within the day
         (after midnight is the next day's wird). Gaps shrink in steps of 5 minutes (not below 5) to fit,
         and anything still left goes at the last minute */
      inWin = winOf(p) && first <= winOf(p),
      end = inWin ? winOf(p) : Math.max(DAY_END, o[o.length - 1].t),
      gap =
        rest.length > 1 && (inWin || first + (rest.length - 1) * step > end)
          ? Math.max(5, Math.floor((end - first) / (rest.length - 1) / 5) * 5)
          : step;
    rest.forEach((x, m) => out.push({ a: x.a, b: x.b, t: Math.min(end, first + m * gap) }));
  }
  out.sort((x, y) => x.a - y.a);
  out.forEach((x, i) => (x.i = i));
  return out;
}
function label(p, x, d) {
  const m = HZ(p) ? hzN(p) : 1e9,
    f = rng(p, d)[0],
    pa = f + ((x.a % m) >> 1),
    pb = f + ((x.b % m) >> 1);
  if (HZ(p)) {
    const T = Math.max(1, +p.times || 1),
      k = Math.floor(x.a / m) + 1;
    return [
      pa === pb ? 'صفحة ' + ar(pa) : 'صفحة ' + ar(pa) + '–' + ar(pb),
      T > 1 ? 'المرة ' + ar(k) + ' من ' + ar(T) : '',
    ];
  }
  if (x.a === x.b) return ['صفحة ' + ar(pa), x.a % 2 ? 'النصف الثاني' : 'النصف الأول'];
  if (pa === pb) return ['صفحة ' + ar(pa), ''];
  return ['صفحة ' + ar(pa) + '–' + ar(pb), cnt(pb - pa + 1, PG)];
}
const isToday = (p) =>
  DR(p)
    ? ((n) => n >= 0 && n < DAYS(p))(dayN(p))
    : p.rep === 'daily' || (p.rep === 'weekly' ? new Date().getDay() === +p.wd : p.date === today());
const dayDone = (p) => {
  const P = st.prog[p.id] || (st.prog[p.id] = {});
  return P[today()] || (P[today()] = []);
};
const sDone = (x, d) => {
  for (let j = x.a; j <= x.b; j++) if (!d.includes(j)) return false;
  return true;
};
function mark(p, x, v) {
  const d = dayDone(p),
    was = d.length >= units(p);
  if (v && navigator.vibrate) navigator.vibrate(12);
  for (let j = x.a; j <= x.b; j++) {
    const k = d.indexOf(j);
    if (v && k < 0) d.push(j);
    if (!v && k >= 0) d.splice(k, 1);
  }
  save();
  render();
  if (v && !was && d.length >= units(p)) {
    st.tl = false;
    yay(p);
  }
  ntClear();
}
/* a khatma's pages read so far (both halves), from every day's record */
function khRead(p) {
  const half = new Map();
  for (const [k, v] of Object.entries(st.prog[p.id] || {})) {
    if (!v.length) continue;
    const [a] = rng(p, new Date(k + 'T00:00:00'));
    for (const u of v) half.set(a + (u >> 1), (half.get(a + (u >> 1)) || 0) + 1);
  }
  return half;
}
const khLeft = (p) => {
  const h = khRead(p);
  let n = 0;
  for (let pg = 1; pg <= 604; pg++) if ((h.get(pg) || 0) < 2) n++;
  return n;
};
function streak(p) {
  if (p.rep === 'once') return 0;
  const P = st.prog[p.id] || {},
    U = units(p),
    k = p.rep === 'weekly' ? 7 : 1;
  let n = 0,
    d = new Date();
  /* a weekly wird counts from its last day (today, if today is its day) */
  if (p.rep === 'weekly') d.setDate(d.getDate() - ((d.getDay() - +p.wd + 7) % 7));
  if ((P[dk(d)] || []).length < U) d.setDate(d.getDate() - k);
  while ((P[dk(d)] || []).length >= U) {
    n++;
    d.setDate(d.getDate() - k);
  }
  return n;
}
const nextOf = (p) => {
  const S = sessions(p),
    d = dayDone(p),
    nm = nowMin();
  return S.find((x) => !sDone(x, d) && x.t <= nm) || S.find((x) => !sDone(x, d));
};
const pDone = (p) => dayDone(p).length >= units(p);
/* the wird in focus: the one picked, unless it is finished and another one is not; otherwise the one whose session is due soonest */
const plan = () => {
  const T = st.plans.filter(isToday),
    a = T.find((p) => p.id === st.active);
  if (a && !pDone(a)) return a;
  const u = T.filter((p) => !pDone(p)).sort((x, y) => nextOf(x).t - nextOf(y).t);
  return u[0] || a || T[0];
};
const sumTxt = (p) => {
  const S = sessions(p),
    am = p.amt === 1 ? 'نص صفحة' : cnt(p.amt / 2, PG);
  return winOf(p)
    ? `${cnt(S.length, JS)} من ${fmt(S[0].t)} لـ ${fmt(S.at(-1).t)} · ${am} بكل جلسة`
    : `من ${fmt(S[0].t)} إلى ${fmt(S.at(-1).t)} · ${am} كل ${cnt(p.int, MN)}`;
};
const pct = (p) => Math.min(100, Math.round((dayDone(p).length / units(p)) * 100));
const rpt = (p) =>
  DR(p)
    ? dayN(p) >= DAYS(p)
      ? 'خلصت'
      : 'يوم ' + ar(Math.max(0, dayN(p)) + 1) + ' من ' + ar(DAYS(p))
    : p.rep === 'daily'
      ? 'كل يوم'
      : p.rep === 'weekly'
        ? 'كل ' + WD[+p.wd].replace('ال', '')
        : p.date < today()
          ? 'انتهت'
          : 'مرة وحدة';
/* history: what was read on a day, and whether a wird was due that day */
const born = (p) => {
  const t = +String(p.id).slice(1),
    d = t > 1e12 ? new Date(t) : new Date(2000, 0, 1);
  d.setHours(0, 0, 0, 0);
  return d;
};
const due = (p, d) =>
  DR(p)
    ? ((n) => n >= 0 && n < DAYS(p))(dayN(p, d))
    : p.rep === 'once'
      ? dk(d) === p.date
      : d >= born(p) && (p.rep === 'daily' || d.getDay() === +p.wd);
/* every wird that has a record, deleted ones too; a deleted one is not due after the day it went */
const allP = () => st.plans.concat(st.gone || []);
const dueS = (p, d) => due(p, d) && (!p.gone || dk(d) < p.gone || got(p, d) >= units(p, d));
const got = (p, d) => Math.min(units(p, d), ((st.prog[p.id] || {})[dk(d)] || []).length);
const pgL = (u) => {
  const v = Math.round(u / 2);
  return v >= 3 && v <= 10 ? 'صفحات' : 'صفحة';
};
const pgs = (u) => {
  const v = u / 2;
  return v % 1 ? (v < 1 ? 'نص' : ar(Math.floor(v)) + '٫٥') : ar(v);
};
const pgW = (u) => {
  const v = u / 2;
  return !u ? 'ولا صفحة' : v % 1 ? (v < 1 ? 'نص صفحة' : pgs(u) + ' صفحة') : cnt(v, PG);
};
/* suggested plans: one tap opens the editor already filled in, starting now */
const SG = [
  { s: 36, name: 'يس كل يوم', note: 'صفحة كل ربع ساعة', rep: 'daily', amt: 2, int: 15 },
  { s: 67, name: 'الملك قبل النوم', note: 'صفحة كل ١٠ دقائق', rep: 'daily', amt: 2, int: 10 },
  { s: 18, name: 'الكهف كل جمعة', note: 'صفحة كل نص ساعة', rep: 'weekly', wd: 5, amt: 2, int: 30 },
  { s: 56, name: 'الواقعة كل يوم', note: 'صفحة كل ربع ساعة', rep: 'daily', amt: 2, int: 15 },
  { s: 55, name: 'الرحمن', note: 'صفحة كل ربع ساعة', rep: 'once', amt: 2, int: 15 },
  { s: 2, name: 'البقرة في يوم', note: 'صفحتين كل نص ساعة', rep: 'once', amt: 4, int: 30 },
  { k: 'k', rep: 'k', days: 30, s: 1, name: 'ختمة بشهر', note: 'جزء كل يوم', amt: 4, int: 30 },
  {
    k: 'h',
    rep: 'h',
    s: 67,
    pa: 562,
    np: 1,
    times: 3,
    days: 7,
    amt: 2,
    int: 60,
    name: 'احفظ صفحة',
    note: '٣ مرات باليوم لأسبوع',
  },
];
