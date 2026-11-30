// shared chrome: nav + footer injected so every page stays in sync
const LOGO = `<img src="/avatar" alt="stay" width="30" height="30">`;
const LOGO_SM = `<img src="/avatar" alt="stay" width="24" height="24">`;
const INVITE = '/invite';
const SUPPORT = '/support';
const NAV = [['Commands','/commands'],['Embeds','/embeds'],['Status','/status'],['Docs','/docs'],['Changelogs','/changelogs'],['Dashboard','/dashboard']];

// small inline icons shown beside each nav label
const NAV_ICONS = {
  Commands:'<path d="m4 7 5 5-5 5M12 17h8"/>',
  Embeds:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18"/>',
  Status:'<path d="M3 12h4l3 8 4-16 3 8h4"/>',
  Docs:'<path d="M4 4h7v16H6a2 2 0 0 1-2-2zM20 4h-7v16h5a2 2 0 0 0 2-2z"/>',
  Changelogs:'<path d="M3 6h13M3 12h13M3 18h9M19 8v6M19 17v.01"/>',
  Dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
};
function navIcon(t){return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${NAV_ICONS[t]||''}</svg>`;}

// typewriter: types text into el, optional caret while typing, then stops.
// respects reduced-motion (instant). Returns a promise that resolves when done.
function typewriter(el, text, opts){
  opts=opts||{};
  const speed=opts.speed||38, start=opts.delay||0;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){
    el.textContent=text; return Promise.resolve();
  }
  el.textContent=''; el.classList.add('tw-typing');
  return new Promise(res=>{
    setTimeout(()=>{
      let i=0;
      const tick=()=>{
        if(i<=text.length){ el.textContent=text.slice(0,i); i++; setTimeout(tick,speed+(Math.random()*40-20)); }
        else { el.classList.remove('tw-typing'); res(); }
      };
      tick();
    },start);
  });
}
// type a heading made of multiple coloured spans in sequence
async function typeSequence(parts, opts){
  for(const p of parts){ await typewriter(p.el, p.text, {speed:opts&&opts.speed, delay:p.delay||0}); }
}

function mountChrome(active){
  mountFluid();
  mountLoader();
  mountDream();
  const links = NAV.map(([t,h])=>{
    const on = t.toLowerCase()===active;
    return `<a href="${h}"${on?' class="active"':''}>${navIcon(t)}${t}</a>`;
  }).join('');
  document.body.insertAdjacentHTML('afterbegin',`
    <header class="nav"><div class="nav-bar">
      <a class="brand" href="/"><span class="logo">${LOGO}</span><span class="word">stay</span></a>
      <nav class="nav-pill" id="navlinks">${links}</nav>
      <a href="${SUPPORT}" class="nav-support">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.02.06.03.09.02 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z"/></svg>
        support</a>
      <button class="nav-toggle" id="navtoggle" aria-label="Menu">☰</button>
    </div></header>`);
  const tgl=document.getElementById('navtoggle');
  if(tgl) tgl.onclick=()=>document.getElementById('navlinks').classList.toggle('open');

  document.body.insertAdjacentHTML('beforeend',`
    <footer class="ft"><div class="wrap ft-inner">
      <div class="ft-left"><span class="logo">${LOGO_SM}</span><span>© ${new Date().getFullYear()} stay</span></div>
      <div class="ft-links">
        <a href="/commands">Commands</a><a href="/docs">Docs</a><a href="/status">Status</a>
        <a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="${INVITE}">Invite</a><a href="${SUPPORT}">Support</a>
      </div>
    </div></footer>`);
}
function fmt(n){return (n??0).toLocaleString('en-US');}

// animate a number rolling up to its target, fast and smooth.
// format(value) -> string  (defaults to fmt). Respects reduced-motion.
function countUp(el, target, opts){
  if(!el) return;
  opts=opts||{};
  const format = opts.format || fmt;
  const dur = opts.dur || 1300;
  const delay = opts.delay || 0;
  target = +target || 0;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce || target<=0){ el.textContent = format(target); return; }
  el.textContent = format(0); // show a starting value right away
  const ease = t => 1 - Math.pow(1 - t, 3); // easeOutCubic — quick then settles
  function run(){
    const start = performance.now();
    function step(now){
      const p = Math.min(1, (now - start) / dur);
      el.textContent = format(Math.round(ease(p) * target));
      if(p < 1) requestAnimationFrame(step);
      else el.textContent = format(target);
    }
    requestAnimationFrame(step);
  }
  if(delay) setTimeout(run, delay); else run();
}

// full-screen logo loader — flashes, rises, shrinks away on load,
// and reappears when navigating to another page on the site.
function mountLoader(){
  if(document.getElementById('loader')) return;
  const css=`
    #loader{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;
      background:radial-gradient(circle at 50% 45%,#2a0c20 0%,#0e030a 72%);
      transition:opacity .5s ease;}
    #loader.hide{opacity:0;pointer-events:none}
    #loader .ldr-wrap{position:relative;display:grid;place-items:center}
    #loader .halo{position:absolute;width:240px;height:240px;border-radius:50%;
      background:radial-gradient(circle,rgba(255,140,198,.45),rgba(255,140,198,0) 65%);
      filter:blur(6px);animation:ldr-halo 1.8s ease-in-out infinite}
    #loader .ring{position:absolute;width:140px;height:140px;border-radius:50%;
      border:2px solid transparent;border-top-color:rgba(255,160,205,.95);
      border-right-color:rgba(255,160,205,.3);animation:ldr-spin 1.1s linear infinite}
    #loader img{width:104px;height:104px;position:relative;border-radius:50%;
      filter:drop-shadow(0 0 14px rgba(255,140,198,.7)) drop-shadow(0 0 34px rgba(255,95,168,.45));
      animation:ldr-pulse 1.4s ease-in-out infinite}
    #loader.out .ldr-wrap{animation:ldr-out .62s cubic-bezier(.55,0,.25,1) forwards}
    @keyframes ldr-pulse{0%,100%{opacity:.82;transform:scale(1)}
      50%{opacity:1;transform:scale(1.05);filter:drop-shadow(0 0 22px rgba(255,140,198,.9)) drop-shadow(0 0 48px rgba(255,95,168,.6))}}
    #loader .lz{position:absolute;left:62px;top:-30px;font-family:'Fredoka',sans-serif;font-weight:700;color:#ffd1e8;
      text-shadow:0 0 10px rgba(255,140,198,.8);opacity:0;animation:ldr-z 2.1s ease-out infinite}
    #loader .lz:nth-child(5){animation-delay:.7s;font-size:20px}#loader .lz:nth-child(6){animation-delay:1.4s;font-size:26px}
    @keyframes ldr-z{0%{opacity:0;transform:translate(0,10px) rotate(-8deg)}30%{opacity:1}100%{opacity:0;transform:translate(28px,-34px) rotate(10deg)}}
    @keyframes ldr-halo{0%,100%{opacity:.5;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
    @keyframes ldr-spin{to{transform:rotate(360deg)}}
    @keyframes ldr-out{0%{opacity:1;transform:translateY(0) scale(1)}
      40%{opacity:1;transform:translateY(-18px) scale(1.1)}
      100%{opacity:0;transform:translateY(-46px) scale(.08)}}
    @media(prefers-reduced-motion:reduce){
      #loader img,#loader .halo,#loader .ring{animation:none}
      #loader.out .ldr-wrap{animation:none}}`;
  document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
  document.body.insertAdjacentHTML('afterbegin',
    `<div id="loader"><div class="ldr-wrap"><div class="halo"></div><div class="ring"></div><img src="/avatar?size=512" alt=""><span class="lz">z</span><span class="lz">z</span><span class="lz">z</span></div></div>`);
  const el=document.getElementById('loader');

  function dismiss(){
    el.classList.add('out');
    setTimeout(()=>el.classList.add('hide'),600);
    setTimeout(()=>{ if(el.classList.contains('hide')) el.style.display='none'; },1120);
  }
  const shownAt=performance.now();
  function ready(){ const wait=Math.max(0,520-(performance.now()-shownAt)); setTimeout(dismiss,wait); }
  if(document.readyState==='complete') ready();
  else window.addEventListener('load',ready);

  document.addEventListener('click',e=>{
    const a=e.target.closest && e.target.closest('a');
    if(!a) return;
    const href=a.getAttribute('href')||'';
    if(a.target==='_blank'||a.hasAttribute('download')) return;
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0) return;
    if(href.startsWith('http')||href.startsWith('//')||href.startsWith('#')||href.startsWith('mailto')) return;
    if(href==='') return;
    el.style.display='grid';el.classList.remove('out','hide');
  });
  window.addEventListener('pageshow',ev=>{ if(ev.persisted){ el.classList.add('out','hide');el.style.display='none'; }});
}

// site-wide background — smooth flowing grayscale fluid: soft black shapes
// drift slowly over a grey base. Rendered at low res and upscaled by the
// browser, which keeps it buttery-smooth and cheap on the GPU.
function mountFluid(){
  if(document.getElementById('fluid')) return;
  document.body.insertAdjacentHTML('afterbegin','<canvas id="fluid" aria-hidden="true"></canvas>');
  const c=document.getElementById('fluid');
  Object.assign(c.style,{position:'fixed',inset:'0',width:'100%',height:'100%',
    zIndex:'-2',pointerEvents:'none'});
  const x=c.getContext('2d');
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCALE=0.42;                     // low-res backing store → smooth upscale + speed
  let W,H,raf,start=performance.now();
  // blobs live in 0..1 space; they drift on slow sine paths
  const darks=[
    {bx:.50,by:.20,ax:.10,ay:.08,sx:.07,sy:.06,px:1.0,r:.74},
    {bx:.16,by:.58,ax:.16,ay:.15,sx:.12,sy:.08,px:3.2,r:.56},
    {bx:.84,by:.30,ax:.14,ay:.16,sx:.10,sy:.13,px:5.1,r:.60},
    {bx:.58,by:.82,ax:.18,ay:.14,sx:.08,sy:.11,px:6.0,r:.58}
  ];
  const lights=[
    {bx:.28,by:.30,ax:.18,ay:.13,sx:.14,sy:.10,px:0.4,r:.52,a:.26},
    {bx:.76,by:.62,ax:.20,ay:.16,sx:.11,sy:.15,px:2.1,r:.58,a:.36},
    {bx:.40,by:.80,ax:.22,ay:.14,sx:.09,sy:.13,px:4.0,r:.58,a:.34}
  ];
  function resize(){ W=c.width=Math.max(2,Math.round(innerWidth*SCALE));
    H=c.height=Math.max(2,Math.round(innerHeight*SCALE)); }
  function draw(now){
    const t=(now-start)/1000, maxd=Math.max(W,H);
    // grey base
    const bg=x.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#2b0c21'); bg.addColorStop(1,'#0e030a');
    x.fillStyle=bg; x.fillRect(0,0,W,H);
    // lighter swirls
    x.globalCompositeOperation='lighter';
    for(const b of lights){
      const cx=(b.bx+Math.sin(t*b.sx+b.px)*b.ax)*W, cy=(b.by+Math.cos(t*b.sy+b.px)*b.ay)*H, R=b.r*maxd;
      const g=x.createRadialGradient(cx,cy,0,cx,cy,R);
      g.addColorStop(0,'rgba(255,110,180,'+(b.a*.55)+')'); g.addColorStop(1,'rgba(255,110,180,0)');
      x.fillStyle=g; x.fillRect(0,0,W,H);
    }
    // soft black shapes
    x.globalCompositeOperation='source-over';
    for(const b of darks){
      const cx=(b.bx+Math.sin(t*b.sx+b.px)*b.ax)*W, cy=(b.by+Math.cos(t*b.sy+b.px)*b.ay)*H, R=b.r*maxd;
      const g=x.createRadialGradient(cx,cy,0,cx,cy,R);
      g.addColorStop(0,'rgba(14,3,10,.9)'); g.addColorStop(.6,'rgba(14,3,10,.36)'); g.addColorStop(1,'rgba(14,3,10,0)');
      x.fillStyle=g; x.fillRect(0,0,W,H);
    }
    raf=requestAnimationFrame(draw);
  }
  resize();
  if(reduce){ draw(performance.now()); cancelAnimationFrame(raf); }
  else raf=requestAnimationFrame(draw);
  let to; addEventListener('resize',()=>{clearTimeout(to);to=setTimeout(()=>{
    cancelAnimationFrame(raf); resize(); reduce?draw(performance.now()):(raf=requestAnimationFrame(draw));
  },150);});
}


// ============================================================
//  sleepy pink extras: floating z's / stars / hearts, smooth wheel
//  scrolling, cursor spotlight on cards, scroll reveal, click sparkles
// ============================================================
const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG_STAR  = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.6 6.1 6.6.6-5 4.4 1.5 6.5L12 16.7 6.3 20.1l1.5-6.5-5-4.4 6.6-.6z" fill="#ffb3d9" stroke="#fff0f7" stroke-width="1.2" stroke-linejoin="round"/></svg>';
const SVG_HEART = '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.7 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.3 0 5.4 3.2 4.2 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" fill="#ff8cc6" stroke="#ffe3f1" stroke-width="1.2"/></svg>';
const SVG_SPARK = '<svg viewBox="0 0 24 24"><path d="M12 1c.6 5.6 2.4 8.8 10 11-7.6 2.2-9.4 5.4-10 11-.6-5.6-2.4-8.8-10-11 7.6-2.2 9.4-5.4 10-11z" fill="#ffd6ea"/></svg>';

function mountDream(){
  if(REDUCE || document.getElementById('dream')) return;
  const layer=document.createElement('div'); layer.id='dream'; layer.setAttribute('aria-hidden','true');
  const small = innerWidth < 700;
  const kinds = ['z','z','z','star','star','heart','heart','spark'];
  const count = small ? 8 : 13;
  const r=(a,b)=>a+Math.random()*(b-a);
  let html='';
  for(let i=0;i<count;i++){
    const k=kinds[i%kinds.length];
    const size = k==='z'? r(16,30) : r(12,22);
    const style=`left:${r(2,96)}%;width:${size}px;height:${size}px;--d:${r(20,34)}s;--delay:${-r(0,34)}s;--s:${r(4,7)}s;--o:${k==='z'?r(.5,.8):r(.45,.75)};--r:${r(-30,30)}deg`;
    if(k==='z') html+=`<div class="f z" style="${style};font-size:${size}px"><span>${Math.random()<.5?'z':'Z'}</span></div>`;
    else html+=`<div class="f" style="${style}">${k==='star'?SVG_STAR:k==='heart'?SVG_HEART:SVG_SPARK}</div>`;
  }
  for(let i=0;i<(small?14:28);i++) html+=`<i class="tw" style="left:${r(0,100)}%;top:${r(0,100)}%;--d:${r(2.5,6)}s;--delay:${-r(0,6)}s"></i>`;
  layer.innerHTML=html;
  document.body.prepend(layer);
}

// smooth wheel scrolling (eased), native on touch/trackpads that already glide
(function smoothScroll(){
  if(REDUCE || matchMedia('(pointer: coarse)').matches) { document.documentElement.classList.add('no-smooth'); return; }
  let target=scrollY, cur=scrollY, running=false;
  const max=()=>document.documentElement.scrollHeight-innerHeight;
  function scrollableParent(el){
    for(; el && el!==document.body; el=el.parentElement){
      const s=getComputedStyle(el);
      if(/(auto|scroll)/.test(s.overflowY) && el.scrollHeight>el.clientHeight+1) return true;
    }
    return false;
  }
  function loop(){
    cur += (target-cur)*0.12;
    if(Math.abs(target-cur)<0.5){ cur=target; running=false; }
    window.scrollTo(0,cur);
    if(running) requestAnimationFrame(loop);
  }
  addEventListener('wheel',e=>{
    if(e.ctrlKey || e.defaultPrevented || scrollableParent(e.target)) return;
    // trackpads send many tiny deltas — let them scroll natively
    if(Math.abs(e.deltaY)<4 && e.deltaMode===0) { target=cur=scrollY; return; }
    e.preventDefault();
    const d = e.deltaMode===1 ? e.deltaY*32 : e.deltaY;
    if(!running){ cur=scrollY; target=scrollY; }
    target=Math.max(0,Math.min(max(),target+d));
    if(!running){ running=true; requestAnimationFrame(loop); }
  },{passive:false});
  // keep in sync with keyboard / scrollbar / anchor jumps
  addEventListener('scroll',()=>{ if(!running){ target=cur=scrollY; } },{passive:true});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]'); if(!a) return;
    const el=document.querySelector(a.getAttribute('href')); if(!el) return;
    e.preventDefault(); target=Math.min(max(),el.getBoundingClientRect().top+scrollY-90);
    if(!running){ cur=scrollY; running=true; requestAnimationFrame(loop); }
  });
})();

