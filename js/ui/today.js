// The Today screen: progress ring, next session, today's wirds, seasonal and group cards.

/* cards on Today: a khatma for Ramadan (late Sha'ban and in Ramadan), and al-Kahf on Fridays */
function renderCards() {
  const C = [],
    d0 = day0(),
    m = hMon(d0);
  for (const g of st.grps || [])
    for (const [j, d] of g.my || [])
      if (!d)
        C.push([
          'g:' + g.id + ':' + j,
          '👨‍👩‍👧',
          'جزءك من «' + esc(g.name) + '»',
          'الجزء ' + ar(j) + ' · اضغط لتقرأه أو تعلّم إنك خلّصته',
        ]);
  if (st.kcX !== today())
    for (const p of st.plans.filter(isToday)) {
      const b = khBack(p),
        a = khAdd(p);
      if (b)
        C.push([
          'kc:' + p.id,
          '📖',
          'رتّبتلك «' + esc(p.name) + '» من جديد',
          'فاتك ' +
            pgW(b * 2) +
            (p.kl === 'days'
              ? a > 0
                ? '، زدت ' + cnt(a, DY) + ' بآخر الختمة'
                : '، كمّلت من عندها'
              : '، وزّعتها عالأيام الضايلة') +
            ' · وِرد اليوم ' +
            pgW(units(p)) +
            ' · اضغط لتغيّر',
        ]);
    }
  if (
    (m === 9 || (m === 8 && hDay(d0) >= 15)) &&
    !st.plans.some((p) => (p.ram && !DR(p)) || (p.ram && dayN(p) < DAYS(p))) &&
    st.ramX !== String(d0.getFullYear())
  ) {
    const a = new Date(d0);
    if (m === 8) for (let k = 0; k < 20 && hMon(a) !== 9; k++) a.setDate(a.getDate() + 1);
    const b = new Date(a);
    while (hMon(new Date(b.getTime() + 864e5)) === 9) b.setDate(b.getDate() + 1);
    const n = Math.round((b - a) / 864e5) + 1;
    C.push([
      'ram',
      '🌙',
      'ختمة رمضان',
      (m === 8 ? 'بتبلّش أول رمضان، ' : '') + 'ختمة بـ' + cnt(n, DY) + ' لآخر الشهر',
      dk(a),
      n,
    ]);
  }
  if (d0.getDay() === 5 && !st.plans.some((p) => p.s === 18 && isToday(p)) && st.kfX !== today())
    C.push(['kf', '🕌', 'اليوم جمعة', 'اقرأ سورة الكهف (بدون ما تنحسب من وِرد)']);
  $('tCards').hidden = !C.length;
  $('tCards').innerHTML = C.map(
    (c) =>
      `<div class="instB" role="button" tabindex="0" data-tc="${c[0]}"${c[4] ? ` data-a="${c[4]}" data-n="${c[5]}"` : ''}><span class="e">${c[1]}</span><span><b>${c[2]}</b><small>${c[3]}</small></span>${c[0].startsWith('g:') ? '' : `<button type="button" class="x" data-tcx="${c[0]}" aria-label="مش هلأ">✕</button>`}</div>`,
  ).join('');
}
/* ---- shared pieces ---- */
const WS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
const ring = (pc) =>
  `<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#1f4a55" stroke-width="10"/><circle class="arc" cx="60" cy="60" r="52" fill="none" stroke="#e2b54a" stroke-width="10" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="${326.7 * (1 - pc / 100)}"/></svg><b>${ar(pc)}٪</b><span>منجز</span></div>`;
const hero = (o) =>
  `<div class="hn"><b>${o.name}</b><span>${o.streak || ''}</span></div><div class="in">${ring(o.pc)}<div><div class="nl">${o.nl}</div><div class="np">${o.np}</div><div class="ns">${o.ns || ''}</div><div class="nc">${o.nc || ''}</div></div></div>${o.k ? `<div class="acts"><button class="pri" type="button" data-rd="${o.k}">اقرأ الآن</button><button class="ok2" type="button" data-dn="${o.k}">قرأتها ✓</button></div>` : ''}`;
