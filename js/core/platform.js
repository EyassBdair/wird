// What device this is: iPhone, Android, installed to the home screen or not.

const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/* install guide: shown in the intro, on Today while it runs in the browser, and in settings */
const isAnd = /Android/i.test(navigator.userAgent),
  mob = () => isIOS || isAnd;
