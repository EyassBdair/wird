// The saved state (localStorage key wird-v2): loading, saving, backup files and transfer codes; this phone's random id.

let st = { plans: [], active: null, prog: {}, fs: 28, tl: false };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s) st = Object.assign(st, s);
} catch (e) {}
try {
  const o = JSON.parse(localStorage.getItem('bq-wird-v1') || 'null');
  if (o && !st.plans.length) {
    const id = 'p' + Date.now();
    st.plans.push({
      id,
      name: 'ورد البقرة',
      s: 2,
      rep: 'daily',
      date: dk(new Date()),
      start: o.start || '08:00',
      int: o.int || 15,
      amt: o.amt || 2,
    });
    st.active = id;
    st.prog[id] = o.days || {};
  }
} catch (e) {}
/* everything lives in this browser's localStorage: each person's phone keeps its own plans and progress */
const lsave = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch (e) {}
  },
  save = () => {
    lsave();
    ntSync();
  };
try {
  localStorage.removeItem('wird-gh');
  localStorage.removeItem('wird-sync');
} catch (e) {}
/* backup: one JSON file with the wirds and their history (no device id, no notification keys) */
const BKK = [
  'fs',
  'qari',
  'rep',
  'theme',
  'paper',
  'qf',
  'rasm',
  'bm',
  'wk',
  'eve',
  'gone',
  'khN',
  'tm',
  'fr',
  'lpg',
  'grps',
  'gname',
];
function bkObj() {
  const d = { plans: st.plans, prog: st.prog };
  BKK.forEach((k) => {
    if (st[k] != null) d[k] = st[k];
  });
  return { app: 'wird', v: 1, at: new Date().toISOString(), data: d };
}
function applyBk(o) {
  Object.assign(
    st,
    { plans: o.data.plans, prog: o.data.prog || {} },
    ...BKK.filter((k) => o.data[k] != null).map((k) => ({ [k]: o.data[k] })),
  );
  save();
  applyTheme();
  render();
}
/* a data code: the same backup, gzipped and base64, to copy into wird on another phone */
const b64 = (u) => {
  let z = '';
  for (let i = 0; i < u.length; i += 0x8000) z += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(z);
};
async function packCode() {
  const t = JSON.stringify(bkObj());
  if (window.CompressionStream) {
    const u = new Uint8Array(
      await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(),
    );
    return 'WIRD1z:' + b64(u);
  }
  return 'WIRD1:' + b64(new TextEncoder().encode(t));
}
async function unpackCode(t) {
  const m = (t || '').replace(/\s+/g, '').match(/^WIRD1(z?):(.+)$/);
  if (!m) throw 0;
  let u = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  if (m[1])
    u = new Uint8Array(
      await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
    );
  return JSON.parse(new TextDecoder().decode(u));
}

/* this phone's random id (kept apart from wird-v2): the only thing the server knows a phone by */
const DEVK = 'wird-dev';
const devId = () => {
  let d = localStorage.getItem(DEVK);
  if (!d) {
    d = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    localStorage.setItem(DEVK, d);
  }
  return d;
};

/* a stable number from -10 to 10 for this phone, so phones don't all get the same reminder in the same minute */
/* only reads the id: a phone that never used the server gets no id just for this */
const devShift = () => {
  const id = localStorage.getItem(DEVK);
  if (!id) return 0;
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 21) - 10;
};
