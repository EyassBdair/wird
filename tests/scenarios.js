// Schedule scenarios: real situations a reader gets into, and what وِرد must do in each.
// Loaded by tests/run.mjs into the same scope as the app's core and domain files.
// Times are local (Amman by default). 2026-12-13 is a Sunday; 2026-12-18 a Friday.

const __results = [];
const at = __at;

/* ---------- tiny test kit ---------- */
function test(name, fn) {
  st = { plans: [], active: null, prog: {}, fs: 28, tl: false };
  localStorage.clear();
  try {
    fn();
    __results.push({ name, ok: true });
  } catch (e) {
    __results.push({ name, ok: false, err: e.message });
  }
}
function eq(actual, expected, what = '') {
  const a = JSON.stringify(actual),
    b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${what}\nexpected ${b}\n     got ${a}`);
}
function ok(v, what) {
  if (!v) throw new Error(what);
}

/* ---------- helpers that act like the reader ---------- */
let seq = 0;
function wird(o) {
  const p = Object.assign(
    { id: 'p' + (Date.now() + seq++), name: 'test', rep: 'daily', date: today(), start: '08:00', int: 60, amt: 2 },
    o,
  );
  st.plans.push(p);
  return p;
}
const hm = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
/* today's sessions as 'HH:MM', ✓ when read */
const sched = (p) => sessions(p).map((x) => hm(x.t) + (sDone(x, dayDone(p)) ? '✓' : ''));
const firstLeft = (p) => sessions(p).find((x) => !sDone(x, dayDone(p)));
/* read mushaf pages a..b of this wird today */
function readPages(p, a, b = a) {
  const f = rng(p)[0],
    d = dayDone(p);
  for (let pg = a; pg <= b; pg++) for (const u of [(pg - f) * 2, (pg - f) * 2 + 1]) if (!d.includes(u)) d.push(u);
}
/* «وقّفت هون»: what the reader records when you close it part way */
const stop = (p) => ((st.re || (st.re = {}))[p.id] = { d: today(), t: nowMin() });
/* this wird's reminders, in local time */
function remsOf(p) {
  return rems()
    .filter((r) => r.tag.startsWith(p.id + '-'))
    .map((r) => {
      const day = r.day || new Date().toISOString().slice(0, 10);
      const d = new Date(Date.UTC(...day.split('-').map((v, i) => (i === 1 ? v - 1 : +v)), 0, r.min));
      return {
        at: (r.day ? dk(d) + ' ' : '') + hm(d.getHours() * 60 + d.getMinutes()),
        daily: !r.day,
        skipToday: !!r.skip,
      };
    })
    .sort((x, y) => (x.at < y.at ? -1 : 1));
}
const evening = () => rems().filter((r) => r.tag === 'eve');

/* Al-Baqara (pages 2–49): first session 12:30, then every hour, 5 pages each → 10 sessions, 12:30 to 21:30 */
const BAQARA = { s: 2, start: '12:30', int: 60, amt: 10 };

/* ================= stopping part way («وقّفت هون») ================= */

test('reading ahead at night keeps the day’s schedule (the 12:30 case)', () => {
  at('2026-12-13 01:00');
  const p = wird(BAQARA);
  readPages(p, 2);
  stop(p);
  eq(sched(p).slice(0, 4), ['12:30✓', '12:30', '13:30', '14:30']);
  eq(label(p, firstLeft(p))[0], 'صفحة ٣–٧');
  eq(nextOf(p).t, 12 * 60 + 30, 'next session');
});

test('stopping after the time passed re-plans from the stop', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  at('2026-12-13 13:00');
  readPages(p, 2);
  stop(p);
  eq(sched(p).slice(0, 3), ['12:30✓', '14:00', '15:00']);
});

test('if the rest doesn’t fit before midnight, the gaps shrink in 5-minute steps', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  at('2026-12-13 14:00');
  readPages(p, 2);
  stop(p);
  eq(sched(p).slice(0, 4), ['12:30✓', '15:00', '15:55', '16:50']);
  ok(sessions(p).at(-1).t <= DAY_END, 'last one after midnight');
});

test('reading ahead mid-day keeps the later sessions where they were', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  at('2026-12-13 12:40');
  readPages(p, 2, 16); // the first three sessions
  stop(p);
  eq(sched(p).slice(0, 5), ['12:30✓', '13:30✓', '14:30✓', '15:30', '16:30']);
});

test('stopping late at night never schedules past midnight', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  at('2026-12-13 22:30');
  readPages(p, 2);
  stop(p);
  const S = sessions(p);
  ok(
    S.every((x) => x.t < 24 * 60),
    'a session after midnight: ' + sched(p).join(' '),
  );
  ok(
    S.every((x, i) => !i || x.a > S[i - 1].a),
    'pages out of order',
  );
  ok(firstLeft(p).t > 22 * 60 + 30, 'next session should be after the stop');
});

test('yesterday’s stop does not change today', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  st.re = { [p.id]: { d: '2026-12-12', t: 60 } };
  eq(
    sched(p),
    plan0(p).map((x) => hm(x.t)),
  );
});

test('changing the start time after a stop moves the rest too', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  at('2026-12-13 14:00');
  readPages(p, 2);
  stop(p);
  p.start = '16:00';
  eq(sched(p).slice(0, 3), ['16:00✓', '16:00', '17:00']);
});

test('reading everything at once finishes the day', () => {
  at('2026-12-13 01:00');
  const p = wird(BAQARA);
  readPages(p, 2, 49);
  stop(p);
  ok(pDone(p), 'not done');
  eq(nextOf(p), undefined, 'next session');
});

/* ================= starting a wird ================= */

test('a wird made after its start time shows the missed session first', () => {
  at('2026-12-13 15:00');
  const p = wird({ s: 36, start: '08:00', int: 60, amt: 2 });
  eq(hm(nextOf(p).t), '08:00');
  ok(!due(p, day0(1)), 'should not be due before it was made');
});

test('half-page sessions say which half', () => {
  at('2026-12-13 08:00');
  const p = wird({ s: 36, amt: 1 });
  eq(label(p, sessions(p)[0]), ['صفحة ٤٤٠', 'النصف الأول']);
  eq(label(p, sessions(p)[1]), ['صفحة ٤٤٠', 'النصف الثاني']);
});

test('a schedule that runs past midnight is flagged', () => {
  at('2026-12-13 08:00');
  ok(pastMidnight(wird(Object.assign({}, BAQARA, { start: '22:00' }))), 'not flagged');
  ok(!pastMidnight(wird(BAQARA)), 'flagged by mistake');
});

/* ================= kinds of wird ================= */

test('weekly: due only on its day, streak counts weeks', () => {
  at('2026-12-13 09:00'); // Sunday
  const p = wird({ s: 18, rep: 'weekly', wd: 5, id: 'p' + new Date(2026, 10, 1).getTime() });
  ok(!due(p, new Date(2026, 11, 13)), 'due on Sunday');
  ok(due(p, new Date(2026, 11, 18)), 'not due on Friday');
  st.prog[p.id] = { '2026-12-11': [...Array(24).keys()], '2026-12-04': [...Array(24).keys()] };
  eq(streak(p), 2, 'streak');
});

test('one-day wird: nothing after its day', () => {
  at('2026-12-13 09:00');
  const p = wird({ s: 55, rep: 'once', date: '2026-12-12' });
  eq(remsOf(p), [], 'reminders');
  ok(!isToday(p), 'shown today');
});

test('khatma in 30 days: 604 pages, in order, then it ends', () => {
  at('2026-12-13 09:00');
  const p = wird({ k: 'k', rep: 'k', days: 30, amt: 4, int: 30 });
  let next = 1;
  for (let n = 0; n < 30; n++) {
    const d = new Date(2026, 11, 13 + n),
      [a, b] = rng(p, d);
    eq(a, next, 'day ' + (n + 1) + ' starts');
    ok(due(p, d), 'day ' + (n + 1) + ' not due');
    next = b + 1;
  }
  eq(next, 605, 'pages covered');
  ok(!due(p, new Date(2026, 11, 13 + 30)), 'due on day 31');
});

test('memorising: same page 3 times a day for 7 days', () => {
  at('2026-12-13 09:00');
  const p = wird({ k: 'h', rep: 'h', pa: 562, np: 1, times: 3, days: 7, amt: 2, int: 60 });
  eq(units(p), 6);
  eq(label(p, sessions(p)[1]), ['صفحة ٥٦٢', 'المرة ٢ من ٣']);
  ok(due(p, new Date(2026, 11, 19)), 'not due on day 7');
  ok(!due(p, new Date(2026, 11, 20)), 'due on day 8');
});

test('a deleted wird keeps its history but is not due any more', () => {
  at('2026-12-13 09:00');
  const p = wird({ s: 36, id: 'p' + new Date(2026, 11, 1).getTime() });
  st.prog[p.id] = { '2026-12-12': [0, 1, 2] };
  st.plans = [];
  st.gone = [Object.assign(p, { gone: today() })];
  ok(dueS(p, new Date(2026, 11, 12)), 'history lost');
  eq(got(p, new Date(2026, 11, 12)), 3);
  ok(!dueS(p, new Date(2026, 11, 14)), 'still due');
});

/* ================= notifications ================= */

test('notifications: one per session, every day', () => {
  at('2026-12-13 09:00');
  const p = wird(BAQARA);
  const R = remsOf(p);
  eq(R.length, 10);
  eq(R[0], { at: '12:30', daily: true, skipToday: false });
  eq(R.at(-1).at, '21:30');
});

test('notifications: a session ticked today is skipped today only', () => {
  at('2026-12-13 13:00');
  const p = wird(BAQARA);
  mark(p, sessions(p)[0], true);
  const R = remsOf(p);
  eq(R[0], { at: '12:30', daily: true, skipToday: true });
  ok(
    R.slice(1).every((r) => !r.skipToday),
    'others skipped',
  );
});

test('notifications after a stop: today re-planned, tomorrow back to normal', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  at('2026-12-13 14:00');
  readPages(p, 2);
  stop(p);
  const R = remsOf(p),
    daily = R.filter((r) => r.daily),
    once = R.filter((r) => !r.daily);
  eq(
    daily.map((r) => r.at),
    plan0(p).map((x) => hm(x.t)),
    'every-day times must stay the wird’s own',
  );
  ok(
    daily.every((r) => r.skipToday),
    'the every-day ones must skip today',
  );
  eq(once[0].at, '2026-12-13 15:00', 'today’s re-planned first');
  ok(
    once.every((r) => r.at.startsWith('2026-12-13 ')),
    'a re-planned one not today: ' + once.map((r) => r.at).join(', '),
  );
});

test('notifications after reading ahead at night: today keeps 12:30', () => {
  at('2026-12-13 01:00');
  const p = wird(BAQARA);
  readPages(p, 2);
  stop(p);
  const once = remsOf(p).filter((r) => !r.daily);
  eq(once[0].at, '2026-12-13 12:30');
  ok(
    once.every((r) => r.at >= '2026-12-13 12:30'),
    'one at night',
  );
});

test('notifications: one-day wird today skips the ones already past', () => {
  at('2026-12-13 13:00');
  const p = wird(Object.assign({}, BAQARA, { rep: 'once' }));
  const R = remsOf(p);
  eq(R.length, 9);
  eq(R[0].at, '2026-12-13 13:30');
});

test('notifications: weekly wird gets the next 4 Fridays', () => {
  at('2026-12-13 09:00');
  const p = wird({ s: 18, rep: 'weekly', wd: 5, start: '10:00', int: 30 });
  const R = remsOf(p);
  eq(R.length, 4 * 12);
  eq(R[0].at, '2026-12-18 10:00');
  ok(
    R.every((r) => !r.daily),
    'weekly ones must be one-off',
  );
});

test('notifications: none when turned off for a wird', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, BAQARA, { noti: false }));
  eq(remsOf(p), []);
});

test('evening reminder: what is left today, and the next two days', () => {
  at('2026-12-13 10:00');
  const p = wird({ s: 36, start: '08:00', int: 15 });
  readPages(p, 440, 442);
  const E = evening();
  eq(E.length, 3);
  ok(E[0].body.includes('ضايلك ٣ صفحات'), E[0].body);
  ok(E[1].body.includes('لسا ما قرأت'), E[1].body);
});

test('evening reminder: none today once the wird is done, none after 20:30', () => {
  at('2026-12-13 10:00');
  const p = wird({ s: 36, start: '08:00', int: 15 });
  readPages(p, 440, 445);
  eq(evening().length, 2, 'done today');
  readPages(p, 440, 440);
  at('2026-12-13 21:00');
  st.prog[p.id] = {};
  eq(evening().length, 2, 'after 20:30');
});

test('weekly summary: Friday about 21:00', () => {
  at('2026-12-13 09:00');
  wird(BAQARA);
  const w = rems().filter((r) => r.tag === 'week');
  eq(w.length, 1);
  const d = new Date(Date.UTC(...w[0].day.split('-').map((v, i) => (i === 1 ? v - 1 : +v)), 0, w[0].min));
  eq([dk(d), hm(d.getHours() * 60 + d.getMinutes())], ['2026-12-18', '21:00']);
});

/* ================= reading window (من وقت لوقت) ================= */

const KHATMA = { k: 'k', rep: 'k', days: 30, amt: 4, start: '08:00', end: '22:00' };

test('window: a khatma day spreads from 8 am to 10 pm, nothing at night', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA); // 20 pages, 2 per session → 10 sessions
  const S = sched(p);
  eq(S.length, 10);
  eq([S[0], S.at(-1)], ['08:00', '22:00']);
  ok(
    sessions(p).every((x) => x.t % 5 === 0),
    'not on 5-minute marks: ' + S.join(' '),
  );
  ok(!pastMidnight(p), 'flagged past midnight');
});

test('window: one page per session still fits the window', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { amt: 2 })); // 20 sessions
  eq(sched(p).length, 20);
  ok(sessions(p).at(-1).t <= 22 * 60, 'past the window');
});

test('window: a stop spreads the rest over what is left of the window', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  at('2026-12-13 15:00');
  readPages(
    p,
    ...rng(p)
      .slice(0, 1)
      .concat(rng(p)[0] + 1),
  ); // first 2 pages
  stop(p);
  const left = sessions(p).filter((x) => !sDone(x, dayDone(p)));
  ok(left[0].t > 15 * 60, 'next before the stop');
  ok(left.at(-1).t <= 22 * 60, 'past the window: ' + sched(p).join(' '));
});

test('window: stopping after the window ends keeps the rest before midnight', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  at('2026-12-13 22:30');
  readPages(p, 1, 2);
  stop(p);
  ok(
    sessions(p).every((x) => x.t <= DAY_END),
    sched(p).join(' '),
  );
});

test('window: notifications only inside the window, for the khatma days ahead', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  const R = remsOf(p);
  ok(
    R.every((r) => r.at.slice(-5) >= '08:00' && r.at.slice(-5) <= '22:00'),
    'one outside the window',
  );
  eq(new Set(R.map((r) => r.at.slice(0, 10))).size, 4, 'days with reminders');
});

/* ================= khatma over days and months ================= */

for (const days of [7, 30, 60, 120, 365])
  test(`khatma in ${days} days: every page once, shares within one page of each other`, () => {
    at('2026-12-13 09:00');
    const p = wird(Object.assign({}, KHATMA, { days }));
    let next = 1,
      lo = 1e9,
      hi = 0;
    for (let n = 0; n < days; n++) {
      const [a, b] = rng(p, new Date(2026, 11, 13 + n));
      eq(a, next, 'day ' + (n + 1) + ' starts');
      lo = Math.min(lo, b - a + 1);
      hi = Math.max(hi, b - a + 1);
      next = b + 1;
    }
    eq(next, 605, 'pages covered');
    ok(hi - lo <= 1, `uneven shares: ${lo}–${hi} pages`);
    ok(!due(p, new Date(2026, 11, 13 + days)), 'due after the last day');
  });

test('khatma across the new year: day 20 is Jan 1, pages carry on', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  eq(dayN(p, new Date(2027, 0, 1)), 19);
  eq(rng(p, new Date(2027, 0, 1))[0], rng(p, new Date(2026, 11, 31))[1] + 1);
});

test('khatma: changing 30 → 60 days on day 11 goes on from today’s page', () => {
  at('2026-12-13 09:00');
  let p = wird(KHATMA);
  at('2026-12-23 09:00'); // day 11
  const page = rng(p)[0];
  st.prog[p.id] = {};
  for (let n = 0; n < 10; n++)
    st.prog[p.id][dk(new Date(2026, 11, 13 + n))] = [...Array(units(p, new Date(2026, 11, 13 + n))).keys()];
  p = khRelen(p, 60);
  st.plans = [p];
  eq(rng(p)[0], page, 'today starts on the same page');
  let next = page;
  for (let n = 10; n < 60; n++) {
    const [a, b] = rng(p, new Date(2026, 11, 13 + n));
    eq(a, next, 'day ' + (n + 1));
    next = b + 1;
  }
  eq(next, 605, 'reaches the end');
  eq(rng(p, new Date(2026, 11, 14)), [21, 40], 'day 2 history unchanged');
  eq(khLeft(p), 604 - (page - 1), 'pages left');
});

test('khatma: changing the length twice keeps both earlier parts', () => {
  at('2026-12-13 09:00');
  let p = wird(KHATMA);
  at('2026-12-18 09:00'); // day 6
  p = khRelen(p, 60);
  at('2026-12-28 09:00'); // day 16
  const page = rng(p)[0],
    d10 = rng(p, new Date(2026, 11, 22));
  p = khRelen(p, 20);
  eq(rng(p)[0], page, 'today keeps its page');
  eq(rng(p, new Date(2026, 11, 22)), d10, 'day 10 history unchanged');
  eq(rng(p, new Date(2026, 11, 13 + 19))[1], 604, 'ends on day 20');
});

test('khatma: a missed day stays unread and the last day doesn’t claim a full khatma', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { days: 7 }));
  st.prog[p.id] = {};
  for (let n = 0; n < 7; n++)
    if (n !== 3)
      st.prog[p.id][dk(new Date(2026, 11, 13 + n))] = [...Array(units(p, new Date(2026, 11, 13 + n))).keys()];
  const [a, b] = rng(p, new Date(2026, 11, 16));
  eq(khLeft(p), b - a + 1, 'pages left = the missed day');
  st.prog[p.id]['2026-12-16'] = [...Array((b - a + 1) * 2).keys()];
  eq(khLeft(p), 0, 'all read');
});

test('khatma: reading half a page counts it as not yet read', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  dayDone(p).push(0);
  eq(khLeft(p), 604);
  dayDone(p).push(1);
  eq(khLeft(p), 603);
});

/* ================= khatma catch-up: it goes on from where you really are ================= */

/* a khatma day as the app lives it: open it (render runs khCatch), then read that day's share or not */
const khDay = (p, n, read = true) => {
  at(dk(new Date(2026, 11, 13 + n)) + ' 09:00');
  khCatch(p);
  if (read) readPages(p, ...rng(p));
};
const khFrom = (p, n) => rng(p, new Date(2026, 11, 13 + n));

test('catch-up: a missed day comes back the next day, spread to the same end', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  for (let n = 0; n < 3; n++) khDay(p, n);
  const missed = khFrom(p, 3);
  khDay(p, 3, false); // day 4: not read
  at('2026-12-17 09:00'); // day 5
  ok(khCatch(p), 'day 5 re-planned');
  eq(rng(p)[0], missed[0], 'day 5 starts on the missed page');
  eq(khBack(p), missed[1] - missed[0] + 1, 'pages brought back');
  ok(!khCatch(p), 'only once a day');
  let next = rng(p)[0];
  for (let n = 4; n < 30; n++) {
    const [a, b] = khFrom(p, n);
    eq(a, next, 'day ' + (n + 1));
    next = b + 1;
  }
  eq(next, 605, 'still ends on day 30');
  eq(khFrom(p, 1), [21, 40], 'day 2 history unchanged');
  eq(khLeft(p), 604 - (missed[0] - 1), 'nothing lost');
});

test('catch-up: a day read part way goes on from its first unread page', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  khDay(p, 0);
  khDay(p, 1, false);
  readPages(p, 21, 30); // day 2: half of 21–40
  at('2026-12-15 09:00');
  khCatch(p);
  eq(rng(p)[0], 31, 'day 3 starts at 31');
  eq(khBack(p), 10);
});

test('catch-up: nothing changes when every day is read', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  for (let n = 0; n < 30; n++) khDay(p, n);
  eq(p.kseg, undefined, 'no re-plan');
  eq(khLeft(p), 0, 'khatma complete');
});

test('catch-up: not after reading has started today (today’s record stays right)', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  khDay(p, 0, false);
  at('2026-12-14 09:00');
  readPages(p, 21, 22); // read from the old share before the app re-planned
  ok(!khCatch(p), 'left alone today');
  eq(rng(p)[0], 21);
});

test('catch-up: missing several days still finishes by the last day', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  const skip = new Set([2, 3, 9, 15, 16, 17, 25]);
  for (let n = 0; n < 30; n++) khDay(p, n, !skip.has(n));
  eq(khLeft(p), 0, 'every page read by day 30');
  for (let n = 0; n < 30; n++) {
    const [a, b] = khFrom(p, n);
    ok(a <= b + 1 && b <= 604, 'day ' + (n + 1) + ' share ' + a + '–' + b);
  }
});

test('catch-up then a longer khatma the same day keeps today’s page', () => {
  at('2026-12-13 09:00');
  let p = wird(KHATMA);
  for (let n = 0; n < 5; n++) khDay(p, n, n !== 4);
  at('2026-12-19 09:00'); // day 7
  khCatch(p);
  const page = rng(p)[0];
  p = khRelen(p, 60);
  st.plans = [p];
  eq(rng(p)[0], page, 'same page');
  eq(khBack(p), 0, 'no catch-up card after changing the length');
  eq(khFrom(p, 59)[1], 604, 'ends on day 60');
});

test('catch-up: today’s reminders name the pages from where you are', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  khDay(p, 0, false);
  at('2026-12-14 07:00');
  khCatch(p);
  const r = rems().filter((x) => x.tag.startsWith(p.id + '-') && x.day === new Date(2026, 11, 14, 8).toISOString().slice(0, 10));
  ok(r.length, 'reminders today');
  ok(r[0].body.startsWith('صفحة ١'), 'first reminder: ' + r[0].body);
});

test('catch-up: pages read later still count as read (only the missed ones come back)', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  st.prog[p.id] = {};
  // before this version: day 4 missed, day 5 read on its own share, then the app opened on day 6
  for (let n = 0; n < 5; n++)
    if (n !== 3) st.prog[p.id][dk(new Date(2026, 11, 13 + n))] = [...Array(units(p, new Date(2026, 11, 13 + n))).keys()];
  const missed = khFrom(p, 3);
  at('2026-12-18 09:00');
  khCatch(p);
  eq(rng(p)[0], missed[0], 'starts on the missed page');
  eq(khBack(p), missed[1] - missed[0] + 1, 'counts only the missed pages');
});

/* ================= tapping a notification ================= */

const go = (t) => {
  const g = ntTarget(t);
  return g.x ? 'read ' + g.p.id + ':' + g.x.i : g.wird ? 'wird ' + g.wird.id : 'view ' + g.view;
};

test('tap: a session’s notification opens that session', () => {
  at('2026-12-13 14:35');
  const p = wird(BAQARA);
  eq(go(p.id + '-2'), 'read ' + p.id + ':2');
});

test('tap: if that session is read, the next unread one; if all after it are read, an earlier one', () => {
  at('2026-12-13 14:35');
  const p = wird(BAQARA);
  readPages(p, rng(p)[0] + 10, rng(p)[0] + 14); // session 2
  eq(go(p.id + '-2'), 'read ' + p.id + ':3');
  readPages(p, rng(p)[0] + 15, rng(p)[1]); // everything after
  eq(go(p.id + '-2'), 'read ' + p.id + ':0');
});

test('tap: a finished day opens the wird’s page', () => {
  at('2026-12-13 14:35');
  const p = wird(BAQARA);
  readPages(p, ...rng(p));
  eq(go(p.id + '-1'), 'wird ' + p.id);
});

test('tap: a re-planned session (after a stop) opens the re-planned one', () => {
  at('2026-12-13 13:00');
  const p = wird(BAQARA);
  readPages(p, rng(p)[0], rng(p)[0] + 6); // 7 of the first 10 pages
  stop(p);
  const r = remsOf(p); // sanity: re-planned reminders exist
  ok(r.length, 'reminders');
  const S = sessions(p),
    k = S.findIndex((x) => !sDone(x, dayDone(p)));
  eq(go(p.id + '-r' + k), 'read ' + p.id + ':' + k);
});

test('tap: evening reminder opens the wird with pages left, Today when all is read', () => {
  at('2026-12-13 20:31');
  const a = wird(Object.assign({}, BAQARA, { s: 36, start: '08:00' }));
  readPages(a, ...rng(a));
  const b = wird(BAQARA);
  eq(go('eve'), 'read ' + b.id + ':0');
  readPages(b, ...rng(b));
  eq(go('eve'), 'view t');
});

test('tap: weekly summary opens stats; test, unknown or deleted wird open Today', () => {
  at('2026-12-13 14:35');
  eq(go('week'), 'view s');
  eq(go('test'), 'view t');
  eq(go(''), 'view t');
  eq(go('p999-3'), 'view t');
});

test('tap: a khatma notification after the khatma ended opens its page', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { days: 7 }));
  at('2026-12-21 09:00');
  eq(go(p.id + '-0'), 'wird ' + p.id);
});

/* ================= how often a wird reminds (p.nf) ================= */

const bodies = (p) => rems().filter((r) => r.tag.startsWith(p.id + '-')).map((r) => r.body.split(' — ')[0]);

test('every session (the default): one reminder per session', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  eq(remsOf(p).length, 10);
  eq(remsOf(p)[0].at, '12:30');
});

test('every second session: one reminder for the two, with both their pages', () => {
  at('2026-12-13 08:00');
  const p = wird(Object.assign({}, BAQARA, { nf: 2 }));
  eq(remsOf(p).map((r) => r.at), ['12:30', '14:30', '16:30', '18:30', '20:30']);
  eq(bodies(p)[0], 'صفحة ٢–١١ · ١٠ صفحات');
  readPages(p, 2, 6);
  eq(remsOf(p)[0].skipToday, false, 'half of the pair read: still reminds');
  readPages(p, 7, 11);
  eq(remsOf(p)[0].skipToday, true, 'both read: skipped today');
});

test('every second session with an odd count: the last one alone', () => {
  at('2026-12-13 08:00');
  const p = wird(Object.assign({}, BAQARA, { nf: 2, amt: 9 }));
  const n = sessions(p).length;
  eq(remsOf(p).length, Math.ceil(n / 2));
});

test('only when late: half an hour after each session, if not read by then', () => {
  at('2026-12-13 08:00');
  const p = wird(Object.assign({}, BAQARA, { nf: 'late' }));
  eq(remsOf(p).map((r) => r.at).slice(0, 3), ['13:00', '14:00', '15:00']);
  ok(rems().find((r) => r.tag === p.id + '-0').body.includes('لسا ما قرأتها'), 'late text');
  readPages(p, 2, 6);
  eq(remsOf(p)[0].skipToday, true, 'read in time: no reminder');
});

test('only when late, re-planned today: late reminders for what is left, none already past', () => {
  at('2026-12-13 08:00');
  const p = wird(Object.assign({}, BAQARA, { nf: 'late' }));
  at('2026-12-13 13:00');
  readPages(p, 2);
  stop(p);
  const today = remsOf(p).filter((r) => !r.daily);
  eq(today[0].at, dk(new Date()) + ' ' + hm(sessions(p).find((x) => !sDone(x, dayDone(p))).t + 30));
  ok(today.every((r) => r.at > dk(new Date()) + ' 13:00'), 'nothing in the past');
});

test('every second session: tapping the reminder opens its session', () => {
  at('2026-12-13 14:31');
  const p = wird(Object.assign({}, BAQARA, { nf: 2 }));
  eq(ntTarget(p.id + '-2').x.i, 2);
});

/* ================= khatma catch-up by adding days (p.kl = 'days') ================= */

test('catch-up, add days: a missed day keeps the pages a day and adds a day at the end', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { kl: 'days' }));
  for (let n = 0; n < 3; n++) khDay(p, n);
  const missed = khFrom(p, 3),
    perDay = missed[1] - missed[0] + 1;
  khDay(p, 3, false); // day 4: not read
  at('2026-12-17 09:00'); // day 5
  ok(khCatch(p), 'day 5 re-planned');
  eq(rng(p), missed, 'day 5 = the missed share, same size');
  eq(DAYS(p), 31, 'one day added');
  eq(khAdd(p), 1);
  eq(khBack(p), perDay);
  let next = rng(p)[0];
  for (let n = 4; n < 31; n++) {
    const [a, b] = khFrom(p, n);
    eq(a, next, 'day ' + (n + 1));
    ok(b - a + 1 <= Math.ceil(604 / 30), 'no heavier than before, day ' + (n + 1));
    next = b + 1;
  }
  eq(next, 605, 'ends on day 31');
  eq(khFrom(p, 1), [21, 40], 'day 2 history unchanged');
  ok(isToday(p), 'still on today');
});

test('catch-up, add days: three missed days add three days (app opened each day, or not at all)', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { kl: 'days' }));
  khDay(p, 0);
  for (let n = 1; n < 4; n++) khDay(p, n, false);
  khDay(p, 4, false);
  eq(DAYS(p), 33);
  eq(khAdd(p), 1, 'today added one more');
  at('2026-12-13 09:00');
  const q = wird(Object.assign({}, KHATMA, { kl: 'days' }));
  khDay(q, 0);
  khDay(q, 4, false);
  eq(DAYS(q), 33);
  eq(khAdd(q), 3, 'all three at once');
});

test('catch-up, add days: a day read part way does not add a whole day for a few pages', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { kl: 'days' }));
  khDay(p, 0);
  at('2026-12-14 09:00');
  khCatch(p);
  const [a, b] = rng(p);
  readPages(p, a, b - 3); // 3 pages left
  khDay(p, 2, false);
  eq(rng(p)[0], b - 2, 'goes on from the first unread page');
  ok(DAYS(p) <= 31, 'at most one day more');
  let next = rng(p)[0];
  for (let n = 2; n < DAYS(p); n++) {
    const [x, y] = khFrom(p, n);
    eq(x, next);
    next = y + 1;
  }
  eq(next, 605, 'ends on its last day');
});

test('catch-up, add days: reading ahead finishes earlier', () => {
  at('2026-12-13 09:00');
  const p = wird(Object.assign({}, KHATMA, { kl: 'days' }));
  at('2026-12-13 10:00');
  readPages(p, 1, 60); // three days' share on day 1
  khDay(p, 1, false);
  ok(DAYS(p) < 30, 'ends earlier');
  ok(khAdd(p) < 0, 'days taken off');
  eq(rng(p)[0], 61);
});

test('catch-up, spread (the default) leaves the length as it was', () => {
  at('2026-12-13 09:00');
  const p = wird(KHATMA);
  khDay(p, 0);
  khDay(p, 1, false);
  khDay(p, 2, false);
  eq(DAYS(p), 30);
  eq(khAdd(p), 0);
});

test('a session notification says only what helps: the surah, then the pages', () => {
  at('2026-12-13 08:00');
  const p = wird(BAQARA);
  const r = rems().find((x) => x.tag === p.id + '-0');
  eq([r.title, r.body], ['البقرة', 'صفحة ٢–٦ · ٥ صفحات']);
  p.nf = 'late';
  eq(rems().find((x) => x.tag === p.id + '-0').body, 'صفحة ٢–٦ · ٥ صفحات · لسا ما قرأتها');
});

/* ================= daily averages in «إنجازي» ================= */

const lastDays = (n) => [...Array(n)].map((_, i) => day0(n - 1 - i));

test('average: counts only the days since you started, not the whole week', () => {
  at('2026-12-13 09:00');
  const p = wird(BAQARA);
  readPages(p, 2, 11); // 10 pages on day 1
  at('2026-12-14 09:00');
  readPages(p, 2, 11); // 10 pages on day 2
  st.tm = { '2026-12-13': 1800, '2026-12-14': 2400 }; // 30 + 40 minutes
  const D = lastDays(7),
    u = D.reduce((a, d) => a + got(p, d), 0);
  eq(dayAvg(D, u, 70), { u: 20, m: 35, n: 2 }, '2 days, not 7');
});

test('average: a day with nothing read still counts once you have started', () => {
  at('2026-12-13 09:00');
  const p = wird(BAQARA);
  readPages(p, 2, 11);
  at('2026-12-16 09:00');
  const D = lastDays(7);
  eq(dayAvg(D, 20, 60).n, 4);
  eq(dayAvg(D, 20, 60).u, 5);
});

test('average: nothing read yet gives zero, not a division by zero', () => {
  at('2026-12-13 09:00');
  eq(dayAvg(lastDays(7), 0, 0), { u: 0, m: 0, n: 0 });
});
