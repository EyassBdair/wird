// Making or changing a wird.

/* editor */
let E = null;
function edRender() {
  const kind = KH(E) ? 'k' : HZ(E) ? 'h' : 's';
  seg(
    $('fK'),
    [
      ['s', 'سورة'],
      ['k', 'ختمة'],
      ['h', 'حفظ ومراجعة'],
    ],
    kind,
    (v) => {
      if (v === kind) return;
      delete E.k;
      delete E.days;
      delete E.pa;
      delete E.np;
      delete E.times;
      if (E.rep === 'k' || E.rep === 'h') E.rep = 'once';
      if (v === 'k') {
        E.k = 'k';
        E.rep = 'k';
        E.days = 30;
        E.date = today();
        if (E.amt < 4) E.amt = 4;
      }
      if (v === 'h') {
        const su = sur(E.s);
        Object.assign(E, {
          k: 'h',
          rep: 'h',
          pa: su ? su[3] : 1,
          np: 1,
          times: 3,
          days: 7,
          date: today(),
          int: E.int < 30 ? 60 : E.int,
        });
      }
      E._auto = true;
      edRender();
    },
  );
  $('fSb').hidden = $('fRb').hidden = kind !== 's';
  $('fDb').hidden = kind !== 'k';
  $('fHb').hidden = kind !== 'h';
  $('fMb').hidden = kind === 'h';
  $('fIl').textContent = kind === 'h' ? 'وبين كل مرة والتانية' : 'جلسة كل';
  if (kind === 'h') {
    E.amt = hzN(E);
    stp($('fHa'), +E.pa || 1, { min: 1, max: 604, step: 1, show: ar, unit: () => '' }, (v) => {
      E.pa = v;
      E._auto = true;
      edRender();
    });
    const su = SUR.find((x) => x[3] <= E.pa && x[4] >= E.pa);
    $('fHs').textContent = su ? 'سورة ' + su[1] + ' · الجزء ' + ar(juz(E.pa)) : '';
    stp(
      $('fHn'),
      +E.np || 1,
      {
        min: 1,
        max: 20,
        step: 1,
        show: ar,
        unit: (v) => (v === 1 ? 'صفحة' : v === 2 ? 'صفحتين' : v < 11 ? 'صفحات' : 'صفحة'),
      },
      (v) => {
        E.np = v;
        E._auto = true;
        edRender();
      },
    );
    stp(
      $('fHt'),
      +E.times || 1,
      { min: 1, max: 10, step: 1, show: ar, unit: (v) => (v === 1 ? 'مرة' : v === 2 ? 'مرتين' : 'مرات') },
      (v) => {
        E.times = v;
        edRender();
      },
    );
    stp(
      $('fHd'),
      +E.days || 7,
      {
        min: 1,
        max: 90,
        step: 1,
        show: ar,
        unit: (v) => (v === 1 ? 'يوم' : v === 2 ? 'يومين' : v < 11 ? 'أيام' : 'يوم'),
      },
      (v) => {
        E.days = v;
        edRender();
      },
    );
  }
  stp(
    $('fD'),
    E.days || 30,
    {
      min: 1,
      max: 365,
      step: 1,
      show: ar,
      unit: (v) => (v === 1 ? 'يوم' : v === 2 ? 'يومين' : v < 11 ? 'أيام' : 'يوم'),
    },
    (v) => {
      E.days = v;
      E._auto = true;
      edRender();
    },
  );
  const ppd = Math.round((604 / (E.days || 30)) * 2) / 2;
  stp(
    $('fPd'),
    ppd,
    {
      min: 1,
      max: 604,
      step: 0.5,
      show: (v) => ar(v).replace('.', '٫'),
      unit: (v) => (v <= 10 && v % 1 === 0 && v > 2 ? 'صفحات' : 'صفحة'),
    },
    (v) => {
      E.days = Math.max(1, Math.min(365, Math.round(604 / v)));
      E._auto = true;
      edRender();
    },
  );
  $('fDc').innerHTML = [
    [7, 'أسبوع'],
    [30, 'شهر'],
    [60, 'شهرين'],
    [120, '٤ شهور'],
    [365, 'سنة'],
  ]
    .map(([d, t]) => `<button type="button" data-v="${d}" aria-pressed="${d === E.days}">${t}</button>`)
    .join('');
  $('fDc').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      E.days = +b.dataset.v;
      E._auto = true;
      edRender();
    }
  };
  seg(
    $('fR'),
    [
      ['once', 'مرة'],
      ['daily', 'يومي'],
      ['weekly', 'أسبوعي'],
    ],
    E.rep,
    (v) => {
      E.rep = v;
      if (v === 'weekly' && E.wd == null) E.wd = new Date().getDay();
      edRender();
    },
  );
  $('fWb').hidden = E.rep !== 'weekly';
  seg(
    $('fW'),
    WD.map((t, i) => [i, t.replace('ال', '')]),
    E.wd,
    (v) => {
      E.wd = +v;
      edRender();
    },
  );
  stp($('fI'), E.int, { min: 5, max: 720, step: 5, show: (v) => ar(v), unit: () => 'دقيقة' }, (v) => {
    E.int = v;
    edRender();
  });
  const tot = units(E);
  stp(
    $('fM'),
    Math.min(E.amt, tot) / 2,
    {
      min: 0.5,
      max: Math.max(0.5, tot / 2),
      step: 0.5,
      show: (v) => (v === 0.5 ? '½' : ar(v).replace('.', '٫')),
      unit: (v) =>
        v === 0.5 ? 'صفحة' : v === 1 ? 'صفحة' : v === 2 ? 'صفحتين' : v % 1 === 0 && v < 11 ? 'صفحات' : 'صفحة',
    },
    (v) => {
      E.amt = Math.round(v * 2);
      edRender();
    },
  );
  $('fA').value = E.start;
  $('fS').value = E.s;
  /* the wird's own schedule, not today's (today's may be re-planned after a stop) */
  const S = plan0(E),
    [ra, rb] = rng(E);
  if (DR(E)) $('fWb').hidden = true;
  $('sN').textContent = ar(S.length);
  $('sE').textContent = fmt(S.at(-1).t);
  $('sP').textContent = ar(rb - ra + 1);
  $('sMid').hidden = !pastMidnight(E);
}
/* a new plan starts now (rounded down to 5 minutes), so its first session is due straight away */
const nowStart = () => hhmm(Math.floor(nowMin() / 5) * 5);
function openEd(p, pre) {
  E = p
    ? Object.assign({}, p)
    : Object.assign(
        { id: 'p' + Date.now(), s: 2, rep: 'once', date: today(), start: nowStart(), int: 15, amt: 2 },
        pre || {},
      );
  delete E.note;
  E._auto = p ? p.name === autoName(p) : !pre;
  $('edT').textContent = p ? 'تعديل الوِرد' : 'وِرد جديد';
  $('ed').hidden = false;
  edRender();
}
$('fS').onchange = (e) => {
  E.s = +e.target.value;
  E._auto = true;
  edRender();
};
$('fA').onchange = (e) => {
  if (e.target.value) {
    E.start = e.target.value;
    edRender();
  }
};
$('edOk').onclick = () => {
  const p = Object.assign({}, E);
  if (E._auto || !p.name) p.name = autoName(p);
  delete p._auto;
  if (p.rep === 'once') p.date = today();
  if (p.rep !== 'weekly') delete p.wd;
  const k = st.plans.findIndex((x) => x.id === p.id);
  if (k >= 0) st.plans[k] = p;
  else st.plans.push(p);
  st.active = p.id;
  save();
  $('ed').hidden = true;
  if (view !== 'w') back = view === 's' ? 't' : view;
  W = p.id;
  view = 'w';
  render();
  scrollTo(0, 0);
  if (PUSH && !ntOn() && !st.ntAsked) {
    st.ntAsked = 1;
    lsave();
    openCal();
  }
};
