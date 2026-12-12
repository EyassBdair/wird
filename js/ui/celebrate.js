// The celebration sheet when a wird or khatma is finished.

function yay(p) {
  $('yay').dataset.p = p.id;
  const n = streak(p),
    last = KH(p) && dayN(p) >= DAYS(p) - 1,
    left = last ? khLeft(p) : 0,
    kh = last && !left;
  $('yayP').textContent = kh
    ? 'ختمت القرآن الكريم 🌙'
    : last
      ? 'خلّصت آخر يوم بالختمة'
      : 'أتممت وِرد اليوم · ' + short(p);
  $('yayS').textContent =
    last && left
      ? 'ضايلك ' + pgW(left * 2) + ' من أيام فاتتك، كمّلها من المصحف'
      : n > 1
        ? '🔥 ' + cnt(n, p.rep === 'weekly' ? WK : DY) + ' ورا بعض، الله يثبّتك'
        : 'تقبّل الله منك';
  $('yayD').hidden = !kh;
  if (kh) {
    const L = st.khN || (st.khN = []);
    if (!L.some((x) => x.id === p.id && x.d === today())) {
      L.push({ id: p.id, d: today() });
      lsave();
    }
    $('yayS').textContent = 'ختمتك رقم ' + ar(L.length) + ' · تقبّل الله منك';
  }
  const b = $('yay').firstElementChild;
  b.querySelectorAll('i').forEach((e) => e.remove());
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
    for (let k = 0; k < 14; k++) {
      const e = document.createElement('i');
      e.textContent = ['✨', '⭐', '🌟'][k % 3];
      e.style.left = 5 + k * 6.5 + '%';
      e.style.animationDelay = (k % 5) * 0.15 + 's';
      b.appendChild(e);
    }
  $('yay').hidden = false;
}
$('yayX').onclick = $('yay').onclick = (e) => {
  if (e.target.id === 'yay' || e.target.id === 'yayX') $('yay').hidden = true;
};
