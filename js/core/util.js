// Small shared helpers: element lookup, Arabic digits, escaping, times, Arabic counting words, toast.

const KEY = 'wird-v2',
  $ = (id) => document.getElementById(id);
const ar = (n) => Number(n).toLocaleString('ar-EG');
const esc = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dk = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const hhmm = (m) => {
  m = ((m % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
const fmt = (m) => {
  m = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return ar(h % 12 || 12) + ':' + ar(m % 60).padStart(2, '٠') + (h < 12 ? ' ص' : ' م');
};
const nowMin = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const cnt = (n, w) => (n === 1 ? w[0] : n === 2 ? w[1] : ar(n) + ' ' + (n <= 10 ? w[2] : w[0]));
const DY = ['يوم', 'يومين', 'أيام'],
  WK = ['أسبوع', 'أسبوعين', 'أسابيع'],
  PG = ['صفحة', 'صفحتين', 'صفحات'],
  MN = ['دقيقة', 'دقيقتين', 'دقائق'],
  JS = ['جلسة', 'جلستين', 'جلسات'];
function toast(t) {
  let e = $('toast');
  if (!e) {
    e = document.createElement('div');
    e.id = 'toast';
    e.setAttribute('role', 'status');
    document.body.appendChild(e);
  }
  e.textContent = t;
  e.hidden = false;
  e.style.opacity = 1;
  clearTimeout(e._t);
  e._t = setTimeout(() => {
    e.style.opacity = 0;
    setTimeout(() => (e.hidden = true), 500);
  }, 5000);
}

/* a number typed with Arabic or Latin digits, and ٫ or , as the decimal point */
const num = (t) =>
  parseFloat(
    String(t)
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[٫,]/g, '.'),
  );

/* a length of time in words: ٤٥ دقيقة, ساعة و٢٠ دقيقة, ساعتين */
const dur = (m) => {
  m = Math.round(m / 5) * 5 || Math.round(m);
  const h = Math.floor(m / 60),
    r = m % 60,
    H = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : ar(h) + (h < 11 ? ' ساعات' : ' ساعة');
  return h ? H + (r ? ' و' + cnt(r, MN) : '') : cnt(r, MN);
};
