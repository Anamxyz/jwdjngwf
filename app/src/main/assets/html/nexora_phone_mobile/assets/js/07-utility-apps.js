/* ============================================================================
 * 07-utility-apps.js -- Bank, Uber, Marketplace, Telepon, Kendaraan & Pengaturan
 * ============================================================================ */
'use strict';

function renderBank() {
  $('body').innerHTML = `
    <div class="bank-hero">
      <div class="bal-label">SALDO REKENING · ${esc(state.profile.bankAccount)}</div>
      <div class="bal-val">${money(state.bank.balance)}</div>
      <div style="text-align:center">
        <div class="bank-chip">↑</div>
        <span style="font-size:10px;opacity:.85">${esc(state.profile.name)}</span>
      </div>
    </div>
    <div class="card" style="margin-bottom:14px">
      <b style="display:block;margin-bottom:8px;font-size:13px">Transfer</b>
      <input class="field" id="bkTarget" placeholder="ID / nomor HP / rekening tujuan">
      <input class="field" id="bkAmount" type="number" min="1" placeholder="Jumlah transfer">
      <button class="primary" id="bkSend" style="width:100%" type="button">Kirim Transfer</button>
    </div>
    <b style="display:block;font-size:12px;margin-bottom:6px">Riwayat transaksi</b>
    <div id="bkHist">
      ${state.bank.history.length
        ? state.bank.history.map((h) => `<div class="row"><div class="rowmain"><b>${esc(h.title)}</b><p>${esc(h.time)}</p></div><span style="font-size:12px;color:${h.amount >= 0 ? '#4ade80' : '#f87171'}">${h.amount >= 0 ? '+' : '-'}${money(Math.abs(h.amount))}</span></div>`).join('')
        : `<div class="muted" style="padding:12px 0">Belum ada transaksi</div>`}
    </div>
  `;
  $('bkSend').onclick = () => {
    if (state.settings.airplane) return toast('Matikan Mode Pesawat terlebih dahulu');
    const target = $('bkTarget').value.trim();
    const amount = Math.floor(Number($('bkAmount').value));
    if (!target || !amount || amount <= 0) return toast('Isi tujuan & jumlah transfer');
    if (isCef) {
      window.cefPhoneBridge.emit('bank:transfer', { target, amount });
    } else {
      if (amount > state.bank.balance) return toast('Saldo tidak cukup');
      state.bank.balance -= amount;
      state.bank.history.unshift({ title: `Transfer ke ${target}`, amount: -amount, time: nowHHMM() });
      toast(`Transfer ${money(amount)} berhasil`);
      renderBank();
    }
  };
}

function calcGojekFare(service, distM) {
  const isCar = service === 'gocar';
  const base = isCar ? 75 : 40;
  const rate = isCar ? 0.11 : 0.065;
  return Math.min(50000, Math.max(base, base + Math.round(distM * rate)));
}

function getGojekStateSig(d) {
  if (!d) return '';
  const a = d.active ? `${d.active.id}:${d.active.status}:${d.active.driverId}:${d.active.passengerId}` : 'none';
  const p = Array.isArray(d.pending) ? d.pending.map((x) => `${x.id}:${x.status}`).join(',') : '';
  return `${d.isDriver ? 1 : 0}|${d.driverCount || 0}|${a}|${p}`;
}

