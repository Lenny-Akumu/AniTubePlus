(() => {
  if (window.top === window || window.__atpProbe) return;
  window.__atpProbe = true;
  const anc = location.ancestorOrigins ? [...location.ancestorOrigins] : [];
  const fromAniTube = anc.some(o => /(^|\.)anitube\.in\.ua$/i.test(new URL(o).hostname)) || /\/\/([^/]*\.)?anitube\.in\.ua\//i.test(document.referrer || '');
  if (!fromAniTube) return;
  let last = 0;
  const post = force => {
    const v = [...document.querySelectorAll('video')].find(x => isFinite(x.duration) && x.duration > 0);
    if (!v) return;
    const now = Date.now();
    if (!force && now - last < 1500) return;
    last = now;
    try { window.top.postMessage({ __atp: 'player', t: v.currentTime, d: v.duration, p: v.paused }, '*'); } catch {}
  };
  ['play', 'pause', 'seeked', 'ended', 'loadedmetadata'].forEach(ev => document.addEventListener(ev, () => post(true), true));
  document.addEventListener('timeupdate', () => post(false), true);
  setInterval(() => post(true), 5000);
})();
