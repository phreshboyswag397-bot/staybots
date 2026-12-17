// shared chrome: nav + footer injected so every page stays in sync, plus the click sound
const LOGO = `<span class="logo"><img src="/avatar?size=96" alt="" width="30" height="30"></span>`;
const INVITE = '/invite';
const SUPPORT = '/support';
const NAV = [['Commands','/commands'],['Status','/status'],['Docs','/docs'],['Embeds','/embeds'],['Changelogs','/changelogs'],['Dashboard','/dashboard']];
const DISCORD_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.02.06.03.09.02 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z"/></svg>';
const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// little icon set used by page headers and sidebars
const UI_ICONS = {
  cmd:'<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>',
  pulse:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  embed:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M11 9h6M11 13h4"/>',
  spark:'<path d="M12 3c.5 4.6 2 7 8 9-6 2-7.5 4.4-8 9-.5-4.6-2-7-8-9 6-2 7.5-4.4 8-9z"/>',
  grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  moon:'<path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z"/>'
};
function icon(name, size){ return `<svg width="${size||20}" height="${size||20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI_ICONS[name]||''}</svg>`; }

// typewriter (kept for any page that still calls it)
function typewriter(el, text, opts){
  opts=opts||{};
  if(REDUCE){ el.textContent=text; return Promise.resolve(); }
  const speed=opts.speed||38, start=opts.delay||0;
  el.textContent=''; el.classList.add('tw-typing');
  return new Promise(res=>{ setTimeout(()=>{ let i=0;
    const tick=()=>{ if(i<=text.length){ el.textContent=text.slice(0,i++); setTimeout(tick,speed+(Math.random()*30-15)); }
      else { el.classList.remove('tw-typing'); res(); } };
    tick(); },start); });
}
async function typeSequence(parts, opts){ for(const p of parts){ await typewriter(p.el, p.text, {speed:opts&&opts.speed, delay:p.delay||0}); } }

// the background (.ambient): two slow clouds of red ink, thin red streaks like the
// icon, and a few bubbles rising at their own speed
const STREAKS=`<svg viewBox="0 0 760 520" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><filter id="sb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2a44"/><stop offset="1" stop-color="#7a0614" stop-opacity="0"/></linearGradient></defs>
  <g stroke="url(#sg)" stroke-linecap="round" filter="url(#sb)">
    <path d="M740 20 C620 90 560 150 470 260 S330 420 250 500" stroke-width="3"/>
    <path d="M700 0 C640 70 600 120 520 200 S420 300 360 360" stroke-width="1.6"/>
    <path d="M760 120 C660 160 600 220 560 300 S500 430 470 510" stroke-width="2.2"/>
    <path d="M610 10 C560 60 500 90 430 120 S300 170 220 230" stroke-width="1.2"/>
    <path d="M760 260 C700 280 650 320 610 380" stroke-width="1.4"/>
    <path d="M560 160 C520 210 470 230 420 300" stroke-width="5" stroke-opacity=".5"/>
  </g></svg>`;
function mountSky(){
  const sky=document.querySelector('.ambient');
  if(!sky || sky.dataset.sky) return; sky.dataset.sky='1';
  const R=Math.random, n=innerWidth<640?8:14;
  let bubs='';
  for(let i=0;i<n;i++){
    const size=(4+R()*R()*16).toFixed(1), d=(16+R()*22).toFixed(1);
    bubs+=`<i class="bub" style="left:${(R()*100).toFixed(1)}%;width:${size}px;height:${size}px;--d:${d}s;--w:${(-R()*d).toFixed(1)}s;--sx:${(R()*40-20).toFixed(0)}px"></i>`;
  }
  sky.innerHTML=`<i class="ink ink1"></i><i class="ink ink2"></i><div class="streaks">${STREAKS}</div><div class="streaks l">${STREAKS.replace(/id="(sb|sg)"/g,'id="$1l"').replace(/#(sb|sg)\)/g,'#$1l)')}</div>${bubs}`;
}
mountSky();
if(!document.querySelector('.ambient')) document.addEventListener('DOMContentLoaded',mountSky,{once:true});