function drawGojekMap(canvas) {
  if (!canvas) return;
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
  ctx.fillStyle = '#1e3547';
  ctx.fillRect(0, 0, W, H);

  ctx.translate(W / 2 + gojekPanX, H / 2 + gojekPanY);
  ctx.scale(gojekZoom, gojekZoom);
  ctx.translate(-W / 2, -H / 2);

  if (saMapLoaded && img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, ox, oy, size, size);
  } else {
    ctx.fillStyle = '#253f52';
    ctx.fillRect(ox, oy, size, size);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Memuat peta San Andreas...', W / 2, H / 2);
  }

  const active = gojekData && gojekData.active;
  const drivers = (gojekData && Array.isArray(gojekData.drivers)) ? gojekData.drivers : [];

  // Route lines
  if (active) {
    const pickPt = worldToMapPx(active.px, active.py, W, H);
    const destPt = worldToMapPx(active.dx, active.dy, W, H);
    ctx.strokeStyle = active.status === 3 ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    if (active.status === 2 && active.driverId >= 0) {
      const drvPt = worldToMapPx(active.driverX, active.driverY, W, H);
      ctx.moveTo(drvPt.x, drvPt.y);
      ctx.lineTo(pickPt.x, pickPt.y);
    } else {
      ctx.moveTo(pickPt.x, pickPt.y);
      ctx.lineTo(destPt.x, destPt.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Pickup pin
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(pickPt.x, pickPt.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Destination pin
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(destPt.x, destPt.y, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (gojekDest) {
    const pPt = worldToMapPx(state.pos.x, state.pos.y, W, H);
    const dPt = worldToMapPx(gojekDest.wx, gojekDest.wy, W, H);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pPt.x, pPt.y);
    ctx.lineTo(dPt.x, dPt.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(dPt.x, dPt.y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // Pending passenger pins for drivers
  if (gojekData && gojekData.isDriver && Array.isArray(gojekData.pending) && !active) {
    for (const o of gojekData.pending) {
      const pt = worldToMapPx(o.px, o.py, W, H);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // Online UberDuty driver markers
  for (const drv of drivers) {
    const isMyDrv = active && Number(active.driverId) === Number(drv.id);
    const pt = worldToMapPx(drv.x, drv.y, W, H);
    ctx.fillStyle = isMyDrv ? '#22c55e' : (drv.busy ? '#f59e0b' : '#4ade80');
    ctx.beginPath();
    ctx.roundRect(pt.x - 5.5, pt.y - 5.5, 11, 11, 3.5);
    ctx.fill();
    ctx.strokeStyle = isMyDrv ? '#ffffff' : '#0f172a';
    ctx.lineWidth = isMyDrv ? 2 : 1.3;
    ctx.stroke();
  }

  // Player heading arrow
  const mePt = worldToMapPx(state.pos.x, state.pos.y, W, H);
  const rad = -((Number(state.pos.angle) || 0) * Math.PI) / 180;
  ctx.save();
  ctx.translate(mePt.x, mePt.y);
  ctx.rotate(rad);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, -8.5);
  ctx.lineTo(6, 6.5);
  ctx.lineTo(0, 3.6);
  ctx.lineTo(-6, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function centerGojekOn(wx, wy, zoom) {
  const c = $('gojekCanvas');
  if (!c) return;
  if (typeof zoom === 'number') gojekZoom = zoom;
  const pt = worldToMapPx(wx, wy, c.width, c.height);
  gojekPanX = (c.width / 2 - pt.x) * gojekZoom;
  gojekPanY = (c.height / 2 - pt.y) * gojekZoom;
  drawGojekMap(c);
}

function renderUber() {
  const active = gojekData && gojekData.active;
  const isDriver = Boolean(gojekData && gojekData.isDriver);
  const drvCount = Number((gojekData && gojekData.driverCount) || 0);
  const pending = (gojekData && Array.isArray(gojekData.pending)) ? gojekData.pending : [];
  const myId = Number(state.profile.playerid);
  const amOrderDriver = active && Number(active.driverId) === myId;
  const activeTab = (isDriver && gojekTab === 'driver') || amOrderDriver ? 'driver' : 'order';

  $('title').textContent = 'GoNex / Uber';
  $('viewRight').innerHTML = `<span class="muted" style="font-size:11px">${money(state.bank.balance)}</span>`;

  const distM = gojekDest ? calcWorldDist(state.pos.x, state.pos.y, gojekDest.wx, gojekDest.wy) : 0;
  const rideFare = gojekDest ? calcGojekFare('goride', distM) : 40;
  const carFare = gojekDest ? calcGojekFare('gocar', distM) : 75;
  const etaMin = gojekDest ? Math.max(1, Math.round(distM / (gojekService === 'gocar' ? 520 : 440))) : 0;
  const selFare = gojekService === 'gocar' ? carFare : rideFare;

  const q = gojekSearch.trim().toLowerCase();
  const filteredLocs = GPS_LOCATIONS.filter((loc) => !q || loc.name.toLowerCase().includes(q) || loc.cat.toLowerCase().includes(q));

  let sheetHtml = '';

  if (isDriver || amOrderDriver) {
    sheetHtml += `
      <div class="gj-tabs">
        <button type="button" class="gj-tab ${activeTab === 'order' ? 'active' : ''}" data-gjtab="order">Pesan</button>
        <button type="button" class="gj-tab ${activeTab === 'driver' ? 'active' : ''}" data-gjtab="driver">Driver (${pending.length})</button>
      </div>`;
  }

  if (activeTab === 'driver') {
    if (amOrderDriver && active) {
      const stLabel = active.status === 2 ? 'Menuju Jemput' : 'Mengantar Penumpang';
      const stCls = active.status === 2 ? 'pick' : 'trip';
      sheetHtml += `
        <div class="gj-order-card">
          <span class="gj-badge ${stCls}">${stLabel}</span>
          <b style="display:block;font-size:13px">${esc(active.passengerName)} · ${active.service === 'gocar' ? 'GoCar' : 'GoRide'}</b>
          <div class="gj-route-line">
            <div>📍 Jemput: <b>${esc(active.pickupLabel)}</b></div>
            <div>🏁 Tujuan: <b>${esc(active.destLabel)}</b></div>
            <div>💰 Tarif: <b style="color:#4ade80">${money(active.fare)}</b> · ${formatDist(active.dist || 0)}</div>
            ${active.passengerPhone ? `<div>📞 HP: ${esc(active.passengerPhone)}</div>` : ''}
          </div>
          <div class="gj-actions">
            ${active.status === 2
              ? `<button type="button" class="gj-btn-blue" id="gjBtnPickup">Jemput Penumpang</button>`
              : `<button type="button" class="gj-btn-go" id="gjBtnComplete">Selesaikan Trip</button>`}
            <button type="button" class="gj-btn-cancel" id="gjBtnCancel">Batal</button>
          </div>
        </div>`;
    } else if (!pending.length) {
      sheetHtml += `<div class="gj-empty">Belum ada orderan masuk.<br>Tetap On-Duty untuk menerima panggilan warga.</div>`;
    } else {
      sheetHtml += pending.map((o) => `
        <div class="gj-order-card">
          <span class="gj-badge wait">${o.service === 'gocar' ? 'GoCar' : 'GoRide'} · #${o.id}</span>
          <b style="display:block;font-size:12.5px">${esc(o.passengerName)}</b>
          <div class="gj-route-line">
            <div>📍 ${esc(o.pickupLabel)}</div>
            <div>🏁 ${esc(o.destLabel)}</div>
            <div>💰 <b style="color:#4ade80">${money(o.fare)}</b> · ${formatDist(o.dist || 0)} · ${esc(o.time || '')}</div>
          </div>
          <div class="gj-actions">
            <button type="button" class="gj-btn-go" data-gjaccept="${o.id}">Terima Order</button>
          </div>
        </div>`).join('');
    }
  } else if (active) {
    const stText = active.status === 1 ? 'Mencari Driver...' : active.status === 2 ? 'Driver Menuju Jemput' : 'Dalam Perjalanan';
    const stCls = active.status === 1 ? 'wait' : active.status === 2 ? 'pick' : 'trip';
    sheetHtml += `
      <div class="gj-order-card">
        <span class="gj-badge ${stCls}">${stText}</span>
        <b style="display:block;font-size:13px">${active.service === 'gocar' ? '🚗 GoCar' : '🛵 GoRide'} · Order #${active.id}</b>
        <div class="gj-route-line">
          <div>📍 Jemput: <b>${esc(active.pickupLabel)}</b></div>
          <div>🏁 Tujuan: <b>${esc(active.destLabel)}</b></div>
          <div>💰 Tarif: <b style="color:#4ade80">${money(active.fare)}</b> · ${formatDist(active.dist || 0)}</div>
          ${active.driverId >= 0
            ? `<div style="margin-top:4px">👤 Driver: <b>${esc(active.driverName)}</b> (${esc(active.driverVeh || '-')})${active.driverPhone ? ` · ${esc(active.driverPhone)}` : ''}</div>`
            : `<div style="margin-top:4px;color:#fbbf24">Menunggu driver Uber On-Duty menerima order...</div>`}
        </div>
        <div class="gj-actions">
          <button type="button" class="gj-btn-cancel" id="gjBtnCancel">Batalkan Order</button>
        </div>
      </div>`;
  } else {
    sheetHtml += `
      <div class="gj-dest-box">
        <span style="font-size:15px">🏁</span>
        <div style="flex:1;min-width:0">
          <b>${gojekDest ? esc(gojekDest.name) : 'Pilih tujuan di peta / daftar'}</b>
          <span>${gojekDest ? `${formatDist(distM)} · ETA ~${etaMin} mnt (${gojekDest.wx.toFixed(0)}, ${gojekDest.wy.toFixed(0)})` : 'Ketuk peta GTA SA di atas untuk pin lokasi'}</span>
        </div>
        ${gojekDest ? `<button type="button" class="pill" id="gjClearDest" style="padding:3px 7px;font-size:10px">✕</button>` : ''}
      </div>
      <div class="gj-svc-grid">
        <button type="button" class="gj-svc ${gojekService === 'goride' ? 'active' : ''}" data-gjsvc="goride">
          <div class="gj-svc-top"><span>🛵 GoRide</span><span style="color:#4ade80">${money(rideFare)}</span></div>
          <small>Cepat &amp; hemat</small>
        </button>
        <button type="button" class="gj-svc ${gojekService === 'gocar' ? 'active' : ''}" data-gjsvc="gocar">
          <div class="gj-svc-top"><span>🚗 GoCar</span><span style="color:#4ade80">${money(carFare)}</span></div>
          <small>Nyaman ber-AC</small>
        </button>
      </div>
      <button type="button" class="gj-btn-go" id="gjBtnOrder" ${gojekDest ? '' : 'disabled'} style="width:100%;flex:none;margin-bottom:8px">
        Pesan ${gojekService === 'gocar' ? 'GoCar' : 'GoRide'}${gojekDest ? ` · ${money(selFare)}` : ''}
      </button>
      <input class="search" id="gjSearch" value="${esc(gojekSearch)}" placeholder="Cari tujuan..." style="margin-bottom:4px;padding:7px 10px;font-size:11.5px;flex:none">
      <div class="gj-list">
        ${filteredLocs.map((loc) => {
          const d = calcWorldDist(state.pos.x, state.pos.y, loc.wx, loc.wy);
          const isSel = gojekDest && gojekDest.id === loc.id;
          return `
            <div class="gj-loc-row ${isSel ? 'selected' : ''}" data-gjloc="${loc.id}">
              <span class="gj-loc-ico">📍</span>
              <div class="rowmain"><b>${esc(loc.name)}</b><p>${esc(loc.cat)} · ${formatDist(d)}</p></div>
              <span style="font-size:11px;font-weight:700;color:#4ade80">${money(calcGojekFare(gojekService, d))}</span>
            </div>`;
        }).join('')}
      </div>
      ${!isDriver ? `<div style="font-size:10px;color:#64748b;text-align:center;margin-top:4px">Driver Uber? On-Duty untuk melihat tab antrean order.</div>` : ''}`;
  }

  $('body').innerHTML = `
    <div class="gj-wrap">
      <div class="gj-map-box">
        <canvas id="gojekCanvas" width="480" height="300"></canvas>
        <div class="gj-hud-top">
          <span class="gj-pill"><span class="gj-dot ${drvCount > 0 ? '' : 'off'}"></span>${drvCount} Driver Online</span>
          <span class="gj-pill">${active ? (active.status === 1 ? '⏳ Waiting' : active.status === 2 ? '🚗 Jemput' : '🏁 On Trip') : 'Ketuk peta = tujuan'}</span>
        </div>
        <div class="gj-legend">
          <span><b style="color:#4ade80">■</b> Free</span>
          <span><b style="color:#f59e0b">■</b> Busy</span>
          <span><b style="color:#38bdf8">▲</b> Anda</span>
        </div>
        <div class="map-fab-col">
          <button class="map-fab" id="gjZoomIn" type="button">+</button>
          <button class="map-fab" id="gjZoomOut" type="button">−</button>
          <button class="map-fab" id="gjCenter" type="button" title="Pusatkan ke Saya">◎</button>
        </div>
      </div>
      <div class="gj-sheet">${sheetHtml}</div>
    </div>`;

  const canvas = $('gojekCanvas');
  drawGojekMap(canvas);

  $('gjZoomIn').onclick = () => { gojekZoom = Math.min(4.5, gojekZoom + 0.4); drawGojekMap(canvas); };
  $('gjZoomOut').onclick = () => { gojekZoom = Math.max(0.75, gojekZoom - 0.4); drawGojekMap(canvas); };
  $('gjCenter').onclick = () => centerGojekOn(state.pos.x, state.pos.y, 1.85);

  let dragging = false, moved = false, lx = 0, ly = 0, dx0 = 0, dy0 = 0;
  canvas.onpointerdown = (e) => {
    dragging = true; moved = false;
    lx = dx0 = e.clientX; ly = dy0 = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!dragging) return;
    if (Math.hypot(e.clientX - dx0, e.clientY - dy0) > 5) moved = true;
    gojekPanX += e.clientX - lx;
    gojekPanY += e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    drawGojekMap(canvas);
  };
  canvas.onpointerup = (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved && !active && activeTab === 'order') {
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const mx = (sx - canvas.width / 2 - gojekPanX) / gojekZoom + canvas.width / 2;
      const my = (sy - canvas.height / 2 - gojekPanY) / gojekZoom + canvas.height / 2;
      const { size, ox, oy } = getMapSquareLayout(canvas.width, canvas.height);
      const nx = Math.max(0, Math.min(1, (mx - ox) / size));
      const ny = Math.max(0, Math.min(1, (my - oy) / size));
      const w = normToWorld(nx, ny);
      gojekDest = { id: 'pin', name: 'Titik Peta', wx: w.wx, wy: w.wy, wz: 14.0 };
      renderUber();
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    gojekZoom = Math.max(0.75, Math.min(4.5, gojekZoom + (e.deltaY < 0 ? 0.2 : -0.2)));
    drawGojekMap(canvas);
  };

  document.querySelectorAll('[data-gjtab]').forEach((btn) => {
    btn.onclick = () => { gojekTab = btn.dataset.gjtab; renderUber(); };
  });
  document.querySelectorAll('[data-gjsvc]').forEach((btn) => {
    btn.onclick = () => { gojekService = btn.dataset.gjsvc; renderUber(); };
  });
  document.querySelectorAll('[data-gjloc]').forEach((el) => {
    el.onclick = () => {
      const loc = GPS_LOCATIONS.find((x) => x.id === el.dataset.gjloc);
      if (!loc) return;
      gojekDest = { id: loc.id, name: loc.name, wx: loc.wx, wy: loc.wy, wz: loc.wz || 14.0 };
      renderUber();
      centerGojekOn(loc.wx, loc.wy, Math.max(gojekZoom, 1.55));
    };
  });
  if ($('gjClearDest')) $('gjClearDest').onclick = () => { gojekDest = null; renderUber(); };
  if ($('gjSearch')) {
    $('gjSearch').oninput = (e) => {
      gojekSearch = e.target.value;
      renderUber();
      const inp = $('gjSearch');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
  }

  if ($('gjBtnOrder')) {
    $('gjBtnOrder').onclick = () => {
      if (state.settings.airplane) return toast('Matikan Mode Pesawat terlebih dahulu');
      if (!gojekDest) return toast('Pilih titik tujuan dulu');
      const d = calcWorldDist(state.pos.x, state.pos.y, gojekDest.wx, gojekDest.wy);
      const fare = calcGojekFare(gojekService, d);
      const payload = {
        service: gojekService,
        pickupLabel: 'Lokasi Saya',
        destLabel: gojekDest.name,
        px: Number(state.pos.x.toFixed(1)),
        py: Number(state.pos.y.toFixed(1)),
        pz: Number((state.pos.z || 14).toFixed(1)),
        dx: Number(gojekDest.wx.toFixed(1)),
        dy: Number(gojekDest.wy.toFixed(1)),
        dz: Number((gojekDest.wz || 14).toFixed(1))
      };
      if (isCef) {
        window.cefPhoneBridge.emit('gojek:request', payload);
        toast('Mengirim pesanan...');
      } else {
        gojekData.active = {
          id: 1, status: 1, service: gojekService, fare, dist: Math.round(d),
          time: nowHHMM(), passengerId: 0, passengerName: state.profile.name,
          driverId: -1, driverName: '', driverPhone: '', driverVeh: '',
          pickupLabel: 'Lokasi Saya', px: payload.px, py: payload.py, pz: payload.pz,
          destLabel: payload.destLabel, dx: payload.dx, dy: payload.dy, dz: payload.dz
        };
        toast(`Order ${gojekService === 'gocar' ? 'GoCar' : 'GoRide'} dibuat (preview)`);
        renderUber();
      }
    };
  }

  document.querySelectorAll('[data-gjaccept]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.gjaccept);
      window.cefPhoneBridge.emit('gojek:accept', { id });
      toast(`Menerima order #${id}...`);
    };
  });
  if ($('gjBtnPickup')) {
    $('gjBtnPickup').onclick = () => window.cefPhoneBridge.emit('gojek:pickup', {});
  }
  if ($('gjBtnComplete')) {
    $('gjBtnComplete').onclick = () => window.cefPhoneBridge.emit('gojek:complete', {});
  }
  if ($('gjBtnCancel')) {
    $('gjBtnCancel').onclick = () => {
      if (isCef) window.cefPhoneBridge.emit('gojek:cancel', {});
      else { gojekData.active = null; renderUber(); toast('Order dibatalkan'); }
    };
  }
}

function renderMarketplace() {
  $('viewRight').innerHTML = `<button class="pill" id="mkSellBtn" type="button">+ Jual</button>`;
  $('body').innerHTML = state.marketplace.map((it) => `
    <div class="card" style="display:flex;align-items:center;gap:12px;margin-bottom:9px">
      <div style="width:42px;height:42px;border-radius:10px;background:#0284c7;color:#fff;display:grid;place-items:center;font-weight:700">🛍</div>
      <div class="rowmain">
        <b>${esc(it.title)}</b>
        <p>${esc(it.seller)} · ${esc(it.tag || 'Warga')}</p>
      </div>
      <button class="primary" data-buy="${it.id}" style="padding:7px 10px;font-size:11px" type="button">${money(it.price)}</button>
    </div>`).join('') || '<div class="muted" style="text-align:center;padding:24px 0">Belum ada barang dijual.</div>';

  $('mkSellBtn').onclick = () => {
    showSheet(`<b>Jual Barang</b>
      <input class="field" id="mkTitle" placeholder="Nama barang">
      <input class="field" id="mkPrice" type="number" placeholder="Harga ($)">
      <select class="field" id="mkKey">
        <option value="">Barang Umum (Non-Inventory)</option>
        <option value="water">Air Mineral (Inventory)</option>
        <option value="medikit">Medi Kit (Inventory)</option>
        <option value="lockpick">Lockpick (Inventory)</option>
        <option value="sprunk">Sprunk (Inventory)</option>
        <option value="bandage">Bandage (Inventory)</option>
      </select>
      <button class="primary" id="mkPost" type="button">Pasang Listing</button>`, true);
    $('mkPost').onclick = () => {
      const title = $('mkTitle').value.trim();
      const price = Math.floor(Number($('mkPrice').value));
      const itemKey = $('mkKey').value;
      if (!title || !price || price < 1) return toast('Isi nama dan harga valid');
      closeSheet();
      if (isCef) {
        window.cefPhoneBridge.emit('market:create', { title, price, itemKey });
      } else {
        state.marketplace.unshift({ id: Date.now(), title, price, seller: state.profile.name, tag: 'Warga', itemKey });
        renderMarketplace();
      }
      toast('Barang dipasang di Marketplace');
    };
  };

  document.querySelectorAll('[data-buy]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.buy);
      if (isCef) {
        window.cefPhoneBridge.emit('market:buy', { id });
      } else {
        const item = state.marketplace.find((x) => Number(x.id) === id);
        if (!item) return;
        if (state.bank.balance < item.price) return toast('Saldo tidak cukup');
        state.bank.balance -= item.price;
        state.bank.history.unshift({ title: `Beli ${item.title}`, amount: -item.price, time: nowHHMM() });
        toast(`Membeli ${item.title} (${money(item.price)})`);
      }
    };
  });
}

function showCallSheet() {
  if (activeCall.state === 'ended') {
    clearInterval(activeCall.timer);
    activeCall.connectedAt = 0;
    setIsland('', false, false);
    if ($('callSheetMarker')) closeSheet();
    return;
  }

  let controlsHtml = '';
  let statusText = '';
  if (activeCall.state === 'incoming') {
    statusText = 'Panggilan Masuk...';
    controlsHtml = `
      <div style="display:flex;justify-content:center;gap:24px;margin-top:24px">
        <button class="btn-danger" id="btnEndCall" style="width:62px;height:62px;border-radius:50%;font-size:20px" type="button">✕</button>
        <button class="primary" id="btnAnsCall" style="width:62px;height:62px;border-radius:50%;font-size:20px;background:#22c55e" type="button">☎</button>
      </div>`;
  } else if (activeCall.state === 'ringing') {
    statusText = 'Memanggil...';
    controlsHtml = `<button class="btn-danger" id="btnEndCall" style="width:62px;height:62px;border-radius:50%;margin:24px auto 0;font-size:20px" type="button">✕</button>`;
  } else if (activeCall.state === 'connected') {
    statusText = '00:00 • Terhubung (Ketik chat GTA untuk bicara)';
    controlsHtml = `
      <div style="display:flex;justify-content:center;gap:16px;margin-top:24px">
        <button class="pill" id="btnCallCam" type="button">📷 Kamera</button>
        <button class="btn-danger" id="btnEndCall" style="width:62px;height:62px;border-radius:50%;font-size:20px" type="button">✕</button>
      </div>`;
  }

  showSheet(`
    <div id="callSheetMarker" style="text-align:center;padding:20px 10px">
      <div class="muted">${activeCall.state === 'incoming' ? 'Panggilan Masuk' : 'Telepon'}</div>
      <h2 style="margin:6px 0 4px">${esc(activeCall.peerName || activeCall.peerNumber)}</h2>
      <div class="muted">${esc(activeCall.peerNumber)}</div>
      <div class="muted" id="callStatusText" style="margin-top:8px;color:#4ade80">${statusText}</div>
      ${controlsHtml}
    </div>
  `);

  clearInterval(activeCall.timer);
  if (activeCall.state === 'connected') {
    if (!activeCall.connectedAt) activeCall.connectedAt = Date.now() - (Number(activeCall.duration) || 0) * 1000;
    const updateCallTimer = () => {
      const sec = Math.max(0, Math.floor((Date.now() - activeCall.connectedAt) / 1000));
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      if ($('callStatusText')) $('callStatusText').textContent = `${mm}:${ss} • Terhubung`;
    };
    updateCallTimer();
    activeCall.timer = setInterval(updateCallTimer, 1000);
    setIsland(`<span>📞 <b>${esc(activeCall.peerName)}</b><br><small style="color:#4ade80">Terhubung</small></span><button class="island-pill-btn" id="islandEndCall" type="button">Tutup</button>`, true, false);
  } else {
    activeCall.connectedAt = 0;
  }

  if ($('btnAnsCall')) $('btnAnsCall').onclick = () => window.cefPhoneBridge.emit('phone:callAnswer', {});
  if ($('btnCallCam')) $('btnCallCam').onclick = () => window.cefPhoneBridge.emit('phone:cameraAngle');
  if ($('btnEndCall')) {
    $('btnEndCall').onclick = () => {
      if (isCef) window.cefPhoneBridge.emit('phone:callHangup', {});
      else { activeCall.state = 'ended'; activeCall.connectedAt = 0; showCallSheet(); }
    };
  }
}

function startCall(name, phone) {
  if (state.settings.airplane) return toast('Mode Pesawat aktif');
  state.callLog.unshift({ name: name || phone, phone, type: 'Keluar', time: nowHHMM() });
  saveState();
  window.cefPhoneBridge.emit('phone:callStart', { name, number: phone });
  if (!isCef) {
    activeCall = { state: 'connected', peerNumber: phone, peerName: name || phone, duration: 0, timer: null };
    showCallSheet();
  }
}

function renderTelepon() {
  const keys = [
    ['1', ''], ['2', 'ABC'], ['3', 'DEF'],
    ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'],
    ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'],
    ['*', ''], ['0', '+'], ['#', '']
  ];
  $('body').innerHTML = `
    <div style="text-align:center;padding-top:10px">
      <div class="muted" style="margin-bottom:4px">Nomor Anda: ${esc(state.profile.phone)}</div>
      <div id="dialDisplay" style="font-size:30px;font-weight:300;min-height:40px;letter-spacing:1px">${esc(formatDial(dialBuffer))}</div>
      <button id="btnDialSave" style="color:#38bdf8;font-size:12px;margin:4px 0 10px" type="button">Simpan kontak</button>
      <div class="keypad-grid">
        ${keys.map(([k, sub]) => `<button class="dial-btn" data-key="${k}" type="button">${k}<small>${sub}</small></button>`).join('')}
      </div>
      <div style="display:flex;justify-content:center;align-items:center;gap:26px;margin-top:12px">
        <span style="width:42px"></span>
        <button id="btnDialCall" style="width:62px;height:62px;border-radius:50%;background:#22c55e;color:#fff;font-size:24px;display:grid;place-items:center" type="button">☎</button>
        <button id="btnDialBack" style="width:42px;height:42px;font-size:18px;color:#94a3b8" type="button">⌫</button>
      </div>
    </div>
  `;
  document.querySelectorAll('[data-key]').forEach((b) => {
    b.onclick = () => {
      if (dialBuffer.length >= 14) return;
      dialBuffer += b.dataset.key;
      $('dialDisplay').textContent = formatDial(dialBuffer);
    };
  });
  $('btnDialBack').onclick = () => {
    dialBuffer = dialBuffer.slice(0, -1);
    $('dialDisplay').textContent = formatDial(dialBuffer);
  };
  $('btnDialSave').onclick = () => {
    if (!dialBuffer) return toast('Ketik nomor terlebih dahulu');
    const num = formatDial(dialBuffer);
    state.customContacts.push({ name: `Kontak ${num.slice(-4)}`, number: num, bio: 'Dari Telepon' });
    saveState(); toast('Kontak disimpan');
  };
  $('btnDialCall').onclick = () => {
    if (!dialBuffer) return toast('Masukkan nomor tujuan');
    const num = formatDial(dialBuffer);
    startCall(num, num);
  };
}

function renderKendaraan(selectedId = null) {
  const list = state.vehicles || [];
  if (!selectedId) {
    $('title').textContent = 'Kendaraan';
    $('body').innerHTML = list.map((v) => `
      <div class="row" data-vh="${esc(v.id)}">
        <div class="avatar" style="border-radius:10px;background:#1e293b">🚗</div>
        <div class="rowmain"><b>${esc(v.name)}</b><p>${esc(v.plate)} · ${esc(v.status)}</p></div>
        <span class="muted">›</span>
      </div>`).join('') || '<div class="muted" style="text-align:center;padding:28px 0">Belum ada kendaraan. Gunakan /veh di game.</div>';
    document.querySelectorAll('[data-vh]').forEach((el) => { el.onclick = () => renderKendaraan(el.dataset.vh); });
    return;
  }

  const v = list.find((x) => x.id === selectedId);
  if (!v) return renderKendaraan(null);
  $('title').textContent = v.name;
  $('body').innerHTML = `
    <div style="text-align:center;margin:8px 0 16px">
      <div style="font-size:48px">🚗</div>
      <b style="font-size:17px">${esc(v.name)}</b>
      <div class="muted">${esc(v.status)}</div>
    </div>
    <div class="muted" style="margin-bottom:6px">KONTROL KENDARAAN</div>
    <div class="card" style="margin-bottom:14px">
      <div class="row" style="justify-content:space-between">
        <span>Kunci pintu</span>
        <button class="pill" id="vhLockBtn" style="background:${v.locked ? '#2563eb' : '#334155'}" type="button">${v.locked ? 'Terkunci' : 'Terbuka'}</button>
      </div>
      <div class="row" style="justify-content:space-between">
        <span>Mesin</span>
        <button class="pill" id="vhEngBtn" style="background:${v.engine ? '#16a34a' : '#334155'}" type="button">${v.engine ? 'Menyala' : 'Mati'}</button>
      </div>
      <div class="row" style="justify-content:space-between">
        <span>Lampu</span>
        <button class="pill" id="vhLightBtn" style="background:${v.lights ? '#eab308' : '#334155'};color:${v.lights ? '#111' : '#fff'}" type="button">${v.lights ? 'Menyala' : 'Mati'}</button>
      </div>
      <div style="margin:10px 0">
        <div style="display:flex;justify-content:space-between;font-size:12px"><span>Bahan bakar</span><span>${v.fuel}%</span></div>
        <div style="height:6px;background:#334155;border-radius:99px;margin-top:5px;overflow:hidden"><div style="width:${v.fuel}%;height:100%;background:#22c55e"></div></div>
      </div>
      <div class="row" style="justify-content:space-between"><span>Plat nomor</span><span class="muted">${esc(v.plate)}</span></div>
      <div class="row" id="vhTrack" style="justify-content:space-between"><span>Lacak di Maps</span><span>📍</span></div>
      <div class="row" id="vhValet" style="justify-content:space-between;border-bottom:0">
        <div><b>Valet</b><p style="margin:2px 0 0;font-size:10px;color:#94a3b8">Antar kendaraan ke depan posisi Anda</p></div>
        <span>›</span>
      </div>
    </div>
    <button class="pill" id="vhListBack" style="width:100%" type="button">‹ Daftar Kendaraan</button>
  `;

  $('vhLockBtn').onclick = () => {
    window.cefPhoneBridge.emit('vehicle:lock', { id: v.id });
    if (!isCef) { v.locked = !v.locked; renderKendaraan(v.id); }
  };
  $('vhEngBtn').onclick = () => {
    window.cefPhoneBridge.emit('vehicle:engine', { id: v.id });
    if (!isCef) { v.engine = !v.engine; renderKendaraan(v.id); }
  };
  $('vhLightBtn').onclick = () => {
    window.cefPhoneBridge.emit('vehicle:lights', { id: v.id });
    if (!isCef) { v.lights = !v.lights; renderKendaraan(v.id); }
  };
  $('vhTrack').onclick = () => {
    state.gpsCheckpoint = { name: v.name, wx: Number(v.x || 0), wy: Number(v.y || 0), wz: Number(v.z || 14) };
    mapFilterCat = 'Kendaraan';
    window.cefPhoneBridge.emit('vehicle:track', { id: v.id });
    toast(`Lokasi ${v.name} ditandai di Maps`);
    openApp('Maps');
  };
  $('vhValet').onclick = () => {
    window.cefPhoneBridge.emit('vehicle:valet', { id: v.id });
    if (!isCef) { v.status = 'Diantar Valet'; toast(`Valet mengantar ${v.name}`); renderKendaraan(v.id); }
  };
  $('vhListBack').onclick = () => renderKendaraan(null);
}

function renderPengaturan() {
  const thumb = state.settings.wallpaperType === 'photo' ? state.settings.wallpaperValue : DEFAULT_PHOTOS[0].src;
  $('body').innerHTML = `
    <div class="card" style="margin-bottom:12px">
      <b>${esc(state.profile.name)}</b>
      <div class="muted">${esc(state.profile.phone)} · Rek ${esc(state.profile.bankAccount)}</div>
    </div>
    <div class="row" style="justify-content:space-between">
      <span>✈ Mode Pesawat</span>
      <button class="switch ${state.settings.airplane ? 'on' : ''}" id="swAirplane" type="button"></button>
    </div>
    <div class="row" style="flex-direction:column;align-items:stretch">
      <div style="display:flex;justify-content:space-between"><span>☀ Layar &amp; Kecerahan</span><span class="muted" id="rngBrightVal">${state.settings.brightness}%</span></div>
      <input id="rngBright" type="range" min="40" max="100" value="${state.settings.brightness}">
    </div>
    <div class="row" style="flex-direction:column;align-items:stretch">
      <div style="display:flex;justify-content:space-between"><span>🔊 Suara &amp; Volume</span><span class="muted" id="rngVolVal">${state.settings.volume}%</span></div>
      <input id="rngVol" type="range" min="0" max="100" value="${state.settings.volume}">
    </div>
    <div class="row" id="openWallpaperRow" style="justify-content:space-between">
      <span>🖼 Wallpaper</span>
      <img src="${thumb}" alt="Wallpaper" style="width:28px;height:38px;border-radius:6px;object-fit:cover">
    </div>
    <div class="row" style="justify-content:space-between">
      <span>${state.settings.lightMode ? '☀ Terang' : '🌙 Gelap'}</span>
      <button class="switch ${state.settings.lightMode ? 'on' : ''}" id="swTheme" type="button"></button>
    </div>
    <div class="row" style="gap:6px">
      <input class="field" id="setPinInp" maxlength="4" value="${esc(state.profile.pin || '')}" placeholder="PIN 4 digit (kosong = off)" style="margin-bottom:0">
      <button class="primary" id="savePinBtn" type="button">Set PIN</button>
    </div>
    <button class="btn-dark" id="btnSettingsLock" style="width:100%;margin-top:16px" type="button">Kunci Layar HP</button>
  `;
  $('swAirplane').onclick = () => {
    state.settings.airplane = !state.settings.airplane;
    saveState(); applySettingsToShell(); pushSettingsToPawn(); renderPengaturan();
  };
  $('rngBright').oninput = (e) => {
    state.settings.brightness = Number(e.target.value);
    if ($('rngBrightVal')) $('rngBrightVal').textContent = `${state.settings.brightness}%`;
    applySettingsToShell(); saveState(); pushSettingsToPawn();
  };
  $('rngVol').oninput = (e) => {
    state.settings.volume = Number(e.target.value);
    if ($('rngVolVal')) $('rngVolVal').textContent = `${state.settings.volume}%`;
    saveState(); pushSettingsToPawn();
  };
  $('swTheme').onclick = () => {
    state.settings.lightMode = !state.settings.lightMode;
    saveState(); applySettingsToShell(); pushSettingsToPawn(); openApp('Pengaturan');
  };
  $('savePinBtn').onclick = () => {
    const p = $('setPinInp').value.trim();
    if (p && !/^\d{4}$/.test(p)) return toast('PIN harus 4 angka');
    state.profile.pin = p;
    saveState(); pushSettingsToPawn();
    toast(p ? 'PIN 4 digit disimpan' : 'PIN dinonaktifkan');
  };
  $('btnSettingsLock').onclick = () => lockPhone();
  $('openWallpaperRow').onclick = () => renderWallpaperPicker();
}

function renderWallpaperPicker() {
  $('title').textContent = 'Wallpaper';
  $('body').innerHTML = `
    <div style="text-align:center;margin-bottom:14px">
      <div id="wpPreview" style="width:130px;height:210px;border-radius:20px;margin:0 auto 10px;background:#0c111e;background-size:cover;background-position:center;border:2px solid #ffffff30"></div>
      <button class="pill" id="wpReset" type="button">Kembalikan ke default</button>
    </div>
    <b style="font-size:12px">Pilih foto dari Galeri</b>
    <div class="photogrid" style="margin:8px 0 14px">
      ${state.photos.map((p, i) => `<div class="photo-tile" data-wpphoto="${i}" style="background-image:url('${p.src}')"></div>`).join('')}
    </div>
    <b style="font-size:12px">Preset Liquid Glass</b>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">
      ${WALLPAPER_PRESETS.map((pr) => `<button class="card" data-wppreset="${pr.id}" style="padding:10px;font-size:10px;text-align:center" type="button">${esc(pr.name)}</button>`).join('')}
    </div>
  `;
  const prev = $('wpPreview');
  if (state.settings.wallpaperType === 'photo') prev.style.backgroundImage = `url('${state.settings.wallpaperValue}')`;
  else if (state.settings.wallpaperValue) prev.style.backgroundImage = state.settings.wallpaperValue;

  $('wpReset').onclick = () => {
    state.settings.wallpaperType = 'css'; state.settings.wallpaperValue = '';
    state.settings.lockWallpaperType = 'css'; state.settings.lockWallpaperValue = '';
    saveState(); applySettingsToShell();
    window.cefPhoneBridge.emit('phone:setWallpaper', { target: 'both', type: 'css', value: '' });
    renderWallpaperPicker(); toast('Wallpaper diganti ke default');
  };
  document.querySelectorAll('[data-wpphoto]').forEach((el) => {
    el.onclick = () => {
      applyWallpaperFromPhoto(state.photos[Number(el.dataset.wpphoto)], 'both');
      renderWallpaperPicker(); toast('Wallpaper diganti');
    };
  });
  document.querySelectorAll('[data-wppreset]').forEach((el) => {
    el.onclick = () => {
      const pr = WALLPAPER_PRESETS.find((x) => x.id === el.dataset.wppreset);
      state.settings.wallpaperType = 'css'; state.settings.wallpaperValue = pr.value;
      state.settings.lockWallpaperType = 'css'; state.settings.lockWallpaperValue = pr.value;
      saveState(); applySettingsToShell();
      window.cefPhoneBridge.emit('phone:setWallpaper', { target: 'both', type: 'css', value: pr.value });
      renderWallpaperPicker(); toast('Wallpaper diganti');
    };
  });
}
