/* ============================================================================
 * 02-maps-gta.js -- Interactive San Andreas GTA SA Maps & GPS Engine
 * ============================================================================ */
'use strict';

const SA_MAP_SRC = './assets/img/sa_map.jpg';
let saMapImg = null;
let saMapLoaded = false;

function getSaMapImage() {
  if (!saMapImg) {
    saMapImg = new Image();
    saMapImg.onload = () => {
      saMapLoaded = true;
      const c = $('mapCanvas');
      if (c && currentApp === 'Maps') drawSanAndreasMap(c);
      const gc = $('gojekCanvas');
      if (gc && currentApp === 'Uber' && typeof drawGojekMap === 'function') drawGojekMap(gc);
    };
    saMapImg.src = SA_MAP_SRC;
  }
  return saMapImg;
}

function worldToNorm(wx, wy) {
  return {
    nx: Math.max(0, Math.min(1, (Number(wx) + 3000) / 6000)),
    ny: Math.max(0, Math.min(1, (3000 - Number(wy)) / 6000))
  };
}

function normToWorld(nx, ny) {
  return {
    wx: Number(((nx * 6000) - 3000).toFixed(1)),
    wy: Number((3000 - (ny * 6000)).toFixed(1)),
    wz: 14.0
  };
}

function getMapSquareLayout(W, H) {
  const size = Math.max(W, H);
  return { size, ox: (W - size) / 2, oy: (H - size) / 2 };
}

function worldToMapPx(wx, wy, W, H) {
  const { nx, ny } = worldToNorm(wx, wy);
  const { size, ox, oy } = getMapSquareLayout(W, H);
  return { x: ox + nx * size, y: oy + ny * size };
}

function calcWorldDist(wx1, wy1, wx2, wy2) {
  const dx = Number(wx1) - Number(wx2);
  const dy = Number(wy1) - Number(wy2);
  return Math.sqrt(dx * dx + dy * dy);
}

function formatDist(meters) {
  if (meters >= 1000) return (meters / 1000).toFixed(1) + ' km';
  return Math.round(meters) + ' m';
}

