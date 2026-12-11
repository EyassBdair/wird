// Start-up: load the surah list, first render, timers, opening a group link.

fetch('data/surahs.json')
  .then((r) => r.json())
  .then((j) => {
    setSur(j);
    render();
    ntSync();
    ntClear();
  })
  .catch(() => render());
/* first run */
if (!st.ob && !/[?&]g=/.test(location.search)) {
  if (st.plans.length) {
    st.ob = 1;
    lsave();
  } else openOb();
}
render();
setInterval(render, 30000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) render();
});
if (location.search.includes('u=')) history.replaceState(null, '', location.pathname);
{
  const g = (location.search.match(/[?&]g=([a-z0-9]{10})/) || [])[1];
  if (g) {
    history.replaceState(null, '', location.pathname);
    setTimeout(() => {
      view = 'p';
      render();
      openGr(g);
    }, 500);
  }
}
