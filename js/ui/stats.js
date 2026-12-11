// The «إنجازي» screen.

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cap]');
  if (b) {
    $(b.dataset.cid).textContent = b.dataset.cap;
  }
});
/* ---- إنجازي: today / this week / this month ---- */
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
  let h = `<div class="blk" style="margin-top:14px"><div class="tiles">
  <div class="tile"><b>${pgs(pages)}</b><span>${pgL(pages)} قرأتها</span></div><div class="tile"><b>${ar(full)}<small style="font-size:15px;color:var(--mute)"> من ${ar(dueN)}</small></b><span>وِرد كمّلته</span></div>
  ${per !== 'd' ? `<div class="tile"><b>${ar(active)}<small style="font-size:15px;color:var(--mute)"> من ${ar(N)}</small></b><span>يوم قرأت فيه</span></div>` : ''}<div class="tile"><b>${ar(readStreak())}</b><span>يوم ورا بعض</span></div>
  <div class="tile"><b>${ar(Math.round(D.reduce((a, d) => a + ((st.tm || {})[dk(d)] || 0), 0) / 60))}</b><span>دقيقة قراءة</span></div><div class="tile"><b>${ar(bestRead())}</b><span>أطول سلسلة أيام</span></div>
  ${(st.khN || []).length ? `<div class="tile"><b>${ar(st.khN.filter((x) => x.d.slice(0, 4) === today().slice(0, 4)).length)}</b><span>ختمة هالسنة</span></div>` : ''}</div></div>`;
  if (per === 'w') {
    const v = D.map(tot),
      mx = Math.max(1, ...v);
    h += `<div class="blk"><h3>صفحات كل يوم</h3><div class="bars">${D.map((d, i) => {
      const isT = i === 6,
        lab = v[i] && (isT || v[i] === mx);
      return `<button type="button" class="${isT ? 'td' : ''}" data-cap="${esc(d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + (v[i] ? 'قرأت ' + pgW(v[i]) : 'ما قرأت'))}" data-cid="sCap"><em>${lab ? pgs(v[i]) : ''}</em><i class="${v[i] ? '' : 'z'}" style="height:${(v[i] / mx) * 100}%"></i><small>${isT ? 'اليوم' : WS[d.getDay()]}</small></button>`;
    }).join('')}</div><div class="cap" id="sCap">اضغط على يوم لتشوف شو قرأت فيه</div></div>`;
  }
  if (per === 'm') {
    const mx = Math.max(1, ...D.map(tot));
    h += `<div class="blk"><h3>كل يوم بالشهر</h3>${month((d) => {
      const t = tot(d),
        dd = allP().filter((p) => dueS(p, d)),
        c = dd.filter((p) => got(p, d) >= units(p)).length;
      return [
        t ? Math.max(1, Math.ceil((t / mx) * 4)) : dd.length ? 0 : -1,
        (t ? 'قرأت ' + pgW(t) : 'ما قرأت') + (dd.length ? ' · كمّلت ' + ar(c) + ' من ' + ar(dd.length) : ''),
      ];
    }, 'sCap')}</div>`;
  }
  const P = allP().filter((p) => D.some((d) => dueS(p, d) || got(p, d)));
  h += `<div class="blk"><h3>${per === 'd' ? 'شو قرأت اليوم وشو لأ' : 'كل وِرد'}</h3><div class="wl">${
    P.length
      ? P.map((p) => {
          const dd = D.filter((d) => dueS(p, d)),
            c = dd.filter((d) => got(p, d) >= units(p)).length,
            g = D.reduce((a, d) => a + got(p, d), 0),
            r = dd.length ? Math.round((c / dd.length) * 100) : 0;
          const stt =
            per === 'd'
              ? c
                ? '<span class="st ok">✓ خلص</span>'
                : g
                  ? `<span class="st go2">${ar(Math.round((g / units(p)) * 100))}٪</span>`
                  : '<span class="st">لسا</span>'
              : `<span class="st${r >= 100 ? ' ok' : r ? ' go2' : ''}">${ar(c)}/${ar(dd.length)}</span>`;
          const tg = p.gone ? 'div' : 'button';
          return `<${tg} ${p.gone ? 'class="wc gone"' : `type="button" class="wc" data-w="${p.id}"`}><span class="x"><b>${esc(p.name)}${p.gone ? ' <em>· انحذف</em>' : ''}</b><small>قرأت ${pgW(g)}${per !== 'd' && dd.length ? ' · كمّلته ' + ar(c) + ' من ' + ar(dd.length) : ''}</small><span class="bar"><i style="width:${per === 'd' ? Math.round((g / units(p)) * 100) : r}%"></i></span></span>${stt}</${tg}>`;
        }).join('')
      : '<p style="color:var(--mute)">ما في وِرد بهالفترة.</p>'
  }</div></div>`;
  $('sBody').innerHTML = h;
}
