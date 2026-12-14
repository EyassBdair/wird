// App version, the service worker, and the "new version" bar.

if (
  'serviceWorker' in navigator &&
  location.protocol === 'https:' &&
  /(github\.io|workers\.dev)$/.test(location.hostname)
)
  navigator.serviceWorker.register('sw.js').catch(() => {});
/* updates: APPV must match the cache name in sw.js. A newer sw.js on the server means a newer app: show the bar.
   The button drops every cached file and reloads from the server, so the phone takes all the changes at once. */
const APPV = 'wird-v53';
$('verT').textContent = 'نسخة ' + ar(APPV.replace(/\D/g, ''));
async function checkUpd() {
  try {
    const t = await (await fetch('sw.js?' + Date.now(), { cache: 'no-store' })).text(),
      m = t.match(/wird-v\d+/);
    $('updBar').hidden = !m || m[0] === APPV;
  } catch (e) {}
}
async function hardUpdate() {
  document.querySelectorAll('[data-upd]').forEach((b) => {
    b.disabled = true;
    b.textContent = 'جاري التحديث…';
  });
  try {
    for (const k of await caches.keys()) await caches.delete(k);
    if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    await Promise.all(
      ['./', 'index.html', 'sw.js', 'manifest.webmanifest', 'data/surahs.json', 'data/quran.json'].map((u) =>
        fetch(u, { cache: 'reload' }).catch(() => {}),
      ),
    );
  } catch (e) {}
  location.replace(location.pathname + '?u=' + Date.now());
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-upd]')) hardUpdate();
});
checkUpd();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkUpd();
});
