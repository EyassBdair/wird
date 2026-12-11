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
  const have = new Map();
  for (const [k, v] of Object.entries(st.prog[p.id] || {})) {
    if (!v.length) continue;
    const [a] = rng(p, new Date(k + 'T00:00:00'));
    for (const u of v) {
      const pg = a + (u >> 1);
      have.set(pg, (have.get(pg) || 0) + 1);
    }
  }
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
    `<div class="blk"><h3>خريطة الختمة</h3><p class="hint" style="margin:-4px 0 10px">قرأت ${ar(tot)} من ٦٠٤ صفحة · كل مربع جزء</p><div class="kmap">${cells}</div></div>`,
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
  $('wStats').innerHTML = `<div class="blk"><h3>سجلّه</h3><div class="tiles">
  <div class="tile"><b>${pgs(pages)}</b><span>${pgL(pages)} قرأتها فيه</span></div><div class="tile"><b>${ar(full)}</b><span>${p.rep === 'weekly' ? 'مرة' : 'يوم'} كمّلته</span></div>
  <div class="tile"><b>${ar(streak(p))}</b><span>السلسلة هلأ</span></div><div class="tile"><b>${ar(best(p))}</b><span>أطول سلسلة</span></div></div></div>
  <div class="blk"><h3>${p.rep === 'weekly' ? 'آخر ٧ مرات' : 'آخر ٧ أيام'}</h3>${week(p)}</div>
  <div class="blk"><h3>هالشهر</h3>${month((d) => {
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
  }, 'wCap')}</div>`;
  $('wSet').innerHTML =
    `<div class="blk"><h3>إعداداته</h3><div class="set">${PUSH ? `<button type="button" data-nt="${p.id}"><span>${p.noti === false ? '🔕 التنبيه مسكّر لهالوِرد' : '🔔 التنبيه شغّال لهالوِرد'}</span><span>${p.noti === false ? 'شغّل' : 'سكّر'}</span></button>` : ''}<button type="button" data-ed="${p.id}"><span>✏️ تعديل الوِرد</span><span>‹</span></button><button type="button" class="del" data-del="${p.id}"><span>🗑 حذف الوِرد</span><span></span></button></div></div>`;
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
