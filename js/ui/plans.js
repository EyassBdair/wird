// The «وِرداتي» list.

function renderPlans() {
  renderGr();
  $('plans').innerHTML = st.plans.length
    ? st.plans
        .map((p) => {
          const s = DR(p) || sur(p.s);
          return `<div class="pc" data-w="${p.id}" role="button" tabindex="0"><div class="h"><div><h3>${esc(p.name)}</h3><p>${short(p)} · ${s ? sumTxt(p) : ''}${PUSH && p.noti === false ? ' · 🔕' : ''}</p></div><span class="badge">${rpt(p)}</span></div>${s && p.rep !== 'once' ? week(p) : ''}</div>`;
        })
        .join('')
    : '<p style="color:var(--mute)">ما في وِردات لسا.</p>';
  const sg = SUR.length
    ? SG.map((g, i) => {
        const s = sur(g.s);
        return `<button type="button" data-sg="${i}"><b>${g.name}</b><small>${g.note}${g.k === 'k' ? ' · ٢٠ ص باليوم' : g.k === 'h' ? '' : ' · ' + ar(s[4] - s[3] + 1) + ' ص'}</small></button>`;
      }).join('')
    : '';
  $('sgT').innerHTML = $('sgP').innerHTML = sg;
}
