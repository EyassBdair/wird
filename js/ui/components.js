// Shared UI pieces. Every screen builds its buttons, cards and sheets from these,
// so they look and behave the same everywhere. Each returns an HTML string unless it says otherwise.

/* ---------- controls (they draw into an element and call fn with the new value) ---------- */

/* a row of choices: items = [[value, label], ...]; the current one is pressed */
function seg(el, items, cur, fn) {
  el.innerHTML = items
    .map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`)
    .join('');
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (b) fn(b.dataset.v);
  };
}

/* the common on/off choice */
const ONOFF = [
  ['1', 'شغّال'],
  ['0', 'مسكّر'],
];
const toggle = (el, on, fn) => seg(el, ONOFF, on ? '1' : '0', (v) => fn(v === '1'));

/* a − value + stepper; hold a button to repeat, or type a value */
/* o: {min,max,step,show(v),unit(v)} ; fn(v) gets a value already clamped and snapped to the step */
function stp(el, v, o, fn) {
  const fix = (x) => {
    const o = el._o;
    return Math.min(o.max, Math.max(o.min, Math.round(x / o.step) * o.step));
  };
  if (!el._b) {
    el.innerHTML =
      '<button type="button" data-d="-1" aria-label="أقل">−</button><label><input inputmode="decimal" enterkeyhint="done"><small></small></label><button type="button" data-d="1" aria-label="أكثر">+</button>';
    const inp = el.querySelector('input');
    let t1, t2;
    const bump = (d) => {
      const n = fix(el._v + d * el._o.step);
      if (n !== el._v) el._fn(n);
    };
    const stop = () => {
      clearTimeout(t1);
      clearInterval(t2);
    };
    el.querySelectorAll('button').forEach((b) => {
      const d = +b.dataset.d;
      b.onpointerdown = (e) => {
        e.preventDefault();
        bump(d);
        let k = 0;
        t1 = setTimeout(
          () =>
            (t2 = setInterval(() => {
              bump(d * (++k > 12 ? 5 : 1));
            }, 90)),
          420,
        );
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
      b.onclick = (e) => {
        if (e.detail === 0) bump(d);
      };
    });
    inp.onfocus = () => inp.select();
    inp.onchange = inp.onblur = () => {
      const n = num(inp.value);
      if (isNaN(n)) {
        inp.value = el._o.show(el._v);
        return;
      }
      const f = fix(n);
      f === el._v ? (inp.value = el._o.show(f)) : el._fn(f);
    };
    inp.onkeydown = (e) => {
      if (e.key === 'Enter') inp.blur();
    };
    el._b = 1;
  }
  el._v = v;
  el._o = o;
  el._fn = fn;
  const inp = el.querySelector('input');
  if (document.activeElement !== inp) inp.value = o.show(v);
  el.querySelector('small').textContent = o.unit(v);
  el.querySelector('[data-d="-1"]').disabled = v <= o.min;
  el.querySelector('[data-d="1"]').disabled = v >= o.max;
}

/* ---------- display pieces ---------- */

/* a stat tile: a big value, an optional "of N", and a label under it */
const tile = (value, label, of) =>
  `<div class="tile"><b>${value}${of != null ? `<small class="of"> من ${of}</small>` : ''}</b><span>${label}</span></div>`;

/* a titled block (cls adds classes, e.g. 'mt14') */
const block = (title, body, cls = '') =>
  `<div class="blk${cls ? ' ' + cls : ''}">${title ? `<h3>${title}</h3>` : ''}${body}</div>`;

/* a status pill on the side of a card: kind is '', 'ok' (done) or 'go2' (started) */
const pill = (text, kind = '') => `<span class="st${kind ? ' ' + kind : ''}">${text}</span>`;

/* a list card: title, a line under it, an optional progress bar (0–100), and something on the side.
   attrs are extra attributes, e.g. ' data-w="id"'; tag 'div' makes it not clickable */
const card = ({ tag = 'button', cls = '', attrs = '', title, sub, bar, side = '' }) =>
  `<${tag}${tag === 'button' ? ' type="button"' : ''} class="wc${cls ? ' ' + cls : ''}"${attrs}><span class="x"><b>${title}</b><small>${sub}</small>${
    bar != null ? `<span class="bar"><i style="width:${bar}%"></i></span>` : ''
  }</span>${side}</${tag}>`;

/* a quiet line for an empty list */
const empty = (text) => `<p class="muted">${text}</p>`;

/* ---------- sheets (the panels that slide up from the bottom) ----------
   Any element with data-close="sheetId" closes that sheet; tapping outside a sheet closes it too. */
const openSheet = (id) => ($(id).hidden = false);
const closeSheet = (id) => ($(id).hidden = true);
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-close]');
  if (c) return closeSheet(c.dataset.close);
  if (e.target.classList && e.target.classList.contains('sheet')) closeSheet(e.target.id);
});
