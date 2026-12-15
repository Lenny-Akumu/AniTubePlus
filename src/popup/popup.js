const api = globalThis.browser || globalThis.chrome;
const DEF = { discord: false, discordClientId: '', discordButton: true, discordDisplay: 'name', enabled: true, theme: 'midnight', accent: '', layout: 'grid', pos: 'right', nav: 'top', island: false, navCompact: false, narrow: false, width: 0, glass: true, showSeason: true, showSidebar: true, compact: false, sticky: true, updateCheck: true };
const APP_ID = '1582268036214423685';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let S = { ...DEF };
const POS_HINT = {
  right: 'Новинки по центру, бокові блоки праворуч. Як на оригіналі, тільки по-людськи.',
  left: 'Те саме, але бокова колонка зліва.',
  dock: 'Три колонки: жанри й роки зліва, манґа й обговорення справа.',
  hero: 'Велика вітрина топу сезону, широка сітка, бокові блоки внизу.',
  focus: 'Жанри стрічкою під шапкою, сітка на всю ширину, решта блоків внизу.',
  magazine: 'Найсвіжіша серія великою карткою з описом, решта сіткою, блоки справа.',
  wall: 'Тільки постери з назвою поверх, максимум аніме на екрані.',
  timeline: 'Новинки розбиті по днях: Сьогодні, Вчора, далі за датою.',
  cinema: 'Як у стрімінгах: вітрина зверху, під нею горизонтальні ряди по днях.',
  tabs: 'Усі бокові блоки в одній картці з вкладками, справа.',
  duo: 'Горизонтальні картки з описом у два стовпці, блоки справа.',
  table: 'Щільний список рядками: назва, серії, жанри, дата, коментарі. Швидко пробігти очима.'
};
const FORCED = { duo: 'list', wall: 'grid', cinema: 'grid', magazine: 'grid', table: 'grid' };

