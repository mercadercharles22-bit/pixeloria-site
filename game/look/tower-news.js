// PIXELORIA — the ad of the ENDLESS TOWER UPDATE (asked by the owner, 2026-12-29). Loaded by tower-up.js only once the update is on, so nobody reads it too early.
// It greets first when the game is opened (premPromo in index.html) and takes the place of the older ENDLESS TOWER ad. Two pages in one window:
// the banner with four pictures, and the PATCH NOTES with the leaderboard. Both are drawn like the BIG UPDATE; a picture opens the notes with its part lit up.
// Pictures: tools/tower-news-art.mjs (Pixelorama), 12 frames of 480x270 each; the titles are part of them. A number changed in tower.js, potions.js or tower-update.sql must change in NOTES too. To end the ad, set ON to false.
(() => {
const ON = true, SRC = 'look/tower-art/n-banner.png', SRC2 = 'look/tower-art/n-notes.png', pic = new Image(), pic2 = new Image(), M = '<img src="sprites/token/magicfire-icon.png" alt="MAGIC FIRE">', S1 = '<img src="sprites/shard.png" alt="">';
const GO = [['rank', 14, 82, 462, 248, 'LEADERBOARD'], ['play', 484, 82, 462, 248, 'NEW BOSSES'], ['play', 14, 338, 462, 188, 'SAME POWER'], ['pay', 484, 338, 462, 188, 'CHEAPER CLIMBS']];
const NOTES = [   // what it is about, its name, left and top of the words on the picture, the lines
  ['rank', 'LEADERBOARD', 126, 124, ['Highest floor, then fastest climb', '<b>TOP 1 TO 3</b> NEON BEANIE', '<b>TOP 4 TO 10</b> 3 Shards each ' + S1, '<b>7 DAYS</b> until Jan 8, 00:00 UTC']],
  ['play', 'THE CLIMB', 596, 124, ['Same HP and attack for all', 'Levels and items do not count', '<b>1 of 3 blessings</b> every 2 floors', 'New bosses: <b>BUCH, RICE EMPEROR</b>']],
  ['pay', 'ENTRY AND PRIZES', 126, 316, ['Entry <b>50,000</b> ' + M + ' <s>was 100,000</s>', '<b>105,000</b> ' + M + ' a day max <s>was 210,000</s>', 'Floor 10 <b>35,000</b> · Floor 15 <b>70,000</b>', 'Floor 20 <b>105,000</b>, the most a day']],
  ['pay', 'POTIONS AND REVIVES', 596, 316, ['Small <b>10K</b> · Medium <b>15K</b> · Full <b>20K</b>', '<s>was 30K · 50K · 100K</s>', 'One of each size every 3 floors', '<b>Revive</b> 1 Shard ' + S1 + ', 3 times a climb']]];
function build() {
  let m = document.getElementById('tnAd'); if (m) return m;
  document.head.insertAdjacentHTML('beforeend', `<style>
#tnAd .tn{position:absolute;left:50%;top:50%;margin:-270px 0 0 -480px;width:960px;height:540px;box-shadow:0 0 0 4px #05030a,0 0 0 8px #ffb13b,0 0 0 12px #05030a;image-rendering:pixelated}
#tnAd .p1{transform:translateY(-22px) scale(.7);background:url(${SRC}) 0 0/11520px 540px}#tnAd .p2{transform:scale(.88);background:url(${SRC2}) 0 0/11520px 540px;display:none}#tnAd .p1,#tnAd .p2{animation:tnRun 1.44s steps(12) infinite}@keyframes tnRun{to{background-position-x:-11520px}}
#tnAd.notes .p1{display:none}#tnAd.notes .p2{display:block}
#tnAd .p1 button.p{position:absolute;padding:0;border:0;margin:0;background:transparent;cursor:pointer}#tnAd .p1 button.p:hover,#tnAd .p1 button.p:focus-visible{background:#ffffff1c;outline:4px solid #ffe27a;outline-offset:-2px}
#tnAd .f{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:16px}#tnAd .f .btn{position:relative;left:auto;top:auto;right:auto;bottom:auto;margin:0;white-space:nowrap}#tnAd .p1 .f{top:566px}#tnAd .p1 .f .btn{width:280px;height:62px;font-size:24px}#tnAd .p2 .f{top:470px}#tnAd .p2 .f .btn{width:220px;height:54px;font-size:18px}
#tnAd .g{position:absolute;width:348px;height:140px;padding:5px 0 0 12px;box-sizing:border-box;text-align:left}#tnAd .g p{margin:0;color:#e4defa;font-size:15px;line-height:32px;white-space:nowrap}#tnAd .g p b{color:#ffe08a;font-weight:normal}#tnAd .g p s{color:#a59cd2;text-decoration:none}#tnAd .g p img{height:20px;vertical-align:-4px;image-rendering:pixelated}
#tnAd .g.hot::before{content:'';position:absolute;left:-112px;top:-42px;width:462px;height:184px;outline:4px solid #ffe27a;pointer-events:none;animation:tnHot .8s steps(2) 3}@keyframes tnHot{50%{outline-color:#fff}}
@media (prefers-reduced-motion:reduce){#tnAd .p1,#tnAd .p2,#tnAd .g.hot::before{animation:none}}</style>`);
  document.getElementById('mSum').insertAdjacentHTML('beforebegin', `<div class="modal" id="tnAd"><div class="tn p1">${GO.map(([k, x, y, w, h, t]) => `<button class="p" data-k="${k}" aria-label="${t}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></button>`).join('')}<div class="f"><button class="btn ol" data-notes style="background:#3fbf5a">PATCH NOTES</button><button class="btn ol" data-no style="background:#c2304e">LATER</button></div></div>
    <div class="tn p2" aria-label="PATCH NOTES">${NOTES.map(([k, t, x, y, L]) => `<div class="g" data-s="${k}" aria-label="${t}" style="left:${x}px;top:${y}px">${L.map((l) => `<p class="ol">${l}</p>`).join('')}</div>`).join('')}
    <div class="f"><button class="btn ol" data-go style="background:#3fbf5a">▶ CLIMB NOW</button><button class="btn ol" data-back style="background:#6a4ad0">BACK</button><button class="btn ol" data-no style="background:#c2304e">LATER</button></div></div></div>`);
  return document.getElementById('tnAd');
}
function ad(next = () => {}, n = 0) {
  if (!ON) return next(); if (!pic.src) { pic.src = SRC; pic2.src = SRC2; } if (!pic.naturalWidth) return n < 25 ? void setTimeout(() => ad(next, n + 1), 400) : next();   // the picture first, so the window never opens empty
  if (n && (document.querySelector('.modal.show') || SUMC.on || window.Tower?.on)) return n < 300 ? void setTimeout(() => ad(next, n + 1), 1000) : undefined;
  const m = build(), shut = () => { m.classList.remove('show'); sfx('tap'); };
  const notes = (k) => { m.classList.add('notes'); for (const d of m.querySelectorAll('[data-s]')) d.classList.toggle('hot', d.dataset.s === k); sfx('tap'); };
  m.classList.remove('notes'); m.querySelectorAll('[data-no]').forEach((b) => { b.onclick = () => { shut(); setTimeout(next, 400); }; });
  m.querySelector('[data-notes]').onclick = () => notes(''); m.querySelector('[data-back]').onclick = () => { m.classList.remove('notes'); sfx('tap'); };
  m.querySelector('[data-go]').onclick = () => { shut(); window.Tower?.open(); };
  for (const b of m.querySelectorAll('.p')) b.onclick = () => notes(b.dataset.k);
  m.classList.add('show'); sfx('up');
}
window.TowerNews = { ad };
})();
