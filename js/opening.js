// A new document opens once. The terminal state is the original D3 image and controls.
(() => {
    const html=document.documentElement;
    const art=document.querySelector('.compact-art');
    const panel=document.querySelector('#palette');
    const image=art.querySelector('.cover-picture');
    const lid=art.querySelector('.lid-motion');
    const mode=document.body.dataset.opening;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const colors=[...art.querySelectorAll('.pigment')];
    const key='cocoa-lab-return-'+mode;
    let inView=false, loaded=false, started=false, timer=0, watcher;
    function stop() {
        clearTimeout(timer);
        watcher?.disconnect();
        started=true;
        delete html.dataset.lid;
    }
    function opened(){
        if (html.dataset.lid!=='opening') return;
        clearTimeout(timer);
        if(mode==='E2'&&!reduce.matches){
            html.dataset.lid='polish';
            timer=setTimeout(stop,945);
        }else stop();
    }
    function ready(){
        if(started||!inView||!loaded||document.hidden||!html.dataset.lid)return;
        started=true;
        watcher?.disconnect();
        timer=setTimeout(()=>{
            if(reduce.matches||document.hidden) return stop();
            html.dataset.lid='opening';
            timer=setTimeout(opened,1420);
        },390);
    }
    function watch(){
        if (reduce.matches||!('IntersectionObserver' in window))return stop();
        html.dataset.lid='closed';
        started=false; inView=false;
        watcher=new IntersectionObserver(entries=>{
            inView=entries[entries.length-1].intersectionRatio>=.5;
            ready();
        },{threshold:[0,.5]});
        watcher.observe(art);
    }
    function remember(){
        const selected=colors.findIndex(button=>button.getAttribute('aria-pressed')==='true');
        try {
            history.replaceState({...history.state,paletteIndex:selected,paletteDone:!html.dataset.lid},'');
        } catch { /* Returning with the browser cache still works without history storage. */ }
    }
    const previous=history.state, back=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
    let returning=null;
    try{
        const value=sessionStorage.getItem(key);
        // A detail page can link to the plain home page or an anchored section.
        if(value!==null&&/^[0-4]$/.test(value)) returning=Number(value);
        sessionStorage.removeItem(key);
    }catch{ /* Local file storage can be restricted. */ }
    if(back&&Number.isInteger(previous?.paletteIndex))returning=previous.paletteIndex;
    if(returning!==null) colors[returning]?.click();
    if (back||returning!==null||location.hash&&location.hash!=='#palette')stop();
    else watch();
    html.dataset.caseReady='';
    lid.addEventListener('animationend',e=>{ if(e.animationName==='raise-cover') opened() });
    const settle=()=>{if(html.dataset.lid)stop()};
    // Keep hit testing native even when the cover is moving.
    for(const type of ['pointerdown','focusin','click']) panel.addEventListener(type,settle,{capture:true,passive:true});
    document.addEventListener('click',e=>{
        const link=e.target.closest('a');
        if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        if(link.matches('.to-colors'))settle();
        if(link.matches('#projects .piece a.bear-btn')){
            const selected=colors.findIndex(button=>button.getAttribute('aria-pressed')==='true');
            try{ sessionStorage.setItem(key,String(selected)); }catch{}
            remember();
        }
    });
    window.addEventListener('pagehide',()=>{stop();remember()});
    window.addEventListener('pageshow',e=>{if(e.persisted)stop()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)stop();else ready()});
    reduce.addEventListener('change',()=>{if(reduce.matches)stop()});
    image.decode().then(()=>{loaded=true;ready()}).catch(stop);
})();
