// The «إنجازي» screen.

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cap]');
  if (b) {
    $(b.dataset.cid).textContent = b.dataset.cap;
  }
});
/* ---- إنجازي: today / this week / this month ---- */
/* reading time for a tile: ٤٥ د, ١ س ١٣ د, ١٢ س (minutes left out from 10 hours on) */
const timeV = (m) => {
  const u = (t) => '<small class="of"> ' + t + '</small>',
    h = Math.floor(m / 60),
    r = m % 60;
  if (!h) return ar(m) + u('د');
  return ar(h) + u('س') + (r && h < 10 ? ' ' + ar(r) + u('د') : '');
};
function renderStats() {
  seg(
    $('sPer'),
    [
      ['d', 'اليوم'],
      ['w', 'الأسبوع'],
      ['m', 'الشهر'],
    ],
    per,
    (v) => {
      per = v;
      render();
    },
  );
  const N = per === 'd' ? 1 : per === 'w' ? 7 : day0().getDate(),
    D = [...Array(N)].map((_, i) => day0(N - 1 - i));
  let pages = 0,
    full = 0,
    dueN = 0,
    active = 0;
  const tot = (d) => allP().reduce((a, p) => a + got(p, d), 0);
  for (const d of D) {
    const t = tot(d);
    pages += t;
    if (t) active++;
    for (const p of allP())
      if (dueS(p, d)) {
        dueN++;
        if (got(p, d) >= units(p)) full++;
      }
  }
  const minutes = Math.round(D.reduce((a, d) => a + ((st.tm || {})[dk(d)] || 0), 0) / 60),
    khYear = (st.khN || []).filter((x) => x.d.slice(0, 4) === today().slice(0, 4)).length;
  const avg = per !== 'd' && dayAvg(D, pages, minutes);
  /* two columns: what you read and its daily average side by side, then time and its average */
  const tiles = [
    tile(pgs(pages), pgL(pages) + ' قرأتها'),
    avg && tile(pgs(avg.u), pgL(avg.u) + ' باليوم بالمعدل'),
    tile(timeV(minutes), 'وقت القراءة'),
    avg && tile(timeV(avg.m), 'وقتك باليوم بالمعدل'),
    tile(ar(full), 'وِرد كمّلته', ar(dueN)),
    per !== 'd' && tile(ar(active), 'يوم قرأت فيه', ar(N)),
    tile(ar(readStreak()), 'يوم ورا بعض'),
    tile(ar(bestRead()), 'أطول سلسلة أيام'),
    (st.khN || []).length && tile(ar(khYear), 'ختمة هالسنة'),
  ];
  let h = block('', `<div class="tiles">${tiles.filter(Boolean).join('')}</div>`, 'mt14');
  if (per === 'w') {
    const v = D.map(tot),
      mx = Math.max(1, ...v);
    h += block(
      'صفحات كل يوم',
      `<div class="bars">${D.map((d, i) => {
        const isT = i === 6,
          lab = v[i] && (isT || v[i] === mx);
        return `<button type="button" class="${isT ? 'td' : ''}" data-cap="${esc(d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + (v[i] ? 'قرأت ' + pgW(v[i]) : 'ما قرأت'))}" data-cid="sCap"><em>${lab ? pgs(v[i]) : ''}</em><i class="${v[i] ? '' : 'z'}" style="height:${(v[i] / mx) * 100}%"></i><small>${isT ? 'اليوم' : WS[d.getDay()]}</small></button>`;
      }).join('')}</div><div class="cap" id="sCap">اضغط على يوم لتشوف شو قرأت فيه</div>`,
    );
  }
  if (per === 'm') {
    const mx = Math.max(1, ...D.map(tot));
    h += block(
      'كل يوم بالشهر',
      month((d) => {
        const t = tot(d),
          dd = allP().filter((p) => dueS(p, d)),
          c = dd.filter((p) => got(p, d) >= units(p)).length;
        return [
          t ? Math.max(1, Math.ceil((t / mx) * 4)) : dd.length ? 0 : -1,
          (t ? 'قرأت ' + pgW(t) : 'ما قرأت') + (dd.length ? ' · كمّلت ' + ar(c) + ' من ' + ar(dd.length) : ''),
        ];
      }, 'sCap'),
    );
  }
  const P = allP().filter((p) => D.some((d) => dueS(p, d) || got(p, d)));
  h += block(
    per === 'd' ? 'شو قرأت اليوم وشو لأ' : 'كل وِرد',
    `<div class="wl">${
      P.length
        ? P.map((p) => {
            const dd = D.filter((d) => dueS(p, d)),
              c = dd.filter((d) => got(p, d) >= units(p)).length,
              g = D.reduce((a, d) => a + got(p, d), 0),
              r = dd.length ? Math.round((c / dd.length) * 100) : 0;
            const dayPct = Math.round((g / units(p)) * 100);
            const side =
              per === 'd'
                ? c
                  ? pill('✓ خلص', 'ok')
                  : g
                    ? pill(ar(dayPct) + '٪', 'go2')
                    : pill('لسا')
                : pill(ar(c) + '/' + ar(dd.length), r >= 100 ? 'ok' : r ? 'go2' : '');
            return card({
              tag: p.gone ? 'div' : 'button',
              cls: p.gone ? 'gone' : '',
              attrs: p.gone ? '' : ` data-w="${p.id}"`,
              title: esc(p.name) + (p.gone ? ' <em>· انحذف</em>' : ''),
              sub: 'قرأت ' + pgW(g) + (per !== 'd' && dd.length ? ' · كمّلته ' + ar(c) + ' من ' + ar(dd.length) : ''),
              bar: per === 'd' ? dayPct : r,
              side,
            });
          }).join('')
        : empty('ما في وِرد بهالفترة.')
    }</div>`,
  );
  $('sBody').innerHTML = h;
}
