/* LANGUAGES for the game and the wiki: the same choice as the website (localStorage 'ph-lang', set by pixeloria.xyz).
   The pages stay written in English; this file swaps the English text players see for the chosen language, from a string table
   per language (lang/<code>.json next to this file: "English text": "translation"). It also watches the page, so text the game
   writes later is translated as it appears.
   How a text is looked up: case does not matter (an ALL-CAPS text gets an ALL-CAPS translation), numbers become {0} {1}..
   ("50 OF 50 LEFT" is found as "{0} of {1} left"), signs and emoji in front stay, and "A · B" is tried part by part.
   Names (heroes, monsters, skills, items, PIXELORIA, MAGIC FIRE) stay in English, as on the website.
   Code that reads a text back (el.textContent) still gets the English, so the game's own checks keep working.
   Text not in the table stays English. ?langdebug=1 keeps every text it could not find in PXLang.miss. */
(function () {
  'use strict';
  if (window.PXLang) return;
  const LANGS = [['en', 'English'], ['pt', 'Português'], ['es', 'Español'], ['fil', 'Filipino'], ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['ja', '日本語'], ['th', 'ไทย']];
  const KEY = 'ph-lang', CACHE = 'pixeloria.lang.cache';
  // the real localStorage, also in the demo (its wrapper would read 'pixeloria.demo:ph-lang' instead of the site's choice)
  // (the page itself cannot reach it once the wrapper is in place; a hidden empty frame of the same site still can)
  let LS = null;
  try {
    if (typeof DEMO !== 'undefined' && DEMO) {
      const f = document.createElement('iframe'); f.hidden = true; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      (document.body || document.documentElement).appendChild(f); LS = f.contentWindow.localStorage;
    }
  } catch (e) { LS = null; }
  if (!LS) try { LS = window.localStorage; } catch (e) {}
  const get = (k) => { try { return LS ? LS.getItem(k) : null; } catch (e) { return null; } };
  const put = (k, v) => { try { if (LS) LS.setItem(k, v); } catch (e) {} };
  const me = document.currentScript && document.currentScript.src;
  const BASE = me ? me.replace(/[^/]*$/, '') + 'lang/' : 'look/lang/';
  const DEBUG = /[?&]langdebug=1/.test(location.search);

  function pick() {
    let c = get(KEY) || '';
    if (!c) { const map = { en: 'en', pt: 'pt', es: 'es', fil: 'fil', tl: 'fil', tr: 'tr', id: 'id', in: 'id', ja: 'ja', th: 'th' };
      for (const l of navigator.languages || [navigator.language || 'en']) { const m = map[String(l).toLowerCase().split('-')[0]]; if (m) { c = m; break; } } }
    return LANGS.some((l) => l[0] === c) ? c : 'en';
  }

  let LANG = 'en', MAP = new Map(), on = false;
  const ORIG = new WeakMap();   // text node -> { en: the English, out: what we put there }
  const ATTR = new WeakMap();   // element -> { attr: { en, out } }
  const miss = new Set();
  const NUM = /\d+(?:[.,:]\d+)*/g, LETTER = /\p{L}/u, LOWER = /\p{Ll}/u;
  const look = (s) => MAP.get(s.toLowerCase());

  function caseLike(src, out) { return LETTER.test(src) && !LOWER.test(src) ? out.toLocaleUpperCase(LANG === 'fil' ? 'en' : LANG) : out; }
  function one(s) {          // one piece of text, already trimmed; null when not in the table
    let r = look(s);
    if (r != null) return caseLike(s, r);
    const nums = s.match(NUM);
    if (nums) { let i = 0; r = look(s.replace(NUM, () => '{' + i++ + '}'));
      if (r != null) return caseLike(s, r.replace(/\{(\d+)\}/g, (m, n) => nums[n] ?? m)); }
    return null;
  }
  function tr(s) {           // a whole text node: keeps the spaces around it and the signs in front
    if (!LETTER.test(s)) return null;
    const m = /^(\s*)([^\p{L}\p{N}]*)(.*?)([\s:!?.…▼▲►▶›»]*)$/su.exec(s);
    const pre = m[1] + m[2], core = m[3], post = LANG === 'ja' && m[4] === '.' ? '。' : LANG === 'th' && m[4] === '.' ? '' : m[4];   // Japanese has its own full stop, Thai has none
    if (!core) return null;
    let r = one(m[2] + core);
    if (r != null) return m[1] + r + post;
    r = one(core);
    if (r != null) return pre + r + post;
    if (/ [·•|] /.test(core)) {    // "A · B": each part on its own (names in it stay as they are)
      let some = false; const out = core.split(/( [·•|] )/).map((p, i) => { if (i % 2) return p; const x = one(p.trim()); if (x != null) some = true; else if (DEBUG && LETTER.test(p)) miss.add(p.trim()); return x ?? p; });
      if (some) return pre + out.join('') + post;
    }
    const c = /^([^:]{1,24}): (.+)$/s.exec(core);   // "Next: Battles", a short label and what it names
    if (c) { const a = one(c[1]), b = one(c[2]); if (a != null || b != null) return pre + (a ?? c[1]) + ": " + (b ?? c[2]) + post; }
    if (DEBUG && core.length > 1) miss.add(core);
    return null;
  }

  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, NOSCRIPT: 1 };
  const skip = (el) => !el || SKIP[el.nodeName] || (el.closest && el.closest('[translate="no"],.notranslate'));
  const nodeVal = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue');
  function text(n) {
    const cur = nodeVal.get.call(n), o = ORIG.get(n);
    const en = o && cur === o.out ? o.en : cur;
    if (LANG === 'en') { if (o) { ORIG.delete(n); if (cur === o.out && cur !== en) nodeVal.set.call(n, en); } return; }
    if (skip(n.parentElement)) return;
    let out = tr(en);
    if (out != null && LANG === 'tr' && silk(n.parentElement)) out = out.toLocaleUpperCase('tr');   // see fonts() below
    if (out == null || out === en) { if (o) ORIG.delete(n); if (cur !== en) nodeVal.set.call(n, en); return; }
    ORIG.set(n, { en, out });
    if (cur !== out) nodeVal.set.call(n, out);
  }
  const ATTRS = ['title', 'placeholder', 'aria-label', 'data-tip'];
  function attrs(el) {          // a search box keeps what was typed, but its placeholder is translated
    if (el.closest('[translate="no"],.notranslate')) return;
    let rec = ATTR.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a), o = rec && rec[a], en = o && cur === o.out ? o.en : cur;
      const out = LANG === 'en' ? null : tr(en);
      if (out == null || out === en) { if (o) delete rec[a]; if (cur !== en) el.setAttribute(a, en); continue; }
      if (!rec) ATTR.set(el, (rec = {}));
      rec[a] = { en, out };
      if (cur !== out) el.setAttribute(a, out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { attrs(root); if (SKIP[root.nodeName]) return; }
    const w = document.createTreeWalker(root, 5 /* elements + text */);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) text(n); else attrs(n); }   // text inside <script> or <style> is left alone by text()
  }

  // code that reads a text back gets the English (the game compares el.textContent with what it wrote)
  const tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  Object.defineProperty(Node.prototype, 'textContent', { configurable: true, enumerable: tc.enumerable, set: tc.set,
    get() { const v = tc.get.call(this); if (LANG === 'en') return v;
      const n = this.nodeType === 3 ? this : this.firstChild && !this.firstChild.nextSibling && this.firstChild.nodeType === 3 ? this.firstChild : null;
      if (n) { const o = ORIG.get(n); if (o && v === o.out) return o.en; }
      return v; } });

  let busy = false;
  const mo = new MutationObserver((list) => {
    if (busy) return; busy = true;
    try {
      for (const m of list) {
        if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attrs(m.target);
        else for (const n of m.addedNodes) walk(n);
      }
    } finally { mo.takeRecords(); busy = false; }
  });

  function apply(code, dict) {
    LANG = code; MAP = new Map();
    if (dict) for (const k in dict) if (k[0] !== '_' && dict[k]) MAP.set(k.toLowerCase(), dict[k]);
    document.documentElement.lang = code;
    fonts(code);
    busy = true; try { walk(document.documentElement); } finally { mo.takeRecords(); busy = false; }   // the <title> too
    if (!on) { on = true; mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }
    ui();
    for (const f of hooks) try { f(code); } catch (e) {}
    reveal();
  }

  /* the game's small pixel font (Silkscreen) has no ı İ ğ Ğ ş Ş: in Turkish those letters come from Press Start 2P, made smaller to match */
  // and its lowercase letters are drawn as small capitals, so Turkish text in it is written in capitals (I, not a lone ı)
  // Japanese and Thai: the pixel fonts have no such letters, so DotGothic16 (a Japanese pixel font) and Chakra Petch (Thai) are added to
  // the page's own font names, for those letters only. Every style and the canvas use them without a change. Fetched only when chosen
  const ASIA = { ja: ['DotGothic16', 0x2E80, 0xFFFF, '112%'], th: ['Chakra+Petch:wght@600', 0x0E00, 0x0E7F, '118%'] }, asiaDone = {};
  async function asia(code) {
    const a = ASIA[code]; if (!a || asiaDone[code]) return; asiaDone[code] = true;
    try {
      const css = await (await fetch('https://fonts.googleapis.com/css2?family=' + a[0] + '&display=swap')).text();
      let out = '';
      for (const m of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
        const src = (/src:\s*([^;]+);/.exec(m[1]) || [])[1], r = (/unicode-range:\s*([^;]+);/.exec(m[1]) || [])[1];
        if (!src) continue;
        const keep = (r || 'U+' + a[1].toString(16) + '-' + a[2].toString(16)).split(',').map((x) => x.trim()).filter((x) => { const n = parseInt(x.slice(2), 16); return n >= a[1] && n <= a[2]; });
        if (!keep.length) continue;
        for (const [fam, ws, big] of [['Silkscreen', [400, 700], 1], ['Press Start 2P', [400], 1]].concat(code === 'th' ? [['M PLUS Rounded 1c', [500, 700, 800], 0], ['Jersey 10', [400], 0], ['Jersey 15', [400], 0]] : []))
          for (const w of ws) out += '@font-face{font-family:"' + fam + '";font-weight:' + w + ';font-display:swap;' + (big ? 'size-adjust:' + a[3] + ';' : '') + 'src:' + src + ';unicode-range:' + keep.join(',') + '}';
      }
      const st = document.createElement('style'); st.textContent = out; document.head.appendChild(st);
    } catch (e) { asiaDone[code] = false; }
  }
  let fixed = false;
  const SILK = new WeakMap();
  function silk(el) { if (!el) return false; let v = SILK.get(el); if (v === undefined) { v = /Silkscreen/.test(getComputedStyle(el).fontFamily); SILK.set(el, v); } return v; }
  async function fonts(code) {
    asia(code);
    if (code !== 'tr' || fixed || !document.fonts || ![...document.fonts].some((f) => /Silkscreen/.test(f.family))) return;
    fixed = true;
    try {
      const css = await (await fetch('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap')).text();
      const url = (/latin-ext \*\/\s*@font-face\s*\{[^}]*?url\(([^)]+)\)/.exec(css) || [])[1];
      if (!url) return;
      for (const w of ['400', '700']) {
        const f = new FontFace('Silkscreen', 'url(' + url + ')', { weight: w, unicodeRange: 'U+130-131, U+11E-11F, U+15E-15F', sizeAdjust: '72%' });
        document.fonts.add(f); f.load().catch(() => {});
      }
    } catch (e) {}
  }

  let hidden = false, hideT = 0;
  function hide() { if (hidden) return; hidden = true; document.documentElement.style.visibility = 'hidden'; hideT = setTimeout(reveal, 2500); }
  function reveal() { if (!hidden) return; hidden = false; clearTimeout(hideT); document.documentElement.style.visibility = ''; }

  let want = 0;
  async function load(code, save) {
    if (!LANGS.some((l) => l[0] === code)) code = 'en';
    if (save) put(KEY, code);
    const my = ++want;
    if (code === 'en') return apply('en', null);
    let cached = null;
    try { const c = JSON.parse(get(CACHE) || 'null'); if (c && c.c === code) cached = c.d; } catch (e) {}
    if (cached) apply(code, cached); else hide();
    try {
      const r = await fetch(BASE + code + '.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      if (my !== want) return;
      put(CACHE, JSON.stringify({ c: code, d }));
      apply(code, d);
    } catch (e) { console.warn('language', code, e); if (my === want && !cached) apply('en', null); }
  }

  /* the language switch: a globe button with the flag; the game puts it in its top bar, the wiki in its header */
  const hooks = [];
  let btn = null, list = null;
  function ui() {
    if (!btn) return;
    const cur = LANGS.find((l) => l[0] === LANG);
    btn.querySelector('.pxlF').src = BASE + 'flag-' + LANG + '-mini.png';
    btn.setAttribute('aria-label', (one('Language') || 'Language') + ': ' + cur[1]);
    btn.title = cur[1]; const n = btn.querySelector('.pxlN'); if (n) n.textContent = cur[1].replace('Bahasa ', '').toUpperCase();
    list.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-current', b.dataset.lang === LANG));
  }
  function mount(parent, cls, before) {
    if (btn || !parent) return;
    const st = document.createElement('style');
    st.textContent = '.pxlB{display:flex;align-items:center;justify-content:center;gap:3px;padding:0;cursor:pointer}.pxlB img{image-rendering:pixelated;pointer-events:none}'
      + '.pxlB .pxlG{width:16px;height:16px}.pxlB .pxlF{width:20px;height:14px}'
      + '.pxlL{position:absolute;z-index:60;margin:0;padding:6px;list-style:none;background:#1d0f2a;border:3px solid #f3c64a;box-shadow:0 0 0 3px #0b0614;min-width:230px}'
      + '.pxlL button{display:flex;align-items:center;gap:10px;width:100%;min-height:38px;padding:4px 8px;background:none;border:0;color:#f4ecff;font:14px "Silkscreen","Press Start 2P",monospace;text-align:left;cursor:pointer}'
      + '.pxlL button:hover,.pxlL button:focus-visible{background:#34204a}.pxlL button[aria-current=true]{color:#f3c64a}.pxlL img{width:30px;height:22px;image-rendering:pixelated}'
      // the game: a row of the MENU, and the list covers the menu
      + '#langRow>#langB{position:absolute;inset:0;width:auto;height:auto;margin:0;padding:0 8px;justify-content:flex-end;gap:8px;background:none;border:0;color:#ffe08a;font:inherit;text-shadow:inherit}#langRow .pxlF{width:30px;height:21px}#langRow .pxlG{display:none}.pxlN{font-weight:400}'
      + '#hudM>.pxlL{left:4px!important;right:4px;top:4px!important;bottom:4px;min-width:0;display:grid;align-content:space-evenly;box-shadow:none}#hudM>.pxlL[hidden]{display:none}#hudM>.pxlL button{font:inherit;text-shadow:inherit;min-height:33px;padding:2px 8px}'
      + '.top .in{position:relative}.top .in>#langB{flex:none;width:58px;height:40px;background:#1d0f2a;border:3px solid #f3c64a;box-shadow:0 0 0 2px #0b0614}'   // the wiki: in its top bar
      + '.top .in>#langB .pxlG{width:20px;height:20px}';
    document.head.appendChild(st);
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pxlB ' + (cls || ''); btn.id = 'langB'; btn.setAttribute('translate', 'no');
    btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<img class="pxlG" src="' + BASE + 'i-globe.png" alt=""><img class="pxlF" alt="">' + (parent.id === 'langRow' ? '<b class="pxlN"></b>' : '');
    list = document.createElement('ul');
    list.className = 'pxlL'; list.hidden = true; list.setAttribute('translate', 'no');
    list.innerHTML = LANGS.map(([c, n]) => '<li><button type="button" data-lang="' + c + '" lang="' + c + '"><img src="' + BASE + 'flag-' + c + '.png" alt="">' + n + '</button></li>').join('');
    parent.insertBefore(btn, before || null); (parent.id === 'langRow' ? parent.parentElement : parent).appendChild(list);
    const place = () => {   // under the button, kept inside its box (offsets ignore the zoom of the game)
      list.style.top = btn.offsetTop + btn.offsetHeight + 6 + 'px';
      list.style.left = Math.max(4, Math.min(btn.offsetLeft, parent.clientWidth - list.offsetWidth - 4)) + 'px'; };
    const open = (o) => { list.hidden = !o; btn.setAttribute('aria-expanded', o); if (o) place(); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); open(list.hidden); });
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (!b) return; e.stopPropagation(); open(false); load(b.dataset.lang, true); });
    document.addEventListener('click', (e) => { if (!list.hidden && !e.target.closest('.pxlL,#langB')) open(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { open(false); btn.focus(); } });
    ui();
  }

  // the website, the wiki or another tab changed the language: follow it here
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue && e.newValue !== LANG) load(e.newValue, false); });

  const PX = window.PXLang = {
    get lang() { return LANG; }, langs: LANGS, miss,
    set: (code) => load(code, true),
    t: (s) => (LANG === 'en' ? s : tr(String(s)) ?? s),   // for text that is not in the page: alerts, confirms, canvas
    mount, onChange: (f) => hooks.push(f),
  };
  const first = pick();
  const start = () => {
    const g = document.getElementById('game');
    const w = !g && document.querySelector('header.top .in');
    if (g && !document.getElementById('langB')) mount(document.getElementById('langRow') || g, document.getElementById('langRow') ? 'ol' : 'btn ol');
    else if (w) { const play = w.querySelector('.btn'); if (play) play.style.marginLeft = 'auto'; mount(w, '', play ? play.nextSibling : null); }
    if (first !== 'en') load(first, false); else ui();
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