function drawSanAndreasMap(canvas) {
  const box = canvas.parentElement;
  if (box && box.clientWidth > 40 && box.clientHeight > 40) {
    if (canvas.width !== box.clientWidth || canvas.height !== box.clientHeight) {
      canvas.width = box.clientWidth;
      canvas.height = box.clientHeight;
    }
  }
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const img = getSaMapImage();
  const { size, ox, oy } = getMapSquareLayout(W, H);

  ctx.save();
  ctx.fillStyle = '#3b555f';
  ctx.fillRect(0, 0, W, H);

  ctx.translate(W / 2 + mapPanX, H / 2 + mapPanY);
  ctx.scale(mapZoom, mapZoom);
  ctx.translate(-W / 2, -H / 2);

  if (saMapLoaded && img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, ox, oy, size, size);
  } else {
    ctx.fillStyle = '#2b4757';
    ctx.fillRect(ox, oy, size, size);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Memuat peta San Andreas...', W / 2, H / 2);
  }

  // GPS POI Pins
  for (const loc of GPS_LOCATIONS) {
    const pt = worldToMapPx(loc.wx, loc.wy, W, H);
    const isSel = loc.id === selectedGpsId;
    ctx.fillStyle = isSel ? '#facc15' : '#0ea5e9ee';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, isSel ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = isSel ? 1.8 : 1.1;
    ctx.stroke();
  }

  // Spawned Vehicle Pins
  for (const v of state.vehicles || []) {
    if (typeof v.x !== 'number' || typeof v.y !== 'number') continue;
    const pt = worldToMapPx(v.x, v.y, W, H);
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.roundRect(pt.x - 5, pt.y - 5, 10, 10, 3);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Custom clicked pin
  if (mapCustomPin) {
    const pt = worldToMapPx(mapCustomPin.wx, mapCustomPin.wy, W, H);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Player Marker + Facing Heading Arrow
  const pPt = worldToMapPx(state.pos.x, state.pos.y, W, H);
  const px = pPt.x;
  const py = pPt.y;

  // Active Checkpoint + Dashed Route Line
  if (state.gpsCheckpoint) {
    const cpPt = worldToMapPx(state.gpsCheckpoint.wx, state.gpsCheckpoint.wy, W, H);
    const cx = cpPt.x;
    const cy = cpPt.y;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Player directional arrow
  const rad = -((Number(state.pos.angle) || 0) * Math.PI) / 180;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rad);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6.5, 7);
  ctx.lineTo(0, 4);
  ctx.lineTo(-6.5, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function renderMaps() {
  $('viewRight').innerHTML = `<button class="pill" id="btnMapRotate" type="button" title="Putar Layar">↻</button>`;

  const filtered = GPS_LOCATIONS.filter((g) => {
    const matchCat = mapFilterCat === 'Semua' || g.cat === mapFilterCat;
    const q = mapSearchQuery.toLowerCase();
    const matchQ = !q || g.name.toLowerCase().includes(q) || g.cat.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const activeDist = state.gpsCheckpoint
    ? formatDist(calcWorldDist(state.pos.x, state.pos.y, state.gpsCheckpoint.wx, state.gpsCheckpoint.wy))
    : '';

  $('body').innerHTML = `
    <div class="maps-wrap">
      <div class="map-canvas-box">
        <canvas id="mapCanvas" width="520" height="380"></canvas>
        <div class="map-hud-top">
          <span class="map-hud-pill">📍 ${state.pos.x.toFixed(0)}, ${state.pos.y.toFixed(0)}</span>
          ${state.gpsCheckpoint ? `<span class="map-hud-pill" style="background:#7f1d1ddd;border-color:#ef444488">🎯 ${esc(state.gpsCheckpoint.name)} (${activeDist})</span>` : '<span class="map-hud-pill">Ketuk peta untuk pin</span>'}
        </div>
        <div class="map-fab-col">
          <button class="map-fab" id="mapZoomIn" type="button">+</button>
          <button class="map-fab" id="mapZoomOut" type="button">−</button>
          <button class="map-fab" id="mapCenter" type="button" title="Pusatkan ke Pemain">◎</button>
        </div>
      </div>
      <div class="map-sheet">
        <div style="display:flex;gap:6px;align-items:center">
          <input class="search" id="mapSearchInp" value="${esc(mapSearchQuery)}" placeholder="Cari lokasi GTA SA..." style="margin-bottom:0;padding:7px 10px;font-size:12px">
        </div>
        <div class="map-filter-chips">
          ${['Semua', 'Umum', 'Layanan', 'Santai', 'Kendaraan'].map((cat) => `<button type="button" class="${mapFilterCat === cat ? 'active' : ''}" data-mapcat="${cat}">${cat}</button>`).join('')}
        </div>
        <div class="map-list">
          ${mapCustomPin ? `
            <div class="gps-row selected" id="mapCustomRow">
              <span style="width:24px;height:24px;border-radius:50%;background:#f9731633;color:#fb923c;display:grid;place-items:center;font-size:12px">📌</span>
              <div class="rowmain"><b>Pin Peta Kustom</b><p>${mapCustomPin.wx}, ${mapCustomPin.wy}</p></div>
              <span class="muted">${formatDist(calcWorldDist(state.pos.x, state.pos.y, mapCustomPin.wx, mapCustomPin.wy))}</span>
            </div>` : ''}
          ${mapFilterCat === 'Kendaraan'
            ? (state.vehicles || []).map((v) => `
                <div class="gps-row" data-mapveh="${esc(v.id)}">
                  <span style="width:24px;height:24px;border-radius:50%;background:#a855f733;color:#c084fc;display:grid;place-items:center;font-size:12px">🚗</span>
                  <div class="rowmain"><b>${esc(v.name)}</b><p>${esc(v.plate)} · ${esc(v.status)}</p></div>
                  <span class="muted">${formatDist(calcWorldDist(state.pos.x, state.pos.y, v.x || 0, v.y || 0))}</span>
                </div>`).join('') || '<div class="muted" style="padding:12px 0;text-align:center">Belum ada kendaraan.</div>'
            : filtered.map((g) => `
                <div class="gps-row ${!mapCustomPin && g.id === selectedGpsId ? 'selected' : ''}" data-gps="${g.id}">
                  <span style="width:24px;height:24px;border-radius:50%;background:#38bdf833;color:#38bdf8;display:grid;place-items:center;font-size:12px">📍</span>
                  <div class="rowmain"><b>${esc(g.name)}</b><p>${esc(g.cat)}</p></div>
                  <span class="muted">${formatDist(calcWorldDist(state.pos.x, state.pos.y, g.wx, g.wy))}</span>
                </div>`).join('')}
        </div>
        <div style="display:flex;gap:8px">
          <button class="primary" id="btnSetCp" style="flex:1" type="button">Tandai Map</button>
          <button class="btn-danger" id="btnClearCp" style="flex:1" type="button">Hapus Checkpoint</button>
        </div>
      </div>
    </div>
  `;

  const canvas = $('mapCanvas');
  drawSanAndreasMap(canvas);

  $('btnMapRotate').onclick = () => {
    $('phone').classList.toggle('landscape');
    setTimeout(() => { if ($('mapCanvas')) drawSanAndreasMap($('mapCanvas')); }, 360);
  };
  $('mapZoomIn').onclick = () => { mapZoom = Math.min(4.5, mapZoom + 0.4); drawSanAndreasMap(canvas); };
  $('mapZoomOut').onclick = () => { mapZoom = Math.max(0.75, mapZoom - 0.4); drawSanAndreasMap(canvas); };
  $('mapCenter').onclick = () => {
    mapZoom = 1.85;
    const pt = worldToMapPx(state.pos.x, state.pos.y, canvas.width, canvas.height);
    mapPanX = (canvas.width / 2 - pt.x) * mapZoom;
    mapPanY = (canvas.height / 2 - pt.y) * mapZoom;
    drawSanAndreasMap(canvas);
  };

  let dragging = false;
  let moved = false;
  let lx = 0;
  let ly = 0;
  let downX = 0;
  let downY = 0;

  canvas.onpointerdown = (e) => {
    dragging = true;
    moved = false;
    lx = downX = e.clientX;
    ly = downY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!dragging) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) moved = true;
    mapPanX += e.clientX - lx;
    mapPanY += e.clientY - ly;
    lx = e.clientX;
    ly = e.clientY;
    drawSanAndreasMap(canvas);
  };
  canvas.onpointerup = (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const mx = (sx - canvas.width / 2 - mapPanX) / mapZoom + canvas.width / 2;
      const my = (sy - canvas.height / 2 - mapPanY) / mapZoom + canvas.height / 2;
      const { size, ox, oy } = getMapSquareLayout(canvas.width, canvas.height);
      const nx = Math.max(0, Math.min(1, (mx - ox) / size));
      const ny = Math.max(0, Math.min(1, (my - oy) / size));
      const w = normToWorld(nx, ny);
      mapCustomPin = { name: 'Pin Peta', wx: w.wx, wy: w.wy, wz: 14.0 };
      renderMaps();
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    mapZoom = Math.max(0.75, Math.min(4.5, mapZoom + (e.deltaY < 0 ? 0.2 : -0.2)));
    drawSanAndreasMap(canvas);
  };

  $('mapSearchInp').oninput = (e) => {
    mapSearchQuery = e.target.value;
    renderMaps();
    const inp = $('mapSearchInp');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  };

  document.querySelectorAll('[data-mapcat]').forEach((btn) => {
    btn.onclick = () => { mapFilterCat = btn.dataset.mapcat; renderMaps(); };
  });

  document.querySelectorAll('[data-gps]').forEach((el) => {
    el.onclick = () => {
      mapCustomPin = null;
      selectedGpsId = el.dataset.gps;
      const loc = GPS_LOCATIONS.find((g) => g.id === selectedGpsId);
      if (loc) {
        const pt = worldToMapPx(loc.wx, loc.wy, canvas.width, canvas.height);
        mapPanX = (canvas.width / 2 - pt.x) * mapZoom;
        mapPanY = (canvas.height / 2 - pt.y) * mapZoom;
      }
      renderMaps();
    };
  });

  document.querySelectorAll('[data-mapveh]').forEach((el) => {
    el.onclick = () => {
      const v = (state.vehicles || []).find((x) => x.id === el.dataset.mapveh);
      if (!v) return;
      mapCustomPin = { name: v.name, wx: v.x || 0, wy: v.y || 0, wz: v.z || 14 };
      renderMaps();
    };
  });

  $('btnSetCp').onclick = () => {
    const target = mapCustomPin || GPS_LOCATIONS.find((g) => g.id === selectedGpsId) || GPS_LOCATIONS[0];
    state.gpsCheckpoint = { name: target.name, wx: target.wx, wy: target.wy, wz: target.wz || 14.0 };
    saveState();
    drawSanAndreasMap(canvas);
    toast(`Checkpoint: ${target.name} · Ikuti radar GTA!`);
    window.cefPhoneBridge.emit('gps:setCheckpoint', {
      label: target.name,
      wx: String(target.wx),
      wy: String(target.wy),
      wz: String(target.wz || 14.0)
    });
  };

  $('btnClearCp').onclick = () => {
    state.gpsCheckpoint = null;
    mapCustomPin = null;
    saveState();
    renderMaps();
    toast('Checkpoint dihapus');
    window.cefPhoneBridge.emit('gps:clearCheckpoint', {});
  };
}
