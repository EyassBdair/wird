// The "install to your phone" banner and guide.

let bip = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  bip = e;
  paintInst();
});
addEventListener('appinstalled', () => {
  bip = null;
  $('inst').hidden = true;
  paintInst();
});
function openInst() {
  paintInst();
  $('inst').hidden = false;
}
function paintInst() {
  const show = mob() && !installed();
  $('gInst').hidden = !show;
  $('instW').hidden = !show || (st.instX && Date.now() - st.instX < 7 * 864e5);
  $('instGo').hidden = !bip;
  $('instS').innerHTML = isIOS
    ? `<li><span>اضغط زر المشاركة <svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 3v12M7.5 7.5 12 3l4.5 4.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg><small>تحت بسفاري، أو اضغط ••• وبعدين «مشاركة»</small></span></li><li><span>انزل واختار «إضافة إلى الشاشة الرئيسية» <svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M12 8.5v7M8.5 12h7\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg></span></li><li><span>اضغط «إضافة» فوق</span></li><li><span>افتح وِرد <b>من أيقونته</b> على الشاشة، وشغّل التنبيهات من هناك</span></li>`
    : `<li><span>اضغط ⋮ فوق بكروم</span></li><li><span>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</span></li><li><span>افتح وِرد <b>من أيقونته</b> على الشاشة</span></li>`;
  $('instN').innerHTML = isIOS
    ? '<b>انتبه:</b> على الآيفون، التطبيق المثبّت إله بياناته لحاله، فاللي بتعمله هون بالمتصفح ما بينتقل معه. الأحسن تثبّته وتبلّش منه.'
    : 'بعد التثبيت بتلاقي أيقونة وِرد مع باقي تطبيقاتك.';
}
$('instX').onclick = () => {
  $('inst').hidden = true;
};
$('instB').onclick = (e) => {
  if (e.target.closest('#instBx')) {
    st.instX = Date.now();
    lsave();
    paintInst();
    toast('بتلاقيه بالإعدادات وقت ما بدك');
    return;
  }
  openInst();
};
$('gInst').onclick = openInst;
$('instGo').onclick = async () => {
  if (!bip) return;
  bip.prompt();
  try {
    await bip.userChoice;
  } catch (e) {}
  bip = null;
  paintInst();
};
paintInst();
