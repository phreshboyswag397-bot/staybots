// shared chrome: nav + footer injected so every page stays in sync
const LOGO = `<img src="/avatar" alt="" width="32" height="32">`;
const LOGO_SM = `<img src="/avatar" alt="" width="24" height="24">`;
const INVITE = '/invite';
const SUPPORT = '/support';
const NAV = [['Home','/'],['Commands','/commands'],['Docs','/docs'],['Embeds','/embeds'],['Status','/status'],['Changelogs','/changelogs'],['Dashboard','/dashboard']];
const DISCORD_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.02.06.03.09.02 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z"/></svg>';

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
async function typeSequence(parts, opts){
  for(const p of parts){ await typewriter(p.el, p.text, {speed:opts&&opts.speed, delay:p.delay||0}); }
}

function mountChrome(active){
  mountFluid();
  mountLoader();
  mountDream();
  const here = location.pathname.replace(/\/$/,'') || '/';
  const isOn = h => h==='/' ? here==='/' : (here===h || here.startsWith(h+'/'));
  const links = NAV.map(([t,h])=>`<a href="${h}" class="nl${isOn(h)?' on':''}"${isOn(h)?' aria-current="page"':''}>${t}</a>`).join('');
  document.body.insertAdjacentHTML('afterbegin',`
    <header class="nav" id="nav">
      <div class="nav-bar">
        <a class="brand" href="/" aria-label="stay home"><span class="logo">${LOGO}</span><span class="word">stay</span></a>
        <nav class="nav-links" id="navlinks" aria-label="Main">
          <span class="nav-ind" aria-hidden="true"></span>${links}
        </nav>
        <div class="nav-actions">
          <a href="${SUPPORT}" class="nav-ghost">Support</a>
          <a href="${INVITE}" class="nav-cta">${DISCORD_SVG}<span>Add to Discord</span></a>
          <button class="nav-burger" id="navburger" aria-label="Open menu" aria-expanded="false"><i></i><i></i><i></i></button>
        </div>
      </div>
      <div class="nav-progress" aria-hidden="true"><i id="navprog"></i></div>
    </header>
    <div class="nav-sheet" id="navsheet" aria-hidden="true">
      <div class="sheet-links">${NAV.map(([t,h],i)=>`<a href="${h}" style="--i:${i}"${isOn(h)?' class="on"':''}>${t}<span>→</span></a>`).join('')}</div>
      <div class="sheet-foot"><a href="${SUPPORT}" class="nav-ghost">Support server</a><a href="${INVITE}" class="nav-cta">${DISCORD_SVG}<span>Add to Discord</span></a></div>
    </div>`);

  // sliding pill that follows the hovered link and rests on the current page
  const nav=document.getElementById('navlinks'), ind=nav.querySelector('.nav-ind');
  const moveTo=a=>{ if(!a){ ind.style.opacity='0'; return; }
    ind.style.opacity='1'; ind.style.width=a.offsetWidth+'px'; ind.style.transform=`translateX(${a.offsetLeft}px)`; };
  const current=()=>nav.querySelector('.nl.on');
  requestAnimationFrame(()=>{ ind.style.transition='none'; moveTo(current()); requestAnimationFrame(()=>ind.style.transition=''); });
  nav.querySelectorAll('.nl').forEach(a=>{ a.addEventListener('mouseenter',()=>{ nav.classList.add('hovering'); moveTo(a); }); });
  nav.addEventListener('mouseleave',()=>{ nav.classList.remove('hovering'); moveTo(current()); });
  addEventListener('resize',()=>moveTo(current()));
  document.fonts && document.fonts.ready.then(()=>moveTo(current()));

  // shrink + glass on scroll, plus a thin reading-progress line
  const navEl=document.getElementById('nav'), prog=document.getElementById('navprog');
  const onScroll=()=>{
    navEl.classList.toggle('scrolled', scrollY>12);
    const max=document.documentElement.scrollHeight-innerHeight;
    prog.style.transform=`scaleX(${max>0?Math.min(1,scrollY/max):0})`;
  };
  addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // mobile sheet
  const burger=document.getElementById('navburger'), sheet=document.getElementById('navsheet');
  const setOpen=o=>{ document.body.classList.toggle('sheet-open',o); burger.setAttribute('aria-expanded',o); sheet.setAttribute('aria-hidden',!o); };
  burger.onclick=()=>setOpen(!document.body.classList.contains('sheet-open'));
  addEventListener('keydown',e=>{ if(e.key==='Escape') setOpen(false); });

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

// ── page transitions ─────────────────────────────────────────
// Leaving: a plum curtain grows out of the spot you clicked, the sleepy
// avatar pops in with drifting z's, then the next page loads.
// Arriving: the curtain is already there and shrinks away into the centre.
// First visit of a session gets a slightly longer intro with the wordmark.
function mountLoader(){
  if(document.getElementById('loader')) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let came=null; try{ came=sessionStorage.getItem('stay-nav'); sessionStorage.removeItem('stay-nav'); }catch{}
  let seen=false; try{ seen=!!sessionStorage.getItem('stay-seen'); sessionStorage.setItem('stay-seen','1'); }catch{}
  const intro = !came && !seen;
  const cx = came ? came.split(',')[0] : '50%', cy = came ? came.split(',')[1] : '50%';
  document.body.insertAdjacentHTML('afterbegin',`
    <div id="loader" class="${intro?'intro':''}" style="--cx:${cx};--cy:${cy}" aria-hidden="true">
      <div class="ld-stars"></div>
      <div class="ld-core">
        <svg class="ld-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/></svg>
        <img src="/avatar?size=256" alt="">
        <span class="ld-z z1">z</span><span class="ld-z z2">z</span><span class="ld-z z3">Z</span>
      </div>
      <div class="ld-word">${'stay'.split('').map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('')}</div>
      <div class="ld-bar"><i></i></div>
    </div>`);
  const el=document.getElementById('loader');
  // a handful of twinkles
  el.querySelector('.ld-stars').innerHTML=Array.from({length:18},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;animation-delay:${-Math.random()*3}s"></i>`).join('');

  const hide=()=>{ el.classList.add('out'); setTimeout(()=>{ el.classList.add('gone'); },820); };
  const shownAt=performance.now(), minShow = reduce ? 0 : (intro ? 1150 : 260);
  const ready=()=>setTimeout(hide, Math.max(0, minShow-(performance.now()-shownAt)));
  if(document.readyState==='complete') ready(); else addEventListener('load',ready);
  setTimeout(hide, 4000); // never block the page

  // leaving the page through an on-site link
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a || e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target==='_blank' || a.hasAttribute('download')) return;
    const url=new URL(a.href, location.href);
    if(url.origin!==location.origin) return;
    if(/^\/(invite|support|auth\/)/.test(url.pathname)) return;           // these jump to Discord
    if(url.pathname===location.pathname && url.search===location.search) return; // same page / #anchor
    e.preventDefault();
    const x=(e.clientX/innerWidth*100).toFixed(1)+'%', y=(e.clientY/innerHeight*100).toFixed(1)+'%';
    try{ sessionStorage.setItem('stay-nav', x+','+y); }catch{}
    document.body.classList.remove('sheet-open');
    if(reduce){ location.href=url.href; return; }
    el.style.setProperty('--cx',x); el.style.setProperty('--cy',y);
    el.classList.remove('intro','out','gone'); el.classList.add('leaving');
    void el.offsetWidth; el.classList.add('cover');
    setTimeout(()=>{ location.href=url.href; }, 430);
  });
  // back/forward cache: never come back to a covered page
  addEventListener('pageshow',ev=>{ if(ev.persisted){ el.classList.remove('leaving','cover'); el.classList.add('out','gone'); }});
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
  if(!e.target.closest('.btn,.nav-cta,.nl,.dc-btn,.feat-card .more')) return;
  for(let i=0;i<7;i++){
    const s=document.createElement('div'); s.className='spark';
    s.innerHTML=[SVG_STAR,SVG_HEART,SVG_SPARK][i%3];
    const a=Math.random()*Math.PI*2, d=26+Math.random()*34;
    s.style.left=e.clientX+'px'; s.style.top=e.clientY+'px';
    s.style.setProperty('--tx',Math.cos(a)*d+'px'); s.style.setProperty('--ty',Math.sin(a)*d+'px');
    document.body.appendChild(s); setTimeout(()=>s.remove(),720);
  }
});
