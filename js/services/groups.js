// Group khatma calls to the server.

/* group khatma: a group lives on the push server; this phone keeps the list of groups it joined */
const GURL = (id) => location.origin + location.pathname + '?g=' + id,
  gAPI = (op, b) => {
    const w = op !== 'get';
    if (w) GB++;
    return api('/g/' + op, Object.assign({ dev: devId() }, b)).finally(() => {
      if (w) GB--;
    });
  };
