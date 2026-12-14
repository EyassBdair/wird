// The reader: opening a wird or the mushaf, page building, swiping, stop/finish, long-press.

/* reading time: every 15 seconds the reader is open and on screen */
setInterval(() => {
  if (R && !$('rd').hidden && !document.hidden) {
    const T = st.tm || (st.tm = {}),
      d = today();
    T[d] = (T[d] || 0) + 15;
    lsave();
  }
}, 15000);
/* reader */
let R = null;
async function openR(p, x) {
  aStop();
  const D0 = p.free ? [] : dayDone(p),
    U0 = units(p);
  let a0 = x.a;
  while (a0 < U0 - 1 && D0.includes(a0)) a0++;
  const o = HZ(p) ? Math.floor(x.a / hzN(p)) * hzN(p) : 0,
    rb0 = HZ(p) ? o + hzN(p) - 1 : U0 - 1;
  if (a0 > rb0 || a0 < o) a0 = o;
  R = { p, x, r: { a: o, b: rb0 }, off: o, at: p.free ? Math.max(0, (x.pg || p.pa) - p.pa) : (a0 - o) >> 1, got: 0 };
  /* the first page you were on: only pages from there on count as read when you move past them
     (opening a later session, or from a notification, does not tick the pages before it) */
  R.lo = R.at;
  const f = rng(p)[0],
    qa = f + ((R.r.a - o) >> 1),
    qb = f + ((R.r.b - o) >> 1);
  $('rt').textContent = ttl(p) + ' · ص ' + (qa === qb ? ar(qa) : ar(qa) + '–' + ar(qb));
  $('rd').classList.add('bare');
  $('rd').classList.remove('tst');
  $('tst').setAttribute('aria-pressed', false);
  paintAud();
  applyTheme();
  if ((st.hint || 0) < 3) {
    st.hint = (st.hint || 0) + 1;
    lsave();
    hint('اضغط على الصفحة لتطلع الأزرار');
  } else if ((st.hint2 || 0) < 3) {
    st.hint2 = (st.hint2 || 0) + 1;
    lsave();
    hint('اضغط مطوّل على أي آية للتفسير أو الاستماع');
  }
  $('rb').innerHTML = '<div class="page">' + empty('جارٍ التحميل…') + '</div>';
  $('rd').hidden = false;
  let M;
  const slow = setTimeout(() => {
    if (R && R.x === x && !M) $('rb').innerHTML = '<div class="page">' + empty('النت بطيء، لسا عم نحمّل الصفحات…') + '</div>';
  }, 4000);
  try {
    M = await loadQ();
  } catch (e) {
    $('rb').innerHTML = '<div class="page"><p>ما قدرنا نحمّل الصفحات، النت ضعيف. سكّر وجرّب كمان مرة.</p><p>بعد أول مرة بتشتغل بدون نت.</p></div>';
    return;
  } finally {
    clearTimeout(slow);
  }
  if (!R || R.x !== x) return;
  R.Q = (pg) => (M.get(pg) || []).filter((a) => DR(p) || p.free || a[0] === p.s);
  try {
    await Promise.race([document.fonts.load('28px ' + qfOf()[2], 'ٱلۡحَمۡدُ'), new Promise((r) => setTimeout(r, 1500))]);
  } catch (e) {}
  if (!R || R.x !== x) return;
  const P = st.pos,
    k = P && P.id === p.id && P.i === x.i && P.d === today() ? P.a : 0;
  build(0);
  setTimeout(paintDone, 60);
  if (R.at > 0) {
    go(R.at);
    if (!p.free) hint('كمّلنا من وين وصلت · اسحب لليمين للصفحات اللي قبل');
  }
  if (x.k) {
    const k = x.k;
    setTimeout(() => {
      $('rb')
        .querySelectorAll('.ay[data-k="' + k + '"]')
        .forEach((e) => {
          e.classList.add('hold');
          setTimeout(() => e.classList.remove('hold'), 1800);
        });
    }, 350);
  }
}
const rtl = () => (getComputedStyle($('rb')).direction === 'rtl' ? -1 : 1);
const scr = () => {
  const rb = $('rb');
  return Math.round(Math.abs(rb.scrollLeft) / (rb.clientWidth || 1));
};
function go(j, smooth) {
  const rb = $('rb');
  rb.scrollTo({ left: rtl() * j * rb.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
}
const scrOf = (k) => {
  const e = $('rb').querySelector('.ay[data-k="' + k + '"]');
  return e ? [...$('rb').children].indexOf(e.closest('.page')) : -1;
};
/* the ayah this screen starts (an ayah carried over from the screen before does not count, unless it fills the whole screen) */
const firstA = () => {
  const pg = $('rb').children[scr()];
  if (!pg) return 0;
  const A = [...pg.querySelectorAll('.ay')],
    e = A.find((y) => $('rb').querySelector('.ay[data-k="' + y.dataset.k + '"]') === y) || A[0];
  return e ? e.dataset.k : 0;
};
const BS = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
/* lay the session out screen by screen: ayahs go on until the screen is full; one ayah longer than a whole screen is split between words */
/* the same page always fills its screen: the biggest text that fits, then the lines spread to the bottom.
   Remembered per page, screen size, font and text (wird-fit), so a page you opened before is set at once */
const FIT = (() => {
  try {
    return JSON.parse(localStorage.getItem('wird-fit') || '{}');
  } catch (e) {
    return {};
  }
})();
let fitT = null;
const fitKeep = () => {
  clearTimeout(fitT);
  fitT = setTimeout(() => {
    try {
      localStorage.setItem('wird-fit', JSON.stringify(FIT));
    } catch (e) {}
  }, 1000);
};
function fitPage(el) {
  const body = el.querySelector('.pb'),
    box = el.querySelector('.pin'),
    H = body.clientHeight - 1;
  if (el.dataset.fit || H <= 0) return;
  el.dataset.fit = 1;
  const set = (fz, lh) => {
    box.style.fontSize = fz + 'px';
    box.style.setProperty('--lh', lh);
  };
  const A = box.querySelectorAll('.ay'),
    key = [
      el.dataset.pg,
      body.clientWidth + 'x' + H,
      qfOf()[0],
      st.rasm || '',
      A.length ? A[0].dataset.k + '-' + A[A.length - 1].dataset.k : '',
      box.querySelectorAll('.stt').length,
    ].join('|');
  if (FIT[key]) return set(...FIT[key]);
  let lo = 12,
    hi = Math.min(44, Math.round(body.clientWidth / 9));
  set(hi, 2);
  if (box.scrollHeight > H) {
    while (hi - lo > 0.5) {
      const m = (lo + hi) / 2;
      set(m, 2);
      box.scrollHeight > H ? (hi = m) : (lo = m);
    }
    set(lo, 2);
  } else lo = hi;
  let a = 2,
    b = 3.2;
  set(lo, b);
  if (box.scrollHeight > H) {
    while (b - a > 0.02) {
      const m = (a + b) / 2;
      set(lo, m);
      box.scrollHeight > H ? (b = m) : (a = m);
    }
    set(lo, a);
  }
  FIT[key] = [lo, a];
}
function build(keepK) {
  const { p, Q } = R,
    x = R.r,
    o = R.off || 0,
    [f, last] = rng(p),
    pa = f + ((x.a - o) >> 1),
    pb = f + ((x.b - o) >> 1),
    rb = $('rb');
  rb.innerHTML = '';
  const list = [];
  const span = (n, a, u, html) => {
    const e = document.createElement('span');
    e.className = 'ay';
    e.dataset.s = n;
    e.dataset.a = a;
    e.dataset.k = n + ':' + a;
    e.dataset.u = u;
    if (BM().some((b) => b.k === e.dataset.k)) e.classList.add('bm');
    e.innerHTML = html;
    return e;
  };
  const mark = (a) => `&nbsp;<span class="an">${ar(a)}</span>`;
  for (let pg = pa; pg <= pb; pg++) {
    const el = document.createElement('div');
    el.className = 'page';
    el.dataset.pg = pg;
    el.innerHTML = `<div class="ph"><span class="phs">&nbsp;</span><span>الجزء <b>${ar(juz(pg))}</b> · صفحة <b>${ar(pg)}</b></span></div><div class="pb"><div class="pin"></div></div><div class="pf"><span>&nbsp;</span><button type="button" class="nx">&nbsp;</button></div><div class="pn"><span>&nbsp;</span><span class="pp"></span></div>`;
    rb.appendChild(el);
    list.push(pg);
    const box = el.querySelector('.pin');
    let q = null;
    const all = Q(pg),
      cut = Math.ceil(all.length / 2),
      u0 = (pg - f) * 2 + o;
    all.forEach(([n, a, t], i) => {
      (R.T || (R.T = {}))[n + ':' + a] = t;
      if (a === 1) {
        box.insertAdjacentHTML(
          'beforeend',
          `<div class="stt"><div class="sn">سورة ${sur(n)[1]}</div>${n !== 1 && n !== 9 ? '<p class="bs">' + (st.rasm === 'i' ? 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' : BS) + '</p>' : ''}</div>`,
        );
        q = null;
      }
      if (!q) {
        q = document.createElement('p');
        q.className = 'qt';
        box.appendChild(q);
      }
      const sp = t.lastIndexOf(' ');
      q.append(
        span(
          n,
          a,
          u0 + (i < cut ? 0 : 1),
          esc(t.slice(0, sp + 1)) + '<span class="nw">' + esc(t.slice(sp + 1)) + mark(a) + '</span>',
        ),
        ' ',
      );
    });
  }
  const pages = [...rb.children];
  /* fitting takes many layouts per page: the page you open (and its neighbours) now, the rest a page at a time after */
  const j0 = Math.max(0, Math.min(pages.length - 1, keepK ? scrOf(keepK) : R.at || 0)),
    order = pages.map((el, j) => j).sort((i, j) => Math.abs(i - j0) - Math.abs(j - j0)),
    bt = (R.bt = (R.bt || 0) + 1);
  order.slice(0, 3).forEach((j) => fitPage(pages[j]));
  const rest = order.slice(3),
    more = () => {
      if (!R || R.bt !== bt || !rest.length) return fitKeep();
      const t = Date.now();
      do fitPage(pages[rest.shift()]);
      while (rest.length && Date.now() - t < 8);
      setTimeout(more, 0);
    };
  setTimeout(more, 0);
  const N = list.length,
    sv = DR(p) ? null : sur(p.s);
  let lastS = sv ? sv[0] : (Q(pa)[0] || [1])[0];
  pages.forEach((el, j) => {
    const pg = list[j],
      fa = el.querySelector('.ay');
    if (fa) lastS = +fa.dataset.s;
    el.querySelector('.phs').textContent = 'سورة ' + sur(lastS)[1];
    const fsu = p.free
        ? sur(((A) => (A.length ? +A[A.length - 1].dataset.s : 0))(el.querySelectorAll('.ay')) || lastS)
        : null,
      left = (fsu ? fsu[4] : sv ? sv[4] : last) - pg,
      where = fsu ? 'لآخر سورة ' + fsu[1] : sv ? 'لآخر سورة ' + sv[1] : 'بوِرد اليوم';
    el.querySelector('.pf span').innerHTML =
      left > 0
        ? `باقي <b>${left === 1 ? 'صفحة وحدة' : left === 2 ? 'صفحتين' : ar(left) + (left < 11 ? ' صفحات' : ' صفحة')}</b> ${where}`
        : `<b>آخر صفحة</b> ${fsu ? 'بسورة ' + fsu[1] : sv ? 'بسورة ' + sv[1] : 'بوِرد اليوم'}`;
    const nx = el.querySelector('.nx');
    if (p.free) {
      nx.textContent = pg >= 604 ? 'إغلاق' : 'التالية ←';
      nx.dataset.nx = pg >= 604 ? 'close' : j < N - 1 ? 1 : 'more';
    } else {
      nx.textContent = j < N - 1 ? 'قرأتها، التالية ←' : endTxt();
      nx.dataset.nx = j < N - 1 ? 1 : 'end';
    }
    el.querySelector('.pn').innerHTML = p.free
      ? `<span>ص ${ar(pg)}</span><span class="pp"><i style="width:${(pg / 604) * 100}%"></i></span><span>من ٦٠٤</span>`
      : `<span>ص ${ar(pg)}</span><span class="pp"><i style="width:${((j + 1) / N) * 100}%"></i></span><span>${ar(j + 1)}/${ar(N)}</span>`;
  });
  rb.scrollLeft = 0;
  const j = keepK ? scrOf(keepK) : 0;
  if (j > 0) go(j);
}
function hint(t) {
  const h = $('rhint');
  h.textContent = t;
  h.hidden = false;
  h.style.opacity = 1;
  clearTimeout(h._t);
  h._t = setTimeout(() => {
    h.style.opacity = 0;
    setTimeout(() => (h.hidden = true), 700);
  }, 2600);
}
function passed() {
  if (!R || !R.Q || R.p.free) return;
  const rb = $('rb'),
    j = scr(),
    f = rng(R.p)[0],
    U = units(R.p),
    d = dayDone(R.p);
  let n = 0;
  R.lo = Math.min(R.lo, j);
  [...rb.children].slice(R.lo, j).forEach((el) => {
    const u0 = (+el.dataset.pg - f) * 2 + (R.off || 0);
    for (const u of [u0, u0 + 1])
      if (u < U && !d.includes(u)) {
        d.push(u);
        n++;
      }
  });
  if (n) {
    R.got += n;
    lsave();
  }
}
let posT = null;
$('rb').addEventListener(
  'scroll',
  () => {
    clearTimeout(posT);
    posT = setTimeout(() => {
      if (!R || !R.Q) return;
      paintDone();
      if (R.p.free) {
        frShift();
        saveFr();
      }
      passed();
      st.pos = { id: R.p.id, i: R.x.i, d: today(), a: firstA() };
      lsave();
    }, 250);
  },
  { passive: true },
);
let rsT = null;
addEventListener('resize', () => {
  clearTimeout(rsT);
  rsT = setTimeout(() => {
    if (R && R.Q && !$('rd').hidden) {
      const a = firstA();
      build(a);
    }
  }, 200);
});
$('rc').onclick = () => {
  aStop();
  closeAy();
  if (R && R.p.free) {
    saveFr();
    $('rd').hidden = true;
    R = null;
    if (view === 'm') renderMus();
    return;
  }
  if (R && R.Q) {
    passed();
    const p = R.p;
    if (R.got) {
      if (pDone(p)) {
        $('rd').hidden = true;
        R = null;
        save();
        render();
        st.tl = false;
        yay(p);
        ntClear();
        return;
      }
      (st.re || (st.re = {}))[p.id] = { d: today(), t: nowMin() };
      save();
      render();
      ntClear();
      const n = sessions(p).find((y) => !sDone(y, dayDone(p)));
      $('rd').hidden = true;
      R = null;
      if (n)
        toast('انحفظ وين وصلت. الباقي (' + pgW(units(p) - dayDone(p).length) + ') رتّبناه على جلسات، أولها ' + fmt(n.t));
      return;
    }
  }
  $('rd').hidden = true;
  R = null;
};
/* the last page finishes the wird; in memorising it finishes this repetition, unless it is the last one */
const endTxt = () => {
  const p = R && R.p;
  if (p && HZ(p)) {
    const i = Math.floor(R.off / hzN(p)),
      n = Math.floor(units(p) / hzN(p));
    if (i < n - 1) return 'خلّصت المرة ' + ar(i + 1) + ' ✓';
  }
  return 'خلّصت الوِرد ✓';
};
const atEnd = () => !!R && scr() >= $('rb').children.length - 1;
function paintDone() {
  if (!R) return;
  if (R.p.free) frPaint();
  const b = $('rdone');
  b.hidden = !!R.p.free;
  b.textContent = atEnd() ? endTxt() : 'وقّفت هون · كمّل بعدين';
  b.classList.toggle('stop', !atEnd());
}
$('rdone').onclick = () => {
  if (!R) return;
  if (!atEnd()) {
    $('rc').click();
    return;
  }
  aStop();
  const p = R.p,
    r = R.r;
  $('rd').hidden = true;
  R = null;
  (st.re || (st.re = {}))[p.id] = { d: today(), t: nowMin() };
  mark(p, r, true);
};
const fz = (d) => {
  const f = Math.min(44, Math.max(20, st.fs + d));
  if (f === st.fs) return;
  st.fs = f;
  lsave();
  if (R && R.Q) {
    const a = firstA();
    build(a);
  }
};
/* tap the page: bare -> show the bars; bars shown -> with listening on, a tap on an ayah plays it, anywhere else hides the bars again */
let LP = null,
  LPdone = false;
$('rb').addEventListener('pointerdown', (e) => {
  const a = e.target.closest('.ay');
  if (!a || e.target.closest('.nx')) return;
  LPdone = false;
  const x0 = e.clientX,
    y0 = e.clientY;
  clearTimeout(LP && LP.t);
  LP = {
    a,
    x0,
    y0,
    t: setTimeout(() => {
      LPdone = true;
      $('rb')
        .querySelectorAll('.ay[data-k="' + a.dataset.k + '"]')
        .forEach((y) => y.classList.add('hold'));
      if (navigator.vibrate) navigator.vibrate(10);
      setTimeout(() => openAy(a.dataset.k), 120);
    }, 460),
  };
});
$('rb').addEventListener('pointermove', (e) => {
  if (LP && Math.hypot(e.clientX - LP.x0, e.clientY - LP.y0) > 10) {
    clearTimeout(LP.t);
    LP = null;
  }
});
['pointerup', 'pointercancel'].forEach((t) =>
  $('rb').addEventListener(t, () => {
    if (LP) {
      clearTimeout(LP.t);
      LP = null;
    }
  }),
);
$('rb').addEventListener('contextmenu', (e) => e.preventDefault());
$('rb').onclick = (e) => {
  if (LPdone) {
    LPdone = false;
    return;
  }
  const nx = e.target.closest('.nx');
  if (nx) {
    e.stopPropagation();
    nx.blur();
    $('rd').scrollTop = 0;
    if (nx.dataset.nx === 'more') {
      frShift(true);
      go(scr() + 1, true);
    } else if (nx.dataset.nx === 'close') $('rc').click();
    else if (nx.dataset.nx === 'end') $('rdone').click();
    else {
      go(scr() + 1, true);
      setTimeout(passed, 450);
    }
    return;
  }
  const rd = $('rd');
  if (rd.classList.contains('tst')) {
    const a = e.target.closest('.ay');
    if (a && !a.classList.contains('rv')) {
      $('rb')
        .querySelectorAll('.ay[data-k="' + a.dataset.k + '"]')
        .forEach((y) => y.classList.add('rv'));
      return;
    }
  }
  if (rd.classList.contains('bare')) {
    rd.classList.remove('bare');
    return;
  }
  const a = st.audio && e.target.closest('.ay');
  if (!a) {
    rd.classList.add('bare');
    return;
  }
  AQ = queue();
  aPlay(AQ.findIndex((y) => y.dataset.k === a.dataset.k));
};
function paintAud() {
  $('rdone').hidden = !!(R && R.p.free);
  $('au').hidden = !st.audio;
  $('aud').setAttribute('aria-pressed', !!st.audio);
  if (!st.audio) aStop();
}
$('tst').onclick = () => {
  const on = $('rd').classList.toggle('tst');
  $('tst').setAttribute('aria-pressed', on);
  $('rb')
    .querySelectorAll('.ay.rv')
    .forEach((e) => e.classList.remove('rv'));
  if (on) {
    $('rd').classList.add('bare');
    hint('اختبر حفظك: اضغط على أي آية لتكشفها');
  }
};
$('aud').onclick = () => {
  st.audio = !st.audio;
  lsave();
  paintAud();
};
