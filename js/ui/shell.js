// The app shell: which screen is showing, the offline banner, the main render, bottom tabs, shared clicks.

let view = 't',
  W = null,
  back = 't',
  per = 'w';
/* offline */
const paintOff = () => {
  $('offB').hidden = navigator.onLine;
};
addEventListener('online', paintOff);
addEventListener('offline', paintOff);
paintOff();
function render() {
  grSync();
  {
    const d = new Date(),
      g = d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    let h = '';
    try {
      h = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(d);
    } catch (e) {}
    const t = g + (h ? '|' + h : '');
    if ($('date').dataset.t !== t) {
      $('date').dataset.t = t;
      $('date').innerHTML = '<b>' + esc(g) + '</b>' + (h ? '<span>' + esc(h) + '</span>' : '');
    }
  }
  const act = st.plans.filter(isToday),
    p = plan();
  if (view === 'w' && !cur()) view = back || 't';
  for (const [v, id] of [
    ['t', 'vToday'],
    ['p', 'vPlans'],
    ['s', 'vStats'],
    ['w', 'vWird'],
    ['g', 'vSet'],
    ['m', 'vMus'],
  ])
    $(id).hidden = view !== v;
  const tab = view === 'w' || view === 'g' ? back : view;
  if (view === 'g') renderSet();
  $('tT').setAttribute('aria-pressed', tab === 't');
  $('tP').setAttribute('aria-pressed', tab === 'p');
  $('tS').setAttribute('aria-pressed', tab === 's');
  $('tM').setAttribute('aria-pressed', tab === 'm');
  if (view === 'm') renderMus();
  $('dHero').hidden = !st.plans.length;
  $('emptyBox').hidden = !!st.plans.length;
  if (SUR.length) {
    renderDash(act);
    renderCards();
    if (view === 'w') {
      renderWird(cur());
      if (KH(cur())) kMap(cur());
    }
    if (view === 's') renderStats();
  }
  renderPlans();
  paintNt();
}
/* events */
document.addEventListener('click', (e) => {
  const t = e.target.closest(
    '[data-new],[data-sg],[data-w],[data-rd],[data-dn],[data-ed],[data-del],[data-cal],[data-nt],[data-i],[data-o]',
  );
  if (!t) return;
  const p = cur();
  const pk = (k) => {
    const [a, b] = k.split(':'),
      g = st.plans.find((x) => x.id === a);
    return g && [g, sessions(g)[+b]];
  };
  if (t.hasAttribute('data-new')) {
    if (SUR.length) openEd();
  } else if (t.dataset.w) openW(t.dataset.w);
  else if (t.dataset.rd) {
    const r = pk(t.dataset.rd);
    if (r) openR(...r);
  } else if (t.dataset.dn) {
    const r = pk(t.dataset.dn);
    if (r) mark(r[0], r[1], true);
  } else if (t.dataset.ed) openEd(st.plans.find((x) => x.id === t.dataset.ed));
  else if (t.dataset.cal) openCal();
  else if (t.dataset.nt) {
    const g = st.plans.find((x) => x.id === t.dataset.nt);
    if (g) {
      g.noti = g.noti === false;
      if (g.noti) delete g.noti;
      else g.noti = false;
      save();
      render();
      if (g.noti !== false && !ntOn()) openCal();
    }
  } else if (t.dataset.sg) openEd(null, SG[+t.dataset.sg]);
  else if (t.dataset.del) {
    if (t.dataset.sure) {
      const g = st.plans.find((x) => x.id === t.dataset.del);
      st.plans = st.plans.filter((x) => x.id !== t.dataset.del);
      if (g && Object.values(st.prog[g.id] || {}).some((v) => v.length)) {
        g.gone = today();
        (st.gone || (st.gone = [])).push(g);
      } else delete st.prog[t.dataset.del];
      if (st.re) delete st.re[t.dataset.del];
      if (view === 'w') view = back || 'p';
      save();
      render();
    } else {
      t.dataset.sure = 1;
      t.textContent = 'تأكيد الحذف';
    }
  } else if (t.dataset.i && p) {
    const x = sessions(p)[+t.dataset.i];
    mark(p, x, !sDone(x, dayDone(p)));
  } else if (t.dataset.o && p) openR(p, sessions(p)[+t.dataset.o]);
});
$('tT').onclick = () => {
  view = 't';
  render();
  scrollTo(0, 0);
};
$('tP').onclick = () => {
  view = 'p';
  render();
  scrollTo(0, 0);
};
$('tS').onclick = () => {
  view = 's';
  render();
  scrollTo(0, 0);
};
$('tM').onclick = () => {
  view = 'm';
  render();
  scrollTo(0, 0);
};
$('ed').onclick = (e) => {
  if (e.target === $('ed')) $('ed').hidden = true;
};
$('cal').onclick = (e) => {
  if (e.target === $('cal')) $('cal').hidden = true;
};
