/* Decorative, semantic shortcut icons. Composite artwork is unique per rendered shortcut. */
(()=>{'use strict';
const d=document,selectors=['.nav a','.actions>a','#mobile-nav a','.footer-links a','.footer-links button','.filters>a','.filters>button','.topic-grid>a','.topic-grid>button','.follow-actions>a','.footer-invitation>a','.back-top','.article-tools>.button','.panel-heading>a','.section-head>a','.rss-steps>a','.feed-address>button'];
const nodes=[...new Set(selectors.flatMap(s=>[...d.querySelectorAll(s)]))];
const clean=node=>(node.textContent||node.getAttribute('aria-label')||'').replace(/[↗↑↓→·]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const glyph=label=>{
 if(/home/.test(label))return '<path d="M3 11.5 12 4l9 7.5V21h-6v-6H9v6H3Z"/>';
 if(/articles|journal/.test(label))return '<path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H12v18H7.5A3.5 3.5 0 0 0 4 23Zm16 0A3.5 3.5 0 0 0 16.5 2H12v18h4.5A3.5 3.5 0 0 1 20 23Z"/>';
 if(/latest|what.s new/.test(label))return '<path d="M13 2 5 13h6l-1 9 9-12h-6Z"/>';
 if(/student/.test(label))return '<path d="m2 9 10-5 10 5-10 5Zm4 3v5c3 3 9 3 12 0v-5"/>';
 if(/mission/.test(label))return '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m15 9 6-6"/>';
 if(/author/.test(label))return '<path d="m4 20 4.5-1 10-10-3.5-3.5-10 10Zm10-13 3.5 3.5M4 22h16"/>';
 if(/correction|feedback/.test(label))return '<path d="M4 4h16v13H9l-5 4Zm5 6 2 2 4-5"/>';
 if(/reading list|bookmark/.test(label))return '<path d="M6 3h12v19l-6-4-6 4Z"/>';
 if(/all on|all perspectives/.test(label))return '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>';
 if(/find your next topic/.test(label))return '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4Z"/>';
 if(/artificial|\bai\b/.test(label))return '<path d="M9 4a3 3 0 0 0-3 3v2a3 3 0 0 0-2 5 3 3 0 0 0 3 5h2m6-15a3 3 0 0 1 3 3v2a3 3 0 0 1 2 5 3 3 0 0 1-3 5h-2M9 8h6M9 12h6M9 16h6M12 4v16"/>';
 if(/comput/.test(label))return '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>';
 if(/security/.test(label))return '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>';
 if(/connected/.test(label))return '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="m7 11 10-4m-10 6 10 4"/>';
 if(/web|topic/.test(label))return '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>';
 if(/eee|electrical/.test(label))return '<path d="M3 7h5l2-3 4 16 2-7h5M5 17h3m8-10h3"/>';
 if(/editorial/.test(label))return '<path d="M5 3h14v18H5Zm4 5h6m-6 4h6m-6 4h3"/><path d="m14 16 1.5 1.5L19 14"/>';
 if(/privacy/.test(label))return '<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6Zm-3 9 2 2 4-5"/>';
 if(/terms/.test(label))return '<path d="M6 2h9l4 4v16H6Zm9 0v5h4M9 11h7m-7 4h7m-7 4h5"/>';
 if(/find|search/.test(label))return '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>';
 if(/theme/.test(label))return '<path d="M20 15.5A8 8 0 1 1 8.5 4 6.5 6.5 0 0 0 20 15.5Z"/><path d="M17 3v4m-2-2h4"/>';
 if(/copy/.test(label))return '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>';
 if(/rss|feed/.test(label))return '<path d="M5 19h.1M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/>';
 if(/back to/.test(label))return '<path d="m6 10 6-6 6 6m-6-6v16"/>';
 if(/curiosity|topic/.test(label))return '<path d="M12 3a7 7 0 0 0-4 12.7V19h8v-3.3A7 7 0 0 0 12 3Zm-3 20h6"/>';
 if(/share/.test(label))return '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.5 10.5 7-4m-7 7 7 4"/>';
 if(/source/.test(label))return '<path d="M9 12a4 4 0 0 1 4-4h4a4 4 0 0 1 0 8h-3M15 12a4 4 0 0 1-4 4H7a4 4 0 0 1 0-8h3"/>';
 return '<path d="M4 12h14m-5-5 5 5-5 5"/>';
};
let n=0;for(const node of nodes){if(node.closest('.social-actions')||node.querySelector(':scope > .tg-shortcut-icon')||node.matches('.icon'))continue;const label=clean(node),id=++n,variant=id%4;const frame=variant===0?'<circle class="tg-icon-frame" cx="12" cy="12" r="10"/>':variant===1?'<path class="tg-icon-frame" d="M4 4h16v16H4Z"/>':variant===2?'<path class="tg-icon-frame" d="m12 2 10 10-10 10L2 12Z"/>':'<path class="tg-icon-frame" d="M12 2 21 7v10l-9 5-9-5V7Z"/>';const svg=d.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.classList.add('tg-shortcut-icon');svg.dataset.iconKey=`${label.replace(/[^a-z0-9]+/g,'-')}-${id}`;const ax=2+(id*7%19),ay=2+(id*11%19),ar=(.45+(id%5)*.08).toFixed(2);svg.innerHTML=frame+glyph(label)+`<circle class="tg-icon-accent" cx="${ax}" cy="${ay}" r="${ar}"/>`;node.prepend(svg);node.classList.add('tg-icon-link')}
})();
