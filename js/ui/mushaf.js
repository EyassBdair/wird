// The «المصحف» screen: free reading, search results, bookmarks list.

const FW = 10,
  frWin = (pg) => {
    const b = Math.min(604, Math.max(1, pg - FW) + 2 * FW);
    return [Math.max(1, b - 2 * FW), b];
  };
function openFree(fk, fn, pg, k) {
  let p0 = pg;
  if (!p0) {
    if (fk === 'j') p0 = jzR(fn)[0];
    else {
      const su = sur(fn);
      if (!su) return;
      p0 = su[3];
    }
  }
  const [pa, pb] = frWin(p0);
  openR({ id: '_free', free: 1, fk, fn, pa, pb }, { i: 0, a: 0, b: (pb - pa + 1) * 2 - 1, pg: p0, k });
}
/* near either end of the pages laid out, lay out the ones around the current page instead */
function frShift(force) {
  if (!R || !R.p.free || !R.Q) return;
  const rb = $('rb'),
    j = scr(),
    N = rb.children.length,
    el = rb.children[j];
  if (!el) return;
  const pg = +el.dataset.pg;
  if (!force && !((j <= 1 && R.p.pa > 1) || (j >= N - 2 && R.p.pb < 604))) return;
  const [a, b] = frWin(pg);
  if (a === R.p.pa && b === R.p.pb) return;
  R.p.pa = a;
  R.p.pb = b;
  R.r = { a: 0, b: (b - a + 1) * 2 - 1 };
  R.x.b = R.r.b;
  R.at = pg - a; // text sizing starts from the page you are on
  build();
  go(pg - a);
}
function frPaint() {
  const el = $('rb').children[scr()];
  if (!el) return;
  const ls = ((A) => (A.length ? +A[A.length - 1].dataset.s : 0))(el.querySelectorAll('.ay'));
  $('rt').textContent =
    (ls ? 'سورة ' + sur(ls)[1] : el.querySelector('.phs').textContent) + ' · ص ' + ar(+el.dataset.pg);
}
function saveFr() {
  if (!R || !R.p.free) return;
  const el = $('rb').children[scr()];
  if (!el) return;
  st.fr = { k: R.p.fk, n: R.p.fn, pg: +el.dataset.pg };
  lsave();
}
let frK = 's';
function renderMus() {
  renderBm();
  const f = st.fr;
  $('frC').hidden = !f;
  if (f) {
    const su = SUR.find((x) => x[3] <= f.pg && x[4] >= f.pg);
    $('frC').innerHTML =
      `<span class="fs24">📖</span><span><b>كمّل القراءة</b><small>صفحة ${ar(f.pg)} · سورة ${su ? su[1] : ''} · الجزء ${ar(juz(f.pg))}</small></span><span>‹</span>`;
  }
  seg(
    $('frK'),
    [
      ['s', 'السور'],
      ['j', 'الأجزاء'],
    ],
    frK,
    (v) => {
      frK = v;
      renderMus();
      srchA($('frQ').value);
    },
  );
  $('frQ').hidden = frK !== 's';
  const q = ($('frQ').value || '').trim().replace(/[ًٌٍَُِّْٰ]/g, '').replace(/[أإآ]/g, 'ا');
  $('frL').innerHTML =
    frK === 's'
      ? SUR.filter((x) => !q || x[1].replace(/[أإآ]/g, 'ا').includes(q) || String(x[0]) === q)
          .map(
            (x) =>
              `<button type="button" class="fri" data-fs="${x[0]}"><span class="n">${ar(x[0])}</span><b>${x[1]}</b><small>ص ${ar(x[3])} · ${x[4] === x[3] ? 'صفحة وحدة' : cnt(x[4] - x[3] + 1, PG)}</small></button>`,
          )
          .join('') || (q.length >= 3 ? '' : '<p class="hint">ما في سورة بهالاسم</p>')
      : JUZ.map((pg, i) => {
          const su = SUR.find((x) => x[3] <= pg && x[4] >= pg);
          return `<button type="button" class="fri" data-fj="${i + 1}"><span class="n">${ar(i + 1)}</span><b>الجزء ${ar(i + 1)}</b><small>${su ? 'سورة ' + su[1] + ' · ' : ''}ص ${ar(pg)}</small></button>`;
        }).join('');
}
$('frQ').oninput = () => {
  renderMus();
  srchA($('frQ').value);
};
function hl(t, n) {
  let z = '';
  const m = [];
  for (let i = 0; i < t.length; i++)
    for (const ch of nrm(t[i])) {
      z += ch;
      m.push(i);
    }
  const k = z.indexOf(n);
  if (k < 0) return esc(t.slice(0, 110));
  const a = m[k];
  let b = m[k + n.length - 1] + 1;
  while (b < t.length && /[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(t[b])) b++;
  const s0 = Math.max(0, a - 45),
    e0 = Math.min(t.length, b + 60);
  return (
    (s0 ? '…' : '') +
    esc(t.slice(s0, a)) +
    '<mark>' +
    esc(t.slice(a, b)) +
    '</mark>' +
    esc(t.slice(b, e0)) +
    (e0 < t.length ? '…' : '')
  );
}
function srchA(q) {
  clearTimeout(sqT);
  const box = $('frA'),
    n = nrm((q || '').trim());
  if (n.length < 3 || frK !== 's') {
    box.innerHTML = '';
    return;
  }
  box.innerHTML = '<p class="hint">جاري البحث…</p>';
  sqT = setTimeout(async () => {
    let L;
    try {
      L = await qSimple();
    } catch (e) {
      box.innerHTML = '<p class="hint">البحث بدّه إنترنت أول مرة</p>';
      return;
    }
    if (nrm($('frQ').value.trim()) !== n) return;
    const H = L.filter((x) => x[4].includes(n)),
      w = esc(q.trim());
    box.innerHTML = H.length
      ? `<h3 class="sh3">آيات فيها «${w}» · ${ar(H.length)}</h3>` +
        H.slice(0, 60)
          .map(
            (x) =>
              `<button type="button" class="fri fra" data-fa="${x[0]}:${x[1]}:${x[2]}"><span class="n">${ar(x[1])}</span><span class="x"><b>سورة ${sur(x[0])[1]} · الآية ${ar(x[1])} · ص ${ar(x[2])}</b><small>${hl(x[3], n)}</small></span></button>`,
          )
          .join('') +
        (H.length > 60 ? `<p class="hint">في كمان ${ar(H.length - 60)}، زيد كلمة لتضيّق البحث</p>` : '')
      : `<p class="hint">ما لقيت آية فيها «${w}»</p>`;
  }, 250);
}
$('frA').onclick = (e) => {
  const b = e.target.closest('[data-fa]');
  if (!b) return;
  const [sn, a, pg] = b.dataset.fa.split(':').map(Number);
  openFree('s', sn, pg, sn + ':' + a);
};
$('frL').onclick = (e) => {
  const b = e.target.closest('[data-fs],[data-fj]');
  if (!b) return;
  if (b.dataset.fs) openFree('s', +b.dataset.fs);
  else openFree('j', +b.dataset.fj);
};
$('frC').onclick = () => {
  const f = st.fr;
  if (f) openFree(f.k, f.n, f.pg);
};
const goPg = () => {
  const n = num($('frPg').value);
  if (!(n >= 1 && n <= 604)) {
    toast('اكتب رقم صفحة من ١ لـ ٦٠٤');
    return;
  }
  $('frPg').blur();
  openFree('j', juz(n), n);
};
$('frGo').onclick = goPg;
$('frPg').onkeydown = (e) => {
  if (e.key === 'Enter') goPg();
};
function renderBm() {
  const L = BM(),
    box = $('bmBox');
  box.hidden = !L.length;
  if (!L.length) return;
  $('bmL').innerHTML = L.map(
    (b, i) =>
      `<div class="bmi" role="button" tabindex="0" data-bm="${i}"><span class="fs20">🔖</span><div class="bq"><b>${ayRef(b.k)} · ص ${ar(b.pg)}</b><small>${esc(b.t)}…</small></div><button type="button" class="bx" data-bmx="${i}" aria-label="شيل العلامة">✕</button></div>`,
  ).join('');
}
$('bmL').onclick = (e) => {
  const x = e.target.closest('[data-bmx]');
  if (x) {
    BM().splice(+x.dataset.bmx, 1);
    lsave();
    renderBm();
    return;
  }
  const r = e.target.closest('[data-bm]');
  if (r) openBm(BM()[+r.dataset.bm]);
};
