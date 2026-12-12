// Which notifications this phone should get: one per session, the evening reminder, the weekly summary.

/* weekly summary: Friday about 21:00 (each phone a few minutes apart) */
function weekRem() {
  if (st.wk === false || !st.plans.length) return null;
  const at = new Date();
  at.setHours(21, 0, 0, 0);
  at.setMinutes(devShift());
  at.setDate(at.getDate() + ((5 - at.getDay() + 7) % 7));
  if (at.getTime() < Date.now() - 60000) at.setDate(at.getDate() + 7);
  /* the 7 days ending that Friday; what is read later will sync again and update this */
  let u = 0,
    days = 0;
  for (let k = 0; k < 7; k++) {
    const d = new Date(at);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - k);
    if (d > day0()) continue;
    const g = allP().reduce((a, p) => a + got(p, d), 0);
    u += g;
    if (g) days++;
  }
  const body = u
    ? 'قرأت ' +
      pgW(u) +
      ' هالأسبوع، ' +
      (days === 7 ? 'كل يوم' : days === 1 ? 'بيوم واحد من ٧' : 'بـ ' + cnt(days, DY) + ' من ٧') +
      '. تقبّل الله منك 🌙'
    : 'ما قرأت هالأسبوع. الأسبوع الجاي فرصة جديدة، ولو صفحة وحدة 🌙';
  return {
    min: at.getUTCHours() * 60 + at.getUTCMinutes(),
    day: at.toISOString().slice(0, 10),
    skip: null,
    title: 'وِرد · ملخص أسبوعك',
    body,
    tag: 'week',
  };
}
/* how often a wird reminds (p.nf): every session (default); 2 = every second session, one reminder for the two;
   'late' = only a session not read half an hour after its time */
