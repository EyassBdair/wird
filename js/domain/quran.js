// The Quran data: surah list, page text, juz starts, ayah references, tafsir.

let SUR = [];
const TXT = new Map();
const sur = (n) => SUR.find((x) => x[0] === n);
let QP = null;
let PGM = null;
/* a fetch that gives up after ms (a weak network must not leave the reader loading for ever) */
const fetchT = (u, ms) => {
  const c = typeof AbortController === 'function' ? new AbortController() : null,
    t = c && setTimeout(() => c.abort(), ms);
  return fetch(u, c ? { signal: c.signal } : {}).finally(() => clearTimeout(t));
};
function loadQ() {
  if (PGM) return Promise.resolve(PGM);
  QP =
    QP ||
    fetchT(st.rasm === 'i' ? 'data/quran-simple.json' : 'data/quran.json', 30000)
      .then((r) => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .catch((e) => {
        QP = null;
        throw e;
      });
  return QP.then((j) => {
    const m = new Map();
    for (let n = 1; n <= 114; n++)
      for (const [pg, ay] of j[n] || []) {
        if (!m.has(pg)) m.set(pg, []);
        for (const [a, t] of ay) m.get(pg).push([n, a, t]);
      }
    PGM = m;
    return m;
  });
}
function loadS(n) {
  if (TXT.has(n)) return Promise.resolve(TXT.get(n));
  QP =
    QP ||
    fetch('data/quran.json')
      .then((r) => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .catch((e) => {
        QP = null;
        throw e;
      });
  return QP.then((j) => {
    const m = new Map(j[n]);
    TXT.set(n, m);
    return m;
  });
}
function setSur(j) {
  SUR = j;
  $('fS').innerHTML = j
    .map((s) => `<option value="${s[0]}">${ar(s[0])}. ${s[1]} — ${ar(s[4] - s[3] + 1)} ص</option>`)
    .join('');
}
/* first page of each juz in the Madani mushaf (604 pages) */
const JUZ = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482,
  502, 522, 542, 562, 582,
];
const juz = (pg) => JUZ.filter((a) => a <= pg).length;
const ayRef = (k) => {
  const [n, a] = k.split(':').map(Number);
  return 'سورة ' + sur(n)[1] + ' · الآية ' + ar(a);
};
/* free reading: a surah (s) or a juz (j), opened at page pg; the last place is kept for «كمّل» */
const jzR = (n) => [JUZ[n - 1], (JUZ[n] || 605) - 1];
let TFP = null;
const tafsir = () =>
  TFP ||
  (TFP = fetch('data/tafsir-muyassar.json')
    .then((r) => {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then((j) => {
      st.tfOK = 1;
      lsave();
      return j;
    })
    .catch((e) => {
      TFP = null;
      throw e;
    }));