const onColor = hex => {
  const m = (hex || '').match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  if (!m) return '#fff';
  const [r, g, b] = m.slice(1).map(x => parseInt(x, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#0b0d12' : '#ffffff';
};

function render() {
  const root = document.documentElement;
  root.classList.toggle('android', /Android/i.test(navigator.userAgent));
  root.dataset.theme = S.theme;
  root.classList.toggle('custom', !!S.accent);
  if (S.accent) {
    root.style.setProperty('--user-accent', S.accent);
    root.style.setProperty('--user-on-accent', onColor(S.accent));
  }
  $('#enabled').checked = S.enabled;
  $('#panel').classList.toggle('off', !S.enabled);
  $$('[data-theme]').forEach(b => b.tagName === 'BUTTON' && b.classList.toggle('on', b.dataset.theme === S.theme));
  $$('[data-accent]').forEach(b => b.classList.toggle('on', b.dataset.accent === S.accent));
  const presets = $$('[data-accent]').map(b => b.dataset.accent);
  const custom = !!S.accent && !presets.includes(S.accent);
  $('#customAcc').classList.toggle('on', custom);
  $('#customAcc').style.setProperty('--sel', S.accent || '');
  $('#hexRow').hidden = !custom;
  if (custom) {
    $('#hexDot').style.setProperty('--sel', S.accent);
    if (document.activeElement !== $('#accHex')) $('#accHex').value = S.accent;
    if (document.activeElement !== $('#accPicker')) $('#accPicker').value = S.accent;
  }
  $$('[data-layout]').forEach(b => b.classList.toggle('on', b.dataset.layout === S.layout));
  $$('[data-pos]').forEach(b => b.classList.toggle('on', b.dataset.pos === S.pos));
  $$('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === S.nav));
  $$('[data-island]').forEach(b => b.classList.toggle('on', (b.dataset.island === '1') === !!S.island));
  $('#posHint').textContent = POS_HINT[S.pos] || '';
  const forced = FORCED[S.pos];
  $('#layout').classList.toggle('locked', !!forced);
  $('#segHint').textContent = forced ? `Розкладка «${$(`[data-pos="${S.pos}"] span`).textContent}» сама задає вигляд карток.` : '';
  if (forced) $$('[data-layout]').forEach(b => b.classList.toggle('on', b.dataset.layout === forced));
  $$('[data-opt]').forEach(i => { i.checked = !!S[i.dataset.opt]; });
  const w = +S.width || (S.narrow ? 1360 : 0);
  $('#width').value = w || 2500;
  $('#wval').textContent = w ? `${w}px по центру` : 'На весь екран (тягни вліво, щоб звузити)';
}

async function save(patch) {
  S = { ...S, ...patch };
  render();
  if (Object.keys(patch).some(k => k.startsWith('discord'))) setTimeout(refreshDiscord, 50);
  try { await api.storage.local.set(patch); } catch (e) { console.warn(e); }
}

$('#themes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ theme: b.dataset.theme }); });
$('#accents').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ accent: b.dataset.accent }); });
let pickT;
$('#accPicker').addEventListener('input', e => {
  const v = e.target.value.toLowerCase();
  $('#hexRow').hidden = false; $('#accHex').value = v;
  clearTimeout(pickT); pickT = setTimeout(() => save({ accent: v }), 60);
});
$('#accPicker').addEventListener('change', e => save({ accent: e.target.value.toLowerCase() }));
$('#customAcc').addEventListener('click', () => { $('#hexRow').hidden = false; if (!$('#accHex').value) $('#accHex').value = S.accent || '#7c8cff'; });
$('#accHex').addEventListener('input', e => {
  let v = e.target.value.trim().toLowerCase();
  if (v && v[0] !== '#') v = '#' + v;
  const ok = /^#[0-9a-f]{6}$/.test(v) || /^#[0-9a-f]{3}$/.test(v);
  e.target.classList.toggle('bad', !ok && v.length > 1);
  if (!ok) return;
  if (v.length === 4) v = '#' + v.slice(1).split('').map(c => c + c).join('');
  save({ accent: v });
});
$('#layout').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ layout: b.dataset.layout }); });
$('#navpos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ nav: b.dataset.nav }); });
$('#island').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ island: b.dataset.island === '1' }); });
$('#positions').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ pos: b.dataset.pos }); });
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.pane').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
  try { localStorage.setItem('atp-tab', b.dataset.tab); } catch {}
});
$$('[data-opt]').forEach(i => i.addEventListener('change', () => save({ [i.dataset.opt]: i.checked })));
$('#enabled').addEventListener('change', e => {
  save({ enabled: e.target.checked });
  $('#hint').textContent = e.target.checked ? 'Новий дизайн увімкнено' : 'Повернуто старий дизайн';
});
$('#width').addEventListener('input', e => {
  const v = +e.target.value;
  save({ width: v >= 2500 ? 0 : v, narrow: false });
});
const ALL = { origins: ['<all_urls>'] };
const fmt = t => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
const ask = msg => new Promise(res => { try { const r = api.runtime.sendMessage(msg, v => res(v)); if (r && r.then) r.then(res, () => res(null)); } catch { res(null); } });
let granted = false, bridgeOk = true;
async function refreshDiscord() {
  $('#dcId').value = document.activeElement === $('#dcId') ? $('#dcId').value : (S.discordClientId || '');
  $$('[data-display]').forEach(b => b.classList.toggle('on', b.dataset.display === (S.discordDisplay || 'name')));
  const st = await ask({ type: 'atp-bridge-status' });
  const el = $('#dcStatus');
  el.className = '';
  bridgeOk = !!(st && st.ok);
  if (!bridgeOk) {
    el.textContent = 'Міст не встановлено';
    el.classList.add('bad');
    if (st && st.error) { const sm = document.createElement('small'); sm.textContent = st.error; sm.style.cssText = 'display:block;font-size:10px;opacity:.75;word-break:break-word'; el.append(sm); }
  }
  else if (!st.connected) { el.textContent = 'Міст працює · Discord не знайдено'; el.classList.add('bad'); }
  else { el.textContent = 'Підключено' + (st.user ? ' · ' + st.user : ''); el.classList.add('ok'); }
  granted = await api.permissions.contains(ALL).catch(() => false);
  $('#dcPerm').textContent = granted ? 'Доступ до плеєра є' : 'Без доступу видно лише час перегляду';
  $('#dcPerm').classList.toggle('ok', !!granted);
  $('#dcNeed').textContent = bridgeOk ? 'Таймлайн серії' : 'Міст для Discord';
  $('#dcGrant').textContent = bridgeOk ? 'Дозволити' : 'Встановити';
  $('#dcGrant').closest('.row').hidden = bridgeOk && !!granted;
  const d = await ask({ type: 'atp-presence-last' });
  const live = !!(d && d.title);
  $('#dcLive').textContent = live ? 'наживо' : 'приклад';
  $('#dcLive').classList.toggle('on', live && !!S.discord);
  if (live) {
    $('#dcTitle').textContent = d.title;
    const ep = d.episode ? (d.total && !/з/.test(d.episode) ? `${d.episode} з ${d.total}` : d.episode) : '';
    $('#dcState').textContent = (d.paused ? '⏸ ' : '') + ([ep, d.team ? d.team + (d.kind ? ` (${d.kind})` : '') : ''].filter(Boolean).join(' · ') || 'Обирає серію');
    if (d.poster) $('#dcPoster').src = d.poster;
    const has = d.duration > 0 && d.position != null;
    $('#dcFill').style.width = has ? Math.min(100, d.position / d.duration * 100) + '%' : '0%';
    $('#dcPos').textContent = has ? fmt(d.position) : '';
    $('#dcDur').textContent = has ? fmt(d.duration) : '';
  }
  $('#dcApp').textContent = (S.discordDisplay === 'details' && live) ? d.title : 'AniTube+';
  $('#dcBtn').hidden = S.discordButton === false || !granted || !bridgeOk;
  $('.dc-times').hidden = !granted || !bridgeOk;
}
$('[data-opt="discord"]').addEventListener('change', async e => {
  if (!e.target.checked) return;
  await refreshDiscord();
  if (!bridgeOk) { api.tabs.create({ url: api.runtime.getURL('setup/setup.html') }); window.close(); }
});
$('#dcId').addEventListener('input', e => {
  const v = e.target.value.replace(/\D/g, '');
  e.target.classList.toggle('bad', !!v && (v.length < 15 || v.length > 21));
  if (v.length >= 15 && v.length <= 21) save({ discordClientId: v });
  else if (!v) save({ discordClientId: '' });
});
$('#dcDisplay').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save({ discordDisplay: b.dataset.display }); });
$('#dcGrant').addEventListener('click', async () => {
  if (!bridgeOk) { api.tabs.create({ url: api.runtime.getURL('setup/setup.html') }); window.close(); return; }
  const ok = await api.permissions.request(ALL).catch(() => false);
  if (ok) await ask({ type: 'atp-sync-probe' });
  refreshDiscord();
});
document.addEventListener('click', e => { if (e.target.closest('[data-tab="discord"]')) refreshDiscord(); });
setInterval(() => { if (!$('[data-pane="discord"]').hidden) refreshDiscord(); }, 2000);
$('#reset').addEventListener('click', () => save({ ...DEF }));

