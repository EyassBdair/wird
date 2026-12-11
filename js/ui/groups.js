// Group khatma: list, sheet with the 30 juz, live refresh, taking/finishing/leaving.

let G = null,
  GJ = 0,
  GB = 0;
function grSave(v) {
  const L = st.grps || (st.grps = []),
    o = {
      id: v.id,
      name: v.name,
      n: v.juz.filter((x) => x.done).length,
      t: v.juz.length,
      own: !!v.owner,
      my: v.juz.filter((x) => x.me).map((x) => [x.j, x.done ? 1 : 0]),
    },
    i = L.findIndex((x) => x.id === v.id);
  if (i < 0) L.unshift(o);
  else L[i] = o;
  lsave();
  renderGr();
  renderCards();
}
/* once every juz is taken, a khatma stays only with the people who have a juz in it, and with whoever made it */
const grVis = (g) => !(g.t >= 30 && !(g.my || []).length && !g.own);
async function grSync(force) {
  const L = (st.grps || []).slice(0, 10);
  if (!L.length || !navigator.onLine) return;
  const now = Date.now();
  if (!force && now - (grSync.t || 0) < 20000) return;
  grSync.t = now;
  for (const g of L) {
    if (GB) return;
    try {
      const v = await gAPI('get', { id: g.id });
      if (v && !v.error) {
        if (G && G.id === v.id && !$('grS').hidden) {
          G = v;
          paintGr();
        }
        grSave(v);
      } else if (v && v.error === 'not found') {
        st.grps = (st.grps || []).filter((x) => x.id !== g.id);
        lsave();
        renderGr();
        renderCards();
      }
    } catch (e) {
      return;
    }
  }
}
setInterval(async () => {
  if ($('grS').hidden || !G || document.hidden || GB) return;
  const id = G.id;
  try {
    const v = await gAPI('get', { id });
    if (!v || v.error || GB || !G || G.id !== id || $('grS').hidden) return;
    const ch = JSON.stringify(v.juz) !== JSON.stringify(G.juz);
    G = v;
    if (ch) {
      grSave(v);
      paintGr();
    }
  } catch (e) {}
}, 6000);
function renderGr() {
  const L = (st.grps || []).filter(grVis);
  $('grL').innerHTML = L.map(
    (g) =>
      `<button type="button" class="wc" data-g="${g.id}"><span class="x"><b>${esc(g.name)}</b><small>خلص ${ar(g.n || 0)} من ٣٠ جزء${(g.my || []).length ? ' · جزءك ' + g.my.map((x) => ar(x[0])).join('، ') : g.t >= 30 ? '' : ' · ' + ar(30 - (g.t || 0)) + ' متاح'}</small><span class="bar"><i style="width:${((g.n || 0) / 30) * 100}%"></i></span></span><span class="go">افتح</span></button>`,
  ).join('');
}
function grShow(m) {
  $('grC').hidden = m !== 'c';
  $('grV').hidden = m !== 'v';
  $('grS').hidden = false;
}
async function openGr(id) {
  GJ = 0;
  G = G && G.id === id ? G : null;
  grShow('v');
  if (!G) {
    $('grT').textContent = 'جاري التحميل…';
    $('grP').textContent = '';
    $('grJ').innerHTML = '';
    $('grA').hidden = true;
  }
  let v;
  try {
    v = await gAPI('get', { id });
  } catch (e) {
    toast('الختمة الجماعية بدها إنترنت');
    if (!G) $('grS').hidden = true;
    return;
  }
  if (!v || v.error) {
    toast('ما لقيت هالختمة، يمكن اللينك ناقص');
    st.grps = (st.grps || []).filter((x) => x.id !== id);
    lsave();
    renderGr();
    $('grS').hidden = true;
    return;
  }
  G = v;
  grSave(v);
  paintGr();
}
function paintGr() {
  const v = G;
  if (!v) return;
  const dn = v.juz.filter((x) => x.done).length,
    tk = v.juz.length;
  $('grT').textContent = v.name;
  $('grP').textContent =
    dn === 30
      ? 'ما شاء الله، خلصت الختمة كلها 🌙'
      : tk === 30
        ? 'كل الأجزاء انأخدت · خلص ' + ar(dn) + ' من ٣٠'
        : 'خلص ' + ar(dn) + ' من ٣٠ · ' + ar(tk - dn) + ' عم ينقرأ · ' + ar(30 - tk) + ' متاح';
  $('grJ').innerHTML = Array.from({ length: 30 }, (_, i) => {
    const j = i + 1,
      x = v.juz.find((y) => y.j === j),
      c = !x ? '' : x.done ? ' dn' : x.me ? ' me' : ' tk';
    return `<button type="button" class="gj${c}${GJ === j ? ' sel' : ''}" data-j="${j}" aria-label="الجزء ${ar(j)}"><b>${ar(j)}</b><small>${x ? (x.me ? 'إلك' : esc(x.who)) : 'متاح'}</small>${x && x.done ? '<i>✓</i>' : ''}</button>`;
  }).join('');
  const m = GJ && v.juz.find((y) => y.j === GJ && y.me);
  $('grA').hidden = !m;
  if (m)
    $('grA').innerHTML =
      `<b>الجزء ${ar(GJ)}${m.done ? ' · خلّصته ✓' : ''}</b><div class="r"><button type="button" data-ga="read">📖 اقرأه</button><button type="button" data-ga="done">${m.done ? '↩︎ مش مخلّص' : '✓ خلّصته'}</button><button type="button" data-ga="drop">اتركه</button></div>`;
  $('grRs').hidden = !(v.owner && dn === 30);
  $('grWhoR').hidden = !!st.gname || tk === 30;
}
$('grJ').onclick = async (e) => {
  const b = e.target.closest('[data-j]');
  if (!b || !G) return;
  const j = +b.dataset.j,
    x = G.juz.find((y) => y.j === j);
  if (x && x.me) {
    GJ = GJ === j ? 0 : j;
    paintGr();
    return;
  }
  if (x) {
    toast('الجزء ' + ar(j) + ' مع ' + x.who + (x.done ? ' · خلّصه ✓' : ''));
    return;
  }
  let who = st.gname;
  if (!who) {
    who = $('grWho').value.trim().slice(0, 30);
    if (!who) {
      toast('اكتب اسمك فوق أول');
      $('grWho').focus();
      return;
    }
    st.gname = who;
    lsave();
  }
  try {
    const v = await gAPI('take', { id: G.id, j, who });
    if (v && !v.error) {
      G = v;
      grSave(v);
      const y = v.juz.find((z) => z.j === j);
      if (y && y.me) {
        GJ = j;
        toast('✓ الجزء ' + ar(j) + ' إلك. الله يعينك');
      } else toast('سبقك حدا عليه');
    }
    paintGr();
  } catch (err) {
    toast('بدها إنترنت');
  }
};
$('grA').onclick = async (e) => {
  const b = e.target.closest('[data-ga]');
  if (!b || !G || !GJ) return;
  const a = b.dataset.ga,
    x = G.juz.find((y) => y.j === GJ && y.me);
  if (!x) return;
  if (a === 'read') {
    $('grS').hidden = true;
    openFree('j', GJ);
    return;
  }
  if (a === 'drop' && !confirm('تترك الجزء ' + ar(GJ) + '؟ بيرجع متاح لغيرك.')) return;
  try {
    const v = await gAPI(
      a === 'drop' ? 'drop' : 'done',
      a === 'drop' ? { id: G.id, j: GJ } : { id: G.id, j: GJ, done: !x.done },
    );
    if (v && !v.error) {
      G = v;
      grSave(v);
      if (a === 'drop') GJ = 0;
      else if (!x.done) toast('✓ تقبّل الله منك');
    }
    paintGr();
  } catch (err) {
    toast('بدها إنترنت');
  }
};
$('grSh').onclick = async () => {
  if (!G) return;
  const url = GURL(G.id),
    text = 'شاركني بـ«' + G.name + '» على وِرد: اختار جزء واقرأه 🌙';
  try {
    if (navigator.share) {
      await navigator.share({ title: G.name, text, url });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text + '\n' + url);
    toast('✓ انسخ اللينك، ابعته للعيلة');
  } catch (e) {
    prompt('انسخ اللينك:', url);
  }
};
$('grR').onclick = () => {
  if (G) openGr(G.id);
};
$('grX').onclick = () => {
  $('grS').hidden = true;
};
$('grLv').onclick = async () => {
  if (
    !G ||
    !confirm(
      'تطلع من «' +
        G.name +
        '»؟ بتختفي من عندك. الأجزاء اللي خلّصتها بتضل محسوبة، واللي لسا ما خلّصتها بترجع متاحة لغيرك.',
    )
  )
    return;
  const mine = G.juz.filter((x) => x.me && !x.done);
  if (mine.length) {
    try {
      await Promise.all(mine.map((x) => gAPI('drop', { id: G.id, j: x.j })));
    } catch (e) {
      toast('بدها إنترنت');
      return;
    }
  }
  st.grps = (st.grps || []).filter((x) => x.id !== G.id);
  lsave();
  renderGr();
  renderCards();
  $('grS').hidden = true;
};
$('grRs').onclick = async () => {
  if (!G || !confirm('تبلّشوا ختمة جديدة بنفس المجموعة؟ كل الأجزاء بترجع متاحة.')) return;
  try {
    const v = await gAPI('reset', { id: G.id });
    if (v && !v.error) {
      G = v;
      grSave(v);
      GJ = 0;
      paintGr();
    }
  } catch (e) {
    toast('بدها إنترنت');
  }
};
$('grNew').onclick = () => {
  $('grMe').value = st.gname || '';
  grShow('c');
};
$('grMk').onclick = async () => {
  const nm = $('grNm').value.trim(),
    me = $('grMe').value.trim();
  if (!nm) {
    toast('اكتب اسم للختمة');
    return;
  }
  if (!me) {
    toast('اكتب اسمك');
    $('grMe').focus();
    return;
  }
  st.gname = me.slice(0, 30);
  lsave();
  $('grMk').disabled = true;
  try {
    const v = await gAPI('new', { name: nm });
    if (!v || v.error) {
      toast(v && v.error === 'too many' ? 'عندك ختمات كتير' : 'ما زبطت، جرّب كمان مرة');
      return;
    }
    G = v;
    grSave(v);
    grShow('v');
    paintGr();
    $('grSh').click();
  } catch (e) {
    toast('بدها إنترنت');
  } finally {
    $('grMk').disabled = false;
  }
};
$('grJoin').onclick = () => {
  let t = '';
  try {
    t = (prompt('الصق لينك الختمة الجماعية') || '').trim();
  } catch (e) {
    toast('افتح لينك الختمة نفسه');
    return;
  }
  const _ = 0,
    id = (t.match(/[?&]g=([a-z0-9]{10})/) || t.match(/^([a-z0-9]{10})$/) || [])[1];
  if (t && !id) {
    toast('هاللينك مش لختمة جماعية');
    return;
  }
  if (id) openGr(id);
};
$('grL').onclick = (e) => {
  const b = e.target.closest('[data-g]');
  if (b) openGr(b.dataset.g);
};