// ── click sound on anything you can click ──
// The sound is fetched once and played through Web Audio so it starts instantly
// and can overlap on fast clicks. The very first click (before it's decoded)
// falls back to a plain <audio>.
const CLICK=(()=>{
  const URL_='/click.mp3', VOL=.5;
  let ctx=null, buf=null, bytes=null, tag=null;
  const AC=window.AudioContext||window.webkitAudioContext;
  try{ fetch(URL_).then(r=>r.ok?r.arrayBuffer():null).then(a=>{ bytes=a; }).catch(()=>{}); }catch{}
  function decode(){
    if(!AC||buf||!bytes||!ctx) return;
    const a=bytes; bytes=null;
    try{ const p=ctx.decodeAudioData(a,b=>{buf=b;},()=>{}); p&&p.then&&p.then(b=>{buf=b;},()=>{}); }catch{}
  }
  function play(){
    try{
      if(AC && !ctx) ctx=new AC();
      if(ctx && ctx.state==='suspended') ctx.resume();
      decode();
      if(ctx && buf){
        const src=ctx.createBufferSource(), g=ctx.createGain();
        g.gain.value=VOL; src.buffer=buf; src.connect(g); g.connect(ctx.destination); src.start(0);
        return;
      }
      tag=tag||new Audio(URL_); tag.volume=VOL; tag.currentTime=0; tag.play().catch(()=>{});
    }catch{}
  }
  const CLICKABLE='a[href],button,[role="button"],[role="tab"],summary,label,select,input[type="checkbox"],input[type="radio"],input[type="submit"],input[type="button"],[data-click]';
  function isClickable(el){
    for(let n=el, i=0; n && n!==document.body && i<6; n=n.parentElement, i++){
      if(n.nodeType!==1) continue;
      if(n.matches && n.matches(CLICKABLE)) return !n.disabled;
      if(getComputedStyle(n).cursor==='pointer') return true;
    }
    return false;
  }
  addEventListener('pointerdown',e=>{ if(e.button===0 && e.isPrimary!==false && isClickable(e.target)) play(); },{capture:true,passive:true});
  // keyboard presses on buttons and links (Enter / Space)
  addEventListener('click',e=>{ if(e.detail===0 && isClickable(e.target)) play(); },{capture:true,passive:true});
  return {play};
})();

function mountChrome(){
  const here = location.pathname.replace(/\/$/,'') || '/';
  const isOn = h => h==='/' ? here==='/' : (here===h || here.startsWith(h+'/'));
  const links = NAV.map(([t,h])=>`<a href="${h}" class="nl${isOn(h)?' on':''}"${isOn(h)?' aria-current="page"':''}>${t}</a>`).join('');
  const ARROW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  document.body.insertAdjacentHTML('afterbegin',`
    <header class="nav" id="nav">
      <div class="nav-bar">
        <a class="brand" href="/" aria-label="breathe home">${LOGO}<span class="word">breathe</span></a>
        <nav class="nav-links" id="navlinks" aria-label="Main">${links}</nav>
        <div class="nav-actions">
          <a href="${SUPPORT}" class="nav-ghost">Support ${ARROW}</a>
          <a href="${INVITE}" class="nav-cta">${DISCORD_SVG}<span>Add to Discord</span></a>
          <button class="nav-burger" id="navburger" aria-label="Open menu" aria-expanded="false"><i></i><i></i><i></i></button>
        </div>
      </div>
    </header>
    <div class="nav-sheet" id="navsheet" aria-hidden="true">
      <div class="sheet-links">${[['Home','/'],...NAV].map(([t,h])=>`<a href="${h}"${isOn(h)?' class="on"':''}>${t}<span>›</span></a>`).join('')}</div>
      <div class="sheet-foot"><a href="${SUPPORT}" class="ghost">Support server</a><a href="${INVITE}" class="nav-cta">${DISCORD_SVG}<span>Add to Discord</span></a></div>
    </div>`);

  // small mono label above each page title (e.g. COMMANDS), unless the page set its own
  document.querySelectorAll('.phead').forEach(ph=>{
    if(ph.querySelector('.kicker')) return;
    const h=ph.querySelector('h1'); if(!h) return;
    h.insertAdjacentHTML('beforebegin',`<div class="kicker">${(ph.dataset.kicker||h.textContent).trim()}</div>`);
  });

  const navEl=document.getElementById('nav');
  const onScroll=()=>navEl.classList.toggle('scrolled', scrollY>8);
  addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // mobile menu
  const burger=document.getElementById('navburger'), sheet=document.getElementById('navsheet');
  const setOpen=o=>{ document.body.classList.toggle('sheet-open',o); burger.setAttribute('aria-expanded',o); sheet.setAttribute('aria-hidden',!o); };
  burger.onclick=e=>{ e.stopPropagation(); setOpen(!document.body.classList.contains('sheet-open')); };
  document.addEventListener('click',e=>{ if(!sheet.contains(e.target)) setOpen(false); });
  addEventListener('keydown',e=>{ if(e.key==='Escape') setOpen(false); });

  document.body.insertAdjacentHTML('beforeend',`
    <footer class="ft"><div class="wrap ft-inner">
      <div class="ft-left"><span>breathe © ${new Date().getFullYear()}</span></div>
      <div class="ft-links">
        <a href="${SUPPORT}">Discord</a><a href="/commands">Commands</a><a href="/status">Status</a><a href="/docs">Docs</a>
        <a href="/changelogs">Changelogs</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>
      </div>
    </div></footer>`);
  wireLeave();
}

