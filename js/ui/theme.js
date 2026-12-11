// Light/dark theme, paper colour and Quran font.

/* appearance: auto follows the phone; light/dark force it */
const QF = [
  ['amiri', 'أميري', '"Amiri Quran"', 'الخط الأصلي · الافتراضي'],
  ['hafs', 'مصحف المدينة', '"KFGQPC Hafs"', 'خط مجمّع الملك فهد'],
  ['sch', 'شهرزاد', '"Scheherazade New"', 'نسخي واضح وعريض'],
];
const qfOf = () => QF.find((f) => f[0] === st.qf) || QF[0];
const THEMES = [
    ['auto', 'تلقائي'],
    ['light', 'فاتح'],
    ['dark', 'داكن'],
  ],
  PAPERS = [
    ['auto', 'مثل التطبيق'],
    ['paper', 'ورقي'],
    ['dark', 'داكن'],
  ];
function applyTheme() {
  const t = st.theme || 'auto',
    r = document.documentElement;
  $('rd').style.setProperty('--qf', qfOf()[2]);
  r.style.colorScheme = t === 'auto' ? 'light dark' : t;
  const rd = $('rd');
  rd.classList.toggle('paper', st.paper === 'paper');
  rd.classList.toggle('night', st.paper === 'dark');
}
applyTheme();
