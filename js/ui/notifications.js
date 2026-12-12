// The notifications sheet: turning them on/off and the test.

function paintNt(msg) {
  $('ntBtn').hidden = !PUSH;
  const on = ntOn(),
    need = isIOS && !installed();
  $('calHome').hidden = !need;
  $('calGo').hidden = on || need || !!(window.Notification && Notification.permission === 'denied');
  $('calOn').hidden = !on;
  const n = rems().length;
  $('calP').textContent = on
    ? `التنبيهات شغّالة ✓ (${ar(n)} تنبيه لوِرداتك).`
    : !pushOK() && !need
      ? 'هالمتصفح ما بيدعم التنبيهات.'
      : window.Notification && Notification.permission === 'denied'
        ? 'التنبيهات مقفلة لوِرد. افتحها من الإعدادات ← الإشعارات ← وِرد.'
        : 'التنبيهات مش شغّالة.';
  $('calMsg').hidden = !msg;
  if (msg) $('calMsg').textContent = msg;
  $('ntBtn').textContent = on ? '🔔 التنبيهات شغّالة' : '🔕 شغّل التنبيهات';
}
function openCal() {
  paintNt();
  const p = plan() || st.plans[0];
  if (p && SUR.length) {
    const S = sessions(p),
      x = S.find((y) => !sDone(y, dayDone(p))) || S[0],
      [l1, l2] = label(p, x);
    $('ntT').textContent = 'وِرد · ' + ttl(p);
    $('ntW').textContent = l1 + (l2 ? ' · ' + l2 : '') + ' — حان وقت وِردك';
  }
  $('cal').hidden = false;
}
$('calGo').onclick = async () => {
  const b = $('calGo');
  b.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      paintNt('ما سمحت بالتنبيهات. إذا غيّرت رأيك: الإعدادات ← الإشعارات ← وِرد.');
      return;
    }
    const sub = await subscription(true);
    const r = await api('/sync', { id: devId(), sub: sub.toJSON(), rems: rems() });
    if (!r.ok) throw 0;
    st.push = true;
    lsave();
    paintNt('تمام! رح يوصلك تنبيه بوقت كل جلسة.');
  } catch (e) {
    paintNt('ما زبط تشغيل التنبيهات، تأكد من النت وجرّب كمان مرة.');
  } finally {
    b.disabled = false;
  }
};
$('calTest').onclick = async () => {
  try {
    const r = await api('/test', { id: devId(), title: 'وِرد', body: 'هيك بيوصلك تنبيه الجلسة ✓' });
    paintNt(r.ok ? 'انبعت، لازم يوصلك هلأ.' : 'ما وصل، جرّب توقّف التنبيهات وتشغّلها من جديد.');
  } catch (e) {
    paintNt('ما في نت.');
  }
};
$('calOff').onclick = async () => {
  try {
    await api('/off', { id: devId() });
    const sub = await subscription(false);
    if (sub) await sub.unsubscribe();
  } catch (e) {}
  st.push = false;
  lsave();
  paintNt('وقفت التنبيهات.');
};
/* a tapped notification (from sw.js, or ?n= when it opened the app): go to what it is about */
let ntWait = null;
function ntGo(tag) {
  if (!SUR.length) return (ntWait = tag);
  ntWait = null;
  const g = ntTarget(tag);
  document.querySelectorAll('.sheet').forEach((s) => (s.hidden = true));
  if (g.x || g.wird) {
    /* the wird's own screen, with the session the notification is about lit up in today's list */
    if (!$('rd').hidden) $('rc').click();
    openW((g.p || g.wird).id);
    if (g.x) ntPoint(g.x.i);
  } else if ($('rd').hidden) {
    view = g.view;
    render();
    scrollTo(0, 0);
  }
}
function ntPoint(i) {
  const row = () => document.querySelector('#tl [data-o="' + i + '"]');
  if (!row()) {
    st.tl = true;
    render();
  }
  const it = row() && row().closest('.it');
  if (!it) return;
  it.scrollIntoView({ block: 'center' });
  it.classList.add('ping');
  setTimeout(() => it.classList.remove('ping'), 2600);
}
navigator.serviceWorker &&
  navigator.serviceWorker.addEventListener('message', (e) => e.data && 'nt' in e.data && ntGo(e.data.nt));