// the old first-visit hello screen is gone (the site is simpler now); kept as a no-op
function mountHello(){}

// leaving through an on-site link: fade the page out softly, then go
function wireLeave(){
  if(REDUCE) return;
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a || e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target==='_blank' || a.hasAttribute('download')) return;
    const url=new URL(a.href, location.href);
    if(url.origin!==location.origin) return;
    if(/^\/(invite|support|auth\/)/.test(url.pathname)) return;
    if(url.pathname===location.pathname && url.search===location.search) return;
    e.preventDefault();
    document.documentElement.classList.add('leaving');
    setTimeout(()=>{ location.href=url.href; },170);
  });
  addEventListener('pageshow',ev=>{ if(ev.persisted) document.documentElement.classList.remove('leaving'); });
}

function fmt(n){ return (n??0).toLocaleString('en-US'); }
function fmtK(n){ n=+n||0; if(n>=1e6) return (n/1e6).toFixed(1).replace(/\.0$/,'')+'M'; if(n>=1e3) return (n/1e3).toFixed(1).replace(/\.0$/,'')+'K'; return String(n); }

// roll a number up to its target
function countUp(el, target, opts){
  if(!el) return;
  opts=opts||{};
  const format=opts.format||fmt, dur=opts.dur||1100, delay=opts.delay||0;
  target=+target||0;
  if(REDUCE || target<=0){ el.textContent=format(target); return; }
  el.textContent=format(0);
  const ease=t=>1-Math.pow(1-t,3);
  const run=()=>{ const start=performance.now();
    const step=now=>{ const p=Math.min(1,(now-start)/dur); el.textContent=format(Math.round(ease(p)*target)); if(p<1) requestAnimationFrame(step); };
    requestAnimationFrame(step); };
  delay?setTimeout(run,delay):run();
}

// one shared animation clock (a few pages hook into it)
const _TICK=new Set(); let _tickOn=false,_tickLast=0;
function onTick(fn){ _TICK.add(fn); if(!_tickOn){ _tickOn=true; _tickLast=performance.now(); requestAnimationFrame(_tickLoop); } return ()=>_TICK.delete(fn); }
function _tickLoop(now){ const dt=Math.min(.05,Math.max(0,(now-_tickLast)/1000)); _tickLast=now;
  for(const fn of _TICK){ if(fn(dt,now)===false) _TICK.delete(fn); }
  if(_TICK.size) requestAnimationFrame(_tickLoop); else _tickOn=false; }
const damp=(cur,target,speed,dt)=>cur+(target-cur)*(1-Math.exp(-speed*dt));

// gentle reveal for anything marked .rv-auto
const revealIO = !REDUCE && 'IntersectionObserver' in window
  ? new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); revealIO.unobserve(e.target); } }),{threshold:.12,rootMargin:'0px 0px -6% 0px'})
  : null;
function wireReveal(root){
  (root||document).querySelectorAll('.rv-auto').forEach(el=>{
    if(el.dataset.rv) return; el.dataset.rv='1';
    if(!revealIO) return;
    el.classList.add('rv'); revealIO.observe(el);
  });
}
document.addEventListener('DOMContentLoaded',()=>wireReveal());
