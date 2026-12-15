(() => {
 
 const badges=[...document.querySelectorAll('#folio .chapter[data-chapter] .serial')];
 const original=badges.map(b=>b.innerHTML);
 const outline='<path d="M11.9 18.6C6.2 15.3 7.2 6.8 13.8 6.2c3.9-.3 6.6 1.7 7.6 4.7a23 23 0 0 1 11.2 0c1-3 3.7-5 7.6-4.7 6.6.6 7.6 9.1 1.9 12.4 2.3 3.4 3.7 7.4 3.4 12.1-.6 9.1-8.5 13.8-18.5 13.8S9.1 39.8 8.5 30.7c-.3-4.7 1.1-8.7 3.4-12.1Z"/>';
 const ring='<ellipse cx="27" cy="25.5" rx="24.9" ry="23.2" stroke="#d39b90" stroke-width="1.1"/>';
 const svg=paths=>'<svg viewBox="0 0 54 51" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+paths+'</svg>';
 const face=svg(outline+'<path d="M12 13a3.1 3.1 0 0 1 5-2M42 13a3.1 3.1 0 0 0-5-2"/><g class="e-ink" fill="currentColor" stroke="none"><circle cx="19.8" cy="25.4" r="1.65"/><circle cx="34.2" cy="25.4" r="1.65"/><path d="M24 29q3-2.5 6 0c.4 3.5-6.4 3.5-6 0" stroke="none"/></g><path class="e-ink" d="M27 31v1.7m-5.2 0Q24 36.4 27 32.8q3 3.6 5.2-.1" stroke-width="1.55"/><path d="M14.6 30.5l2-.55M39.4 30.5l-2-.55" opacity=".78"/>');
 const paw=svg(ring+'<g fill="currentColor" stroke="none"><ellipse cx="15.3" cy="22.3" rx="3.2" ry="4.4" transform="rotate(-26 15.3 22.3)"/><ellipse cx="22.7" cy="16.2" rx="3.35" ry="4.64" transform="rotate(-8 22.7 16.2)"/><ellipse cx="31.3" cy="16.2" rx="3.35" ry="4.64" transform="rotate(8 31.3 16.2)"/><ellipse cx="38.7" cy="22.3" rx="3.2" ry="4.4" transform="rotate(26 38.7 22.3)"/><path d="M16.6 32.9c1.5-4 6.3-10 10.4-10s8.9 6 10.4 10c1.5 4.4-2 7-5.1 6.6-4-.7-6.6-1.8-10.5 0-3.6.5-6.7-2.2-5.2-6.6Z"/></g>');
 function choose(letter){
   if(!['A','B','C','D','original'].includes(letter))return;
   badges.forEach((node,i)=>{
     const numeral='<span class="e-digit">'+(i+1)+'</span>';
     node.classList.toggle('e-badge',letter!=='original');
     node.dataset.design=letter;
     node.innerHTML=({A:face,B:svg(ring)+numeral,C:paw,D:svg(outline)+numeral,original:original[i]})[letter];
   });
 }
 choose('A');
 const nav=document.querySelector('#main-nav');
 let lane,wrapper,hovered,focused;
 function refresh(){
   if(!lane)return;
   const active=hovered||focused;
   lane.classList.toggle('behind-tab',!!active&&active.offsetWidth>0);
   if(!active)return;
   const r=active.getBoundingClientRect(),edge=nav.getBoundingClientRect().left;
   const inset=Math.min(10,r.width*.14);
   lane.style.setProperty('--hide-left',(r.left-edge+inset)+'px');
   lane.style.setProperty('--hide-right',(r.right-edge-inset)+'px');
 }
 function setRun(mode) {
   if(!wrapper)return;
   const small=mode==='small';
   nav.classList.toggle('e-runner',small);
   if(small)lane.appendChild(wrapper);else nav.appendChild(wrapper);
   refresh();
 }
 function boot(){
   wrapper=nav?.querySelector('#walking-bear-wrapper');
   if(!wrapper)return;
   lane=document.createElement('div');
   lane.className='e-run-lane';
   lane.setAttribute('aria-hidden','true');
   nav.appendChild(lane);
   setRun('small');
   for(const link of nav.querySelectorAll('.bear-nav-btn')){
      link.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hovered=link;refresh()}});
      link.addEventListener('pointerleave',()=>{hovered=null;refresh()});
      link.addEventListener('focus',()=>{focused=link.matches(':focus-visible')?link:null;refresh()});
      link.addEventListener('blur',()=>{focused=null;refresh()});
   }
   addEventListener('resize',refresh,{passive:true});
   document.fonts.ready.then(refresh);
 }
 // main.js creates the bear on its first idle callback. Stop observing immediately after it arrives.
 if(nav){
    nav.classList.toggle('e-runner',true);
    if(nav.querySelector('#walking-bear-wrapper'))boot();
    else {
        const arrival = new MutationObserver(()=>{
            if(!nav.querySelector('#walking-bear-wrapper'))return;
            arrival.disconnect();
            boot();
        });
        arrival.observe(nav,{childList:true});
    }
 }
})();
