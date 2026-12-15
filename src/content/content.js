(() => {
  if (window.__atp) return;
  window.__atp = true;

  const api = globalThis.browser || globalThis.chrome;
  const DEF = { discord: false, discordClientId: '', discordButton: true, discordDisplay: 'name', enabled: true, theme: 'midnight', accent: '', layout: 'grid', pos: 'right', nav: 'top', island: false, navCompact: false, narrow: false, width: 0, glass: true, showSeason: true, showSidebar: true, compact: false, sticky: true };
  const DARK = new Set(['midnight', 'sakura', 'amoled']);
  let html = document.documentElement;
  let S = { ...DEF };
  let built = false;
  let cardOrder = [];
  let moved = [];
  const timers = [];
  const observers = [];
  function take(node) {
    if (!node || moved.some(m => m.node === node)) return node;
    const mark = document.createComment('atp');
    node.before(mark);
    moved.push({ node, mark, style: node.getAttribute('style') });
    return node;
  }

  const ready = new Promise(res => {
    if (html) return res();
    new MutationObserver((_, mo) => {
      if (document.documentElement) { html = document.documentElement; mo.disconnect(); res(); }
    }).observe(document, { childList: true });
  });
  const BG = { midnight: '#0e1014', light: '#f3f4f7', sakura: '#141015', amoled: '#000000' };
  let boot = null;
  try { boot = JSON.parse(localStorage.getItem('atp:boot') || 'null'); } catch {}
  const paintBoot = () => {
    if (boot && boot.enabled === false) return;
    const bg = BG[(boot && boot.theme) || 'midnight'];
    html.classList.add('atp-loading');
    html.style.setProperty('background', bg, 'important');
    html.style.setProperty('color-scheme', (boot && boot.theme) === 'light' ? 'light' : 'dark');
  };
  const clearBoot = () => { html.style.removeProperty('background'); html.style.removeProperty('color-scheme'); };
  if (html) paintBoot(); else ready.then(paintBoot);
  const unveil = () => { if (!html) return; html.classList.remove('atp-loading'); if (!html.classList.contains('atp-on')) clearBoot(); };
  setTimeout(unveil, 4500);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const txt = el => clean(el && el.textContent);
  const stxt = el => {
    if (!el) return '';
    const parts = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) parts.push(w.currentNode.nodeValue);
    return clean(parts.join(' '));
  };

  const parser = new DOMParser();
  const svgNode = str => document.importNode(parser.parseFromString(str.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement, true);

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.append(svgNode(v));
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
    return el;
  }

  const ICON = {
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    shuffle: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    user: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    chat: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z"/></svg>',
    clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m15 6-6 6 6 6"/></svg>',
    right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>',
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
    tv: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="m8 2 4 4 4-4"/><path d="m10.5 10 4 2.5-4 2.5z" fill="currentColor"/></svg>',
    book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6z"/><path d="M12 6v14.5"/></svg>',
    news: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2h-1"/><path d="M8 9h5M8 13h5M8 16h3"/></svg>',
    doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.9 2.6 2.6 3 5.2"/></svg>',
    userplus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c1.3-4 4-6 7-6s5.7 2 7 6M19 8v6M16 11h6"/></svg>',
    logout: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
    play: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>'
  };
  const icon = (name, cls) => h('span', { class: cls, html: ICON[name], 'aria-hidden': 'true' });

  let textCache = null;
  function textNodes(re, root = document.body) {
    if (root === document.body && textCache) return textCache.filter(n => re.test(n.nodeValue));
    const out = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const p = n.parentElement;
        if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName) || p.closest('#atp-root')) return NodeFilter.FILTER_REJECT;
        return re.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }

  const IMG_RE = /\.(jpe?g|png|webp|avif)(\?|#|$)/i;
  const junkImg = s => /\/(smiles?|emoji|icons?|avatars?|rating|banners?)\//i.test(s)
    || /(^|[\/_.-])(star|arrow|prev|next|btn|button|spacer|blank|pixel|loader|loading|lazy|placeholder|noimage|no-image|dummy|spinner|spin|refresh|reload|preloader|ajax|play|88x31)[\w-]*\.(png|gif|svg|jpe?g|webp)(\?|$)/i.test(s)
    || /\.(gif|svg)(\?|$)/i.test(s);
  const absUrl = s => { try { return new URL(s, location.href).href; } catch { return ''; } };
  const imgSrc = img => {
    if (!img) return '';
    const cands = [];
    for (const a of img.attributes) {
      if (a.name === 'src' || a.name === 'alt' || a.name === 'title') continue;
      if (a.name.startsWith('data-') || a.name === 'srcset') cands.push(...a.value.split(',').map(x => x.trim().split(/\s+/)[0]));
    }
    cands.push(img.getAttribute('src') || '');
    if (img.currentSrc) cands.push(img.currentSrc);
    for (const c of cands) {
      if (!c || c.startsWith('data:') || !IMG_RE.test(c) || junkImg(c)) continue;
      return absUrl(c);
    }
    return '';
  };
  function deepImage(root) {
    const out = [];
    for (const src of $$('picture source', root)) {
      const c = (src.getAttribute('srcset') || src.getAttribute('data-srcset') || '').split(',')[0].trim().split(/\s+/)[0];
      if (c && IMG_RE.test(c) && !junkImg(c)) out.push(absUrl(c));
    }
    for (const ns of $$('noscript', root)) {
      const m = (ns.textContent || '').match(/src=["']([^"']+)["']/i);
      if (m && IMG_RE.test(m[1]) && !junkImg(m[1])) out.push(absUrl(m[1]));
    }
    const all = [root, ...$$('*', root)].slice(0, 400);
    for (const e of all) {
      for (const a of e.attributes) {
        if (!(a.name.startsWith('data-') || a.name === 'style' || a.name === 'srcset')) continue;
        const m = a.value.match(/(?:url\(['"]?)?([^'"\s()]+\.(?:jpe?g|png|webp|avif)(?:\?[^'"\s()]*)?)/i);
        if (m && !junkImg(m[1])) out.push(absUrl(m[1]));
      }
    }
    return out.sort((x, y) => (/uploads|posts|poster|cover/i.test(y) ? 1 : 0) - (/uploads|posts|poster|cover/i.test(x) ? 1 : 0));
  }
  const bgSrc = el => {
    const m = (el.getAttribute('style') || '').match(/url\(['"]?([^'")]+)/) || [];
    return m[1] && IMG_RE.test(m[1]) && !junkImg(m[1]) ? absUrl(m[1]) : '';
  };
  const countRe = (el, re) => (el.textContent.match(re) || []).length;

  // ---------- extraction ----------

  function findLink(re) {
    return $$('a[href]').find(a => !a.closest('#atp-root') && re.test(txt(a)));
  }

  function extractMenu() {
    const items = [
      ['Головна', /^головна$/i, 'home', '/'],
      ['Аніме', /^аніме$/i, 'tv'],
      ['Манґа', /^ман[ґг]а$/i, 'book'],
      ['Новини', /^news$/i, 'news'],
      ['Статті', /^статті$/i, 'doc'],
      ['Друзі', /^друзі$/i, 'users']
    ];
    return items.map(([label, re, ic, fb]) => {
      const a = findLink(re);
      const href = a ? a.href : fb;
      return href ? { label, href, ic } : null;
    }).filter(Boolean);
  }

  function extractAuth() {
    const all = $$('a[href]').filter(a => !a.closest('#atp-root'));
    const logout = all.find(a => /logout/i.test(a.getAttribute('href')) || /^вихід$|^вийти$/i.test(txt(a)));
    if (logout) {
      const profile = all.find(a => /\/user\//i.test(a.getAttribute('href')));
      return { logged: true, logout, profile };
    }
    return {
      logged: false,
      login: all.find(a => /авторизац|^вхід|увійти/i.test(txt(a))),
      register: all.find(a => /реєстрац/i.test(txt(a)) || /do=register/i.test(a.getAttribute('href')))
    };
  }

  function extractSeason() {
    const tn = textNodes(/найкраще/i)[0];
    if (!tn) return null;
    let head = tn.parentElement;
    while (head.parentElement && txt(head).length < 25 && txt(head.parentElement).length < 140) head = head.parentElement;
    let box = null;
    for (let el = tn.parentElement, i = 0; el && el !== document.body && i < 8; el = el.parentElement, i++) {
      if ($$('img', el).filter(im => !junkImg(imgSrc(im))).length >= 3) { box = el; break; }
    }
    if (!box) return null;
    const seen = new Set();
    const items = $$('img', box).map(img => {
      const src = imgSrc(img);
      if (!src || junkImg(src)) return null;
      let it = img;
      while (it.parentElement && it.parentElement !== box && $$('img', it.parentElement).length === 1) it = it.parentElement;
      const a = img.closest('a[href]') || $('a[href]', it);
      if (!a || seen.has(a.href)) return null;
      seen.add(a.href);
      const title = clean(txt(it)) || img.alt || img.title || a.title;
      return { img: src, href: a.href, title };
    }).filter(Boolean);
    if (items.length < 3) return null;
    const m = txt(head).match(/аніме\s+([а-яіїєґ']+)\s+сезону/i);
    return { title: m ? `Найкраще за ${m[1].toLowerCase().replace(/ього$/, 'ій').replace(/ого$/, 'ий')} сезон` : 'Найкраще аніме сезону', items };
  }

  const LABELS = [
    ['year', /рік\s+виходу(\s+аніме)?\s*:?/i],
    ['eps', /серій\s*:?/i],
    ['cat', /категорія\s*:?/i],
    ['tr', /переклад\s*:?/i],
    ['voices', /ролі\s+озвучували\s*:?/i],
    ['studio', /студія\s*:?/i],
    ['genre', /жанр\s*:/i],
    ['dir', /режисер\s*:/i],
    ['desc', /опис\s*:?/i]
  ];
  const MONTHS = 'січ|лют|бер|кві|тра|чер|лип|сер|вер|жов|лис|гру';

  function storyRoots() {
    const re = /рік\s+виходу/gi;
    const labels = textNodes(/рік\s+виходу/i).map(t => t.parentElement);
    const roots = [];
    for (const lb of labels) {
      let el = lb;
      while (el.parentElement && el.parentElement !== document.body && countRe(el.parentElement, re) === 1) el = el.parentElement;
      if (!roots.includes(el)) roots.push(el);
    }
    return roots;
  }

  function fieldsFrom(text) {
    const pos = [];
    for (const [key, re] of LABELS) {
      const m = re.exec(text);
      if (m) pos.push({ key, start: m.index, end: m.index + m[0].length });
    }
    pos.sort((a, b) => a.start - b.start);
    const out = {};
    pos.forEach((p, i) => {
      const stop = i + 1 < pos.length ? pos[i + 1].start : text.length;
      out[p.key] = clean(text.slice(p.end, stop)).replace(/^[:\-–]\s*/, '');
    });
    return out;
  }

  function parseStory(el) {
    const isTitle = a => {
      const href = a.getAttribute('href') || '';
      const t = txt(a);
      return /\.html([?#]|$)/.test(href) && t.length > 3 && !/ком\.?$|читати|детальн|дивитись|переглянути/i.test(t);
    };
    let tA = $('h1 a, h2 a, h3 a, [class*="title"] a, [class*="name"] a', el);
    if (!tA || !isTitle(tA)) tA = $$('a[href]', el).find(isTitle);
    let prev = el.previousElementSibling;
    for (let i = 0; !tA && prev && i < 2; i++, prev = prev.previousElementSibling) tA = $$('a[href]', prev).find(isTitle);
    if (!tA) return null;

    const imgs = $$('img', el).map(imgSrc).filter(Boolean);
    if (!imgs.length) imgs.push(...deepImage(el));
    const text = txt(el);
    const f = fieldsFrom(text);

    let date = '';
    const dEl = $$('*', el).find(n => n.children.length <= 3 && txt(n).length < 14 && new RegExp(`^\\d{1,2}\\s*(${MONTHS})`, 'i').test(txt(n)));
    if (dEl) {
      const m = txt(dEl).match(new RegExp(`^(\\d{1,2})\\s*(${MONTHS})`, 'i'));
      date = `${m[1]} ${m[2].toLowerCase()}`;
    }
    const com = (text.match(/(\d+)\s*ком/i) || [])[1] || '';
    const tagEl = $$('*', el).find(n => !n.children.length && /^(D\+S|D|S|SUB|DUB)$/i.test(txt(n)));
    const added = (text.match(/додано\s+([^:]{2,40}?)(?=\s*(рік|серій|категорія|переклад|$))/i) || [])[1] || '';

    let cats = [];
    const catNode = textNodes(/категорія/i, el)[0];
    if (catNode) {
      const stop = /рік\s+виходу|серій|переклад|ролі\s+озвучували|студія|опис|режисер|автор|жанр\s*:|країна|тип\s*:|статус/i;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      w.currentNode = catNode;
      const seen = new Set();
      let n, guard = 0;
      while ((n = w.nextNode()) && guard++ < 200) {
        const a = n.parentElement && n.parentElement.closest('a[href]');
        if (!a && stop.test(n.nodeValue)) break;
        if (a && el.contains(a) && !seen.has(a) && txt(a).length < 30) { seen.add(a); cats.push({ label: txt(a), href: a.href }); }
      }
    }
    if (!cats.length && f.cat) cats = f.cat.split(/\s*,\s*/).filter(Boolean).map(label => ({ label }));

    const eps = (f.eps || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
    return {
      title: txt(tA),
      href: tA.href,
      poster: imgs[0] || '',
      date,
      com,
      tag: tagEl ? txt(tagEl) : '',
      added: clean(added),
      year: (f.year || '').match(/\d{4}/)?.[0] || '',
      eps,
      epsFull: f.eps || '',
      cats: cats.slice(0, 6),
      tr: (f.tr || '').slice(0, 120),
      desc: (f.desc || '').replace(/\s*(детальніше|читати далі|дивитись онлайн).*$/i, '').replace(/\s*\d+\s*ком\.?.*$/i, '').slice(0, 420)
    };
  }

  const SIDE = [
    { re: /аніме за жанром/i, title: 'Жанри', chips: true },
    { re: /аніме за роками/i, title: 'Роки', chips: true },
    { re: /нова ман[ґг]а/i, title: 'Нова манґа' },
    { re: /нові колекції/i, title: 'Нові колекції' },
    { re: /обговорення аніме/i, title: 'Обговорення' },
    { re: /субтитровані новинки/i, title: 'Субтитровані новинки' },
    { re: /нові статті/i, title: 'Нові статті' },
    { re: /^\s*anime tube\s*$/i, title: 'Anime Tube' },
    { re: /анімешні новини/i, title: 'Анімешні новини' },
    { re: /останні коментарі|нові коментарі/i, title: 'Коментарі' },
    { re: /аніме календар/i, title: 'Аніме-календар' },
    { re: /[iі]нформац[iі]я про сайт/i, title: 'Про сайт' }
  ];

  const prettyTitle = t => {
    t = clean(t).replace(/[:•»]+$/, '');
    if (!t) return 'Блок';
    if (t === t.toUpperCase()) t = t.charAt(0) + t.slice(1).toLowerCase();
    return t.length > 34 ? t.slice(0, 32) + '…' : t;
  };

  function genericSide(mainEl, used) {
    if (!mainEl) return [];
    const isStoryish = el => /рік\s+виходу/i.test(el.textContent);
    let cols = [];
    for (let cur = mainEl, i = 0; cur && cur.parentElement && cur !== document.body && i < 8; cur = cur.parentElement, i++) {
      cols = [...cur.parentElement.children].filter(sib => sib !== cur && !/^(SCRIPT|STYLE|LINK)$/.test(sib.tagName)
        && !isStoryish(sib) && !/найкраще/i.test(sib.textContent) && !/головна[\s\S]{0,80}аніме/i.test(txt(sib)) && $$('a[href]', sib).length >= 5 && txt(sib).length > 150 && getComputedStyle(sib).display !== 'none');
      if (cols.length) break;
    }
    const out = [];
    const sig = k => k.tagName + '.' + (typeof k.className === 'string' ? k.className.trim().split(/\s+/)[0] : '');
    const isDateish = t => new RegExp(`^\\d{0,2}\\s*(${MONTHS})[а-яіїє]*\\.?$|^\\d{1,2}$`, 'i').test(clean(t));
    const inRepeated = (n, blk) => {
      for (let e = n; e && e !== blk; e = e.parentElement) {
        const p = e.parentElement;
        if (!p) break;
        const same = [...p.children].filter(c => sig(c) === sig(e) && c.querySelector && c.querySelector('a[href]'));
        if (same.length >= 2) return true;
      }
      return false;
    };
    const headOf = blk => $$('h1, h2, h3, h4, h5, [class*="title"], [class*="head"], b, strong', blk)
      .find(n => { const t = txt(n); if (inRepeated(n, blk)) return false; return t.length > 2 && t.length < 44 && !n.closest('a') && !isDateish(t) && !/^\d+(\s*(аніме|ман[ґг]а))?$/i.test(t) && !/^(аніме|ман[ґг]а)$/i.test(t); });
    const headLike = el => el && !el.querySelector('a[href], img, iframe, video') && el.children.length <= 3 && txt(el).length > 2 && txt(el).length < 44;
    for (let col of cols) {
      while (col.children.length === 1) col = col.children[0];
      const units = [];
      let run = [];
      const flush = () => { if (run.length >= 3) units.push(run); else units.push(...run); run = []; };
      for (const k of [...col.children]) {
        if (/^(SCRIPT|STYLE|LINK|BR)$/.test(k.tagName)) continue;
        const headless = !headOf(k) && !!k.querySelector('a[href]');
        if (headless && run.length && sig(k) === sig(run[0])) run.push(k);
        else { flush(); if (headless) run = [k]; else units.push(k); }
      }
      flush();
      for (const unit of units) {
        if (Array.isArray(unit)) {
          if (unit.some(u => used.some(x => x.contains(u) || u.contains(x)))) continue;
          const prev = unit[0].previousElementSibling;
          const raw = headLike(prev) ? txt(prev) : '';
          out.push({ title: prettyTitle(raw || 'Новини'), raw, chips: false, block: unit[0], items: unit, head: prev || unit[0] });
          used.push(...unit);
          continue;
        }
        const blk = unit;
        if (used.some(u => u.contains(blk) || blk.contains(u))) continue;
        if ($$('a[href]', blk).length < 2 && !$('img, iframe', blk)) continue;
        if (getComputedStyle(blk).display === 'none') continue;
        let head = headOf(blk);
        if (!head) {
          const prev = blk.previousElementSibling;
          if (headLike(prev)) head = prev;
        }
        const links = $$('a[href]', blk);
        const words = links.reduce((a, l) => a + clean(txt(l)).split(' ').length, 0) / Math.max(1, links.length);
        const chips = links.length >= 8 && !$('img', blk) && words <= 1.7;
        const raw = head ? txt(head) : '';
        const guess = chips ? 'Категорії'
          : links.some(l => /\/user\/|do=lastcomments|comments/i.test(l.getAttribute('href'))) ? 'Обговорення'
          : (links.some(l => /youtu\.?be|vimeo/i.test(l.getAttribute('href'))) || $('iframe, video', blk)) ? 'Відео'
          : /\d+\s*аніме/i.test(txt(blk)) ? 'Колекції'
          : links.some(l => /ман[ґг]а|manga/i.test(l.getAttribute('href'))) ? 'Манґа'
          : 'Ще на AniTube';
        out.push({ title: prettyTitle(raw || guess), raw, chips, block: blk, head: head || blk });
        used.push(blk);
      }
    }
    return out;
  }

  function extractSide(exclude) {
    const blocks = [];
    const used = [];
    for (const def of SIDE) {
      const others = SIDE.filter(d => d !== def);
      const nodes = textNodes(def.re).filter(tn => !exclude.some(x => x && x.contains(tn)));
      const shown = n => { for (let e = n.parentElement; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).display === 'none') return false; return true; };
      nodes.sort((a, b) => shown(b) - shown(a));
      for (const tn of nodes) {
        let block = null;
        for (let el = tn.parentElement, i = 0; el && el !== document.body && i < 6; el = el.parentElement, i++) {
          const t = el.textContent;
          if (others.some(o => o.re.test(t) && !o.re.test(tn.nodeValue))) break;
          if (/рік\s+виходу/i.test(t)) break;
          const links = $$('a[href]', el).length;
          const media = $$('img, iframe', el).length;
          if ((links >= 4 || media >= 2) && clean(t).length > clean(tn.nodeValue).length + 20) { block = el; break; }
        }
        if (!block || used.some(u => u.contains(block) || block.contains(u))) continue;
        if (getComputedStyle(block).display === 'none' && !def.chips) continue;
        let head = tn.parentElement;
        while (head.parentElement && head.parentElement !== block && txt(head.parentElement).length < 60) head = head.parentElement;
        used.push(block);
        blocks.push({ ...def, block, head });
        break;
      }
    }
    const generic = genericSide(exclude.find(x => x && x.nodeType === 1 && x.id === 'dle-content') || exclude[0], used);
    const rest = [];
    for (const g of generic) {
      const named = blocks.find(b => b.re && b.re.test(g.raw));
      if (named) { named.block = g.block; named.head = g.head; }
      else rest.push(g);
    }
    return blocks.concat(rest);
  }

  function extractPages(scope) {
    const isPage = a => /\/page\/\d+\/?([?#]|$)|[?&](cstart|page)=\d+/.test(a.getAttribute('href') || '');
    const okBox = el => el && !/рік\s+виходу/i.test(el.textContent) && txt(el).length < 400;
    let box = $$('.navigation, .pagination, .pagi-nav, .navigation-pages, #pagination, .pages, .page-nav, [class*="pagin"], [class*="navig"]', scope)
      .find(el => okBox(el) && $$('a[href]', el).some(isPage));
    if (!box) {
      const links = $$('a[href]', scope).filter(a => isPage(a) && /^\d+$/.test(txt(a)) && !a.closest('#atp-root'));
      if (links.length < 1) return null;
      box = links[0].parentElement;
      while (box && !links.every(a => box.contains(a))) box = box.parentElement;
      if (!okBox(box)) return null;
    }
    const items = [];
    const w = document.createTreeWalker(box, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (n.nodeType === 1 && n.tagName === 'A') {
        const t = txt(n), hint = t + ' ' + (n.title || '') + ' ' + n.className;
        if (/^\d+$/.test(t)) items.push({ label: t, href: n.href });
        else if (/^(…|\.\.\.)$/.test(t)) items.push({ label: '…' });
        else if (/наст|next|»|→|вперед/i.test(hint)) items.push({ label: '›', href: n.href });
        else if (/попер|prev|«|←|назад/i.test(hint)) items.push({ label: '‹', href: n.href });
      } else if (n.nodeType === 3 && !n.parentElement.closest('a')) {
        clean(n.nodeValue).split(' ').forEach(p => {
          if (/^\d+$/.test(p)) items.push({ label: p, current: true });
          else if (/^(…|\.\.\.)$/.test(p)) items.push({ label: '…' });
        });
      }
    }
    const nums = items.filter(i => /^\d+$/.test(i.label));
    return nums.length > 1 ? items : null;
  }

  // ---------- build ----------

  function proxyClick(orig, fallbackHref) {
    return e => {
      e.preventDefault();
      if (!orig) { if (fallbackHref) location.href = fallbackHref; return; }
      const href = orig.getAttribute('href') || '';
      if (href && !/^(#|javascript:)/i.test(href) && !orig.onclick && !orig.getAttribute('onclick')) { location.href = orig.href; return; }
      orig.click();
      setTimeout(() => {
        const inp = $('input[name="login_name"], input[name="login"]');
        const form = inp && inp.closest('form');
        if (form && form.closest('[data-atp-hidden]')) openLogin(form);
      }, 80);
    };
  }

  let modal;
  function openModal(node, own) {
    if (!modal) {
      modal = h('div', { class: 'atp-modal', hidden: true, onclick: e => { if (e.target === modal) modal.hidden = true; } }, h('div', { class: 'atp-modal-card' }));
      $('#atp-root').append(modal);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal) modal.hidden = true; });
    }
    const card = modal.firstChild;
    card.classList.toggle('atp-moved', !own);
    if (!card.contains(node)) { card.textContent = ''; card.append(own ? node : take(node)); }
    $$('.atp-modal-x', card).forEach(x => x.remove());
    card.append(h('button', { type: 'button', class: 'atp-modal-x', 'aria-label': 'Закрити', onclick: () => { modal.hidden = true; } }, '×'));
    modal.hidden = false;
    if (!own) recolor(card);
  }

  function openLogin(form) {
    const userIn = $('input[name="login_name"], input[name="login"]:not([type="hidden"]):not([type="submit"])', form);
    const passIn = $('input[type="password"]', form);
    const remember = $('input[type="checkbox"]', form);
    const submitBtn = $('[type="submit"], button, input[type="image"]', form);
    const reg = $$('a[href]').find(a => /do=register|реєстрац/i.test(a.getAttribute('href') + ' ' + txt(a)));
    const lost = $$('a[href]').find(a => /lostpassword|забули|відновити/i.test(a.getAttribute('href') + ' ' + txt(a)));
    const err = h('div', { class: 'atp-login-err', hidden: true });
    const u = h('input', { type: 'text', autocomplete: 'username', placeholder: 'Нікнейм або email', required: true });
    const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Пароль', required: true });
    const eye = h('button', { type: 'button', class: 'atp-eye', title: 'Показати пароль', onclick: () => { pw.type = pw.type === 'password' ? 'text' : 'password'; eye.classList.toggle('on'); } }, '👁');
    const rem = remember ? h('input', { type: 'checkbox', checked: remember.checked ? true : null }) : null;
    const go = h('button', { type: 'submit', class: 'atp-btn is-primary atp-login-go' }, icon('user'), h('span', {}, 'Увійти'));
    const ui = h('form', { class: 'atp-login', onsubmit: e => {
      e.preventDefault();
      if (!userIn || !passIn) { err.textContent = 'Форму входу на сайті не знайдено'; err.hidden = false; return; }
      go.disabled = true; go.lastChild.textContent = 'Входимо…';
      const post = document.createElement('form');
      post.method = 'post';
      post.action = form.getAttribute('action') ? form.action : location.href.split('#')[0];
      post.style.display = 'none';
      const add = (name, value) => { if (!name) return; const i = document.createElement('input'); i.type = 'hidden'; i.name = name; i.value = value; post.append(i); };
      for (const el of form.elements) {
        if (!el.name || el === userIn || el === passIn) continue;
        if ((el.type === 'checkbox' || el.type === 'radio') && !(el === remember ? rem && rem.checked : el.checked)) continue;
        if (/^(submit|button|image|reset)$/i.test(el.type) && el.name !== 'login') continue;
        add(el.name, el.value);
      }
      add(userIn.name, u.value);
      add(passIn.name, pw.value);
      if (!post.querySelector('[name="login"]')) add('login', 'submit');
      document.body.append(post);
      HTMLFormElement.prototype.submit.call(post);
    } },
      h('div', { class: 'atp-login-head' },
        h('span', { class: 'atp-logo-mark', html: ICON.play }),
        h('div', {}, h('div', { class: 'atp-login-title' }, 'Вхід на AniTube'), h('div', { class: 'atp-login-sub' }, 'Коментарі, закладки й історія переглядів'))
      ),
      h('label', { class: 'atp-field' }, h('span', {}, 'Логін'), u),
      h('label', { class: 'atp-field' }, h('span', {}, 'Пароль'), h('span', { class: 'atp-pw' }, pw, eye)),
      h('div', { class: 'atp-login-row' },
        rem ? h('label', { class: 'atp-check' }, rem, h('span', {}, 'Запам\'ятати мене')) : h('span'),
        lost ? h('a', { href: '#', onclick: e => { e.preventDefault(); modal.hidden = true; lost.click(); } }, 'Забули пароль?') : null
      ),
      err,
      go,
      (() => {
        const soc = $$('a[href]').filter(x => !x.closest('#atp-root') && /вхід через|oauth|social|soc_auth|do=auth-social|provider=/i.test((x.title || '') + ' ' + x.href + ' ' + x.className));
        const pick = re => soc.find(x => re.test(x.href + ' ' + (x.title || '') + ' ' + x.className));
        const fbA = pick(/facebook|мордокниг|fb/i), goA = pick(/google|гуу+гл/i);
        if (!fbA && !goA) return null;
        const go = (a, e) => { e.preventDefault(); const href = a.getAttribute('href') || ''; if (/^(#|javascript:)/i.test(href)) a.click(); else location.href = a.href; };
        return h('div', { class: 'atp-soc' },
          h('div', { class: 'atp-soc-or' }, h('span', {}, 'або')),
          h('div', { class: 'atp-soc-row' },
            goA ? h('a', { class: 'atp-btn atp-soc-btn', href: goA.href, onclick: e => go(goA, e) }, h('span', { class: 'atp-soc-ic is-g' }, 'G'), h('span', {}, 'Google')) : null,
            fbA ? h('a', { class: 'atp-btn atp-soc-btn', href: fbA.href, onclick: e => go(fbA, e) }, h('span', { class: 'atp-soc-ic is-f' }, 'f'), h('span', {}, 'Facebook')) : null
          )
        );
      })(),
      reg ? h('div', { class: 'atp-login-foot' }, 'Ще немає акаунта? ', h('a', { href: '#', onclick: e => { e.preventDefault(); modal.hidden = true; reg.click(); } }, 'Реєстрація')) : null
    );
    openModal(ui, true);
    setTimeout(() => u.focus(), 50);
  }

  function header(menu, auth) {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const nav = h('div', { class: 'atp-nav' }, menu.map(m => {
      let p = '/';
      try { p = new URL(m.href).pathname.replace(/\/+$/, '') || '/'; } catch {}
      const active = p === '/' ? path === '/' || /^\/page\//.test(path) : path.startsWith(p);
      return h('a', { href: m.href, class: active ? 'is-active' : null, title: m.label }, icon(m.ic, 'atp-ic'), h('span', { class: 'atp-label' }, m.label));
    }));
    const story = (new URLSearchParams(location.search).get('story')) || '';
    const search = h('form', { class: 'atp-search', method: 'get', action: '/index.php' },
      h('input', { type: 'hidden', name: 'do', value: 'search' }),
      h('input', { type: 'hidden', name: 'subaction', value: 'search' }),
      icon('search'),
      h('input', { type: 'search', name: 'story', value: story, placeholder: 'Пошук аніме, манґи, статей…', autocomplete: 'off' })
    );
    const rnd = $$('a[href]').find(a => /random|rand/i.test(a.getAttribute('href')) || /випадков|random/i.test(a.title));
    const actions = h('div', { class: 'atp-actions' },
      h('span', { class: 'atp-bell-slot' }),
      rnd ? h('a', { class: 'atp-icon-btn', href: rnd.href, title: 'Випадкове аніме', html: ICON.shuffle }) : null,
      auth.logged
        ? [
            auth.profile ? h('a', { class: 'atp-btn', href: auth.profile.href, title: 'Профіль' }, icon('user', 'atp-ic'), h('span', {}, txt(auth.profile) || 'Профіль')) : null,
            h('a', { class: 'atp-btn', href: auth.logout.href, title: 'Вийти' }, icon('logout', 'atp-ic'), h('span', {}, 'Вийти'))
          ]
        : [
            h('a', { class: 'atp-btn', title: 'Реєстрація', href: (auth.register && /^https?:/.test(auth.register.href) && !/#$/.test(auth.register.href)) ? auth.register.href : '/index.php?do=register' }, icon('userplus', 'atp-ic atp-ic-reg'), h('span', {}, 'Реєстрація')),
            h('a', { class: 'atp-btn is-primary', href: '#', title: 'Увійти', onclick: proxyClick(auth.login) }, icon('user', 'atp-ic'), h('span', {}, 'Увійти'))
          ]
    );
    return h('div', { class: 'atp-header' },
      h('div', { class: 'atp-wrap atp-bar' },
        h('a', { class: 'atp-logo', href: '/' }, h('span', { class: 'atp-logo-mark', html: ICON.play }), h('span', {}, 'AniTube', h('b', {}, '+'))),
        nav, search, actions
      )
    );
  }

  function poster(src, badges) {
    return h('div', { class: 'atp-poster' },
      src ? h('img', { src, loading: 'lazy', alt: '' }) : null,
      badges
    );
  }

  function seasonSection(season) {
    const row = h('div', { class: 'atp-row' }, season.items.map(it =>
      h('a', { class: 'atp-tile', href: it.href, title: it.title },
        poster(it.img),
        h('div', { class: 'atp-tile-title' }, it.title)
      )
    ));
    const step = dir => () => row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: 'smooth' });
    return h('div', { class: 'atp-season' },
      h('div', { class: 'atp-head' },
        h('h2', {}, season.title),
        h('span', { class: 'atp-sub' }, 'за місяць'),
        h('span', { class: 'atp-spacer' }),
        h('div', { class: 'atp-row-nav' },
          h('button', { class: 'atp-icon-btn', type: 'button', onclick: step(-1), html: ICON.left, 'aria-label': 'Назад' }),
          h('button', { class: 'atp-icon-btn', type: 'button', onclick: step(1), html: ICON.right, 'aria-label': 'Вперед' })
        )
      ),
      row
    );
  }

  function heroSection(season) {
    const items = season.items.slice(0, 6);
    let i = 0;
    const bg = h('div', { class: 'atp-hero-bg' });
    const img = h('img', { alt: '' });
    const pLink = h('a', { class: 'atp-hero-poster' }, img);
    const kicker = h('span', { class: 'atp-hero-kicker' });
    const title = h('h1', { class: 'atp-hero-title' });
    const watch = h('a', { class: 'atp-btn is-primary' }, icon('play'), h('span', {}, 'Дивитись'));
    const thumbs = h('div', { class: 'atp-hero-thumbs' }, items.map((it, k) =>
      h('button', { type: 'button', title: it.title, onclick: () => show(k) }, h('img', { src: it.img, alt: '' }))
    ));
    function show(k) {
      i = k;
      const it = items[k];
      bg.style.backgroundImage = `url("${it.img}")`;
      img.src = it.img;
      pLink.href = watch.href = it.href;
      title.textContent = it.title;
      kicker.textContent = `#${k + 1} · ${season.title.toLowerCase()}`;
      [...thumbs.children].forEach((b, j) => b.classList.toggle('on', j === k));
    }
    show(0);
    const sec = h('div', { class: 'atp-hero' },
      bg,
      h('div', { class: 'atp-hero-in' },
        pLink,
        h('div', { class: 'atp-hero-text' },
          kicker, title,
          h('p', { class: 'atp-hero-sub' }, 'Найпопулярніше на AniTube за останній місяць. Дивись українською з озвучкою або субтитрами.'),
          h('div', { class: 'atp-hero-actions' },
            watch,
            h('button', { class: 'atp-btn', type: 'button', onclick: () => show((i + 1) % items.length) }, h('span', {}, 'Наступне'), icon('right'))
          )
        ),
        thumbs
      )
    );
    timers.push(setInterval(() => { if (!document.hidden && !sec.matches(':hover') && /^(hero|cinema)$/.test(html.dataset.atpPos)) show((i + 1) % items.length); }, 8000));
    return sec;
  }

  const MON = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  const MON_FULL = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  function dayLabel(k) {
    const m = (k || '').match(/^(\d{1,2})\s*(\S+)/);
    if (!m) return { main: 'Раніше', sub: '' };
    const d = +m[1], mi = MON.indexOf(m[2].slice(0, 3));
    const full = mi >= 0 ? `${d} ${MON_FULL[mi]}` : k;
    const now = new Date(), y = new Date(now - 864e5);
    if (d === now.getDate() && mi === now.getMonth()) return { main: 'Сьогодні', sub: full };
    if (d === y.getDate() && mi === y.getMonth()) return { main: 'Вчора', sub: full };
    return { main: full, sub: '' };
  }
  const plural = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'оновлення' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'оновлення' : 'оновлень')}`;

  const GROUPED = { timeline: 'grid', cinema: 'row' };
  function regroup(r) {
    const grid = $('.atp-grid-main', r);
    if (!grid) return;
    const mode = GROUPED[S.pos];
    let groups = $('.atp-groups', r);
    if (groups && groups.dataset.mode === mode) return;
    if (groups) { cardOrder.forEach(c => grid.append(c)); groups.remove(); }
    grid.style.display = '';
    if (!mode) return;
    const by = new Map();
    for (const c of cardOrder) {
      const k = c.dataset.date || '';
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(c);
    }
    groups = h('div', { class: 'atp-groups', 'data-mode': mode });
    for (const [k, cards] of by) {
      const lbl = dayLabel(k);
      const list = h('div', { class: mode === 'row' ? 'atp-row atp-row-cards' : 'atp-grid' }, cards);
      const step = dir => () => list.scrollBy({ left: dir * list.clientWidth * 0.8, behavior: 'smooth' });
      groups.append(h('div', { class: 'atp-group' },
        h('div', { class: 'atp-group-head' },
          h('h3', {}, lbl.main),
          lbl.sub ? h('span', { class: 'atp-sub' }, lbl.sub) : null,
          h('span', { class: 'atp-count' }, plural(cards.length)),
          h('span', { class: 'atp-spacer' }),
          mode === 'row' ? h('div', { class: 'atp-row-nav' },
            h('button', { class: 'atp-icon-btn', type: 'button', onclick: step(-1), html: ICON.left, 'aria-label': 'Назад' }),
            h('button', { class: 'atp-icon-btn', type: 'button', onclick: step(1), html: ICON.right, 'aria-label': 'Вперед' })
          ) : null
        ),
        list
      ));
    }
    grid.after(groups);
    grid.style.display = 'none';
  }

  let activeTab = 0;
  function buildTabs(r) {
    const box = $('.atp-tabbox', r);
    if (!box) return;
    const nav = $('.atp-tabbox-nav', box);
    const panels = [...$('.atp-tabbox-panels', box).children];
    nav.textContent = '';
    box.classList.toggle('is-empty', !panels.length);
    if (!panels.length) return;
    activeTab = Math.min(activeTab, panels.length - 1);
    panels.forEach((p, i) => {
      p.classList.toggle('is-active', i === activeTab);
      nav.append(h('button', {
        type: 'button', class: i === activeTab ? 'on' : null,
        onclick: () => { activeTab = i; buildTabs(r); }
      }, txt($('.atp-box-head', p))));
    });
  }

  function arrange() {
    const r = $('#atp-root');
    if (!r) return;
    const slot = {
      L: $('.atp-side-l', r), R: $('.atp-side-r', r), B: $('.atp-bottom', r),
      T: $('.atp-strip-in', r), TB: $('.atp-tabbox-panels', r)
    };
    const map = {
      right: () => slot.R, left: () => slot.L, dock: nav => nav ? slot.L : slot.R,
      hero: () => slot.B, focus: nav => nav ? slot.T : slot.B,
      magazine: () => slot.R, wall: () => slot.B, timeline: () => slot.R,
      cinema: () => slot.B, tabs: () => slot.TB, duo: () => slot.R, table: () => slot.R
    };
    const pick = map[S.pos] || map.right;
    const boxes = $$('.atp-box', r);
    const noNav = !boxes.some(b => b.dataset.kind === 'nav');
    boxes.forEach((box, i) => {
      let to = pick(box.dataset.kind === 'nav');
      if (S.pos === 'dock' && noNav) to = i % 2 ? slot.R : slot.L;
      if (box.parentElement !== to) to.append(box);
    });
    const has = el => !!el.querySelector('.atp-box');
    slot.L.classList.toggle('is-empty', !has(slot.L));
    slot.R.classList.toggle('is-empty', !has(slot.R));
    slot.B.classList.toggle('is-empty', !has(slot.B));
    slot.T.parentElement.classList.toggle('is-empty', !has(slot.T));
    buildTabs(r);
    const tb = $('.atp-tabbox', r);
    const hasL = has(slot.L), hasR = has(slot.R) || (tb && !tb.classList.contains('is-empty'));
    const lay = $('.atp-layout', r);
    if (lay) {
      const side = S.pos === 'dock' ? (hasL && hasR ? ['260px', '300px'] : ['320px', '320px']) : ['320px', '320px'];
      lay.style.gridTemplateColumns = S.showSidebar === false ? 'minmax(0, 1fr)'
        : [hasL ? side[0] : null, 'minmax(0, 1fr)', hasR ? side[1] : null].filter(Boolean).join(' ');
    }
    regroup(r);
  }

  function linksBetween(scope, startRe, stopRe) {
    const start = textNodes(startRe, scope)[0];
    if (!start) return [];
    const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    w.currentNode = start;
    const out = [], seen = new Set();
    let n, g = 0;
    while ((n = w.nextNode()) && g++ < 200) {
      const a = n.parentElement && n.parentElement.closest('a[href]');
      if (!a && stopRe.test(n.nodeValue)) break;
      if (a && !seen.has(a) && txt(a).length < 40) { seen.add(a); out.push({ label: txt(a), href: a.href }); }
    }
    return out;
  }

  let PRESENCE = null;
  let epInfoFn = null;
  let playerState = null;
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.__atp !== 'player' || typeof d.t !== 'number') return;
    playerState = { t: d.t, d: d.d, p: !!d.p, at: Date.now() };
  });

  const sendBg = msg => { try { const r = api.runtime.sendMessage(msg); if (r && r.catch) r.catch(() => {}); } catch {} };
  let lastSent = '', lastSentAt = 0;
  function presenceTick() {
    if (!PRESENCE || !S.enabled || !S.discord) return;
    const ep = epInfoFn ? epInfoFn() : { ep: '', total: 0, team: '', kind: '' };
    const ps = playerState && Date.now() - playerState.at < 8000 ? playerState : null;
    const data = {
      title: PRESENCE.title, url: PRESENCE.url, poster: PRESENCE.poster,
      episode: ep.ep, total: ep.total || 0, team: ep.team, kind: ep.kind,
      position: ps ? Math.floor(ps.t + (ps.p ? 0 : (Date.now() - ps.at) / 1000)) : null,
      duration: ps && isFinite(ps.d) ? Math.floor(ps.d) : null,
      paused: ps ? ps.p : null,
      clientId: S.discordClientId || '1582268036214423685', showButton: S.discordButton !== false, display: S.discordDisplay || 'name'
    };
    const key = JSON.stringify({ ...data, position: data.position == null ? null : Math.round(data.position / 10) });
    if (key === lastSent && Date.now() - lastSentAt < 15000) return;
    lastSent = key; lastSentAt = Date.now();
    sendBg({ type: 'atp-presence', data });
  }
  setInterval(presenceTick, 3000);
  window.addEventListener('pagehide', () => { if (PRESENCE && S.discord) sendBg({ type: 'atp-presence-clear' }); });

  function parseFranchise(scope, info) {
    const nodes = textNodes(/рік\s+випуску/i, scope).filter(n => !(info && info.contains(n)));
    if (nodes.length < 2) return [];
    const re = /рік\s+випуску/gi;
    const roots = [];
    for (const n of nodes) {
      let el = n.parentElement;
      while (el.parentElement && el.parentElement !== scope && (stxt(el.parentElement).match(re) || []).length === 1) el = el.parentElement;
      if (!roots.includes(el)) roots.push(el);
    }
    return roots.map(el => {
      const a = $$('a[href]', el).find(x => txt(x).length > 2) || $('a[href]', el);
      const full = stxt(el);
      const year = (full.match(/рік\s+випуску(?:\s+аніме)?\s*:?\s*(\d{4})/i) || [])[1] || '';
      const EPS = /серій\s*:?\s*(\d+(?:\s*(?:з|із|of|\/)\s*\d+)?)(?:\s*\([^)]{0,30}\))?/i;
      const eps = ((full.match(EPS) || [])[1] || '').replace(/\s+/g, ' ');
      const tag = $$('*', el).map(e => !e.children.length && txt(e)).find(t => t && /^(D\+S|DUB|SUB|D|S)$/i.test(t)) || '';
      const title = a ? clean(txt(a)) : '';
      let desc = full.replace(title, ' ').replace(/рік\s+випуску(?:\s+аніме)?\s*:?\s*\d{4}/i, ' ').replace(EPS, ' ');
      if (tag) desc = desc.replace(tag, ' ');
      return { title, href: a ? a.href : '', src: $$('img', el).map(imgSrc).find(Boolean) || deepImage(el)[0] || '', year, eps, tag, desc: clean(desc).slice(0, 220) };
    }).filter(x => x.title && x.href);
  }

  function franchiseList(items) {
    const here = location.href.split('#')[0];
    return h('div', { class: 'atp-fr' }, items.map(it =>
      h('a', { class: 'atp-fr-item' + (it.href === here ? ' is-here' : ''), href: it.href },
        h('span', { class: 'atp-fr-img' }, it.src ? h('img', { src: it.src, alt: '', loading: 'lazy' }) : null),
        h('span', { class: 'atp-fr-body' },
          h('span', { class: 'atp-fr-title' }, it.title, it.href === here ? h('span', { class: 'atp-fr-here' }, 'ви тут') : null),
          h('span', { class: 'atp-fr-meta' }, [it.year, it.eps && `${it.eps} еп.`].filter(Boolean).join(' · '), it.tag ? h('span', { class: 'atp-fr-tag' }, it.tag) : null),
          it.desc ? h('span', { class: 'atp-fr-desc' }, it.desc) : null
        )
      )
    ));
  }

  // widgets the site injects later (watch status, watch-together, franchise)
  function adoptWidgets() {
    const r = $('#atp-root');
    if (!r || !$('.atp-watch', r)) return;
    const pools = [...$$('body > [data-atp-hidden]'), ...$$('.atp-rest', r)];
    const find = test => {
      for (const pool of pools) {
        const el = [...pool.getElementsByTagName('*')].find(test);
        if (el) return el;
      }
      return null;
    };
    const slotS = $('.atp-slot-status', r);
    if (slotS && !slotS.children.length) {
      let el = find(e => e.children.length && !e.querySelector('img, video, iframe') && /без\s+статусу/i.test(e.textContent) && /покинуто|відкладено|переглядаю/i.test(e.textContent) && e.textContent.length < 260);
      if (el) {
        while (el.parentElement && !el.parentElement.hasAttribute('data-atp-hidden') && el.parentElement.textContent.length < 300 && !el.parentElement.querySelector('img')) el = el.parentElement;
        slotS.append(h('div', { class: 'atp-moved atp-raw atp-status-in' }, take(el)));
        recolor(slotS);
      }
    }
    const slotT = $('.atp-slot-together', r);
    if (slotT && slotT.classList.contains('is-empty')) {
      const rated = t => /\d+(?:[.,]\d+)?\s*\/\s*10/.test(t);
      const tg = e => /спільн[а-яіїєґ]*\s+перегляд|дивитис[ья]\s+разом/i.test(e.textContent) && e.textContent.length < 600 && !rated(e.textContent) && !!e.querySelector('button, a, [onclick]');
      let el = find(tg);
      if (!el) for (const m of $$('.atp-watch .atp-moved', r)) {
        if (m.closest('.atp-slot-together')) continue;
        el = [...m.getElementsByTagName('*')].find(tg);
        if (el) break;
      }
      if (el) {
        const stop = p => !p || p.hasAttribute('data-atp-hidden') || p.classList.contains('atp-moved') || rated(p.textContent) || p.textContent.length >= 700;
        while (!stop(el.parentElement)) el = el.parentElement;
        slotT.classList.remove('is-empty');
        for (const t of [el, ...el.getElementsByTagName('*')]) if (t.children.length === 0 && /^\s*спільн[а-яіїєґ]*\s+перегляд\s*$/i.test(t.textContent)) t.setAttribute('data-atp-dup', '');
        slotT.append(h('div', { class: 'atp-head' }, h('h2', {}, 'Спільний перегляд')), h('div', { class: 'atp-together atp-moved' }, take(el)));
        recolor(slotT);
      }
    }
    const slotF = $('.atp-slot-franchise', r);
    if (slotF && slotF.classList.contains('is-empty')) {
      for (const pool of pools) {
        const items = parseFranchise(pool, null);
        if (items.length >= 2) {
          slotF.classList.remove('is-empty');
          slotF.append(h('div', { class: 'atp-head' }, h('h2', {}, 'Франшиза')), franchiseList(items));
          break;
        }
      }
    }
  }

  function buildWatch(content) {
    const lbl = textNodes(/рік\s+виходу/i, content)[0];
    if (!lbl) return null;
    const LBLS = /рік\s+виходу|серій|переклад|ролі\s+озвучували|жанр\s*:|категорія|режисер|студія/gi;
    let info = lbl.parentElement;
    while (info.parentElement && info.parentElement !== content && (stxt(info).match(LBLS) || []).length < 3) info = info.parentElement;
    const f = fieldsFrom(stxt(info));
    const cutField = v => {
      if (!v) return v;
      v = v.split(/\s(?=дивит|опис\s*:|порядок\s+перегляду|хронологія|\d+\.\s+[А-ЯІЇЄҐA-Z])/i)[0];
      return v.length > 200 ? v.slice(0, 200).replace(/[,\s][^,]*$/, '') + '…' : v;
    };
    ['year', 'eps', 'tr', 'voices', 'studio', 'dir', 'genre', 'cat'].forEach(k => { if (f[k]) f[k] = cutField(f[k]); });
    const STOP = /рік\s+виходу|серій|переклад|ролі\s+озвучували|студія|опис|режисер|автор|жанр\s*:|категорія|країна|тип\s*:|статус/i;
    const genres = linksBetween(info, /жанр\s*:|категорія/i, STOP);
    const JUNK = /завантаж|торрент|torrent|дивитис[ья]\s+онлайн|коментар|трейлер|плеєр|схож[еі]|рейтинг|увага|інформац/i;
    const TAIL = new Set(['аніме', 'anime', 'українською', 'укр', 'онлайн', 'online', 'дивитися', 'дивитись', 'дивится', 'безкоштовно', 'всі', 'усі', 'серії', 'в', 'у', 'якості', 'хорошій', 'hd', 'на', 'anitube', 'та', 'і']);
    const tidyTitle = t => {
      const w = clean(t).split(' ');
      while (w.length > 1 && TAIL.has(w[w.length - 1].toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))) w.pop();
      while (w.length > 1 && /^(дивитис[ья]|дивится)$/i.test(w[0])) w.shift();
      return w.join(' ').replace(/[\s,:;–—-]+$/, '');
    };
    const fromDoc = tidyTitle(document.title.split(/\s[»|—–]\s|\s[»|]/)[0]);
    const heads = $$('h1, h2', content).map(e => tidyTitle(txt(e))).filter(t => t.length > 1 && t.length < 160 && !JUNK.test(t));
    const title = (fromDoc && !JUNK.test(fromDoc) ? fromDoc : '') || heads[0] || fromDoc || 'Аніме';

    const players = $$('[class*="player" i], [id*="player" i], [class*="playlist" i], [id*="playlist" i]', content)
      .filter(e => !e.contains(info) && !info.contains(e));
    let player = players.find(c => !players.some(o => o !== c && o.contains(c)));
    if (!player) {
      const fr = $$('iframe', content).filter(x => !info.contains(x)).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
      if (fr) { player = fr; while (player.parentElement && player.parentElement !== content && !player.parentElement.contains(info) && stxt(player.parentElement).length < 1500) player = player.parentElement; }
    }
    while (player && player.parentElement && player.parentElement !== content && !player.parentElement.contains(info)
      && /субтитр|озвуч|серія/i.test(stxt(player.parentElement)) && stxt(player.parentElement).length < 2500) player = player.parentElement;

    const comments = $('#dle-comments-list', content) || $$('[id*="comment" i], [class*="comments" i]', content).filter(e => !e.contains(info))
      .sort((a, b) => b.getElementsByTagName('*').length - a.getElementsByTagName('*').length)[0] || null;

    const posterSrc = [...$$('img', info), ...$$('img', content)].map(imgSrc).find(s => s && /uploads|posts|poster|cover/i.test(s))
      || $$('img', content).map(imgSrc).find(Boolean) || '';

    const inside = el => (player && player.contains(el)) || (comments && comments.contains(el));
    const shots = $$('a[href]', content).filter(a => IMG_RE.test(a.getAttribute('href')) && a.querySelector('img') && !inside(a))
      .map(a => ({ href: a.href, src: imgSrc($('img', a)) || a.href })).filter(x => x.src !== posterSrc).slice(0, 12);

    let similar = [];
    const SIM = /схож[еі]\s*аніме|вам\s+може\s+сподобат|рекомендуємо|схожі\s+тайтли/i;
    const simEl = $$('*', content).find(e => e.children.length <= 3 && txt(e).length < 40 && SIM.test(stxt(e)) && !inside(e));
    if (simEl) {
      let box = simEl;
      for (let i = 0; i < 6 && box && box !== content && $$('a[href] img, a[href] [style*="url("]', box).length < 3; i++) box = box.parentElement;
      if (box && box !== content) {
        const seen = new Set();
        similar = $$('a[href]', box).filter(a => {
          if (seen.has(a.href) || !(a.querySelector('img') || txt(a).length > 2)) return false;
          seen.add(a.href); return true;
        }).map(a => {
          let it = a; while (it.parentElement && it.parentElement !== box && $$('a[href]', it.parentElement).every(x => x.href === a.href)) it = it.parentElement;
          const img = $('img', it);
          return { href: a.href, src: imgSrc(img) || deepImage(it)[0] || '', title: clean(a.title || (img && img.alt) || stxt(it)) };
        }).filter(x => x.src && x.title).slice(0, 12);
      }
    }

    let desc = f.desc || '';
    if (!desc) {
      const h = textNodes(/дивитис[ья].{1,80}онлайн/i, content)[0];
      let el = h && h.parentElement;
      for (let i = 0; i < 3 && el && !desc; i++, el = el.parentElement) {
        const nx = el.nextElementSibling;
        if (nx && stxt(nx).length > 80 && !LBLS.test(stxt(nx))) desc = stxt(nx);
        LBLS.lastIndex = 0;
      }
    }
    if (!desc) {
      const cands = $$('div, p', content).filter(e => !inside(e) && !e.contains(info) && !info.contains(e) && e.children.length < 6)
        .map(e => stxt(e)).filter(t => t.length > 120 && t.length < 3000 && !/рік\s+виходу|увага|telegram|фонд/i.test(t));
      desc = cands.sort((a, b) => b.length - a.length)[0] || '';
    }
    const rating = (stxt(content).match(/(\d+(?:[.,]\d)?)\s*\/\s*10(\s*\(\d+\))?/) || [])[0] || '';
    const trailer = $$('a[href]', content).find(a => /youtu\.?be|трейлер/i.test(a.getAttribute('href') + ' ' + txt(a)));

    const row = (label, value) => value ? h('div', { class: 'atp-wf' }, h('span', { class: 'atp-wf-k' }, label), h('span', { class: 'atp-wf-v' }, value)) : null;
    const chipsEl = genres.length ? h('div', { class: 'atp-chips' }, genres.map(g => h('a', { class: 'atp-chip', href: g.href }, g.label))) : null;
    let playerCard = null;
    if (player) {
      const inner = h('div', { class: 'atp-moved atp-raw atp-player-in' }, take(player));
      const eps = () => $$('li, [onclick], [data-id]', inner).filter(e => !e.querySelector('iframe, video') && /серія|епізод|\d+\s*$/i.test(txt(e)) && txt(e).length < 24 && e.offsetParent !== null);
      const cur = list => {
        const i = list.findIndex(e => /(^|\s)(active|selected|current|on)(\s|$)/i.test(e.className));
        return i < 0 ? 0 : i;
      };
      epInfoFn = () => {
        const l = eps();
        const curEl = l.length ? l[cur(l)] : null;
        const actives = $$('.active, .selected, .current', inner).filter(e => !e.querySelector('iframe, video') && e.offsetParent !== null && txt(e).length > 1 && txt(e).length < 40 && !/серія|епізод/i.test(txt(e))).map(e => txt(e));
        const kind = actives.find(t => /субтитр|озвуч/i.test(t)) || '';
        const team = actives.find(t => !/субтитр|озвуч|плеєр|player/i.test(t)) || '';
        return { ep: curEl ? txt(curEl).replace(/\s+/g, ' ') : '', total: l.length, team, kind: /субтитр/i.test(kind) ? 'субтитри' : /озвуч/i.test(kind) ? 'озвучення' : '' };
      };
      const label = h('span', { class: 'atp-ep' });
      const sync = () => { const l = eps(); label.textContent = l.length ? `${txt(l[cur(l)]).replace(/\s+\S*$/, m => /серія/i.test(m) ? m : '')} · ${l.length} всього` : ''; };
      const go = d => () => { const l = eps(); if (!l.length) return; const t = l[Math.min(l.length - 1, Math.max(0, cur(l) + d))]; t.click(); setTimeout(sync, 300); };
      const theater = h('button', { class: 'atp-btn', type: 'button', onclick: () => {
        const on = html.classList.toggle('atp-theater');
        theater.lastChild.textContent = on ? 'Звичайний режим' : 'Кінорежим';
        $('#atp-player').scrollIntoView({ block: 'start' });
      } }, h('span', {}, 'Кінорежим'));
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && html.classList.contains('atp-theater')) theater.click(); });
      inner.addEventListener('click', () => setTimeout(sync, 300));
      playerCard = h('div', { class: 'atp-watch-player', id: 'atp-player' },
        h('div', { class: 'atp-ptools' },
          h('button', { class: 'atp-btn', type: 'button', onclick: go(-1) }, icon('left'), h('span', {}, 'Попередня')),
          h('button', { class: 'atp-btn', type: 'button', onclick: go(1) }, h('span', {}, 'Наступна'), icon('right')),
          label,
          h('span', { class: 'atp-spacer' }),
          theater
        ),
        inner
      );
      const tidy = () => {
        const fr = $('iframe, video', inner);
        if (!fr) return;
        const fb = fr.getBoundingClientRect();
        for (const el of $$('*', inner).slice(0, 800)) {
          if (el === fr || el.contains(fr) || el.hasAttribute('data-atp-ctl')) continue;
          if (el.closest('ul, li') || /серія|плеєр|субтитр|озвуч/i.test(txt(el))) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const cs = getComputedStyle(el);
          const abs = cs.position === 'absolute' || cs.position === 'fixed';
          const thin = r.width <= 60 && r.height >= 12;
          if (!(abs && r.width <= 90 && r.height <= 160) && !thin) continue;
          if (r.bottom < fb.top - 40 || r.top > fb.bottom) continue;
          const cx = r.left + r.width / 2;
          if (cx < fb.left + 24 || cx > fb.right - 24) el.setAttribute('data-atp-ctl', '');
        }
        sync();
      };
      let tidyT;
      const tidySoon = () => { clearTimeout(tidyT); tidyT = setTimeout(tidy, 250); };
      const mo = new MutationObserver(tidySoon);
      mo.observe(inner, { childList: true, subtree: true });
      observers.push(mo);
      window.addEventListener('resize', tidySoon);
      timers.push(setTimeout(tidy, 60), setTimeout(tidy, 1200), setTimeout(tidy, 3500));
    }

    // poster extras: age rating + release date from the site's poster block
    const posterImg = $$('img', content).find(i => imgSrc(i) === posterSrc);
    let pblock = posterImg;
    for (let i = 0; i < 4 && pblock && pblock.parentElement && pblock.parentElement !== content && stxt(pblock.parentElement).length < 260; i++) pblock = pblock.parentElement;
    const ptxt = pblock ? stxt(pblock) : '';
    const age = (ptxt.match(/(?:^|\s)(\d{1,2}\s*\+)(?=\s|$)/) || [])[1] || '';
    const pdate = (ptxt.match(DATE_RE) || [])[0] || '';
    const tags = [...new Map($$('a[href*="/tags/"]', content).filter(a => txt(a).length < 40).map(a => [a.href, { label: txt(a), href: a.href }])).values()].slice(0, 6);
    const crumbsEl = $('#dle-speedbar, .speedbar, [class*="speedbar" i], [class*="breadcrumb" i]');
    const crumbs = crumbsEl ? $$('a[href]', crumbsEl).filter(a => txt(a)).slice(0, 4).map(a => ({ label: txt(a), href: a.href })) : [];

    // site's rating widget (reactions + score) stays live
    let rateEl = null;
    const rn = textNodes(/\d+(?:[.,]\d)?\s*\/\s*10/, content).find(n => !inside(n.parentElement));
    if (rn) {
      rateEl = rn.parentElement;
      for (let i = 0; i < 5 && rateEl.parentElement && rateEl.parentElement !== content && $$('a, li, img, [onclick]', rateEl).length < 5 && stxt(rateEl.parentElement).length < 500; i++) rateEl = rateEl.parentElement;
      if ($$('a, li, img, [onclick]', rateEl).length < 3) rateEl = null;
    }
    const share = (() => {
      const u = encodeURIComponent(location.href.split('#')[0]), t = encodeURIComponent(title);
      const copy = h('button', { class: 'atp-icon-btn', type: 'button', title: 'Скопіювати посилання', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(location.href.split('#')[0]); copy.classList.add('is-ok'); setTimeout(() => copy.classList.remove('is-ok'), 1200); } }, '🔗');
      return h('div', { class: 'atp-share' },
        copy,
        h('a', { class: 'atp-icon-btn', title: 'Telegram', target: '_blank', rel: 'noopener', href: `https://t.me/share/url?url=${u}&text=${t}` }, 'TG'),
        h('a', { class: 'atp-icon-btn', title: 'Facebook', target: '_blank', rel: 'noopener', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` }, 'f'),
        h('a', { class: 'atp-icon-btn', title: 'X', target: '_blank', rel: 'noopener', href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` }, '𝕏')
      );
    })();
    const franchise = parseFranchise(content, info);
    const torrent = $$('a[href]', content).find(a => /торрент|torrent/i.test(txt(a)) || /\.torrent(\?|$)/i.test(a.getAttribute('href')));

    const hero = h('div', { class: 'atp-watch-hero' },
      posterSrc ? h('div', { class: 'atp-watch-bg', style: `background-image:url("${posterSrc}")` }) : null,
      h('div', { class: 'atp-watch-in' },
        posterSrc ? h('div', { class: 'atp-watch-poster' },
          h('img', { src: posterSrc, alt: '' }),
          pdate ? h('span', { class: 'atp-badge is-date' }, pdate) : null,
          age ? h('span', { class: 'atp-badge is-age' }, age.replace(/\s/g, '')) : null,
          h('div', { class: 'atp-slot-status' })
        ) : null,
        h('div', { class: 'atp-watch-info' },
          crumbs.length ? h('div', { class: 'atp-crumbs' }, crumbs.map(c => h('a', { href: c.href }, c.label))) : null,
          h('h1', { class: 'atp-watch-title' }, title),
          h('div', { class: 'atp-meta' }, [f.year && (f.year.match(/\d{4}/) || [f.year])[0], f.eps && `${f.eps.replace(/\s*\(.*?\)/, '')} еп.`, rating && `★ ${rating}`].filter(Boolean).map(m => h('span', {}, m))),
          chipsEl,
          tags.length ? h('div', { class: 'atp-chips atp-tags' }, tags.map(g => h('a', { class: 'atp-chip is-tag', href: g.href }, '#' + g.label))) : null,
          h('div', { class: 'atp-wf-list' },
            row('Режисер', f.dir), row('Студія', f.studio), row('Переклад', f.tr), row('Ролі озвучували', f.voices)
          ),
          desc ? h('p', { class: 'atp-watch-desc' }, desc.slice(0, 900)) : null,
          h('div', { class: 'atp-hero-actions' },
            player ? h('a', { class: 'atp-btn is-primary', href: '#atp-player', onclick: e => { e.preventDefault(); $('#atp-player').scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, icon('play'), h('span', {}, 'Дивитись')) : null,
            trailer ? h('a', { class: 'atp-btn', href: trailer.href, target: '_blank', rel: 'noopener' }, h('span', {}, 'Трейлер')) : null,
            torrent ? h('a', { class: 'atp-btn', href: torrent.href, target: '_blank', rel: 'noopener' }, h('span', {}, 'Торрент')) : null,
            h('span', { class: 'atp-spacer' }),
            share
          ),
          rateEl ? h('div', { class: 'atp-rate' }, h('span', { class: 'atp-rate-k' }, 'Твоя оцінка'), h('div', { class: 'atp-moved atp-raw atp-rate-in' }, take(rateEl))) : null
        )
      )
    );
    const section = (t, body, cls) => h('div', { class: 'atp-watch-sec' + (cls ? ' ' + cls : '') }, h('div', { class: 'atp-head' }, h('h2', {}, t)), body);
    const out = h('div', { class: 'atp-watch' },
      hero,
      playerCard,
      h('div', { class: 'atp-watch-sec atp-slot-together is-empty' }),
      franchise.length ? section('Франшиза', franchiseList(franchise)) : h('div', { class: 'atp-watch-sec atp-slot-franchise is-empty' }),
      shots.length ? section('Кадри', h('div', { class: 'atp-shots' }, shots.map(sh => h('a', { href: sh.href, target: '_blank', rel: 'noopener' }, h('img', { src: sh.src, alt: '', loading: 'lazy' }))))) : null,
      similar.length ? section('Схожі аніме', h('div', { class: 'atp-row' }, similar.map(it => h('a', { class: 'atp-tile', href: it.href, title: it.title }, poster(it.src), h('div', { class: 'atp-tile-title' }, it.title))))) : null,
      comments ? section('Коментарі', h('div', { class: 'atp-skin atp-moved atp-comments' }, take(comments))) : null,
      h('details', { class: 'atp-rest' }, h('summary', {}, 'Інше зі сторінки'), h('div', { class: 'atp-skin atp-moved' }, take(content)))
    );
    PRESENCE = { title, poster: posterSrc, url: location.href.split('#')[0], eps: f.eps || '' };
    timers.push(setTimeout(adoptWidgets, 300), setTimeout(adoptWidgets, 2000), setTimeout(adoptWidgets, 5000));
    return out;
  }

  function findPosts(content) {
    const sig = k => k.tagName + '.' + (typeof k.className === 'string' ? k.className.trim().split(/\s+/)[0] : '');
    const isPost = k => $$('a[href]', k).some(a => /\.html([?#]|$)/.test(a.getAttribute('href') || '')) && stxt(k).length > 40;
    let best = null, bestN = 1;
    for (const el of [content, ...$$('*', content)].slice(0, 2500)) {
      const kids = [...el.children].filter(isPost);
      if (kids.length < 2) continue;
      const counts = {};
      kids.forEach(k => { counts[sig(k)] = (counts[sig(k)] || 0) + 1; });
      const n = Math.max(...Object.values(counts));
      if (n > bestN) { bestN = n; best = { el, sig: Object.keys(counts).find(k => counts[k] === n) }; }
    }
    if (!best) return null;
    return [...best.el.children].filter(k => sig(k) === best.sig && isPost(k));
  }

  function parsePost(el) {
    const links = $$('a[href]', el).filter(a => /\.html([?#]|$)/.test(a.getAttribute('href') || ''));
    const tA = links.find(a => txt(a).length > 3 && !/детальніше|читати|повністю|далі|ком\.?$/i.test(txt(a))) || links[0];
    const titleEl = $('h1, h2, h3, [class*="title" i]', el);
    const title = clean((tA && txt(tA).length > 3 ? txt(tA) : '') || (titleEl && txt(titleEl)) || '');
    const imgs = $$('img', el).map(i => ({ src: imgSrc(i), w: i.getBoundingClientRect().width || +i.getAttribute('width') || 0 })).filter(x => x.src);
    const cover = (imgs.find(x => x.w >= 140) || imgs.sort((a, b) => b.w - a.w)[0] || {}).src || deepImage(el)[0] || '';
    const full = stxt(el);
    const dm = full.match(DATE_RE);
    const com = (full.match(/(\d+)\s*ком/i) || [])[1] || '';
    const views = ((full.match(/переглядів\s*:?\s*([\d\s]+)/i) || [])[1] || '').trim();
    const rm = full.match(/(\d+(?:[.,]\d)?)\s*\/\s*10(?:\s*\((\d+)\))?/) || [];
    const rating = rm[1] ? rm[1] + (rm[2] ? ` (${rm[2]})` : '') : '';
    const author = ((full.match(/(?:релізер|автор)\s*:\s*([^\n]{2,40}?)(?=\s+(?:категорія|переглядів|\d+\s*ком)|$)/i) || [])[1] || '').trim();
    const STOP = /релізер|автор|переглядів|рейтинг|ком\.|детальніше|читати/i;
    let cats = linksBetween(el, /категорія/i, STOP).filter(c => !/детальніше|читати|далі|повністю/i.test(c.label) && c.href !== (tA && tA.href)).slice(0, 3);
    if (!cats.length) { const c = (full.match(/категорія\s*:\s*([^\n]{2,40}?)(?=\s+(?:релізер|переглядів|\d+\s*ком|\d+(?:[.,]\d)?\/10)|$)/i) || [])[1]; if (c) cats = [{ label: c.trim() }]; }
    const blocks = $$('div, p, span', el).filter(n => n.children.length < 8 && !n.querySelector('img'))
      .map(n => stxt(n)).filter(t => t.length > 90 && !/переглядів|категорія|релізер/i.test(t.slice(0, 60)));
    const excerpt = (blocks.sort((a, b) => b.length - a.length)[0] || '').replace(/\s*\(?детальніше\)?\s*$/i, '').replace(/\.{2,}\s*$/, '…');
    return { title, href: tA ? tA.href : '', cover, date: dm ? dm[0] : '', com, views, rating, author, cats, excerpt };
  }

  function postCard(p) {
    const meta = [
      p.views && h('span', {}, '👁 ' + p.views),
      p.com && h('span', {}, '💬 ' + p.com),
      p.rating && h('span', {}, '★ ' + p.rating),
      p.author && h('span', {}, p.author)
    ].filter(Boolean);
    return h('a', { class: 'atp-post', href: p.href },
      h('span', { class: 'atp-post-cover' },
        p.cover ? h('img', { src: p.cover, alt: '', loading: 'lazy' }) : null,
        p.date ? h('span', { class: 'atp-badge is-date' }, p.date) : null
      ),
      h('span', { class: 'atp-post-body' },
        p.cats.length ? h('span', { class: 'atp-post-cats' }, p.cats.map(c => h('span', { class: 'atp-chip' }, c.label))) : null,
        h('span', { class: 'atp-post-title' }, p.title),
        p.excerpt ? h('span', { class: 'atp-post-ex' }, p.excerpt) : null,
        meta.length ? h('span', { class: 'atp-post-meta' }, meta) : null
      )
    );
  }

  function buildPosts(content) {
    const items = findPosts(content);
    if (!items || items.length < 2) return null;
    const posts = items.map(parsePost).filter(p => p.title && p.href);
    if (posts.length < 2) return null;
    const heading = clean(document.title.split(/[»|—]/)[0]).replace(/^читати\s+/i, '') || 'Публікації';
    const pages = extractPages(content);
    return h('div', { class: 'atp-posts-page' },
      h('div', { class: 'atp-head' }, h('h2', {}, heading.charAt(0).toUpperCase() + heading.slice(1))),
      h('div', { class: 'atp-posts' }, posts.map(postCard)),
      pages ? pagesNav(pages) : null
    );
  }

  function buildFormPage(content) {
    const forms = $$('form', content).filter(f => !$('input[name="story"]', f) &&
      ($$('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="image"]):not([type="checkbox"]):not([type="radio"]), textarea, select', f).length >= 1 || /правила|приймаю|погоджуюсь/i.test(stxt(f))));
    if (!forms.length) return null;
    if (/рік\s+виходу/i.test(stxt(content))) return null;
    const h1 = $('h1, h2, .title, [class*="title" i]', content);
    const raw = (h1 && txt(h1).length < 60 ? txt(h1) : '') || clean(document.title.split(/[»|—]/)[0]);
    const isReg = /do=register/i.test(location.search) || /реєстрац/i.test(raw);
    const isLost = /lostpassword/i.test(location.search) || /відновлен|забули/i.test(raw);
    const title = isReg ? 'Реєстрація на AniTube' : isLost ? 'Відновлення пароля' : raw || 'Форма';
    const sub = isReg ? 'Створи акаунт, щоб коментувати, ставити оцінки й вести список переглянутого.'
      : isLost ? 'Вкажи логін або email, і ми надішлемо посилання для зміни пароля.' : '';
    return h('div', { class: 'atp-formpage' },
      h('div', { class: 'atp-form-card' },
        h('div', { class: 'atp-login-head' },
          h('span', { class: 'atp-logo-mark', html: ICON.play }),
          h('div', {}, h('div', { class: 'atp-login-title' }, title), sub ? h('div', { class: 'atp-login-sub' }, sub) : null)
        ),
        h('div', { class: 'atp-moved atp-form-body' }, take(content))
      ),
      isReg ? h('div', { class: 'atp-form-foot' }, 'Вже є акаунт? ', h('a', { href: '#', onclick: e => { e.preventDefault(); $('.atp-header .atp-btn.is-primary').click(); } }, 'Увійти')) : null
    );
  }

  function buildLinkGrid(content) {
    const tiles = $$('a[href]', content).filter(a => a.querySelector('img') && txt(a).length < 40);
    if (tiles.length < 3) return null;
    const textLinks = $$('a[href]', content).filter(a => !a.querySelector('img') && txt(a).length > 2);
    const extra = textLinks.filter(a => txt(a).length < 40).slice(0, 3);
    const heading = clean(document.title.split(/[»|—]/)[0]) || 'Друзі';
    return h('div', { class: 'atp-links-page' },
      h('div', { class: 'atp-head' }, h('h2', {}, heading), h('span', { class: 'atp-spacer' }),
        extra.map(a => h('a', { class: 'atp-pill', href: a.href, target: a.target || null }, txt(a)))),
      h('div', { class: 'atp-ltiles' }, tiles.map(a => {
        const img = $('img', a);
        const name = clean(a.title || (img && (img.alt || img.title)) || txt(a)) || (() => { try { return new URL(a.href).hostname.replace(/^www\./, ''); } catch { return ''; } })();
        return h('a', { class: 'atp-ltile', href: a.href, target: '_blank', rel: 'noopener' },
          h('span', { class: 'atp-ltile-img' }, h('img', { src: imgSrc(img) || '', alt: '', loading: 'lazy' })),
          name ? h('span', { class: 'atp-ltile-name' }, name) : null
        );
      }))
    );
  }

  function card(s) {
    const meta = [s.year, s.eps && `${s.eps} еп.`].filter(Boolean);
    return h('div', { class: 'atp-card', 'data-date': s.date || '' },
      h('a', { class: 'atp-poster-link', href: s.href, title: s.title },
        poster(s.poster, [
          s.date ? h('span', { class: 'atp-badge is-date' }, s.date) : null,
          s.com ? h('span', { class: 'atp-badge is-com' }, icon('chat'), s.com) : null,
          s.tag ? h('span', { class: 'atp-badge is-tag' }, s.tag) : null
        ])
      ),
      h('div', { class: 'atp-card-body' },
        h('a', { href: s.href }, h('h3', { class: 'atp-card-title' }, s.title)),
        meta.length ? h('div', { class: 'atp-meta' }, meta.map(m => h('span', {}, m))) : null,
        s.cats.length ? h('div', { class: 'atp-chips' }, s.cats.slice(0, 3).map(c => c.href ? h('a', { class: 'atp-chip', href: c.href }, c.label) : h('span', { class: 'atp-chip' }, c.label))) : null,
        s.tr ? h('div', { class: 'atp-tr' }, `Переклад: ${s.tr}`) : null,
        s.desc ? h('p', { class: 'atp-desc' }, s.desc) : null
      )
    );
  }

  function pagesNav(items) {
    return h('div', { class: 'atp-pages' }, items.map(p =>
      p.href ? h('a', { href: p.href }, p.label) : h('span', { class: p.current ? 'is-current' : null }, p.label)
    ));
  }

  const DATE_RE = new RegExp(`\\b\\d{1,2}\\s*(${MONTHS})[а-яіїє]*(?![а-яіїєґ])(\\s*\\d{4})?|сьогодні[,\\s]*\\d{1,2}:\\d{2}|вчора[,\\s]*\\d{1,2}:\\d{2}|\\b\\d{2}\\.\\d{2}\\.\\d{4}\\b|\\b\\d{1,2}:\\d{2}\\b`, 'i');
  function feedFrom(block, given) {
    const hasLink = k => k.matches('a[href]') || !!k.querySelector('a[href]');
    const sig = k => k.tagName + '.' + (typeof k.className === 'string' ? k.className.trim().split(/\s+/)[0] : '');
    if (given) return buildFeed(given.filter(hasLink));
    let best = null, bestN = 0;
    const pool = [block, ...$$('*', block)].slice(0, 1500);
    for (const el of pool) {
      const kids = [...el.children].filter(hasLink);
      if (kids.length < 3) continue;
      const counts = {};
      kids.forEach(k => { counts[sig(k)] = (counts[sig(k)] || 0) + 1; });
      const n = Math.max(...Object.values(counts));
      if (n > bestN) { bestN = n; best = el; }
    }
    if ($('iframe, video, object, embed', block)) return null;
    const PLAYER = /player|plyr|jwplayer|chat|чат/i;
    if ([block, ...$$('*', block).slice(0, 300)].some(e => PLAYER.test((typeof e.className === 'string' ? e.className : '') + ' ' + (e.id || '')))) return null;
    if (!best || bestN < 2) {
      const a = $('a[href]', block);
      const src = imgSrc($('img', block));
      return a && src && /uploads|posts|poster|cover/i.test(src) && $$('a[href]', block).length <= 3 ? buildFeed([block]) : null;
    }
    return buildFeed([...best.children].filter(hasLink));
  }

  function buildFeed(els) {
    const items = els.slice(0, 12).map(k => {
      const links = (k.matches('a[href]') ? [k] : []).concat($$('a[href]', k));
      const a = links.slice().sort((x, y) => txt(y).length - txt(x).length)[0];
      const img = $('img', k);
      const src = imgSrc(img) || $$('[style*="url("]', k).map(bgSrc).find(Boolean) || '';
      const CNT = /(\d+)\s*(аніме|ман[ґг][а-яіїє]*|тайтл[а-яіїє]*|серій|епізод[а-яіїє]*)(?![а-яіїєґ])/i;
      let full = stxt(k);
      const durM = $$('*', k).map(n => !n.children.length && txt(n)).find(t => t && /^\d{1,2}:\d{2}(:\d{2})?$/.test(t));
      if (durM) full = clean(full.replace(durM, ' '));
      const cnt = full.match(CNT);
      let title = clean(txt(a) || a.title || (img && (img.alt || img.title)) || '');
      if (title.length < 2) {
        const parts = $$('*', k).filter(n => !n.children.length && txt(n).length > 1 && !/^\d+$/.test(txt(n)) && !CNT.test(txt(n)) && !DATE_RE.test(txt(n)) && !/^(аніме|манґа|манга)$/i.test(txt(n)));
        title = clean(parts.length ? txt(parts.sort((x, y) => txt(y).length - txt(x).length)[0]) : full.replace(CNT, ''));
      }
      title = clean(title.replace(CNT, ''));
      let rest = clean(full.replace(stxt(a) || title, ' ').replace(title, ' ').replace(CNT, ' '));
      const dm = rest.match(DATE_RE);
      const by = links.filter(l => l !== a && txt(l).length > 1 && txt(l).length < 30 && txt(l) !== title).map(l => txt(l))[0] || '';
      if (by) rest = clean(rest.replace(by, ' '));
      const when = dm ? clean(dm[0]) : (cnt ? `${cnt[1]} ${cnt[2].toLowerCase()}` : '');
      if (dm) rest = clean(rest.replace(dm[0], ' '));
      rest = rest.replace(/^(аніме|манґа|манга)(?![а-яіїєґ])/i, '');
      rest = rest.replace(/^[\s·|:–-]+/, '');
      const who = by || (rest && rest.length <= 30 ? rest : '');
      if (who && who === rest) rest = '';
      const meta = [who, when].filter(Boolean).join(' · ');
      return { href: a.href, title, src, meta, dur: durM || '', desc: rest.length > 30 ? rest.slice(0, 220) : '' };
    }).filter(x => x.href && x.title.length > 1);
    return items.length >= 1 ? items : null;
  }

  function feedList(items) {
    const video = items.filter(i => i.dur).length >= Math.max(1, items.length / 2);
    return h('div', { class: 'atp-feed' + (video ? ' is-video' : '') }, items.map(it =>
      h('a', { class: 'atp-fi' + (it.src ? '' : ' no-img'), href: it.href, title: it.title },
        it.src ? (video ? h('span', { class: 'atp-fi-thumb' }, h('img', { src: it.src, alt: '', loading: 'lazy' }), it.dur ? h('span', { class: 'atp-fi-dur' }, it.dur) : null)
          : h('img', { src: it.src, alt: '', loading: 'lazy' })) : null,
        h('span', { class: 'atp-fi-body' },
          h('span', { class: 'atp-fi-title' }, it.title),
          it.desc ? h('span', { class: 'atp-fi-desc' }, it.desc) : null,
          it.meta ? h('span', { class: 'atp-fi-meta' }, it.meta) : null
        )
      )
    ));
  }

  function videoCard(block) {
    if ($('iframe, textarea', block)) return null;
    const links = $$('a[href]', block).filter(a => !/^(#|javascript:)/i.test(a.getAttribute('href')));
    const src = $$('img', block).map(imgSrc).find(Boolean) || deepImage(block)[0];
    if (!src || !links.length || links.length > 3) return null;
    const isVid = /player|video|amv|youtube|ytb/i.test([block, ...$$('*', block).slice(0, 80)].map(e => (typeof e.className === 'string' ? e.className : '') + ' ' + (e.id || '') + ' ' + (e.getAttribute('href') || '')).join(' '));
    if (!isVid) return null;
    const a = links.sort((x, y) => txt(y).length - txt(x).length)[0];
    return h('a', { class: 'atp-vcard', href: a.href, title: txt(a) },
      h('span', { class: 'atp-vthumb' }, h('img', { src, alt: '', loading: 'lazy' }), h('span', { class: 'atp-vplay', html: ICON.play })),
      txt(a) ? h('span', { class: 'atp-vtitle' }, txt(a)) : null
    );
  }

  function sideBox(b) {
    let body;
    const feed = !b.chips && feedFrom(b.block, b.items);
    if (b.items && !feed) return null;
    if (feed) {
      body = feedList(feed);
    } else if (b.chips) {
      const links = $$('a[href]', b.block).filter(a => txt(a) && txt(a).length < 32 && !b.head.contains(a));
      body = h('div', { class: 'atp-chips' }, links.map(a => h('a', { class: 'atp-chip', href: a.href }, txt(a))));
    } else {
      if (b.head && b.head !== b.block) b.head.setAttribute('data-atp-head', '');
      const vc = videoCard(b.block);
      if (vc) return h('div', { class: 'atp-box', 'data-kind': 'feed' }, h('div', { class: 'atp-box-head' }, b.title), h('div', { class: 'atp-box-body' }, vc));
      take(b.block).style.removeProperty('display');
      const isRaw = /player|video|amv|plyr|slider|carousel/i.test([b.block, ...$$('*', b.block).slice(0, 80)].map(e => (typeof e.className === 'string' ? e.className : '') + ' ' + (e.id || '')).join(' '));
      const isChat = /чат|chat/i.test(b.title + ' ' + b.raw) || !!$('textarea, [class*="chat" i], [id*="chat" i]', b.block);
      body = h('div', { class: 'atp-moved' + (isChat ? ' atp-chat' : '') + (isRaw && !isChat ? ' atp-raw' : '') }, b.block);
    }
    return h('div', { class: 'atp-box', 'data-kind': b.chips ? 'nav' : 'feed' }, h('div', { class: 'atp-box-head' }, b.title), h('div', { class: 'atp-box-body' }, body));
  }

  // ---------- recolor old markup on dark themes ----------

  function lum(c) {
    const m = c && c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    if (!m) return null;
    if (m[4] !== undefined && +m[4] < 0.4) return null;
    const [r, g, b] = [m[1], m[2], m[3]].map(v => +v / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const painted = new WeakSet();
  function paint(el) {
    if (painted.has(el)) return;
    painted.add(el);
    if (/^(IMG|IFRAME|VIDEO|SVG|PATH|CANVAS|SCRIPT|STYLE)$/i.test(el.tagName)) return;
    const cs = getComputedStyle(el);
    const bl = lum(cs.backgroundColor);
    if (bl !== null && bl > 0.72) el.setAttribute(bl > 0.88 ? 'data-atp-rb' : 'data-atp-rb2', '');
    const tl = lum(cs.color);
    if (tl !== null && tl < 0.42) el.setAttribute('data-atp-rc', '');
    const bd = lum(cs.borderTopColor);
    if (parseFloat(cs.borderTopWidth) > 0 && bd !== null && bd > 0.6) el.setAttribute('data-atp-rbd', '');
  }
  function recolor(root) {
    if (!root || root.nodeType !== 1 || root.closest('[data-atp-room]')) return;
    paint(root);
    const all = root.getElementsByTagName('*');
    for (let i = 0; i < all.length && i < 3000; i++) paint(all[i]);
  }
  const idle = cb => (window.requestIdleCallback ? requestIdleCallback(cb, { timeout: 600 }) : setTimeout(cb, 200));
  function watchRecolor(root) {
    let queue = new Set(), scheduled = false;
    const flush = () => { scheduled = false; const q = queue; queue = new Set(); q.forEach(recolor); };
    for (const box of $$('.atp-moved', root)) {
      const mo = new MutationObserver(list => {
        for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && !painted.has(n)) queue.add(n);
        if (queue.size && !scheduled) { scheduled = true; idle(flush); }
      });
      mo.observe(box, { childList: true, subtree: true });
      observers.push(mo);
    }
  }

  const BELL_RE = /bell|notif|onesignal|webpush|pushalert|pushwoosh|izooto|gravitec|subscribe/i;
  function isBell(n) {
    if (n.nodeType !== 1 || n.id === 'atp-root' || n.hasAttribute('data-atp-bell') || /^(SCRIPT|STYLE|LINK|IFRAME)$/.test(n.tagName)) return false;
    const cs = getComputedStyle(n);
    if (cs.position !== 'fixed') return false;
    const r = n.getBoundingClientRect();
    if (r.width < 24 || r.width > 140 || r.height < 24 || r.height > 140) return false;
    if ((n.textContent || '').trim().length > 6) return false;
    if (!n.querySelector('svg, img, i, canvas') && cs.backgroundImage === 'none') return false;
    return BELL_RE.test(n.id + ' ' + n.className + ' ' + n.outerHTML.slice(0, 1500));
  }
  function adoptBell(n) {
    const slot = $('#atp-root .atp-bell-slot');
    if (!slot) return false;
    n.removeAttribute('data-atp-hidden');
    n.removeAttribute('data-atp-ext');
    n.setAttribute('data-atp-bell', '');
    slot.append(n);
    const tag = () => [...n.getElementsByTagName('*')].forEach(e => {
      if (!e.children.length && /^\d{1,3}\+?$/.test((e.textContent || '').trim())) e.setAttribute('data-atp-badge', '');
    });
    tag();
    const mo = new MutationObserver(tag);
    mo.observe(n, { childList: true, subtree: true, characterData: true });
    observers.push(mo);
    return true;
  }
  function scanBells() { [...document.body.children].forEach(n => { if (isBell(n)) adoptBell(n); }); }

  const roomText = x => x.length < 40000 && /чат/i.test(x) && /глядачі/i.test(x) && /лог/i.test(x) && /хост|серія/i.test(x);
  const ROOM_STOP = '#atp-root, .atp-watch, .atp-watch-sec, .atp-slot-together, .atp-together, .atp-moved, [data-atp-hidden]';
  function claimRoom(n) {
    if (n.nodeType !== 1 || n.closest('[data-atp-room]') || /^(SCRIPT|STYLE|LINK)$/.test(n.tagName)) return false;
    if (!roomText(n.textContent)) {
      let a = n.parentElement;
      while (a && a !== document.body && !a.matches(ROOM_STOP) && !roomText(a.textContent)) a = a.parentElement;
      if (!a || a === document.body || a.matches(ROOM_STOP)) return false;
      n = a;
    }
    let el = n;
    for (let d = 0; d < 12; d++) {
      const c = [...el.children].find(k => roomText(k.textContent));
      if (!c || c.matches(ROOM_STOP)) break;
      el = c;
    }
    el.setAttribute('data-atp-room', '');
    for (const x of [el, ...el.getElementsByTagName('*')]) ['data-atp-ext', 'data-atp-rb', 'data-atp-rb2', 'data-atp-rc', 'data-atp-rbd', 'data-atp-head'].forEach(a => x.removeAttribute(a));
    if (el.parentElement !== document.body) document.body.appendChild(el);
    return true;
  }

  function watchExternal() {
    const mark = n => {
      if (n.nodeType !== 1 || n.id === 'atp-root' || n.hasAttribute('data-atp-hidden') || /^(SCRIPT|STYLE|LINK)$/.test(n.tagName)) return;
      if (isBell(n) && adoptBell(n)) return;
      if (n.hasAttribute('data-atp-room') || claimRoom(n)) return;
      n.setAttribute('data-atp-ext', '');
      idle(() => recolor(n));
    };
    scanBells();
    timers.push(setTimeout(scanBells, 1500), setTimeout(scanBells, 4000));
    [...document.body.children].forEach(n => { if (!n.hasAttribute('data-atp-hidden') && n.id !== 'atp-root' && getComputedStyle(n).position === 'fixed') mark(n); });
    const mo = new MutationObserver(list => {
      for (const m of list) for (const n of m.addedNodes) mark(n);
      for (const m of list) if (m.type === 'attributes' && m.target.hasAttribute('data-atp-ext')) idle(() => recolor(m.target));
    });
    mo.observe(document.body, { childList: true });
    observers.push(mo);
    let q = new Set(), t, rq = new Set(), rt;
    const deep = new MutationObserver(list => {
      for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && n.closest) { if (!n.closest('[data-atp-room]')) { rq.add(n); if (n.closest('[data-atp-ext]')) q.add(n); } }
      if (rq.size) { clearTimeout(rt); rt = setTimeout(() => { const r = rq; rq = new Set(); if (!document.querySelector('.atp-watch')) return; r.forEach(x => { if (x.isConnected) claimRoom(x); }); }, 200); }
      if (q.size) { clearTimeout(t); t = setTimeout(() => { const qq = q; q = new Set(); qq.forEach(recolor); }, 120); }
    });
    deep.observe(document.body, { childList: true, subtree: true });
    observers.push(deep);
  }

  function teardown() {
    observers.splice(0).forEach(o => o.disconnect());
    timers.splice(0).forEach(clearInterval);
    $$('[data-atp-ctl]').forEach(e => e.removeAttribute('data-atp-ctl'));
    for (const { node, mark, style } of moved.reverse()) {
      if (mark.parentNode) mark.replaceWith(node);
      if (style === null) node.removeAttribute('style'); else node.setAttribute('style', style);
    }
    moved = [];
    const attrs = ['data-atp-hidden', 'data-atp-ext', 'data-atp-room', 'data-atp-badge', 'data-atp-head', 'data-atp-rb', 'data-atp-rb2', 'data-atp-rc', 'data-atp-rbd'];
    $$(attrs.map(a => `[${a}]`).join(',')).forEach(el => attrs.forEach(a => el.removeAttribute(a)));
    $$('.atp-bell-slot > *').forEach(b => { b.removeAttribute('data-atp-bell'); document.body.appendChild(b); });
    const r = $('#atp-root');
    if (r) r.remove();
    modal = null;
    cardOrder = [];
    built = false;
    html.classList.remove('atp-theater', 'atp-on', 'atp-dark', 'atp-compact', 'atp-sticky', 'atp-no-season', 'atp-no-side', 'atp-has-accent', 'atp-island', 'atp-navc', 'atp-narrow', 'atp-glass');
    ['atpTheme', 'atpLayout', 'atpPos', 'atpNav'].forEach(k => delete html.dataset[k]);
    html.style.removeProperty('--atp-user-accent');
    html.style.removeProperty('--wrap');
    clearBoot();
    try { localStorage.setItem('atp:boot', JSON.stringify({ enabled: !!S.enabled, theme: S.theme })); } catch {}
    html.style.removeProperty('--atp-user-on-accent');
  }

  // ---------- main ----------

  function build() {
    if (built || !document.body) return;
    if (/room|together|kimnata|watch-party/i.test(location.pathname + location.search) && !$('#dle-content')) { unveil(); return; }
    built = true;
    try {
      textCache = null;
      textCache = textNodes(/\S/);
      const menu = extractMenu();
      const auth = extractAuth();
      const roots = storyRoots();
      const listMode = roots.length >= 2;
      const stories = listMode ? roots.map(parseStory).filter(Boolean) : [];
      const dle = $('#dle-content');
      const content = dle || (roots.length === 1 ? roots[0] : null);
      const season = extractSeason();
      const isHome = /^\/(page\/\d+\/?)?$/.test(location.pathname);
      const side = extractSide((listMode ? roots : [content]).filter(Boolean));
      const pages = listMode ? extractPages(dle || document.body) : null;
      const last24 = findLink(/за 24 години/i);

      textCache = null;
      if (!content && !stories.length) { applySettings(); unveil(); return; }

      const main = h('div', { class: 'atp-main' });
      const notices = $$('.berrors, #dle-info, .dle-info, .info-message, .alert, .error, [class*="berror" i]')
        .filter(n => !n.closest('#atp-root') && txt(n).length > 3 && txt(n).length < 600 && !$$('.berrors, .alert', n).length && getComputedStyle(n).display !== 'none'
          && !(listMode ? roots : []).some(r => r.contains(n)) && !/субтитри на озвучення|групі гості/i.test(txt(n)));
      const ntxt = [...new Set(notices.map(n => stxt(n)))].slice(0, 3);
      if (ntxt.length) main.append(h('div', { class: 'atp-notice' }, ntxt.map(t => h('div', {}, t)),
        h('button', { type: 'button', class: 'atp-notice-x', onclick: e => e.target.parentElement.remove() }, '×')));
      if (listMode && stories.length) {
        const heading = isHome ? 'Новинки аніме онлайн' : (clean(document.title.split(/[»|—-]/)[0]) || 'Аніме');
        main.append(
          h('div', { class: 'atp-head' },
            h('h2', {}, heading),
            h('span', { class: 'atp-spacer' }),
            last24 ? h('a', { class: 'atp-pill', href: last24.href }, icon('clock'), 'За 24 години') : null
          ),
          h('div', { class: 'atp-grid atp-grid-main' }, cardOrder = stories.map(card))
        );
        if (pages) main.append(pagesNav(pages));
      } else {
        let watch = null;
        try { watch = buildWatch(content); } catch (e) { console.warn('[AniTube+] watch', e); }
        if (!watch) { try { watch = buildFormPage(content) || buildPosts(content) || buildLinkGrid(content); } catch (e) { console.warn('[AniTube+] page', e); } }
        main.append(watch || h('div', { class: 'atp-skin atp-moved' }, take(content)));
      }

      const boxes = side.map(sideBox).filter(Boolean);
      const root = h('div', { id: 'atp-root' },
        header(menu, auth),
        h('div', { class: 'atp-strip is-empty' }, h('div', { class: 'atp-wrap atp-strip-in' })),
        h('div', { class: 'atp-page' },
          h('div', { class: 'atp-wrap' },
            season && isHome ? heroSection(season) : null,
            season && isHome ? seasonSection(season) : null,
            h('div', { class: 'atp-layout' },
              h('div', { class: 'atp-side atp-side-l is-empty' }),
              main,
              h('div', { class: 'atp-side atp-side-r' },
                h('div', { class: 'atp-tabbox is-empty' }, h('div', { class: 'atp-tabbox-nav' }), h('div', { class: 'atp-tabbox-panels' })),
                boxes
              )
            ),
            h('div', { class: 'atp-bottom is-empty' })
          )
        ),
        h('div', { class: 'atp-footer' },
          h('div', { class: 'atp-wrap' },
            h('span', {}, 'Дякуємо, що дивитеся аніме українською 💙💛'),
            h('span', { class: 'atp-spacer' }),
            (() => {
              const don = $$('a[href]').find(x => !x.closest('#atp-root') && /підтримай|донат|monobank|send\.monobank|patreon|buymeacoffee/i.test(txt(x) + ' ' + x.href) && txt(x).length < 60);
              const fb = $$('a[href]').find(x => !x.closest('#atp-root') && /do=feedback/i.test(x.href));
              const seenH = new Set();
              const extra = $$('a[href]').filter(x => !x.closest('#atp-root') && (x.closest('.footer, footer') && /інформація|календар|правила|реклам|контакт|угода/i.test(txt(x)) || /do=lostpassword/i.test(x.getAttribute("href"))) && txt(x).length < 40 && x !== fb && !seenH.has(x.href) && seenH.add(x.href)).slice(0, 5);
              return h('span', { class: 'atp-foot-links' },
                ...extra.map(x => h('a', { href: x.href }, /lostpassword/i.test(x.href) ? "Відновити пароль" : txt(x))),
                fb ? h('a', { href: fb.href }, 'Зворотний зв\'язок') : null,
                don ? h('a', { class: 'atp-pill', href: don.href, target: '_blank', rel: 'noopener' }, '💛 ' + (txt(don) || 'Підтримати сайт')) : null
              );
            })(),
            h('span', {}, 'AniTube+ · оригінальний сайт anitube.in.ua')
          )
        )
      );

      for (const el of [...document.body.children]) {
        if (/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(el.tagName)) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.position === 'fixed') continue;
        el.setAttribute('data-atp-hidden', '');
      }
      document.body.prepend(root);
      applySettings();
      idle(() => $$('.atp-moved', root).forEach(recolor));
      watchRecolor(root);
      if ($('.atp-watch', root)) {
        let wT;
        const wmo = new MutationObserver(() => { clearTimeout(wT); wT = setTimeout(adoptWidgets, 400); });
        $$('body > [data-atp-hidden]').forEach(el => wmo.observe(el, { childList: true, subtree: true }));
        observers.push(wmo);
      }
      watchExternal();
      textCache = null;
    } catch (err) {
      console.warn('[AniTube+]', err);
      applySettings();
    }
    unveil();
  }

  function contrastOn(hex) {
    const m = (hex || '').match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    if (!m) return '#fff';
    const [r, g, b] = m.slice(1).map(x => parseInt(x, 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#0b0d12' : '#ffffff';
  }

  function applySettings() {
    const on = S.enabled && !!$('#atp-root');
    try { localStorage.setItem('atp:boot', JSON.stringify({ enabled: !!S.enabled, theme: S.theme })); } catch {}
    if (on) clearBoot();
    html.classList.toggle('atp-on', on);
    html.classList.toggle('atp-dark', DARK.has(S.theme));
    html.classList.toggle('atp-compact', !!S.compact);
    html.classList.toggle('atp-sticky', !!S.sticky);
    html.classList.toggle('atp-no-season', !S.showSeason);
    html.classList.toggle('atp-no-side', !S.showSidebar);
    html.dataset.atpTheme = S.theme;
    html.dataset.atpLayout = S.pos === 'duo' ? 'list' : (/^(wall|cinema|magazine|table)$/.test(S.pos) ? 'grid' : S.layout);
    html.dataset.atpPos = S.pos;
    html.dataset.atpNav = S.nav || 'top';
    html.classList.toggle('atp-island', !!S.island);
    html.classList.toggle('atp-navc', !!S.navCompact);
    const w = +S.width || (S.narrow ? 1360 : 0);
    html.classList.toggle('atp-narrow', w > 0);
    if (w > 0) html.style.setProperty('--wrap', w + 'px'); else html.style.removeProperty('--wrap');
    html.classList.toggle('atp-glass', !!S.glass);
    arrange();
    html.classList.toggle('atp-has-accent', !!S.accent);
    if (S.accent) {
      html.style.setProperty('--atp-user-accent', S.accent);
      html.style.setProperty('--atp-user-on-accent', contrastOn(S.accent));
    }
  }

  function schedule() {
    let done = false;
    const go = () => { if (done) return; done = true; setTimeout(() => { if (S.enabled) build(); else unveil(); }, 0); };
    if (document.readyState === 'complete') go();
    else { window.addEventListener('load', go, { once: true }); setTimeout(go, 1500); }
  }

  async function init() {
    await ready;
    try {
      const got = await api.storage.local.get(DEF);
      S = { ...DEF, ...got };
    } catch {}
    if (!S.enabled) { unveil(); return; }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule, { once: true });
    else schedule();
  }

  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const was = S.enabled;
    for (const [k, v] of Object.entries(changes)) S[k] = v.newValue;
    if ('discord' in changes && !S.discord) { sendBg({ type: 'atp-presence-clear' }); }
    if (['discord', 'discordClientId', 'discordButton', 'discordDisplay'].some(k => k in changes)) { lastSent = ''; presenceTick(); }
    if (was !== S.enabled) {
      if (!S.enabled) { teardown(); return; }
      if (document.readyState === 'loading') return;
      build();
      return;
    }
    if (S.enabled) applySettings();
  });

  init();
})();
