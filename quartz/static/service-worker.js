// Self-contained offline screen: no network requests or cached personal content.
const OFFLINE_PAGE = `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#101e29">
<title>Чай опівночі — Світлячки</title>
<style>
  * { box-sizing:border-box }
  html,body { margin:0; width:100%; min-height:100%; overflow:hidden }
  body {
    color:#fff1dc; font:16px/1.55 system-ui,sans-serif;
    background:radial-gradient(ellipse at 75% 16%,#334455 0%,transparent 39%),
      radial-gradient(ellipse at 45% 105%,#243d36 0%,transparent 62%),
      linear-gradient(165deg,#101d2c 0%,#0d222b 66%,#10271f 100%);
  }
  #meadow { position:fixed; inset:0; width:100%; height:100%; display:block; outline:none; touch-action:manipulation }
  #meadow:focus-visible { outline:2px solid #f8d89a; outline-offset:-5px }
  main {
    position:relative; z-index:1; width:min(430px,calc(100% - 32px)); margin:clamp(20px,5vw,64px);
    padding:24px 28px; border-radius:22px; border:1px solid #edcda62b;
    background:#142632e6; box-shadow:0 16px 50px #07101948;
  }
  h1 { margin:0 0 10px; color:#f4d4a5; font:700 clamp(26px,4vw,36px)/1.2 Georgia,serif }
  p { margin:0 0 15px }
  #connection { color:#e5ded2 }
  #hint { color:#b9c9c2; font-size:.89rem; margin:16px 0 0 }
  button { border:1px solid #e7c28d; border-radius:999px; background:#e9cca1; color:#252316;
    font:600 15px system-ui,sans-serif; padding:12px 19px; min-height:44px; cursor:pointer }
  button:focus-visible { outline:2px solid white; outline-offset:4px }
  button:hover { background:#ffe3ba }
  #glow-message { position:fixed; z-index:2; bottom:max(24px,env(safe-area-inset-bottom)); left:50%;
    transform:translateX(-50%); margin:0; padding:9px 18px; border-radius:999px;
    background:#162e2ae8; color:#ffdda0; text-align:center; pointer-events:none; transition:opacity .6s; opacity:0 }
  #glow-message.show { opacity:1 }
  @media (max-width:520px) { main { margin:16px; padding:20px; } }
  @media (max-height:450px) { main { margin:12px; padding:14px 18px; } h1 { font-size:24px; margin-bottom:6px } p { margin-bottom:8px } #hint { margin-top:8px } }
  @media (prefers-reduced-motion:reduce) { #glow-message { transition:none } }
</style>
</head>
<body>
<canvas id="meadow" tabindex="0" role="button" aria-label="Нічна галявина зі світлячками. Натисни пробіл, щоб зловити світлячка."></canvas>
<main id="welcome">
  <h1>Чай опівночі</h1>
  <p id="connection" role="status">Зараз немає зв’язку із сайтом. Можна трохи побути тут, поки він повернеться.</p>
  <button id="retry" type="button">Спробувати ще раз</button>
  <p id="hint">Наздожени золотого світлячка мишкою або торкнися його. ✨</p>
</main>
<p id="glow-message" role="status" aria-live="polite"></p>
<script>
(function () {
  "use strict";
  const canvas = document.getElementById("meadow");
  const card = document.getElementById("welcome");
  const message = document.getElementById("glow-message");
  const status = document.getElementById("connection");
  document.getElementById("retry").addEventListener("click", function () { location.reload(); });
  window.addEventListener("online", function () { status.textContent = "Інтернет повернувся. Можна спробувати відкрити Чай опівночі."; });
  window.addEventListener("offline", function () { status.textContent = "Зараз немає зв’язку із сайтом. Можна трохи побути тут, поки він повернеться."; });
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.hidden = true; document.getElementById("hint").hidden = true; return; }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (min,max) => min + Math.random() * (max-min);
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  let w = 0, h = 0, safeTop = 0, frame = 0, last = 0, elapsed = 0, caughtAt = -100;
  let hideMessage = 0;
  const pointer = { x:0, y:0, active:false };
  const stars = Array.from({length:58}, () => ({x:Math.random(),y:Math.random()*.73,a:rand(.12,.48),r:rand(.45,1.2)}));
  const lights = Array.from({length:16}, () => ({x:Math.random(),y:Math.random(),phase:rand(0,6.28),speed:rand(.4,1.2),r:rand(1.6,3.7)}));
  const sparks = [];
  const target = { x:0, y:0, vx:0, vy:0, phase:0 };
  function placeTarget() {
    target.x = rand(w*.2,w*.8);
    target.y = rand(safeTop, Math.max(safeTop+1,h-28));
    target.vx = rand(-28,28); target.vy = rand(-16,16);
    target.phase = rand(0,6.28);
  }
  function resize() {
    const oldW=w, oldH=h;
    w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1,Math.round(w*dpr)); canvas.height = Math.max(1,Math.round(h*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    safeTop = Math.max(24,Math.min(h*.68,card.getBoundingClientRect().bottom+26));
    if (!oldW) placeTarget();
    else {
      target.x=clamp(target.x*w/oldW,22,Math.max(22,w-22));
      target.y=clamp(target.y*h/oldH,safeTop,Math.max(safeTop,h-24));
    }
    draw();
  }
  function glow(x,y,r,alpha,gold) {
    const radius = r*(gold?7:5.5);
    const gradient = ctx.createRadialGradient(x,y,0,x,y,radius);
    gradient.addColorStop(0,"rgba(255,243,179,"+alpha+")");
    gradient.addColorStop(.16,"rgba(255,220,112,"+(alpha*.8)+")");
    gradient.addColorStop(.43,"rgba(239,195,76,"+(alpha*.20)+")");
    gradient.addColorStop(1,"rgba(239,164,55,0)");
    ctx.fillStyle=gradient; ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle="rgba(255,249,209,"+alpha+")";ctx.fill();
  }
  function catchLight() {
    if (elapsed-caughtAt<.8 && !reduced.matches) return;
    caughtAt=elapsed;
    if (!reduced.matches) for(let i=0;i<14;i++){
      const a=rand(0,Math.PI*2), speed=rand(25,85);
      sparks.push({x:target.x,y:target.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:rand(.5,.95)});
    }
    clearTimeout(hideMessage);
    message.textContent="Світлячок спійманий! ✨";
    message.classList.add("show");
    hideMessage=setTimeout(function(){message.classList.remove("show");},1700);
    placeTarget();
    if(reduced.matches) draw();
  }
  function move(dt) {
    elapsed += dt;
    if(pointer.active){
      const dx=target.x-pointer.x,dy=target.y-pointer.y,d=Math.hypot(dx,dy);
      if(d<25 && elapsed-caughtAt>.8) {catchLight(); return;}
      if(d<112 && d>0){
        const force=(1-d/112)*130;
        target.vx+=dx/d*force*dt*3;
        target.vy+=dy/d*force*dt*3;
      }
    }
    target.vx+=Math.cos(elapsed*.8+target.phase)*23*dt;
    target.vy+=Math.sin(elapsed*.65+target.phase)*18*dt;
    target.vx*=Math.pow(.92,dt*30);target.vy*=Math.pow(.94,dt*30);
    const speed=Math.hypot(target.vx,target.vy);
    if(speed>92){target.vx*=92/speed;target.vy*=92/speed;}
    target.x+=target.vx*dt;target.y+=target.vy*dt;
    if(target.x<22||target.x>w-22){target.x=clamp(target.x,22,Math.max(22,w-22));target.vx*=-1.2;}
    if(target.y<safeTop||target.y>h-24){target.y=clamp(target.y,safeTop,Math.max(safeTop,h-24));target.vy*=-1.2;}
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
      if(p.life<=0)sparks.splice(i,1);
    }
  }
  function draw() {
    ctx.clearRect(0,0,w,h);
    for(const s of stars){ctx.fillStyle="rgba(231,226,196,"+s.a+")";ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill();}
    for(const p of lights){
      const x=p.x*w+Math.sin(elapsed*.28*p.speed+p.phase)*28;
      const y=h*(.30+.68*p.y)+Math.cos(elapsed*.35*p.speed+p.phase)*18;
      const alpha=.24+.32*(.5+.5*Math.sin(elapsed*p.speed+p.phase));
      glow(x,y,p.r,alpha,false);
    }
    for(const p of sparks) glow(p.x,p.y,1.4,Math.min(1,p.life*.8),false);
    glow(target.x,target.y,5.2,.90+.10*Math.sin(elapsed*1.8),true);
  }
  function tick(now) {
    frame=0;
    if(document.hidden||reduced.matches)return;
    if(last&&now-last<32){frame=requestAnimationFrame(tick);return;}
    const dt=last?Math.min(.08,(now-last)/1000):.033;
    last=now;move(dt);draw();frame=requestAnimationFrame(tick);
  }
  function syncAnimation() {
    if(frame) cancelAnimationFrame(frame);
    frame=0;last=0;
    if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
    else draw();
  }
  canvas.addEventListener("pointermove",function(e){
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=e.pointerType==="mouse"||e.pointerType==="pen";
    if(pointer.active && Math.hypot(target.x-pointer.x,target.y-pointer.y)<25)catchLight();
  });
  canvas.addEventListener("pointerleave",function(){pointer.active=false;});
  canvas.addEventListener("pointerdown",function(e){
    if(Math.hypot(target.x-e.clientX,target.y-e.clientY)<(e.pointerType==="touch"?48:35))catchLight();
  });
  canvas.addEventListener("keydown",function(e){
    if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)catchLight();}
  });
  window.addEventListener("resize",resize);
  document.addEventListener("visibilitychange",syncAnimation);
  reduced.addEventListener("change",syncAnimation);
  resize();syncAnimation();
})();
</script>
</body>
</html>`

self.addEventListener("install", () => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

// Always request current content. Keep feedback, orders and other requests out of the cache.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          OFFLINE_PAGE,
          { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  )
})
