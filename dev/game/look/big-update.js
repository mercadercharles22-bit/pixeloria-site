// PIXELORIA — the ad of the BIG UPDATE (World 4, World 5, THE FORGE, BACKPACK). It greets every time the game is opened, before the other ads
// (premPromo in index.html). The banner is the window, at 70% of the screen, and each of its four pictures opens what it shows. LATER goes on to the next ad.
// Picture: tools/update-banner.mjs (Pixelorama), 12 frames of 480x270. To end the ad, set ON to false.
(() => {
const ON = true, SRC = 'look/update-art/b-banner.png', pic = new Image();
// where the four pictures are on the screen: left, top, width, height
const GO = [['w4', 14, 82, 462, 248, 'WORLD 4'], ['w5', 484, 82, 462, 248, 'WORLD 5'], ['forge', 14, 338, 462, 188, 'THE FORGE'], ['pack', 484, 338, 462, 188, 'BACKPACK']];
const open = {
  w4: () => openStages(), w5: () => openStages(), forge: () => window.PxItems?.open('forge'),
  pack: () => { window.PxItems?.bag(); setTimeout(() => { const b = document.getElementById('ivUp'); if (b?.offsetParent && !document.getElementById('ivPackGo')) b.click(); }, 250); },
};
function ad(next = () => {}, n = 0) {
  if (!ON) return next(); if (!pic.src) pic.src = SRC; if (!pic.naturalWidth) return n < 25 ? void setTimeout(() => ad(next, n + 1), 400) : next();   // the picture first, so the window never opens empty
  if (n && (document.querySelector('.modal.show') || SUMC.on || window.Tower?.on)) return n < 300 ? void setTimeout(() => ad(next, n + 1), 1000) : undefined;
  let m = document.getElementById('buAd');
  if (!m) {
    document.head.insertAdjacentHTML('beforeend', `<style>
#buAd .bu{position:absolute;left:50%;top:50%;margin:-270px 0 0 -480px;transform:scale(.7);box-shadow:0 0 0 4px #05030a,0 0 0 8px #ffb13b,0 0 0 12px #05030a;width:960px;height:540px;background:url(${SRC}) 0 0/11520px 540px;image-rendering:pixelated;animation:buRun 1.44s steps(12) infinite}@keyframes buRun{to{background-position-x:-11520px}}
#buAd .bu button.p{position:absolute;padding:0;border:0;margin:0;background:transparent;cursor:pointer}#buAd .bu button.p:hover,#buAd .bu button.p:focus-visible{background:#ffffff1c;outline:4px solid #ffe27a;outline-offset:-2px}
#buAd .bu .tip{position:absolute;left:20px;top:24px;font-size:22px;line-height:28px;color:#cfc8ff}#buAd .bu .btn{position:absolute;right:14px;top:14px;margin:0;width:150px;height:50px;font-size:22px;background:#c2304e}
@media (prefers-reduced-motion:reduce){#buAd .bu{animation:none}}</style>`);
    document.getElementById('mSum').insertAdjacentHTML('beforebegin', `<div class="modal" id="buAd"><div class="bu"><div class="tip ol">TAP A PICTURE</div>${GO.map(([k, x, y, w, h, t]) => `<button class="p" data-k="${k}" aria-label="${t}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></button>`).join('')}<button class="btn ol" data-no>LATER</button></div></div>`);
    m = document.getElementById('buAd');
  }
  const shut = () => { m.classList.remove('show'); sfx('tap'); };
  m.querySelector('[data-no]').onclick = () => { shut(); setTimeout(next, 400); };
  for (const b of m.querySelectorAll('.p')) b.onclick = () => { shut(); open[b.dataset.k](); };
  m.classList.add('show'); sfx('up');
}
window.BigUpdate = { ad };
})();
