// The celebration sheet when a wird or khatma is finished.

function yay(p) {
  $('yay').dataset.p = p.id;
  const n = streak(p),
    kh = KH(p) && dayN(p) >= (+p.days || 30) - 1;
  $('yayP').textContent = kh ? 'ختمت القرآن الكريم 🌙' : 'أتممت وِرد اليوم · ' + short(p);
  $('yayS').textContent =
    n > 1 ? '🔥 ' + cnt(n, p.rep === 'weekly' ? WK : DY) + ' ورا بعض، الله يثبّتك' : 'تقبّل الله منك';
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
