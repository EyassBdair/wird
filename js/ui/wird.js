// One wird's screen: details, khatma map, session timeline.

const cur = () => st.plans.find((x) => x.id === W);
function openW(id) {
  if (view !== 'w') back = view;
  W = id;
  st.tl = false;
  view = 'w';
  render();
  scrollTo(0, 0);
}
$('wBack').onclick = () => {
  view = back || 't';
  render();
  scrollTo(0, 0);
};
/* ---- one wird's own page: today, its sessions, its week and month, its settings ---- */
/* the 30 juz of a khatma, each filled by how much of it is read */
function kMap(p) {
  const have = khRead(p);
  let tot = 0;
  const cells = JUZ.map((a, i) => {
    const b = (JUZ[i + 1] || 605) - 1;
    let r = 0;
    for (let pg = a; pg <= b; pg++) if ((have.get(pg) || 0) >= 2) r++;
    tot += r;
    const pc = Math.round((r / (b - a + 1)) * 100);
    return `<div class="km${pc >= 100 ? ' on' : ''}" style="--p:${pc}%" aria-label="الجزء ${ar(i + 1)}: ${ar(pc)}٪"><b>${ar(i + 1)}</b></div>`;
  }).join('');
  $('wStats').insertAdjacentHTML(
    'afterbegin',
    block(
      'خريطة الختمة',
      `<p class="hint lead">قرأت ${ar(tot)} من ٦٠٤ صفحة · كل مربع جزء</p><div class="kmap">${cells}</div>`,
    ),
  );
}
function renderWird(p) {
  $('wName').textContent = p.name;
  $('wBadge').textContent = rpt(p);
  $('wSub').textContent = short(p) + ' · ' + sumTxt(p);
  const sk = streak(p) > 1 ? '🔥 ' + cnt(streak(p), p.rep === 'weekly' ? WK : DY) + ' ورا بعض' : '';
  let o;
  if (!isToday(p))
    o = {
      name: 'اليوم',
      streak: sk,
      pc: 0,
      nl: 'مش اليوم',
      np:
        p.rep === 'weekly'
          ? 'يوم ' + WD[+p.wd]
          : DR(p)
            ? dayN(p) < 0
              ? 'لسا ما بلّشت'
              : KH(p)
                ? 'خلصت الختمة'
                : 'خلصت أيام الحفظ'
            : 'انتهت',
      ns: p.rep === 'weekly' ? 'بيرجع ' + WD[+p.wd] + ' الجاي' : DR(p) ? short(p) : 'كانت ' + p.date,
      nc: '',
    };
  else {
    const i = nextInfo(p);
    o = i
      ? { name: 'اليوم', streak: sk, pc: pct(p), nl: i.nl, np: i.l1, ns: i.ns, nc: i.nc, k: i.k }
      : {
          name: 'اليوم',
          streak: sk,
          pc: 100,
          nl: 'ما شاء الله',
          np: 'أتممته اليوم',
          ns: short(p) + ' · تقبّل الله منك',
          nc: '',
        };
  }
  $('wHero').innerHTML = hero(o);
  $('tlBox').hidden = !isToday(p);
  if (isToday(p)) renderTl(p);
  let pages = 0,
    full = 0;
  for (const [k, v] of Object.entries(st.prog[p.id] || {})) {
    pages += v.length;
    if (v.length >= units(p)) full++;
  }
  const tiles = [
    tile(pgs(pages), pgL(pages) + ' قرأتها فيه'),
    tile(ar(full), (p.rep === 'weekly' ? 'مرة' : 'يوم') + ' كمّلته'),
    tile(ar(streak(p)), 'السلسلة هلأ'),
    tile(ar(best(p)), 'أطول سلسلة'),
  ];
  const monthMap = month((d) => {
    if (!due(p, d)) {
      const g = got(p, d);
      return [g ? 1 : -1, g ? 'قرأت ' + pgW(g) : 'مش يومه'];
    }
    const g = got(p, d),
      u = units(p);
    return [
      g >= u ? 4 : g ? Math.max(1, Math.ceil((g / u) * 3)) : 0,
      g >= u ? 'كمّلته ✓' : g ? 'قرأت ' + pgs(g) + ' من ' + pgW(u) : 'ما قرأت',
    ];
  }, 'wCap');
  $('wStats').innerHTML =
    block('سجلّه', `<div class="tiles">${tiles.join('')}</div>`) +
    block(p.rep === 'weekly' ? 'آخر ٧ مرات' : 'آخر ٧ أيام', week(p)) +
    block('هالشهر', monthMap);
  wSetRender(p);
}
/* how often this wird reminds: every session, every second one, only when late, or never */
const NF_HINT = {
  1: 'تنبيه مع كل جلسة.',
  2: 'تنبيه وحدة لكل جلستين، فيه صفحاتهم مع بعض.',
  late: 'بس إذا مرّ نص ساعة على جلسة وما قرأتها.',
  0: 'ما في تنبيهات لهالوِرد.',
};
const nfOf = (p) => (p.noti === false ? 0 : p.nf || 1);
function wSetRender(p) {
  $('wSet').innerHTML = block(
    'إعداداته',
    `${PUSH ? `<div class="lb">🔔 التنبيه لهالوِرد</div><div class="seg nf" id="wNf"></div><p class="hint">${NF_HINT[nfOf(p)]}</p>` : ''}${KH(p) ? `<div class="lb${PUSH ? ' mt14' : ''}">📖 لما أتأخر بالختمة</div><div class="seg nf" id="wKl"></div><p class="hint">${p.kl === 'days' ? 'بتضل صفحات كل يوم نفسها، وبينزاد يوم أو أكتر بآخر الختمة.' : 'بتختم بنفس اليوم، والفايت بيتوزّع عالأيام الضايلة.'}</p>` : ''}<div class="set${PUSH || KH(p) ? ' mt14' : ''}"><button type="button" data-ed="${p.id}"><span>✏️ تعديل الوِرد</span><span>‹</span></button><button type="button" class="del" data-del="${p.id}"><span>🗑 حذف الوِرد</span><span></span></button></div>`,
  );
  if (PUSH)
    seg(
      $('wNf'),
      [
        [1, 'كل جلسة'],
        [2, 'كل جلستين'],
        ['late', 'إذا تأخرت'],
        [0, 'مسكّر'],
      ],
      nfOf(p),
      (v) => {
        if (v === '0') p.noti = false;
        else {
          delete p.noti;
          if (v === '1') delete p.nf;
          else p.nf = v === '2' ? 2 : 'late';
        }
        save();
        render();
        if (p.noti !== false && !ntOn()) openCal();
      },
    );
  if (KH(p))
    seg(
      $('wKl'),
      [
        ['pages', 'زيد صفحات'],
        ['days', 'زيد أيام'],
      ],
      p.kl === 'days' ? 'days' : 'pages',
      (v) => {
        if (v === 'days') p.kl = 'days';
        else delete p.kl;
        save();
        render();
      },
    );
}
function renderTl(p) {
  const S = sessions(p),
    d = dayDone(p),
    nm = nowMin(),
    next = nextOf(p);
  $('tlH').textContent = 'جلسات اليوم';
  /* sessions already read fold into one line; when the whole wird is read, the schedule folds away */
  const D = S.filter((x) => sDone(x, d)),
    L = st.tl ? S : S.filter((x) => !sDone(x, d)).slice(0, 4);
  $('tlToggle').textContent = st.tl ? 'إخفاء' : 'عرض الكل (' + ar(S.length) + ')';
  $('tl').innerHTML =
    (!st.tl && D.length
      ? `<button type="button" class="it sum" id="tlDone"><span class="ck">✓</span>قرأت ${cnt(D.length, JS)} من ${ar(S.length)}</button>`
      : '') +
    L.map((x) => {
      const [l1, l2] = label(p, x),
        dn = sDone(x, d);
      return `<div class="it${dn ? ' d' : ''}${next && x.i === next.i ? ' cur' : ''}${!dn && x.t <= nm ? ' late' : ''}"><span class="t">${fmt(x.t)}</span><span class="p" data-o="${x.i}">${l1}<small>${l2 || '&nbsp;'}</small></span><button type="button" class="ck" data-i="${x.i}" aria-label="تمّت">${dn ? '✓' : ''}</button></div>`;
    }).join('');
}
$('tlToggle').onclick = () => {
  st.tl = !st.tl;
  lsave();
  render();
};
document.addEventListener('click', (e) => {
  if (e.target.closest('#tlDone')) {
    st.tl = true;
    lsave();
    render();
  }
});
