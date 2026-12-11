// Searching the Quran text: normalising Arabic and loading the plain-text index.

/* search: the imla'i text, without harakat and with alef/ya/ta marbuta forms made the same */
const nrm = (t) =>
  t
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
let QS = null,
  sqT = null;
async function qSimple() {
  if (QS) return QS;
  const j = await (await fetch('data/quran-simple.json')).json(),
    L = [];
  for (const [sn, P] of Object.entries(j))
    for (const [pg, A] of P) for (const [a, t] of A) L.push([+sn, a, pg, t, nrm(t)]);
  return (QS = L);
}
