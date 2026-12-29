(() => {
 const header=document.querySelector('body > .header');
 const update=()=>{if(header.offsetHeight)document.documentElement.style.setProperty('--public-header-height',`${header.offsetHeight+12}px`);};
 update(); if('ResizeObserver' in window)new ResizeObserver(update).observe(header);else window.addEventListener('resize',update);
 const toggle=document.getElementById('mobile-menu-toggle');
 const mobile=matchMedia('(max-width:760px)');
 let lastY=window.scrollY, downward=0, ignoreUntil=0;
 function compact(yes) {
   if (header.classList.contains('is-mobile-compact')===yes) return;
   header.classList.toggle('is-mobile-compact',yes);
   toggle.setAttribute('aria-expanded',String(!yes));
   toggle.setAttribute('aria-label',yes?'Abrir menú':'Comprimir menú');
   downward=0; ignoreUntil=performance.now()+300;
   update();
   requestAnimationFrame(()=>{lastY=window.scrollY;});
 }
 toggle.addEventListener('click',()=>compact(!header.classList.contains('is-mobile-compact')));
 mobile.addEventListener?.('change',()=>{compact(false);lastY=window.scrollY;});
 window.addEventListener('scroll',()=>{
   const y=Math.max(0,window.scrollY), delta=y-lastY;lastY=y;
   if(!mobile.matches || document.body.classList.contains('admin-mode')&&!document.body.classList.contains('admin-preview'))return;
   if(performance.now()<ignoreUntil)return;
   if(y<24){compact(false);downward=0;return;}
   downward=delta>0?downward+delta:0;
   if(y>110&&downward>18)compact(true);
 },{passive:true});
 // Si falla la conexión antes de inicializar la app, la bienvenida queda estática.
 setTimeout(()=>document.getElementById('inicio').classList.remove('is-cover-loading'),22000);
 const links=[...header.querySelectorAll('nav a[href^="#"]')];
 const sections=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
 let ticking=false;function active(){ticking=false;let current=null;for(const s of sections.slice().sort((a,b)=>a.offsetTop-b.offsetTop)){if(s.getBoundingClientRect().top<=header.offsetHeight+80)current=s.id;}for(const a of links){const yes=a.hash==='#'+current;a.classList.toggle('is-current',yes);if(yes)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}}
 window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(active);}},{passive:true});active();
 if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('reveal-visible');observer.unobserve(e.target);}},{threshold:.08});
 function observe(el){if(el.classList.contains('reveal-ready'))return;el.classList.add('reveal-ready');observer.observe(el);}
 document.querySelectorAll('main .vivero-historia-heading,main .vivero-carousel,main .about-layout,main .about-heading,main .plant-card').forEach(observe);
 const grid=document.getElementById('plantas-grid');new MutationObserver(()=>grid.querySelectorAll('.plant-card').forEach(observe)).observe(grid,{childList:true});
})();
