const api = globalThis.browser || globalThis.chrome;
const BRIDGE = 'http://127.0.0.1:6473';
const HOST = 'anitube_plus.bridge';
let port = null, native = null, seq = 0, idleT = 0, lastErr = '';
const pend = new Map();

function nat() {
  if (port) return port;
  if (native === false || !api.runtime.connectNative) return null;
  try { port = api.runtime.connectNative(HOST); } catch (e) { native = false; lastErr = String(e); return null; }
  const me = port;
  me.onMessage.addListener(m => {
    native = true;
    const f = m && pend.get(m.id);
    if (f) { pend.delete(m.id); f(m); }
  });
  me.onDisconnect.addListener(() => {
    const e = api.runtime.lastError || me.error;
    if (e) lastErr = e.message || String(e);
    if (port === me) port = null;
    if (native !== true) native = false;
    for (const f of pend.values()) f(null);
    pend.clear();
  });
  return me;
}

function nativeAsk(msg, ms = 2500) {
  const p = nat();
  if (!p) return Promise.resolve(null);
  const id = ++seq;
  return new Promise(res => {
    pend.set(id, res);
    setTimeout(() => { if (pend.delete(id)) res(null); }, ms);
    try { p.postMessage({ ...msg, id }); } catch { pend.delete(id); res(null); }
  });
}

function push(msg) {
  clearTimeout(idleT);
  const p = native !== false && nat();
  if (p) {
    try { p.postMessage(msg); } catch {}
  } else {
    bridge(msg.type === 'clear' ? '/clear' : '/presence', msg.data || {}).catch(() => {});
  }
  if (msg.type === 'clear') idleT = setTimeout(() => { if (port) { port.disconnect(); port = null; } }, 60000);
}

async function status() {
  if (native === false) native = null;
  const n = await nativeAsk({ type: 'status' });
  if (n) return { ok: true, ...n };
  if (!lastData && port) { port.disconnect(); port = null; }
  try { return { ok: true, mode: 'http', ...(await bridge('/status')) }; }
  catch { return { ok: false, installed: native !== false || !/not found|no such|не знайдено/i.test(lastErr), error: lastErr }; }
}
const ALL = { origins: ['<all_urls>'] };
let ffProbe = null;
let presenceTab = null;
let lastData = null;

async function bridge(path, body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetch(BRIDGE + path, body === undefined ? { signal: ctrl.signal } : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal
    });
    return await r.json();
  } finally { clearTimeout(t); }
}

async function syncProbe() {
  const { discord } = await api.storage.local.get({ discord: false });
  const allowed = await api.permissions.contains(ALL);
  const want = discord && allowed;
  if (api.scripting && api.scripting.registerContentScripts) {
    const ex = await api.scripting.getRegisteredContentScripts({ ids: ['atp-probe'] }).catch(() => []);
    if (want && !ex.length) {
      await api.scripting.registerContentScripts([{ id: 'atp-probe', js: ['content/probe.js'], matches: ['<all_urls>'], allFrames: true, runAt: 'document_idle', persistAcrossSessions: true }]).catch(() => {});
    } else if (!want && ex.length) {
      await api.scripting.unregisterContentScripts({ ids: ['atp-probe'] }).catch(() => {});
    }
  } else if (api.contentScripts && api.contentScripts.register) {
    if (want && !ffProbe) ffProbe = await api.contentScripts.register({ js: [{ file: 'content/probe.js' }], matches: ['<all_urls>'], allFrames: true, runAt: 'document_idle' }).catch(() => null);
    if (!want && ffProbe) { ffProbe.unregister(); ffProbe = null; }
  }
}

api.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || !msg.type) return;
  if (msg.type === 'atp-presence') {
    if (sender.tab) presenceTab = sender.tab.id;
    lastData = { ...msg.data, at: Date.now() };
    push({ type: 'presence', data: msg.data });
  } else if (msg.type === 'atp-presence-clear') {
    if (!sender.tab || sender.tab.id === presenceTab) { lastData = null; push({ type: 'clear' }); }
  } else if (msg.type === 'atp-bridge-status') {
    status().then(reply);
    return true;
  } else if (msg.type === 'atp-presence-last') {
    reply(lastData && Date.now() - lastData.at < 60000 ? lastData : null);
  } else if (msg.type === 'atp-sync-probe') {
    syncProbe().then(() => reply({ ok: true }));
    return true;
  }
});

if (api.tabs && api.tabs.onRemoved) api.tabs.onRemoved.addListener(id => { if (id === presenceTab) { presenceTab = null; lastData = null; push({ type: 'clear' }); } });
api.storage.onChanged.addListener((ch, area) => { if (area === 'local' && 'discord' in ch) syncProbe(); });
if (api.permissions.onAdded) api.permissions.onAdded.addListener(syncProbe);
if (api.permissions.onRemoved) api.permissions.onRemoved.addListener(syncProbe);
syncProbe();
