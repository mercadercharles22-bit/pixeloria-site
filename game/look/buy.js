/* BUY $MAGIC: a golden tile under CHAT that opens the token's page on pump.fun in a new tab, and the look of the same link in the WALLET window
   (buyLink() in index.html). The address is BUY_URL in index.html; the website has its own copy (site/index.html, data-buy). Art: tools/buy-art.mjs */
(() => {
const $ = (id) => document.getElementById(id), css = document.createElement('style');
css.textContent = `
#buyB{left:auto;right:10px;top:262px;margin-left:var(--ex);margin-top:calc(-1*var(--ey));margin-right:calc(-1*var(--ex));text-decoration:none;color:#ffe9a0;background:url(look/art/h-buy.png) 0 0/1008px 72px!important;animation:buyT 1.2s steps(12) infinite}
#buyB{isolation:isolate}#buyB::before{content:'';position:absolute;inset:1px;z-index:-1;box-shadow:0 0 14px 5px #a86cff;animation:buyG 1.1s ease-in-out infinite alternate;pointer-events:none}
#buyB>.lkM{background:none}#buyB .mkBdg{right:auto;left:-10px;background:#2e9a4a}
@keyframes buyT{to{background-position-x:-1008px}}@keyframes buyG{from{opacity:.35}to{opacity:1}}
#mEco .ecs .btn.buyL{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px!important;width:230px!important;padding:0 0 4px;text-decoration:none;color:#fff;clip-path:none;border:16px solid transparent;border-image:url(look/art/g-btnbuy.png) 8 fill/16px;background:none;box-shadow:none}
#mEco .ecs .btn.buyL:hover{filter:brightness(1.15)}.buyL i{display:block;flex:none;width:28px;height:28px;margin:-6px 0;background:url(sprites/token/magicfire-token-64.png) 0 0/28px 28px}
@media (prefers-reduced-motion:reduce){#buyB,#buyB::before{animation:none}}`;
document.head.append(css);
const a = document.createElement('a'); a.id = 'buyB'; a.className = 'btn mb ol'; a.href = BUY_URL; a.target = '_blank'; a.rel = 'noopener'; a.title = 'BUY $MAGIC on pump.fun';
a.innerHTML = '<i class="lkM"></i><span class="n">$MAGIC</span>'; ($('chatB') || $('dailyB') || $('walB')).after(a); LOOK.tag('buyB', 'BUY');
a.addEventListener('click', () => sfx('tap'));
})();
