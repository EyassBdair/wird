// The welcome slides on first launch.

/* first run: three short screens, then how to put wird on the home screen (iPhone, not installed yet) */
function openOb() {
  const home = mob() && !installed();
  $('obHome').hidden = !home;
  const n = home ? 4 : 3;
  $('obD').innerHTML = '<i></i>'.repeat(n);
  $('ob').hidden = false;
  $('obS').scrollLeft = 0;
  obPaint();
}
const obI = () => Math.round(Math.abs($('obS').scrollLeft) / ($('obS').clientWidth || 1)),
  obN = () => $('obD').children.length;
function obPaint() {
  const i = obI();
  [...$('obD').children].forEach((e, k) => e.classList.toggle('on', k === i));
  $('obN').textContent = i >= obN() - 1 ? (mob() && !installed() ? 'وريني كيف' : 'يلا نبلّش') : 'التالي';
  $('obX').hidden = i >= obN() - 1;
}
$('obS').addEventListener('scroll', () => requestAnimationFrame(obPaint), { passive: true });
function obClose() {
  const home = !$('obHome').hidden && obI() >= obN() - 1;
  $('ob').hidden = true;
  st.ob = 1;
  lsave();
  if (home) openInst();
}
$('obN').onclick = () => {
  const i = obI();
  if (i >= obN() - 1) return obClose();
  const w = $('obS');
  w.scrollTo({
    left: (getComputedStyle(w).direction === 'rtl' ? -1 : 1) * (i + 1) * w.clientWidth,
    behavior: 'smooth',
  });
};
$('obX').onclick = obClose;
$('gOb').onclick = openOb;
