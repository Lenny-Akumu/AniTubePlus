const api = globalThis.browser || globalThis.chrome;
const $ = s => document.querySelector(s);
const ALL = { origins: ['<all_urls>'] };
const ask = msg => new Promise(res => { try { const r = api.runtime.sendMessage(msg, v => res(v)); if (r && r.then) r.then(res, () => res(null)); } catch { res(null); } });

function mark(id, state, text) {
  const el = $(id);
  el.classList.toggle('ok', state === true);
  el.classList.toggle('bad', state === false);
  el.querySelector('em').textContent = text;
}

async function tick() {
  const s = await api.storage.local.get({ discordClientId: '', discord: false });
  const st = await ask({ type: 'atp-bridge-status' });
  if (st && st.ok) mark('#stBridge', true, st.mode === 'http' ? 'працює (вручну)' : 'встановлено');
  else mark('#stBridge', false, 'не встановлено');
  if (!st || !st.ok) mark('#stDiscord', null, '—');
  else if (!s.discordClientId) mark('#stDiscord', null, 'встав Application ID');
  else if (st.connected) mark('#stDiscord', true, st.user || 'підключено');
  else mark('#stDiscord', false, 'відкрий Discord desktop');
  const granted = await api.permissions.contains(ALL).catch(() => false);
  mark('#stTime', granted || null, granted ? 'доступ є' : 'вимкнено');
  $('#grant').hidden = granted;
  if (document.activeElement !== $('#cid')) $('#cid').value = s.discordClientId || '';
}

(async () => {
  const { os } = await api.runtime.getPlatformInfo().catch(() => ({ os: 'linux' }));
  const fam = os === 'win' ? 'win' : os === 'linux' || os === 'openbsd' ? 'linux' : 'mac';
  document.querySelectorAll('[data-os]').forEach(el => { el.hidden = !el.dataset.os.split(' ').includes(fam); });
  const file = fam === 'win' ? '"%USERPROFILE%\\Downloads\\anitube_bridge.py"' : '~/Downloads/anitube_bridge.py';
  const py = fam === 'win' ? 'py' : 'python3';
  if ($('#cmd')) $('#cmd').textContent = 'bash ~/Downloads/AniTube-Bridge-Setup.sh';
  if ($('#rm')) $('#rm').textContent = `${py} ${fam === 'win' ? '"%LOCALAPPDATA%\\AniTubePlus\\anitube_bridge.py"' : '~/.local/share/anitube-bridge/anitube_bridge.py'} --remove`;
  tick();
  setInterval(tick, 2000);
})();

$('#copy') && $('#copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('#cmd').textContent).catch(() => {});
  $('#copy').textContent = 'Скопійовано';
  setTimeout(() => { $('#copy').textContent = 'Копіювати'; }, 1500);
});
$('#cid').addEventListener('input', e => {
  const v = e.target.value.replace(/\D/g, '');
  const good = v.length >= 15 && v.length <= 21;
  e.target.classList.toggle('saved', good);
  if (good) api.storage.local.set({ discordClientId: v, discord: true });
});
$('#grant').addEventListener('click', async () => {
  if (await api.permissions.request(ALL).catch(() => false)) await ask({ type: 'atp-sync-probe' });
  tick();
});
