// Dates: today as YYYY-MM-DD, weekday names, the Hijri calendar.

const today = () => dk(new Date());
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const hijri = (d = new Date()) => {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long' }).format(d);
  } catch (e) {
    return '';
  }
};
const hMon = (d) => {
    try {
      return +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(d);
    } catch (e) {
      return 0;
    }
  },
  hDay = (d) => {
    try {
      return +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric' }).format(d);
    } catch (e) {
      return 0;
    }
  };
const day0 = (n = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};
