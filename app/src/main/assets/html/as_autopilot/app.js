(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('mapCanvas'), ctx = canvas.getContext('2d');
  const image = new Image();
  let player = {x: 0, y: 0, angle: 0}, dest = null, route = [], speed = 80;
  let zoom = 1, panX = 0, panY = 0, drag = null, moved = false, active = false;
  let history = [];
  try { history = JSON.parse(localStorage.getItem('nexoraGpsHistory') || '[]'); } catch (_) {}
  if (!Array.isArray(history)) history = [];
  const emit = (name, data = {}) => {
    if (window.cef && typeof window.cef.emit === 'function')
      window.cef.emit(name, JSON.stringify(data));
  };
  function listen(name, handler) {
    if (!window.cef || typeof window.cef.on !== 'function') return;
    window.cef.on(name, raw => {
      let value = raw;
      try { if (typeof raw === 'string') value = JSON.parse(raw); } catch (_) {}
      handler(value);
    });
  }
  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => $('toast').classList.remove('show'), 1900);
  }
  function geometry() {
    const size = Math.max(innerWidth, innerHeight);
    return {size, ox: (innerWidth-size)/2, oy: (innerHeight-size)/2};
  }
  function screen(p) {
    const {size, ox, oy} = geometry();
    return {x: ox+(p.x+3000)/6000*size, y: oy+(3000-p.y)/6000*size};
  }
  function world(x, y) {
    const g = geometry();
    x = (x-innerWidth/2-panX)/zoom+innerWidth/2;
    y = (y-innerHeight/2-panY)/zoom+innerHeight/2;
    return {x: ((x-g.ox)/g.size)*6000-3000, y: 3000-((y-g.oy)/g.size)*6000};
  }
  function draw() {
    const {size, ox, oy} = geometry();
    ctx.clearRect(0,0,innerWidth,innerHeight);
    ctx.fillStyle = '#303030'; ctx.fillRect(0,0,innerWidth,innerHeight);
    ctx.save();
    ctx.translate(innerWidth/2+panX,innerHeight/2+panY);
    ctx.scale(zoom,zoom); ctx.translate(-innerWidth/2,-innerHeight/2);
    if (image.complete && image.naturalWidth) ctx.drawImage(image,ox,oy,size,size);
    if (route.length > 1) {
      ctx.beginPath();
      route.forEach((p,i) => { const q=screen(p); i ? ctx.lineTo(q.x,q.y) : ctx.moveTo(q.x,q.y); });
      ctx.strokeStyle='#a94bff'; ctx.lineWidth=7/zoom; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.stroke();
      ctx.strokeStyle='#d8aaff'; ctx.lineWidth=2/zoom; ctx.stroke();
    }
    if (dest) {
      const p=screen(dest); ctx.beginPath(); ctx.arc(p.x,p.y,9/zoom,0,Math.PI*2);
      ctx.fillStyle='#a94bff'; ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=2/zoom; ctx.stroke();
    }
    const p=screen(player);
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(-player.angle*Math.PI/180);
    ctx.beginPath(); ctx.moveTo(0,-12/zoom); ctx.lineTo(8/zoom,9/zoom);
    ctx.lineTo(0,5/zoom); ctx.lineTo(-8/zoom,9/zoom); ctx.closePath();
    ctx.fillStyle='#fff'; ctx.fill(); ctx.strokeStyle='#7e36c7'; ctx.lineWidth=2/zoom; ctx.stroke();
    ctx.restore(); ctx.restore();
  }
  function resize() {
    canvas.width=innerWidth*devicePixelRatio; canvas.height=innerHeight*devicePixelRatio;
    ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); draw();
  }
  function update() {
    $('destination').textContent=dest ? `Waypoint · ${dest.x.toFixed(0)}, ${dest.y.toFixed(0)}` : 'Select a point on the map';
    $('start').disabled=!dest || active;
    const d=dest ? Math.hypot(dest.x-player.x,dest.y-player.y) : 0;
    $('distance').textContent=dest ? (d>=1000 ? (d/1000).toFixed(1)+' km' : Math.round(d)+' m') : '—';
    $('eta').textContent=dest ? Math.max(1,Math.round(d/(speed*1000/3600)))+' min' : '—';
  }
  function select(p) {
    if (Math.abs(p.x)>3000 || Math.abs(p.y)>3000) return;
    dest={x:p.x,y:p.y}; route=[]; active=false;
    emit('autopilot:destination',{x:String(dest.x),y:String(dest.y)});
    update(); draw(); toast('Destination selected');
  }
  function renderHistory() {
    const list=$('historyList'); list.replaceChildren();
    if (!history.length) {
      const p=document.createElement('p'); p.className='muted'; p.textContent='No recent destinations'; list.append(p); return;
    }
    history.forEach(p => {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
      const row=document.createElement('div'); row.className='history-row';
      const label=document.createElement('span'); label.textContent=`${p.x.toFixed(0)}, ${p.y.toFixed(0)}`;
      const button=document.createElement('button'); button.textContent='USE'; button.onclick=()=>select(p);
      row.append(label,button); list.append(row);
    });
  }
  function remember() {
    if (!dest) return;
    history=[dest,...history.filter(p=>p && Math.hypot(p.x-dest.x,p.y-dest.y)>5)].slice(0,5);
    try { localStorage.setItem('nexoraGpsHistory',JSON.stringify(history)); } catch (_) {}
    renderHistory();
  }
  canvas.addEventListener('pointerdown',e=>{
    drag={x:e.clientX,y:e.clientY,px:panX,py:panY,button:e.button};
    moved=false; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if (!drag) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (Math.hypot(dx,dy)>5) moved=true;
    if (moved) { panX=drag.px+dx; panY=drag.py+dy; draw(); }
  });
  canvas.addEventListener('pointerup',e=>{
    if (drag && !moved && drag.button===0) select(world(e.clientX,e.clientY));
    drag=null;
  });
  canvas.addEventListener('pointercancel',()=>drag=null);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const next=Math.max(0.75,Math.min(5,zoom*(e.deltaY<0 ? 1.15 : 1/1.15)));
    const ratio=next/zoom, x=e.clientX-innerWidth/2, y=e.clientY-innerHeight/2;
    panX=x-(x-panX)*ratio; panY=y-(y-panY)*ratio; zoom=next; draw();
  },{passive:false});
  $('start').onclick=()=>{ if(dest) { emit('autopilot:start',{speed:String(speed)}); toast('Calculating road route…'); } };
  $('stop').onclick=()=>{ emit('autopilot:stop'); active=false; update(); toast('Stop requested'); };
  $('close').onclick=()=>emit('autopilot:close');
  $('clear').onclick=()=>{ dest=null; route=[]; active=false; emit('autopilot:stop'); update(); draw(); };
  document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{
    speed=Number(b.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(x=>x.classList.toggle('active',x===b)); update();
  });
  addEventListener('resize',resize);
  addEventListener('keydown',e=>{
    if(e.key==='Escape') emit('autopilot:close');
    if(e.key==='Enter' && !$('start').disabled) $('start').click();
  });
  listen('autopilot:player',v=>{ if(v && Number.isFinite(v.x) && Number.isFinite(v.y)) {player=v; update(); draw();} });
  listen('autopilot:route',v=>{ route=v && Array.isArray(v.nodes) ? v.nodes : []; active=true; remember(); update(); draw(); toast('Route ready'); });
  listen('autopilot:status',v=>{ active=v==='active'; update(); });
  image.onload=draw; image.src='assets/map.jpg';
  listen('autopilot:visibility', v => {
    document.body.style.visibility = (v === true || v === 1 || v === 'true') ? 'visible' : 'hidden';
    if (document.body.style.visibility === 'visible') resize();
  });
  renderHistory(); resize(); update();
  emit('autopilot:ready', {});
})();
