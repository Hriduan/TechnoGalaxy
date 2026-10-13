// Device-local run counts; not site-wide analytics, visitors, or authenticated records.
window.GameVersePlayStats=(()=>{
 const store=window.GameVerseStorage,ids=new Set((window.GAMEVERSE_GAMES||[]).map(g=>g.id));
 const number=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.min(10000000,Math.floor(n)):0};
 function read(id){return{runs:ids.has(id)?number(store?.getItem('gameverse-plays-'+id)):0,lastPlayed:ids.has(id)&&Number.isFinite(Number(store?.getItem('gameverse-played-at-'+id)))?Math.max(0,Number(store?.getItem('gameverse-played-at-'+id))||0):0}}
 function ranked(){return(window.GAMEVERSE_GAMES||[]).map(g=>({...g,...read(g.id)})).sort((a,b)=>b.runs-a.runs||b.lastPlayed-a.lastPlayed||(a.order||0)-(b.order||0))}
 function recordRun(id){if(!ids.has(id))return;const value=read(id);store?.setItem('gameverse-played-at-'+id,Date.now());store?.setItem('gameverse-plays-'+id,value.runs+1);document.dispatchEvent(new CustomEvent('gameverse:plays-updated',{detail:{id,runs:value.runs+1}}))}
 return{read,ranked,recordRun};
})();
