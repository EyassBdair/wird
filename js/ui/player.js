// Listening: reciters, playback, repeat, loop the page, offline download.

/* audio: one ayah at a time from everyayah.com, in the reciter this person picked; tap any ayah to start from it */
const QARI = [
  ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'],
  ['Alafasy_128kbps', 'مشاري العفاسي'],
  ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد'],
  ['Husary_128kbps', 'محمود خليل الحصري'],
  ['Abdurrahmaan_As-Sudais_192kbps', 'عبد الرحمن السديس'],
  ['Saood_ash-Shuraym_128kbps', 'سعود الشريم'],
  ['MaherAlMuaiqly128kbps', 'ماهر المعيقلي'],
  ['Ghamadi_40kbps', 'سعد الغامدي'],
  ['Yasser_Ad-Dussary_128kbps', 'ياسر الدوسري'],
  ['Abu_Bakr_Ash-Shaatree_128kbps', 'أبو بكر الشاطري'],
  ['Hani_Rifai_192kbps', 'هاني الرفاعي'],
  ['Nasser_Alqatami_128kbps', 'ناصر القطامي'],
  ['Muhammad_Ayyoub_128kbps', 'محمد أيوب'],
];
const REPS = [1, 3, 5, 10],
  SPDS = [1, 1.25, 1.5, 1.75, 2, 0.75],
  au = new Audio();
au.preload = 'auto';
/* recitation speed (st.spd): faster or slower without changing the reciter's voice */
au.preservesPitch = au.webkitPreservesPitch = true;
const spdOf = () => (SPDS.includes(st.spd) ? st.spd : 1);
const setSpd = () => {
  au.defaultPlaybackRate = au.playbackRate = spdOf();
};
setSpd();
let AQ = [],
  AI = -1,
  AR = 0;
if (!st.qm32) {
  if (st.qari === 'Alafasy_128kbps') st.qari = QARI[0][0];
  st.qm32 = 1;
}
if (!QARI.some((q) => q[0] === st.qari)) st.qari = QARI[0][0];
$('qr').innerHTML = $('gQari').innerHTML = QARI.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
$('qr').value = $('gQari').value = st.qari;
const pad = (n) => String(n).padStart(3, '0');
const aBtn = () => {
  $('play').textContent = AI >= 0 && !au.paused ? '❚❚ إيقاف' : '▶ استمع';
  paintMp();
};
function paintMp() {
  const el = AQ[AI],
    on = AI >= 0 && !!el;
  $('mp').hidden = !on;
  if (!on) return;
  $('mpT').textContent = 'سورة ' + sur(+el.dataset.s)[1] + ' · الآية ' + ar(+el.dataset.a);
  $('mpQ').textContent =
    (QARI.find((q) => q[0] === st.qari) || [, ''])[1] +
    ((st.rep || 1) > 1 ? ' · تكرار ' + ar(st.rep) + '×' : '') +
    (spdOf() !== 1 ? ' · ⏩ ' + ar(spdOf()) + '×' : '') +
    (st.lpg ? ' · 🔁 الصفحة' : '');
  $('mpP').textContent = au.paused ? '▶' : '❚❚';
  $('mpP').setAttribute('aria-label', au.paused ? 'تشغيل' : 'إيقاف مؤقت');
}
$('mpP').onclick = () => {
  au.paused ? au.play().catch(() => {}) : au.pause();
};
$('mpN').onclick = () => aPlay(nextI());
$('mpX').onclick = () => aStop();
function aMark() {
  document.querySelectorAll('.ay.on').forEach((e) => e.classList.remove('on'));
  const el = AQ[AI];
  if (el) {
    const k = el.dataset.k;
    $('rb')
      .querySelectorAll('.ay[data-k="' + k + '"]')
      .forEach((e) => e.classList.add('on'));
    const j = scrOf(k);
    if (j >= 0 && j !== scr()) go(j, true);
  }
  aBtn();
}
function aPlay(i) {
  if (!R || i < 0 || i >= AQ.length) {
    aStop();
    return;
  }
  $('rd').classList.add('bare');
  AI = i;
  AR = 0;
  const n = +AQ[i].dataset.a,
    sn = +AQ[i].dataset.s;
  au.src = `https://everyayah.com/data/${st.qari}/${pad(sn)}${pad(n)}.mp3`;
  $('am').hidden = true;
  setSpd();
  au.play().catch(() => {});
  aMark();
  if ('mediaSession' in navigator && window.MediaMetadata)
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'سورة ' + sur(sn)[1] + ' · آية ' + ar(n),
      artist: QARI.find((q) => q[0] === st.qari)[1],
      album: 'وِرد',
    });
}
function aStop() {
  au.pause();
  au.removeAttribute('src');
  AI = -1;
  aMark();
}
const queue = () => {
  const seen = new Set();
  return [...$('rb').querySelectorAll('.ay')].filter((e) => !seen.has(e.dataset.k) && seen.add(e.dataset.k));
};
au.onplay = au.onpause = aBtn;
/* with «loop the page» on, the ayah after the last one on this page is the first one on it */
const nextI = () => {
  const n = AI + 1;
  if (!st.lpg || AI < 0 || !AQ[AI]) return n;
  const pg = AQ[AI].closest('.page');
  if (AQ[n] && AQ[n].closest('.page') === pg) return n;
  const f = AQ.findIndex((y) => y.closest('.page') === pg);
  return f < 0 ? n : f;
};
au.onended = () => {
  if (++AR < (st.rep || 1)) {
    au.currentTime = 0;
    au.play().catch(() => {});
    return;
  }
  aPlay(nextI());
};
au.onerror = () => {
  if (AI < 0) return;
  $('am').textContent = navigator.onLine ? 'ما قدرت أشغّل الصوت، جرّب كمان مرة أو قارئ تاني' : 'الصوت بدّه إنترنت';
  $('am').hidden = false;
  AI = -1;
  aMark();
};
$('play').onclick = () => {
  if (AI >= 0) {
    au.paused ? au.play().catch(() => {}) : au.pause();
    return;
  }
  AQ = queue();
  const P = $('rb').children[scr()],
    k = P && P.querySelector('.ay')?.dataset.k,
    i = k ? AQ.findIndex((y) => y.dataset.k === k) : 0;
  aPlay(i > 0 ? i : 0);
};
$('qr').onchange = (e) => {
  st.qari = e.target.value;
  lsave();
  if (AI >= 0) aPlay(AI);
};
const paintLp = () => $('lpg').setAttribute('aria-pressed', !!st.lpg);
$('lpg').onclick = () => {
  st.lpg = !st.lpg;
  lsave();
  paintLp();
  paintMp();
  toast(st.lpg ? '🔁 رح تتكرر هالصفحة لحد ما توقفها' : 'وقف تكرار الصفحة');
};
paintLp();
/* offline listening: the ayahs on screen go into a cache that the service worker plays from */
const AC = 'wird-audio',
  aUrl = (s, a) => `https://everyayah.com/data/${st.qari}/${pad(s)}${pad(a)}.mp3`;