// cursor spotlight + reveal on cards across every page
const GLOW_SEL='.card,.stat,.feat-card,.card-cmd,.entry,.gcard,.guide,.dcard,.cat-card,.shard,.srv-card,.perk,.win';
function wireGlow(root){
  (root||document).querySelectorAll(GLOW_SEL).forEach(el=>{
    if(el.dataset.glow) return; el.dataset.glow='1';
    if(!el.classList.contains('win')) el.classList.add('glowable');
    el.addEventListener('pointermove',e=>{
      const b=el.getBoundingClientRect();
      el.style.setProperty('--mx',(e.clientX-b.left)+'px'); el.style.setProperty('--my',(e.clientY-b.top)+'px');
    });
  });
}
const revealIO = !REDUCE && 'IntersectionObserver' in window
  ? new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); revealIO.unobserve(e.target); } }),{threshold:.12})
  : null;
function wireReveal(root){
  if(!revealIO) return;
  (root||document).querySelectorAll('.stat,.page-head,.closing,.features .feat-h,.stats-head').forEach((el,i)=>{
    if(el.dataset.rv) return; el.dataset.rv='1'; el.classList.add('rv');
    el.style.transitionDelay=(el.classList.contains('stat')?(i%6)*70:0)+'ms';
    revealIO.observe(el);
  });
}
function wireAll(){ wireGlow(); wireReveal(); }
document.addEventListener('DOMContentLoaded',wireAll);
addEventListener('load',wireAll);
// content rendered later (commands, docs, dashboard) gets wired too
new MutationObserver(()=>{ clearTimeout(window.__wt); window.__wt=setTimeout(wireGlow,120); })
  .observe(document.documentElement,{childList:true,subtree:true});

// tiny star/heart burst when clicking buttons & links
document.addEventListener('pointerdown',e=>{
  if(REDUCE) return;
  if(!e.target.closest('.btn,.nav-support,.nav-pill a,.deck-btn,.feat-card .more')) return;
  for(let i=0;i<7;i++){
    const s=document.createElement('div'); s.className='spark';
    s.innerHTML=[SVG_STAR,SVG_HEART,SVG_SPARK][i%3];
    const a=Math.random()*Math.PI*2, d=26+Math.random()*34;
    s.style.left=e.clientX+'px'; s.style.top=e.clientY+'px';
    s.style.setProperty('--tx',Math.cos(a)*d+'px'); s.style.setProperty('--ty',Math.sin(a)*d+'px');
    document.body.appendChild(s); setTimeout(()=>s.remove(),720);
  }
});
