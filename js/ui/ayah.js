// The ayah sheet: bookmark, listen from here, tafsir, copy, share.

let AYK = null;
const TF = {};
function openAy(k) {
  AYK = k;
  $('ayT').textContent = ayRef(k);
  $('ayQ').textContent = (R.T || {})[k] || '';
  $('ayFt').hidden = true;
  paintBm();
  $('ayS').hidden = false;
}
const BM = () => st.bm || (st.bm = []);
function paintBm() {
  const on = BM().some((b) => b.k === AYK);
  $('ayB').setAttribute('aria-pressed', on);
  $('ayBt').textContent = on ? 'معلّمة ✓' : 'علّمها';
}
$('ayB').onclick = () => {
  const k = AYK,
    L = BM(),
    i = L.findIndex((b) => b.k === k);
  if (i >= 0) {
    L.splice(i, 1);
    toast('شلت العلامة');
  } else {
    const el = $('rb').querySelector('.ay[data-k="' + k + '"]'),
      pg = +el.closest('.page').dataset.pg,
      t = ((R.T || {})[k] || '').split(' ').slice(0, 7).join(' ');
    L.unshift({ k, pg, t, at: today() });
    toast('🔖 تعلّمت. بتلاقيها بتبويب «المصحف»');
  }
  lsave();
  paintBm();
  $('rb')
    .querySelectorAll('.ay[data-k="' + k + '"]')
    .forEach((e) => e.classList.toggle('bm', i < 0));
  renderBm();
};
/* open the surah of a bookmark, on its page, without counting it toward any wird */
function openBm(b) {
  const [n] = b.k.split(':').map(Number);
  openFree('s', n, b.pg, b.k);
}
function closeAy() {
  $('ayS').hidden = true;
  document.querySelectorAll('.ay.hold').forEach((e) => e.classList.remove('hold'));
}
$('ayX').onclick = closeAy;
$('ayS').onclick = (e) => {
  if (e.target.id === 'ayS') closeAy();
};
$('ayP').onclick = () => {
  const k = AYK;
  closeAy();
  if (!st.audio) {
    st.audio = true;
    lsave();
    paintAud();
  }
  AQ = queue();
  aPlay(AQ.findIndex((y) => y.dataset.k === k));
};
$('ayF').onclick = async () => {
  const k = AYK,
    box = $('ayFt'),
    [n, a] = k.split(':').map(Number);
  box.hidden = false;
  box.innerHTML = '<h4>التفسير الميسّر</h4>جارٍ التحميل…';
  try {
    const j = await tafsir();
    if (AYK === k)
      box.innerHTML =
        '<h4>التفسير الميسّر</h4>' + esc(j[n][a - 1]) + '<small>من إصدار مجمّع الملك فهد لطباعة المصحف الشريف</small>';
  } catch (e) {
    if (AYK === k)
      box.innerHTML =
        '<h4>التفسير الميسّر</h4>' +
        (navigator.onLine
          ? 'ما قدرت أجيب التفسير هلّق، جرّب كمان شوي.'
          : 'التفسير بينزل مرة وحدة بس بدّه إنترنت أول مرة.');
  }
  setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
};
const ayTxt = (k) => '﴿' + ((R.T || {})[k] || '') + '﴾ [' + ayRef(k).replace(' · الآية ', ': ') + ']';
$('ayC').onclick = async () => {
  try {
    await navigator.clipboard.writeText(ayTxt(AYK));
    toast('✓ نسخت الآية');
  } catch (e) {
    toast('ما قدرت أنسخ');
  }
};
$('ayH').onclick = async () => {
  try {
    if (navigator.share) await navigator.share({ text: ayTxt(AYK) });
    else {
      await navigator.clipboard.writeText(ayTxt(AYK));
      toast('✓ نسخت الآية');
    }
  } catch (e) {}
};
