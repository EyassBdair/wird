// Talking to the وِرد server: its address and one POST helper (the phone's random id is in core/storage.js).

/* ---------- notifications: Web Push from our small server (wird-push on Cloudflare).
   The server gets only a random device id, this phone's push address, and each session's time + title. ---------- */
const PUSH = 'https://wird-push.wird-push.workers.dev',
  VAPID = 'BNzc-OBExPcZDaXSJiJISRo-5GUvYCwowCOGO_TUiuIy2C6Iu-zxdYgvloqK8RcIJNxFGbib-f_WLjPBT7At56M';
const api = (path, body) =>
  fetch(PUSH + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => r.json());