const NF_LATE = 30;
function nfGroups(p, S) {
  if (p.nf === 2) {
    const out = [];
    for (let k = 0; k < S.length; k += 2) {
      const two = S.slice(k, k + 2);
      out.push({ x: S[k], all: two, lab: { ...S[k], b: two[two.length - 1].b }, late: 0 });
    }
    return out;
  }
  return S.map((x) => ({ x, all: [x], lab: x, late: p.nf === 'late' ? NF_LATE : 0 }));
}
function rems() {
  const out = [],
    now = Date.now(),
    td = new Date();
  td.setHours(0, 0, 0, 0);
  {
    const w = weekRem();
    if (w) out.push(w);
  }
  /* evening: about 20:30 (each phone a few minutes apart), what is left of that day's wird
     (today from what is read; the next two days in full, if the app is not opened) */
  if (st.eve !== false)
    for (let k = 0; k < 3; k++) {
      const d = new Date(td);
      d.setDate(d.getDate() + k);
      const at = new Date(d);
      at.setHours(20, 30 + devShift(), 0, 0);
      if (at.getTime() < now) continue;
      const P = st.plans.filter((p) => p.noti !== false && due(p, d));
      if (!P.length) continue;
      const tot = P.reduce((a, p) => a + units(p, d), 0),
        left = P.reduce((a, p) => a + Math.max(0, units(p, d) - (k === 0 ? dayDone(p).length : 0)), 0);
      if (!left) continue;
      out.push({
        min: at.getUTCHours() * 60 + at.getUTCMinutes(),
        day: at.toISOString().slice(0, 10),
        skip: null,
        title: 'وِرد · تذكير المسا',
        body:
          (left < tot ? 'ضايلك ' + pgW(left) + ' من وِرد اليوم' : 'لسا ما قرأت وِرد اليوم (' + pgW(left) + ')') +
          '. ولو صفحة وحدة 🌙',
        tag: 'eve',
      });
    }
  /* each session becomes one reminder: daily ones by UTC minute of day, one-day ones with their UTC date; a session ticked today is skipped today */
  for (const p of st.plans) {
    if (p.noti === false || (p.rep === 'once' && p.date < today())) continue;
    const s = sur(p.s);
    if (!s && !DR(p)) continue;
    const days = DR(p)
      ? [0, 1, 2, 3]
          .map((k) => {
            const d = new Date(td);
            d.setDate(d.getDate() + k);
            return d;
          })
          .filter((d) => due(p, d))
      : p.rep === 'daily'
        ? [td]
        : p.rep === 'weekly'
          ? [0, 1, 2, 3].map((w) => {
              const d = new Date(td);
              d.setDate(d.getDate() + ((+p.wd - d.getDay() + 7) % 7) + w * 7);
              return d;
            })
          : [new Date(...p.date.split('-').map((v, i) => (i === 1 ? v - 1 : +v)))];
    /* one reminder for group g (see nfGroups) on day base. once: only that date (else every day); skip: not today */
    const when = (g, base) => base.getTime() + (g.x.t + g.late) * 60000;
    const push = (g, base, { once = false, skip = false, tag = '-' } = {}) => {
      const at = new Date(when(g, base)),
        utcDay = at.toISOString().slice(0, 10),
        [l1, l2] = label(p, g.lab, base);
      out.push({
        min: at.getUTCHours() * 60 + at.getUTCMinutes(),
        day: once ? utcDay : null,
        skip: skip ? utcDay : null,
        title: 'وِرد · ' + ttl(p),
        body: l1 + (l2 ? ' · ' + l2 : '') + (g.late ? ' — لسا ما قرأتها، بعدك بتلحق' : ' — حان وقت وِردك'),
        tag: p.id + tag + g.x.i,
      });
    };
    const isPast = (g, base) => when(g, base) < now - 60000,
      read = (g, d) => g.all.every((x) => sDone(x, d));
    /* a daily wird re-planned today (stopped part way): the every-day reminders keep its own times and skip today,
       and today's re-planned sessions go out once, for today only, so tomorrow is back to normal even if the app isn't opened */
    if (p.rep === 'daily' && (st.re || {})[p.id] && st.re[p.id].d === today()) {
      for (const g of nfGroups(p, plan0(p, td))) push(g, td, { skip: true });
      for (const g of nfGroups(p, sessions(p, td)))
        if (!read(g, dayDone(p)) && !isPast(g, td)) push(g, td, { once: true, tag: '-r' });
      continue;
    }
    for (const base of days) {
      const d0 = p.rep === 'daily' ? dayDone(p) : (st.prog[p.id] || {})[dk(base)] || [];
      for (const g of nfGroups(p, sessions(p, base))) {
        const done = read(g, d0);
        if (p.rep === 'daily') push(g, base, { skip: done });
        else if (!done && !isPast(g, base)) push(g, base, { once: true });
      }
    }
  }
  return out.slice(0, 400);
}
/* where tapping a notification goes, from its tag:
   a session ('<id>-<i>', or '<id>-r<i>' re-planned today) → that session, or the first unread one after it
   (an earlier one if those are read; the wird's page if the day is done or it isn't due today);
   'eve' → the wird with something left; 'week' → the stats tab; anything else → Today */
function ntTarget(tag) {
  tag = String(tag || '');
  if (tag === 'week') return { view: 's' };
  const open = (p, from) => {
    if (!p || !isToday(p)) return p ? { wird: p } : { view: 't' };
    const d = dayDone(p),
      S = sessions(p),
      x = S.find((y) => y.b >= from && !sDone(y, d)) || S.find((y) => !sDone(y, d));
    return x ? { p, x } : { wird: p };
  };
  if (tag === 'eve') {
    const p = plan();
    return p && !pDone(p) ? open(p, 0) : { view: 't' };
  }
  const m = /^(.+)-(r?)(\d+)$/.exec(tag),
    p = m && st.plans.find((x) => x.id === m[1]);
  if (!p) return { view: 't' };
  const y = (m[2] ? sessions(p) : plan0(p))[+m[3]];
  return open(p, y ? y.a : 0);
}
