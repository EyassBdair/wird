// Web Push on this phone: permission, subscription, syncing the reminder list to the server.

const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64u = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  const b = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const ntOn = () => !!PUSH && !!st.push && pushOK() && Notification.permission === 'granted';
async function subscription(ask) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && ask) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
  return sub;
}
function ntClear() {
  try {
    navigator.serviceWorker &&
      navigator.serviceWorker.ready
        .then((r) => r.getNotifications && r.getNotifications())
        .then((ns) =>
          (ns || []).forEach((n) => {
            const t = (n.data && n.data.tag) || n.tag || '',
              m = /^(.+)-(r?)(d+)$/.exec(t),
              p = st.plans.find((x) => x.id === (m ? m[1] : t));
            if (!p) return;
            const x = m && (m[2] ? sessions(p) : plan0(p))[+m[3]];
            if (pDone(p) || (x && sDone(x, dayDone(p)))) n.close();
          }),
        )
        .catch(() => {});
  } catch (e) {}
}
let ntT = null;
/* the server stores what is sent; the same reminders again within 6 hours are not sent, to keep its daily writes low */
let nsH = null,
  nsT = 0;
const hsh = (t) => {
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return h;
};
function ntSync() {
  clearTimeout(ntT);
  ntT = setTimeout(async () => {
    if (!ntOn()) return;
    try {
      const sub = await subscription(false);
      if (!sub) return;
      const R0 = rems(),
        h = hsh(sub.endpoint + JSON.stringify(R0));
      if (h === nsH && Date.now() - nsT < 216e5) return;
      const r = await api('/sync', { id: devId(), sub: sub.toJSON(), rems: R0 });
      if (r && r.ok) {
        nsH = h;
        nsT = Date.now();
      }
    } catch (e) {}
  }, 1200);
}
