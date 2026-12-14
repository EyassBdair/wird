// Reading statistics: streaks, best days, week and month summaries.

function bestRead() {
  const K = new Set();
  for (const p of allP()) for (const [k, v] of Object.entries(st.prog[p.id] || {})) if (v.length) K.add(k);
  const L = [...K].sort();
  let b = 0,
    r = 0,
    prev = null;
  for (const k of L) {
    const t = new Date(k + 'T00:00:00');
    r = prev && Math.round((t - prev) / 864e5) === 1 ? r + 1 : 1;
    b = Math.max(b, r);
    prev = t;
  }
  return b;
}
function readStreak() {
  let n = 0,
    d = day0();
  const any = (d) => allP().some((p) => got(p, d));
  if (!any(d)) d.setDate(d.getDate() - 1);
  while (any(d) && n < 3650) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function best(p) {
  let b = 0,
    c = 0;
  for (let d = new Date(born(p)); d <= day0(); d.setDate(d.getDate() + 1)) {
    if (!due(p, d)) continue;
    if (got(p, d) >= units(p)) {
      c++;
      b = Math.max(b, c);
    } else if (dk(d) !== today()) c = 0;
  }
  return b;
}
/* the last 7 days; for a weekly wird the last 7 times it was due */
function week(p) {
  let h = '';
  const wkl = p.rep === 'weekly',
    t0 = day0(),
    back0 = wkl ? (t0.getDay() - +p.wd + 7) % 7 : 0;
  for (let k = 6; k >= 0; k--) {
    const d = day0(wkl ? back0 + k * 7 : k),
      u = units(p, d),
      g = got(p, d),
      isT = dk(d) === today();
    const c = !due(p, d) ? (g ? 'h' : 'x') : g >= u ? 'f' : g ? 'h' : isT ? 't' : '';
    h += `<div><span>${wkl ? ar(d.getDate()) + '/' + ar(d.getMonth() + 1) : WS[d.getDay()]}</span><div class="dot ${c}" style="--v:${Math.round((g / u) * 100)}%" title="${d.toLocaleDateString('ar-EG', { weekday: 'long' })}"></div></div>`;
  }
  return `<div class="wk">${h}</div>`;
}
function month(val, cap) {
  /* val(d) -> [level 0..4 or -1 when nothing was due, caption] */
  const t = day0(),
    f = new Date(t.getFullYear(), t.getMonth(), 1),
    n = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(),
    off = (f.getDay() + 1) % 7;
  let h = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((x) => `<span>${x}</span>`).join('') + '<i></i>'.repeat(off);
  for (let i = 1; i <= n; i++) {
    const d = new Date(f.getFullYear(), f.getMonth(), i);
    if (d > t) {
      h += `<button type="button" class="na" disabled>${ar(i)}</button>`;
      continue;
    }
    const [l, c] = val(d);
    h += `<button type="button" class="${l < 0 ? 'na' : 'l' + l}${i === t.getDate() ? ' td' : ''}" data-cap="${esc(d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + c)}" data-cid="${cap}">${ar(i)}</button>`;
  }
  return `<div class="cal">${h}</div><div class="lgd">أقل <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> أكتر</div><div class="cap" id="${cap}">اضغط على يوم لتشوف شو قرأت فيه</div>`;
}

/* the first day anything was read or the reader was open: averages count from there, not from before the app was used */
function firstDay() {
  let k = null;
  for (const p of Object.values(st.prog || {}))
    for (const [d, v] of Object.entries(p || {})) if (v && v.length && (!k || d < k)) k = d;
  for (const [d, s] of Object.entries(st.tm || {})) if (s && (!k || d < k)) k = d;
  return k;
}
/* a day's average over the days D (pages in half-page units, minutes), counting only days since firstDay */
function dayAvg(D, units, minutes) {
  const k = firstDay(),
    n = k ? D.filter((d) => dk(d) >= k).length : 0;
  return n ? { u: Math.round(units / n), m: Math.round(minutes / n), n } : { u: 0, m: 0, n: 0 };
}