$('adl').onclick = async () => {
  const P = [...$('rb').children],
    j0 = scr(),
    Q =
      R && R.p.free
        ? queue().filter((e) => {
            const i = P.indexOf(e.closest('.page'));
            return i >= j0 && i < j0 + 5;
          })
        : queue();
  if (!Q.length || !window.caches) return;
  const b = $('adl');
  b.disabled = true;
  const am = $('am');
  am.hidden = false;
  let n = 0,
    f = 0;
  try {
    const c = await caches.open(AC),
      K = await c.keys();
    if (K.length > 1500) for (const k of K.slice(0, K.length - 1000)) await c.delete(k);
    const U = Q.map((e) => aUrl(+e.dataset.s, +e.dataset.a));
    for (let i = 0; i < U.length; i += 4)
      await Promise.all(
        U.slice(i, i + 4).map(async (u) => {
          try {
            if (!(await c.match(u, { ignoreVary: true }))) {
              const r = await fetch(u, { mode: 'cors' });
              if (r.ok) await c.put(u, r);
              else f++;
            }
          } catch (e) {
            f++;
          }
          n++;
          am.textContent = 'جاري تنزيل الصوت… ' + ar(n) + ' من ' + ar(U.length);
        }),
      );
  } catch (e) {
    f = Q.length;
  }
  am.textContent = f
    ? 'نزل ' + ar(Q.length - f) + ' من ' + ar(Q.length) + '. جرّب كمان مرة للباقي'
    : R && R.p.free
      ? '✓ نزل صوت هالصفحة والـ٤ اللي بعدها، بتقدر تسمعهم بدون نت'
      : '✓ نزل صوت الوِرد كله، بتقدر تسمعه بدون نت';
  b.disabled = false;
  setTimeout(() => {
    am.hidden = true;
  }, 4500);
};
const paintRep = () => {
  const r = st.rep || 1;
  $('rpt').textContent = '🔂 ' + ar(r) + '×';
  $('rpt').setAttribute('aria-pressed', r > 1);
};
$('rpt').onclick = () => {
  st.rep = REPS[(REPS.indexOf(st.rep || 1) + 1) % REPS.length];
  lsave();
  paintRep();
};
paintRep();
const paintSpd = () => {
  $('spd').textContent = '⏩ ' + ar(spdOf()) + '×';
  $('spd').setAttribute('aria-pressed', spdOf() !== 1);
};
$('spd').onclick = () => {
  st.spd = SPDS[(SPDS.indexOf(spdOf()) + 1) % SPDS.length];
  if (st.spd === 1) delete st.spd;
  lsave();
  setSpd();
  paintSpd();
  paintMp();
  toast('سرعة التلاوة ' + ar(spdOf()) + '×' + (spdOf() === 1 ? ' (عادي)' : ''));
};
paintSpd();
