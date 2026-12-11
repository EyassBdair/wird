// Settings: reciter, backup, transfer code, wipe everything.

$('gTf').onclick = async () => {
  if (st.tfOK) return;
  $('gTft').textContent = 'جارٍ التنزيل…';
  try {
    await tafsir();
    renderSet();
  } catch (e) {
    $('gTft').textContent = 'ما زبط التنزيل، تأكد من الإنترنت وجرّب كمان مرة';
  }
};
function renderSet() {
  seg(
    $('gRasm'),
    [
      ['u', 'عثماني'],
      ['i', 'إملائي'],
    ],
    st.rasm === 'i' ? 'i' : 'u',
    (v) => {
      st.rasm = v === 'i' ? 'i' : undefined;
      PGM = null;
      QP = null;
      TXT.clear && TXT.clear();
      lsave();
      renderSet();
    },
  );
  seg(
    $('gEve'),
    [
      ['1', 'شغّال'],
      ['0', 'مسكّر'],
    ],
    st.eve === false ? '0' : '1',
    (v) => {
      st.eve = v === '1';
      save();
      renderSet();
    },
  );
  seg(
    $('gWk'),
    [
      ['1', 'شغّال'],
      ['0', 'مسكّر'],
    ],
    st.wk === false ? '0' : '1',
    (v) => {
      st.wk = v === '1';
      save();
      renderSet();
    },
  );
  $('gTft').textContent = st.tfOK ? '✓ التفسير محمّل وبيشتغل بدون إنترنت' : '⬇️ نزّله ليشتغل بدون إنترنت (٠٫٦ ميغا)';
  seg($('gTheme'), THEMES, st.theme || 'auto', (v) => {
    st.theme = v;
    lsave();
    applyTheme();
    renderSet();
  });
  seg($('gPaper'), PAPERS, st.paper || 'auto', (v) => {
    st.paper = v;
    lsave();
    applyTheme();
    renderSet();
  });
  seg(
    $('gRep'),
    REPS.map((n) => [n, ar(n) + '×']),
    st.rep || 1,
    (v) => {
      st.rep = +v;
      lsave();
      paintRep && paintRep();
    },
  );
  const bg = st.paper === 'paper' ? '#f6eedb' : st.paper === 'dark' ? '#0b1a1e' : '',
    ink = st.paper === 'paper' ? '#2a2216' : st.paper === 'dark' ? '#e9e4d6' : '',
    g = $('gFont');
  g.style.setProperty('--rbg', bg || 'var(--bg)');
  g.style.setProperty('--rink', ink || 'var(--ink)');
  g.innerHTML = QF.map(
    ([k, n, ff, d]) =>
      `<button type="button" class="qf" data-qf="${k}" aria-pressed="${k === qfOf()[0]}"><span class="qs" style='font-family:${ff},serif'>${st.rasm === 'i' ? 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' : 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ'}</span><small><b>${n}</b><i>${d}</i></small></button>`,
  ).join('');
  g.onclick = (e) => {
    const b = e.target.closest('[data-qf]');
    if (!b) return;
    st.qf = b.dataset.qf;
    lsave();
    applyTheme();
    renderSet();
  };
  $('gNt').textContent = ntOn() ? '🔔 التنبيهات شغّالة' : '🔕 التنبيهات مسكّرة';
}
$('gear').onclick = () => {
  if (view !== 'g' && view !== 'w') back = view;
  view = 'g';
  render();
  scrollTo(0, 0);
};
$('gBack').onclick = () => {
  view = back || 't';
  render();
  scrollTo(0, 0);
};
$('gQari').onchange = (e) => {
  st.qari = e.target.value;
  lsave();
  $('qr').value = st.qari;
};
function gMsg(t) {
  $('gMsg').hidden = false;
  $('gMsg').textContent = t;
}
$('gExp').onclick = async () => {
  const o = bkObj();
  const name = 'wird-backup-' + today() + '.json',
    file = new File([JSON.stringify(o)], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'نسخة وِرد الاحتياطية' });
      gMsg('✓ جاهزة. احفظها بـ«الملفات» أو ابعتها لحالك.');
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  gMsg('✓ انحفظت النسخة: ' + name);
};
$('gImp').onclick = () => $('gFile').click();
$('gCode').onclick = async () => {
  let c;
  try {
    c = await packCode();
  } catch (e) {
    gMsg('ما زبط عمل الكود');
    return;
  }
  $('codeT').value = c;
  $('codeT').readOnly = true;
  $('codeH').textContent = 'انسخ هالكود وابعته لحالك (واتساب أو ملاحظات)، وبالتلفون التاني: الإعدادات ← «الصق كود».';
  $('codeGo').textContent = '📋 انسخ';
  $('codeGo').dataset.m = 'copy';
  $('codeS').hidden = false;
};
$('gPaste').onclick = () => {
  $('codeT').value = '';
  $('codeT').readOnly = false;
  $('codeH').textContent = 'الصق الكود اللي نسخته من وِرد على التلفون التاني. رح ياخد مكان وِرداتك وسجلّك هون.';
  $('codeGo').textContent = 'رجّع بياناتي';
  $('codeGo').dataset.m = 'paste';
  $('codeS').hidden = false;
  setTimeout(() => $('codeT').focus(), 300);
};
$('codeX').onclick = () => {
  $('codeS').hidden = true;
};
$('codeGo').onclick = async () => {
  const t = $('codeT');
  if ($('codeGo').dataset.m === 'copy') {
    try {
      await navigator.clipboard.writeText(t.value);
      toast('✓ انسخ الكود');
    } catch (e) {
      t.select();
      toast('حدّده وانسخه');
    }
    return;
  }
  let o;
  try {
    o = await unpackCode(t.value);
    if (!o || o.app !== 'wird' || !o.data || !Array.isArray(o.data.plans)) throw 0;
  } catch (e) {
    toast('هالكود مش صحيح، تأكد إنك نسخته كامل');
    return;
  }
  if (
    !confirm(
      'رح نحط مكان وِرداتك الحالية ' +
        cnt(o.data.plans.length, ['وِرد', 'وِردين', 'وِردات']) +
        ' من الكود، مع سجلّهم. متأكد؟',
    )
  )
    return;
  applyBk(o);
  $('codeS').hidden = true;
  toast('✓ رجعت وِرداتك وسجلّك');
};
/* clear everything: notifications off on the server and on this phone, every stored thing gone, then start like the first time */
$('gWipe').onclick = () => {
  $('wipe').hidden = false;
};
$('wipeX').onclick = () => {
  $('wipe').hidden = true;
};
$('wipeB').onclick = () => $('gExp').click();
$('wipeGo').onclick = async () => {
  const b = $('wipeGo');
  b.disabled = true;
  b.textContent = 'جاري المسح…';
  const T = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  try {
    if (st.push || localStorage.getItem(DEVK)) await T(api('/off', { id: devId() }), 4000);
  } catch (e) {}
  try {
    if (localStorage.getItem(DEVK))
      await T(
        Promise.all(
          (st.grps || []).flatMap((g) =>
            (g.my || []).filter((x) => !x[1]).map((x) => gAPI('drop', { id: g.id, j: x[0] }).catch(() => {})),
          ),
        ),
        4000,
      );
  } catch (e) {}
  try {
    await T(caches.delete('wird-audio'), 2000);
  } catch (e) {}
  try {
    if (navigator.serviceWorker) {
      const r = await T(navigator.serviceWorker.getRegistration(), 2000);
      if (r) {
        const s2 = await T(r.pushManager.getSubscription(), 2000);
        if (s2) await T(s2.unsubscribe(), 2000);
        ((await T(r.getNotifications(), 2000)) || []).forEach((n) => n.close());
      }
    }
  } catch (e) {}
  clearTimeout(ntT);
  try {
    localStorage.clear();
  } catch (e) {}
  st = null;
  location.replace(location.pathname);
};
$('gFile').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const o = JSON.parse(await f.text());
    if (!o || o.app !== 'wird' || !o.data || !Array.isArray(o.data.plans)) throw 0;
    if (
      !confirm(
        'رح نحط مكان وِرداتك الحالية ' +
          cnt(o.data.plans.length, ['وِرد', 'وِردين', 'وِردات']) +
          ' من النسخة، مع سجلّهم. متأكد؟',
      )
    )
      return;
    applyBk(o);
    gMsg('✓ رجعت وِرداتك وسجلّك.');
  } catch (err) {
    gMsg('هالملف مش نسخة وِرد صحيحة.');
  }
};