(async () => {
  try { S = { ...DEF, ...(await api.storage.local.get(DEF)) }; } catch {}
  render();
  refreshDiscord();
  let tab = 'look';
  try { tab = localStorage.getItem('atp-tab') || tab; } catch {}
  if (location.hash.length > 1) tab = location.hash.slice(1);
  document.querySelector(`#tabs [data-tab="${tab}"]`)?.click();
})();

try { const v = api.runtime.getManifest().version.split('.'); $('#ver').textContent = 'v' + (v[2] === '0' ? v.slice(0, 2) : v).join('.'); } catch {}

let upd = null;
function renderUpd() {
  const up = !!(upd && upd.newer && S.updateCheck !== false);
  $('#udot').hidden = !up;
  $('#updGo').hidden = !up;
  $('#updNotes').hidden = !up || !upd.notes;
  $('#updNotes').textContent = up ? upd.notes : '';
  $('#updTitle').textContent = !upd ? 'Перевіряю…' : up ? `Є оновлення: v${upd.latest}` : upd.ok === false && !upd.latest ? 'Не вдалося перевірити' : 'Остання версія';
}
async function checkUpd(force) {
  $('#updTitle').textContent = 'Перевіряю…';
  upd = await ask({ type: force ? 'atp-update-check' : 'atp-update-state' });
  renderUpd();
}
$('#ver').addEventListener('click', () => { $('#updPanel').hidden = !$('#updPanel').hidden; });
document.addEventListener('click', e => { if (!e.target.closest('#updPanel, #ver')) $('#updPanel').hidden = true; });
$('#updCheck').addEventListener('click', () => checkUpd(true));
$('#updGo').addEventListener('click', async () => {
  $('#updTitle').textContent = 'Оновлюю…';
  const r = await ask({ type: 'atp-update-apply' });
  if (r && r.opened) window.close();
});
$('[data-opt="updateCheck"]').addEventListener('change', () => setTimeout(() => { renderUpd(); if (S.updateCheck) checkUpd(false); }, 60));
checkUpd(false);