function nextInfo(p) {
  const S = sessions(p),
    d = dayDone(p),
    nm = nowMin(),
    x = nextOf(p);
  if (!x) return null;
  const [l1, l2] = label(p, x),
    late = S.filter((y) => y.t <= nm && !sDone(y, d)).length;
  return {
    x,
    l1,
    ns: (KH(p) ? 'الجزء ' + ar(juz(rng(p)[0] + (x.a >> 1))) : short(p)) + (l2 ? ' · ' + l2 : ''),
    nl: x.t > nm ? 'الجلسة القادمة' : 'حان وقتها',
    nc:
      x.t > nm
        ? fmt(x.t) +
          ' · بعد ' +
          (x.t - nm >= 60 ? ar(Math.floor((x.t - nm) / 60)) + ' س ' + ar((x.t - nm) % 60) + ' د' : cnt(x.t - nm, MN))
        : late > 1
          ? 'متأخر عليك ' + cnt(late, JS)
          : 'موعدها ' + fmt(x.t),
    k: p.id + ':' + x.i,
  };
}
/* ---- Today: the next session across all wirds, then every wird of today with what is read and what is not ---- */
function renderDash(T) {
  const tot = T.reduce((a, p) => a + units(p), 0),
    dn = T.reduce((a, p) => a + Math.min(units(p), dayDone(p).length), 0),
    pc = tot ? Math.min(100, Math.round((dn / tot) * 100)) : 0,
    fin = T.filter(pDone).length,
    rs = readStreak();
  const u = T.filter((p) => !pDone(p)).sort((a, b) => nextOf(a).t - nextOf(b).t)[0],
    sk = rs > 1 ? '🔥 ' + cnt(rs, DY) + ' ورا بعض' : '';
  let o;
  if (u) {
    const i = nextInfo(u);
    o = { name: 'اليوم', streak: sk, pc, nl: i.nl + ' · ' + esc(u.name), np: i.l1, ns: i.ns, nc: i.nc, k: i.k };
  } else if (T.length)
    o = {
      name: 'اليوم',
      streak: sk,
      pc: 100,
      nl: 'ما شاء الله',
      np: 'خلصت وِرد اليوم',
      ns: 'قرأت ' + pgW(dn) + ' · تقبّل الله',
      nc: '',
    };
  else {
    const nx = st.plans
      .filter((p) => p.rep === 'weekly')
      .sort((a, b) => ((+a.wd - new Date().getDay() + 7) % 7) - ((+b.wd - new Date().getDay() + 7) % 7))[0];
    o = {
      name: 'اليوم',
      streak: sk,
      pc: 0,
      nl: 'ما في وِرد اليوم',
      np: 'استراحة',
      ns: nx ? esc(nx.name) + ' · يوم ' + WD[+nx.wd] : '',
      nc: '',
    };
  }
  $('dHero').innerHTML = hero(o);
  $('wlBox').hidden = !T.length;
  $('wlSum').textContent = T.length ? 'خلصت ' + ar(fin) + ' من ' + ar(T.length) + ' · قرأت ' + pgW(dn) : '';
  const O = [...T].sort((a, b) => pDone(a) - pDone(b) || (nextOf(a) || { t: 0 }).t - (nextOf(b) || { t: 0 }).t);
  $('wl').innerHTML = O.map((p) => {
    const n = nextOf(p),
      nm = nowMin(),
      c = pct(p),
      S = sessions(p),
      k = S.filter((x) => sDone(x, dayDone(p))).length;
    if (!n)
      return card({
        cls: 'dn',
        attrs: ` data-w="${p.id}"`,
        title: esc(p.name),
        sub: 'قرأت ' + cnt(S.length, JS) + ' · تقبّل الله',
        side: pill('✓ خلص', 'ok'),
      });
    const [l1] = label(p, n),
      dueN = n.t <= nm;
    return card({
      cls: dueN ? 'due' : '',
      attrs: ` data-w="${p.id}"`,
      title: esc(p.name),
      sub: (dueN ? 'حان وقتها · ' : fmt(n.t) + ' · ') + l1 + ' · قرأت ' + ar(k) + ' من ' + ar(S.length),
      bar: c,
      side: pill(k ? ar(c) + '٪' : 'لسا', k ? 'go2' : ''),
    });
  }).join('');
}
$('tCards').onclick = (e) => {
  const x = e.target.closest('[data-tcx]');
  if (x) {
    if (x.dataset.tcx === 'ram') st.ramX = String(day0().getFullYear());
    else if (x.dataset.tcx.startsWith('kc:')) st.kcX = today();
    else st.kfX = today();
    lsave();
    renderCards();
    return;
  }
  const c = e.target.closest('[data-tc]');
  if (!c) return;
  if (c.dataset.tc.startsWith('g:')) {
    const [, id, j] = c.dataset.tc.split(':');
    openGr(id).then(() => {
      if (G && G.id === id && G.juz.some((y) => y.j === +j && y.me)) {
        GJ = +j;
        paintGr();
      }
    });
    return;
  }
  if (c.dataset.tc.startsWith('kc:')) openW(c.dataset.tc.slice(3));
  else if (c.dataset.tc === 'kf') openFree('s', 18);
  else
    openEd(null, {
      k: 'k',
      rep: 'k',
      s: 1,
      days: +c.dataset.n,
      date: c.dataset.a,
      name: 'ختمة رمضان',
      amt: 4,
      int: 30,
      ram: 1,
    });
};
