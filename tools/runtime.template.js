// Boot paths are derived from this script, never the browser's current route.
(() => {
  const src=document.currentScript.src;
  const marker=src.lastIndexOf('/assets/');
  const root=new URL(marker>=0?src.slice(0,marker+1):'../../',src);
  window.GameVerseRoot=root;
  window.GameVerseAsset=path=>{const match=String(path).match(/^(index|games|about|support|privacy|offline|repair|recover|detail|play)\.html([?#].*)?$/);return new URL(match?(match[1]==='index'?'./':match[1]+'/')+(match[2]||''):path,root).href;};
  window.GAMEVERSE_BUILD='__REVISION__';
  window.GAMEVERSE_GAMES ||= __CATALOG__;
  const fallback=game=>game.iconData;
  document.addEventListener('error',event=>{
    const img=event.target;if(img.tagName!=='IMG')return;
    const game=(window.GAMEVERSE_GAMES||[]).find(g=>[g.card,g.cover,g.thumb,g.icon].some(p=>p&&new URL(p,root).href.split('?')[0]===img.src.split('?')[0])||img.dataset.gameId===g.id);
    if(!game)return;
    img.dataset.gameId=game.id;
    const attempt=Number(img.dataset.fallbackAttempt||0);img.dataset.fallbackAttempt=attempt+1;
    if(attempt===0&&game.thumb&&img.src!==new URL(game.thumb,root).href)img.src=new URL(game.thumb,root);
    else if(attempt<2){img.src=fallback(game);img.classList.add('art-fallback');}
  },true);
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('img[src]').forEach(img=>{const raw=img.getAttribute('src');if(raw&&!/^(https?:|data:|blob:)/.test(raw))img.src=new URL(raw,root)});
  });
})();
