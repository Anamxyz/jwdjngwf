/* ============================================================================
 * 03-camera-gallery.js -- Monarchy Kamera (Selfie/Rear/Pan/Zoom/Flash) & Galeri
 * ============================================================================ */
'use strict';

const CAM_ZOOM_FOV = { 0.5: 92, 1: 70, 2: 46, 3: 32 };
const CAM_ZOOM_DIST = { 0.5: 2.1, 1: 1.45, 2: 1.05, 3: 0.85 };

function playShutterSound() {
  try {
    if (state.settings.volume <= 0) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1250, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, audioCtx.currentTime + 0.055);
    const vol = (state.settings.volume / 100) * 0.06;
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.065);
  } catch (_err) {}
}

function applyCameraPassthrough(enabled) {
  camPassthrough = Boolean(enabled);
  const active = currentApp === 'Kamera' && camPassthrough;
  $('phone').classList.toggle('cam-passthrough', active);
  $('view').classList.toggle('cam-passthrough', active);
  const shell = $('camShell');
  if (shell) shell.classList.toggle('passthrough', active);
}

window.cefPhoneCamera = {
  setPassthrough(enabled) {
    applyCameraPassthrough(enabled);
  },
  pushFrame(dataUrl) {
    const img = new Image();
    img.onload = () => {
      camExternalFrame = img;
      if (camPassthrough) applyCameraPassthrough(false);
    };
    img.src = dataUrl;
  },
  setStream(mediaStream) {
    camStream = mediaStream;
    const video = $('camVideo');
    if (video && mediaStream) {
      video.srcObject = mediaStream;
      video.style.display = 'block';
      if (camPassthrough) applyCameraPassthrough(false);
    }
  },
  receivePhoto(dataUrlOrPath, meta = {}) {
    if (!dataUrlOrPath) return;
    const target = meta.requestId ? state.photos.find((p) => p.requestId === meta.requestId) : null;
    if (target) {
      target.src = dataUrlOrPath;
      if (meta.label) target.label = meta.label;
      if (meta.time) target.time = meta.time;
    } else {
      state.photos.unshift({
        id: 'ph-' + Date.now(),
        requestId: meta.requestId || '',
        src: dataUrlOrPath,
        label: meta.label || (camFacing === 'front' ? 'Selfie Santa Maria' : 'Foto Pier'),
        time: meta.time || nowHHMM(),
        facing: meta.facing || camFacing,
        zoom: meta.zoom || camZoom
      });
    }
    saveState();
    const thumbEl = $('camOpenGallery');
    if (thumbEl && state.photos[0]) thumbEl.style.backgroundImage = `url('${state.photos[0].src}')`;
    if (currentApp === 'Foto') renderFoto();
  }
};

function compressForServer(dataUrl, maxChars, callback) {
  const img = new Image();
  img.onload = () => {
    const widths = [640, 540, 460, 380, 320];
    const qualities = [0.76, 0.66, 0.56, 0.46];
    let best = dataUrl;
    for (let wi = 0; wi < widths.length; wi++) {
      const scale = Math.min(1, widths[wi] / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round((img.width || 320) * scale));
      const h = Math.max(1, Math.round((img.height || 240) * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      for (let qi = 0; qi < qualities.length; qi++) {
        try {
          const out = c.toDataURL('image/jpeg', qualities[qi]);
          best = out;
          if (out.length <= maxChars) {
            callback(out);
            return;
          }
        } catch (_err) {
          callback(dataUrl);
          return;
        }
      }
    }
    callback(best);
  };
  img.onerror = () => callback(dataUrl);
  img.src = dataUrl;
}

function compressImportedPhoto(dataUrl, callback) {
  compressForServer(dataUrl, 30500, callback);
}

function savePhotoToDatabase(photo, replaceId = 0) {
  if (!photo || !photo.src) return;
  if (!isCef) {
    saveState();
    return;
  }
  const doUpload = (finalSrc) => {
    photo.src = finalSrc;
    const reqId = photo.requestId || ('req-' + Date.now() + '-' + Math.floor(Math.random() * 999));
    photo.requestId = reqId;
    if (finalSrc.startsWith('data:image/')) {
      uploadChunkedImage('phone:galUploadChunk', 'phone:galSave', finalSrc, {
        requestId: reqId,
        replaceId: replaceId > 0 ? Number(replaceId) : 0,
        label: (photo.label || 'Foto GTA').slice(0, 60),
        facing: photo.facing || 'front',
        zoom: Number(photo.zoom) || 1.0,
        time: photo.time || nowHHMM()
      });
    } else if (/^https?:\/\//i.test(finalSrc)) {
      window.cefPhoneBridge.emit('phone:galSave', {
        requestId: reqId,
        replaceId: replaceId > 0 ? Number(replaceId) : 0,
        src: finalSrc,
        label: (photo.label || 'Foto GTA').slice(0, 60),
        facing: photo.facing || 'front',
        zoom: Number(photo.zoom) || 1.0,
        time: photo.time || nowHHMM()
      });
    }
  };
  if (photo.src.startsWith('data:image/') && photo.src.length > 30500) {
    compressForServer(photo.src, 30500, doUpload);
  } else {
    doUpload(photo.src);
  }
}

function capturePhoneScreenFrame(width = 320, height = 180) {
  if (isCef && window.cef && window.cef.screen && typeof window.cef.screen.start === 'function') {
    return new Promise((resolve, reject) => {
      let finished = false;
      let timeoutId = 0;
      const finish = (error, dataUrl) => {
        if (finished) return;
        finished = true;
        clearTimeout(timeoutId);
        try { window.cef.screen.stop(); } catch (_e) {}
        if (error) reject(error);
        else resolve(dataUrl);
      };
      // Keep shutter responsive if the render device is busy or CEF stops painting.
      timeoutId = setTimeout(() => finish(new Error('Capture layar CEF timeout.')), 1800);
      try {
        const started = window.cef.screen.start((frame) => {
          if (finished) return;
          try {
            if (!frame || !frame.data || !frame.width || !frame.height) {
              finish(new Error('Frame kamera CEF kosong.'));
              return;
            }
            const pixels = frame.data instanceof ArrayBuffer
              ? new Uint8ClampedArray(frame.data)
              : new Uint8ClampedArray(frame.data.buffer || frame.data);
            if (pixels.length < frame.width * frame.height * 4) {
              finish(new Error('Data frame kamera CEF tidak lengkap.'));
              return;
            }
            const canvas = document.createElement('canvas');
            canvas.width = frame.width;
            canvas.height = frame.height;
            const context = canvas.getContext('2d');
            const image = context.createImageData(frame.width, frame.height);
            image.data.set(pixels.subarray(0, image.data.length));
            context.putImageData(image, 0, 0);
            // Encode once at a small phone-gallery size. Repeated JPEG quality
            // scans on the CEF UI thread were freezing the whole phone after shutter.
            const output = document.createElement('canvas');
            output.width = 240;
            output.height = Math.max(1, Math.round(frame.height * output.width / frame.width));
            output.getContext('2d').drawImage(canvas, 0, 0, output.width, output.height);
            finish(null, output.toDataURL('image/jpeg', 0.46));
          } catch (error) {
            finish(error || new Error('Frame kamera gagal diproses.'));
          }
        }, width, height, 5);
        if (!started) finish(new Error('Capture layar CEF tidak bisa dimulai.'));
      } catch (error) {
        finish(error || new Error('API capture CEF tidak tersedia.'));
      }
    });
  }
  if (!isCef) {
    const canvas = $('camCanvas');
    if (canvas) return Promise.resolve(canvas.toDataURL('image/jpeg', 0.84));
  }
  return Promise.reject(new Error('Client CEF belum mendukung screen capture bawaan.'));
}
function renderKamera() {
  const thumb = state.photos[0] ? state.photos[0].src : '';
  const isNativeHost = Boolean(
    isCefEnv || (window.AndroidBridge && typeof window.AndroidBridge.onPhoneEvent === 'function')
  );

  $('body').innerHTML = `<div class="cam-shell" id="camShell">
    <canvas class="cam-canvas" id="camCanvas" width="390" height="720"></canvas>
    <video class="cam-video" id="camVideo" autoplay playsinline muted style="display:none"></video>
    <div class="cam-flash-fx" id="camFlashFx"></div>
    <div class="cam-topbar">
      <button class="cam-nav-btn" id="camBack" type="button" aria-label="Kembali">‹</button>
      <span class="cam-title">Kamera GTA · Geser untuk putar</span>
      <div style="display:flex;justify-content:flex-end;gap:6px">
        <label class="cam-flash-btn" title="Import Screenshot GTA" style="cursor:pointer">📁<input type="file" accept="image/*" id="camImportFile" style="display:none"></label>
        <button class="cam-flash-btn ${camFlash ? 'on' : ''}" id="camFlash" type="button" aria-label="Flash">${camFlash ? '⚡' : '⊘'}</button>
      </div>
    </div>
    <div class="cam-controls">
      <div class="cam-mode-pills" id="camModeBar">
        <button type="button" class="${camFacing === 'front' ? 'active' : ''}" data-cammode="front">🧑 Karakter</button>
        <button type="button" class="${camFacing === 'rear' ? 'active' : ''}" data-cammode="rear">🌄 Belakang</button>
        <button type="button" class="${camFacing === 'normal' ? 'active' : ''}" data-cammode="normal">🎥 Normal</button>
      </div>
      <div class="zoom-pills" id="camZoomBar" style="${camFacing === 'normal' ? 'opacity:.45;pointer-events:none' : ''}">
        ${[0.5, 1, 2, 3].map((z) => `<button type="button" class="${camZoom === z ? 'active' : ''}" data-zoom="${z}">${z}x</button>`).join('')}
      </div>
      <div class="cam-shutter-row">
        <button class="cam-thumb" id="camOpenGallery" type="button" aria-label="Buka Galeri" style="background-image:url('${thumb}')"></button>
        <button class="shutter" id="camShutter" type="button" aria-label="Ambil Foto"></button>
        <button class="cam-flip-btn" id="camFlip" type="button" title="Putar Kamera" aria-label="Putar Kamera">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
            <path d="M16 16h5v5"/>
          </svg>
        </button>
      </div>
    </div>
  </div>`;

  applyCameraPassthrough(isNativeHost && !camExternalFrame && !camStream);

  const portraitImg = new Image();
  const canvas = $('camCanvas');
  const ctx = canvas.getContext('2d');
  let t = 0;

  function drawCamFrame() {
    t += 0.03;
    const zoomScale = camZoom === 0.5 ? 0.92 : camZoom;
    ctx.save();
    ctx.fillStyle = '#141a24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (camFacing === 'front') ctx.scale(-zoomScale, zoomScale);
    else ctx.scale(zoomScale, zoomScale);
    ctx.translate(-canvas.width / 2 + camPanYaw, -canvas.height / 2);

    if (camExternalFrame && camExternalFrame.complete) {
      ctx.drawImage(camExternalFrame, 0, 0, canvas.width, canvas.height);
    } else if (camFacing === 'rear') {
      const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
      g.addColorStop(0, '#364459');
      g.addColorStop(0.55, '#1d2738');
      g.addColorStop(1, '#3b322a');
      ctx.fillStyle = g;
      ctx.fillRect(-160, -80, 710, 880);

      ctx.strokeStyle = '#fbbf2466';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(195, 250, 88, 0, Math.PI * 2);
      ctx.stroke();

      const cols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8'];
      for (let i = -3; i < 16; i++) {
        ctx.fillStyle = cols[Math.abs(i) % cols.length];
        ctx.beginPath();
        ctx.moveTo(i * 31, 185 + Math.sin(t + i * 0.4) * 4);
        ctx.lineTo(i * 31 + 25, 188 + Math.sin(t + i * 0.4) * 4);
        ctx.lineTo(i * 31 + 12, 212 + Math.sin(t + i * 0.4) * 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#ffffff18';
      for (let y = 410; y < 740; y += 22) {
        ctx.beginPath(); ctx.moveTo(-160, y); ctx.lineTo(550, y); ctx.stroke();
      }
    } else if (portraitImg.complete && portraitImg.naturalWidth > 0) {
      ctx.drawImage(portraitImg, -96, -18, 582, 756);
    }
    ctx.restore();
  }

  function drawCam() {
    drawCamFrame();
    if (!camPassthrough || camExternalFrame) {
      camAnimId = requestAnimationFrame(drawCam);
    }
  }
  portraitImg.onload = () => {
    if (currentApp === 'Kamera') drawCamFrame();
  };
  portraitImg.src = DEFAULT_PHOTOS[0].src;
  drawCam();

  window.cefPhoneBridge.emit('camera:open', {
    facing: camFacing,
    zoom: camZoom,
    fov: CAM_ZOOM_FOV[camZoom] || 70,
    dist: CAM_ZOOM_DIST[camZoom] || 1.45,
    flash: camFlash
  });

  let dragX = null;
  let lastPanEmit = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    camPanYaw = Math.max(-75, Math.min(75, camPanYaw + dx * 0.45));
    const now = Date.now();
    if (now - lastPanEmit >= 40) {
      lastPanEmit = now;
      window.cefPhoneBridge.emit('camera:pan', { yaw: Number(camPanYaw.toFixed(1)), facing: camFacing });
    }
  });
  const endDrag = (e) => {
    if (dragX === null) return;
    dragX = null;
    if (e && e.pointerId !== undefined) canvas.releasePointerCapture?.(e.pointerId);
    window.cefPhoneBridge.emit('camera:pan', { yaw: Number(camPanYaw.toFixed(1)), facing: camFacing });
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  $('camImportFile').onchange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !/^image\//.test(file.type)) return;
    const reader = new FileReader();
    reader.onload = () => {
      compressImportedPhoto(reader.result, (compressed) => {
        const reqId = 'req-' + Date.now();
        const label = 'Screenshot GTA';
        const timeStr = nowHHMM();
        const facing = camFacing === 'rear' ? 'rear' : 'front';
        window.cefPhoneCamera.receivePhoto(compressed, { requestId: reqId, label, time: timeStr, facing, zoom: camZoom });
        const saved = state.photos.find((p) => p.requestId === reqId) || state.photos[0];
        if (saved) savePhotoToDatabase(saved, 0);
        toast(isCef ? 'Screenshot disimpan ke Database Galeri!' : 'Screenshot diimpor ke Galeri');
      });
    };
    reader.readAsDataURL(file);
  };

  $('camBack').onclick = () => closeApp();
  $('camFlash').onclick = () => {
    camFlash = !camFlash;
    $('camFlash').textContent = camFlash ? '⚡' : '⊘';
    $('camFlash').classList.toggle('on', camFlash);
    window.cefPhoneBridge.emit('camera:flash', { flash: camFlash });
  };
  const setCameraMode = (mode) => {
    camFacing = mode;
    camPanYaw = 0;
    document.querySelectorAll('[data-cammode]').forEach((b) => b.classList.toggle('active', b.dataset.cammode === mode));
    const zoomBar = $('camZoomBar');
    if (zoomBar) {
      zoomBar.style.opacity = mode === 'normal' ? '0.45' : '';
      zoomBar.style.pointerEvents = mode === 'normal' ? 'none' : '';
    }
    drawCamFrame();
    window.cefPhoneBridge.emit('camera:flip', {
      facing: camFacing,
      zoom: camZoom,
      fov: CAM_ZOOM_FOV[camZoom] || 70,
      dist: CAM_ZOOM_DIST[camZoom] || 1.45
    });
    const modeLabel = mode === 'front' ? 'Mode Kamera Karakter (Selfie)' : mode === 'rear' ? 'Mode Kamera Belakang (Non-Karakter)' : 'Mode Kamera Normal GTA';
    toast(modeLabel);
  };

  document.querySelectorAll('[data-cammode]').forEach((btn) => {
    btn.onclick = () => setCameraMode(btn.dataset.cammode);
  });

  $('camFlip').onclick = () => {
    setCameraMode(camFacing === 'front' ? 'rear' : 'front');
  };
  $('camOpenGallery').onclick = () => {
    if (camOpenedFromLock && state.profile.pin && state.profile.pin.length === 4) {
      closeApp();
      unlock();
      return;
    }
    camOpenedFromLock = false;
    galViewerPhotoId = null;
    openApp('Foto');
  };
  document.querySelectorAll('[data-zoom]').forEach((btn) => {
    btn.onclick = () => {
      camZoom = Number(btn.dataset.zoom);
      document.querySelectorAll('[data-zoom]').forEach((b) => b.classList.toggle('active', b === btn));
      drawCamFrame();
      window.cefPhoneBridge.emit('camera:zoom', {
        zoom: camZoom,
        fov: CAM_ZOOM_FOV[camZoom] || 70,
        dist: CAM_ZOOM_DIST[camZoom] || 1.45,
        facing: camFacing
      });
    };
  });

  $('camShutter').onclick = async () => {
    const fx = $('camFlashFx');
    const fxClass = camFlash ? 'snap-bright' : 'snap';
    fx.classList.add(fxClass);
    setTimeout(() => fx.classList.remove(fxClass), 160);
    playShutterSound();

    const shutter = $('camShutter');
    if (shutter) shutter.disabled = true;
    try {
      const photoData = await capturePhoneScreenFrame(320, 180);

      const photoId = 'ph-' + Date.now();
      const requestId = 'req-' + Date.now();
      const timeStr = nowHHMM();
      const label = camFacing === 'front' ? 'Selfie Karakter' : 'Foto GTA';
      window.cefPhoneBridge.emit('camera:capture', {
        requestId, photoId, facing: camFacing === 'front' ? 'front' : 'rear', zoom: camZoom, flash: camFlash, time: timeStr
      });
      // Store the photo in the phone immediately; database upload happens after
      // the gallery has been updated, so a slow server cannot hold the shutter.
      state.photos.forEach((p) => { p.isNew = false; });
      window.cefPhoneCamera.receivePhoto(photoData, {
        requestId, label, time: timeStr, facing: camFacing === 'front' ? 'front' : 'rear', zoom: camZoom
      });
      const saved = state.photos.find((p) => p.requestId === requestId) || state.photos[0];
      if (saved) {
        saved.id = photoId;
        saved.isNew = true;
        // Defer chunk upload so the shutter animation and phone UI stay responsive.
        setTimeout(() => savePhotoToDatabase(saved, 0), 0);
      }
      saveState();
      const thumbBtn = $('camOpenGallery');
      if (thumbBtn && saved) {
        thumbBtn.style.backgroundImage = `url('${saved.src}')`;
        thumbBtn.classList.remove('pop');
        void thumbBtn.offsetWidth;
        thumbBtn.classList.add('pop');
      }
      toast(isCef ? 'Foto disimpan ke Galeri!' : 'Foto berhasil disimpan ke Galeri', () => {
        galFilter = 'all';
        galViewerPhotoId = saved ? saved.id : photoId;
        openApp('Foto');
      });
    } catch (err) {
      const message = (err && err.message) || 'Gagal mengambil foto dari frame kamera CEF.';
      showSheet(`<b>Kamera gagal mengambil foto</b>
        <div class="muted" style="line-height:1.45;margin:6px 0 10px">${esc(message)}<br><br>Pastikan client CEF Nexora sudah diperbarui, lalu buka ulang HP.</div>
        <button class="pill" id="camCloseCapSheet" type="button" style="width:100%">Tutup</button>`);
      $('camCloseCapSheet').onclick = closeSheet;
    } finally {
      if (shutter) shutter.disabled = false;
    }
  };
}

function getFilteredPhotos() {
  if (galFilter === 'front') return state.photos.filter((p) => (p.facing || 'front') === 'front');
  if (galFilter === 'rear') return state.photos.filter((p) => p.facing === 'rear');
  if (galFilter === 'edited') return state.photos.filter((p) => p.facing === 'edited');
  return state.photos;
}

function renderFoto() {
  const list = getFilteredPhotos();
  $('title').textContent = 'Galeri';
  const dbChip = isCef
    ? `<span class="gal-db-chip ${galSyncing ? 'syncing' : ''}">${galSyncing ? '↻ Sync DB...' : '✓ Tersimpan DB'}</span>`
    : '<span class="gal-db-chip">Mode Preview</span>';

  $('body').innerHTML = `
    <div class="gal-header">
      <div>
        <div style="display:flex;align-items:center;gap:6px">
          <b style="font-size:14px">Foto (${list.length})</b>
          ${dbChip}
        </div>
        <div class="muted" style="font-size:10.5px">Ketuk foto untuk edit, wallpaper, atau posting X</div>
      </div>
      <div style="display:flex;gap:5px">
        <label class="pill" style="cursor:pointer" title="Import Screenshot GTA">+ Import<input type="file" accept="image/*" id="galImportFile" style="display:none"></label>
        <button class="pill" id="btnQuickCam" type="button">📷</button>
      </div>
    </div>
    <div class="gal-filter-bar">
      <button type="button" class="${galFilter === 'all' ? 'active' : ''}" data-gfilter="all">Semua (${state.photos.length})</button>
      <button type="button" class="${galFilter === 'front' ? 'active' : ''}" data-gfilter="front">Selfie</button>
      <button type="button" class="${galFilter === 'rear' ? 'active' : ''}" data-gfilter="rear">Kamera</button>
      <button type="button" class="${galFilter === 'edited' ? 'active' : ''}" data-gfilter="edited">Edit</button>
    </div>
    ${list.length
      ? `<div class="photogrid">
          ${list.map((p) => {
            const wpTag = isPhotoActiveWallpaper(p.src);
            return `<div class="photo-tile" data-pid="${esc(p.id)}" style="background-image:url('${p.src}')">
              ${p.isNew ? '<span class="photo-badge">BARU</span>' : ''}
              ${p.dbId ? '<span class="photo-badge" style="top:auto;bottom:5px;left:5px;background:#0f172acc;color:#6ee7b7">DB</span>' : ''}
              ${wpTag ? `<span class="photo-badge wp">${wpTag}</span>` : ''}
            </div>`;
          }).join('')}
        </div>`
      : `<div class="card" style="text-align:center;padding:24px 12px">
          <div class="muted" style="margin-bottom:10px">Belum ada foto di kategori ini.</div>
          <div style="display:flex;gap:8px;justify-content:center">
            <button class="primary" id="btnEmptyCam" type="button">Buka Kamera</button>
            <button class="pill" id="btnEmptyImport" type="button">+ Import</button>
          </div>
        </div>`
    }
  `;

  $('btnQuickCam').onclick = () => openApp('Kamera');
  if ($('btnEmptyCam')) $('btnEmptyCam').onclick = () => openApp('Kamera');
  if ($('btnEmptyImport')) $('btnEmptyImport').onclick = () => $('galImportFile')?.click();
  $('galImportFile').onchange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !/^image\//.test(file.type)) return;
    const reader = new FileReader();
    reader.onload = () => {
      compressImportedPhoto(reader.result, (compressed) => {
        const reqId = 'req-' + Date.now();
        const photo = {
          id: 'ph-' + Date.now(),
          requestId: reqId,
          src: compressed,
          label: 'Foto Import',
          time: nowHHMM(),
          facing: 'rear',
          zoom: 1,
          isNew: true
        };
        state.photos.unshift(photo);
        savePhotoToDatabase(photo, 0);
        saveState();
        renderFoto();
        toast(isCef ? 'Foto diunggah ke Database!' : 'Foto ditambahkan ke Galeri');
      });
    };
    reader.readAsDataURL(file);
  };
  document.querySelectorAll('[data-gfilter]').forEach((btn) => {
    btn.onclick = () => { galFilter = btn.dataset.gfilter; renderFoto(); };
  });
  document.querySelectorAll('[data-pid]').forEach((el) => {
    el.onclick = () => openPhotoViewer(el.dataset.pid);
  });

  if (galViewerPhotoId) {
    const id = galViewerPhotoId;
    galViewerPhotoId = null;
    openPhotoViewer(id);
  }
}

function openPhotoViewer(photoId) {
  const list = state.photos;
  let idx = list.findIndex((p) => p.id === photoId);
  if (idx < 0) idx = 0;
  const photo = list[idx];
  if (!photo) return;
  photo.isNew = false;
  saveState();

  const wpTag = isPhotoActiveWallpaper(photo.src);
  const lensInfo = `${photo.facing === 'rear' ? 'Belakang' : photo.facing === 'edited' ? 'Edit' : 'Selfie'} · ${photo.zoom || 1}x`;

  $('sheetRoot').innerHTML = `
    <div class="photo-viewer" id="photoViewerOverlay">
      <div class="pv-top">
        <button class="pill" id="pvClose" type="button">‹ Galeri</button>
        <div style="text-align:center;line-height:1.2;cursor:pointer" id="pvRenameTap" title="Ketuk untuk ubah nama">
          <b style="font-size:12px;display:block">${esc(photo.label)} ✎</b>
          <small style="font-size:10px;color:#cbd5e1">${esc(photo.time)} · ${esc(lensInfo)}${photo.dbId ? ' · DB' : ''}</small>
        </div>
        <span style="font-size:10px;color:#94a3b8;min-width:44px;text-align:right">${idx + 1}/${list.length}</span>
      </div>
      <div class="pv-stage">
        <img src="${photo.src}" alt="${esc(photo.label)}">
        ${list.length > 1 ? `<button class="pv-nav prev" id="pvPrev" type="button">‹</button>
        <button class="pv-nav next" id="pvNext" type="button">›</button>` : ''}
      </div>
      <div class="pv-actions">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
          <button class="primary" id="pvEditPhoto" type="button">✎ Edit Foto</button>
          <button class="btn-dark" id="pvOpenWpTargets" type="button">
            ${wpTag ? `✓ WP (${wpTag})` : 'Wallpaper'}
          </button>
        </div>
        <div class="pv-target-row" id="pvTargetRow" style="display:none">
          <button type="button" data-wptarget="both">Keduanya</button>
          <button type="button" class="alt" data-wptarget="lock">Layar Kunci</button>
          <button type="button" class="alt" data-wptarget="home">Layar Utama</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
          <button class="btn-dark" id="pvPostX" type="button">Up ke 𝕏</button>
          <button class="btn-dark" id="pvPostWa" type="button">Status WA</button>
          <button class="btn-danger" id="pvDel" type="button">Hapus</button>
        </div>
      </div>
    </div>
  `;

  $('pvClose').onclick = () => { closeSheet(); renderFoto(); };
  if ($('pvPrev')) $('pvPrev').onclick = () => openPhotoViewer(list[(idx - 1 + list.length) % list.length].id);
  if ($('pvNext')) $('pvNext').onclick = () => openPhotoViewer(list[(idx + 1) % list.length].id);
  $('pvEditPhoto').onclick = () => openPhotoEditor(photo.id);
  $('pvRenameTap').onclick = () => {
    const cur = photo.label || '';
    showSheet(`<b>Ubah Nama Foto</b>
      <input class="field" id="pvRenameInp" maxlength="60" value="${esc(cur)}" placeholder="Nama foto...">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
        <button class="primary" id="pvRenameSave" type="button">Simpan</button>
        <button class="pill" id="pvRenameCancel" type="button">Batal</button>
      </div>`);
    $('pvRenameCancel').onclick = () => openPhotoViewer(photo.id);
    $('pvRenameSave').onclick = () => {
      const next = ($('pvRenameInp').value || '').trim().slice(0, 60);
      if (!next) return toast('Nama tidak boleh kosong');
      photo.label = next;
      if (isCef && photo.dbId) {
        window.cefPhoneBridge.emit('phone:galRename', { id: Number(photo.dbId), label: next });
      }
      saveState();
      toast('Nama foto diperbarui');
      openPhotoViewer(photo.id);
    };
  };
  $('pvOpenWpTargets').onclick = () => {
    const row = $('pvTargetRow');
    row.style.display = row.style.display === 'none' ? 'grid' : 'none';
  };
  document.querySelectorAll('[data-wptarget]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.wptarget;
      applyWallpaperFromPhoto(photo, target);
      const targetLabel = target === 'lock' ? 'Layar Kunci' : target === 'home' ? 'Layar Utama' : 'Layar Kunci & Utama';
      openPhotoViewer(photo.id);
      toast(`Wallpaper ${targetLabel} aktif · Ketuk untuk lihat`, () => {
        closeSheet();
        if (target === 'lock') lockPhone();
        else closeApp();
      });
    };
  });
  $('pvPostX').onclick = () => {
    xDraftPhoto = photo.src;
    xSubView = 'compose';
    closeSheet();
    openApp('X');
  };
  $('pvPostWa').onclick = () => {
    compressForServer(photo.src, 14800, (compressed) => {
      if (isCef) {
        uploadChunkedImage('phone:waStatusImgChunk', 'phone:waPostStatus', compressed, {
          text: photo.label || '',
          color: '#0f766e'
        });
      } else {
        state.waStatuses.unshift({
          id: Date.now(), num: state.profile.phone, name: state.profile.name,
          text: photo.label || '', color: '#0f766e', img: compressed, time: nowHHMM()
        });
      }
      closeSheet();
      toast('Foto dibagikan ke Status WA!');
    });
  };
  $('pvDel').onclick = () => {
    if (state.photos.length <= 1 && !isCef) return toast('Minimal 1 foto tersimpan');
    const deletedSrc = photo.src;
    const dbId = Number(photo.dbId) || 0;
    state.photos = state.photos.filter((x) => x.id !== photo.id);
    if (dbId > 0 && isCef) {
      window.cefPhoneBridge.emit('phone:galDelete', { id: dbId });
    }
    if (state.settings.wallpaperValue === deletedSrc) { state.settings.wallpaperType = 'css'; state.settings.wallpaperValue = ''; }
    if (state.settings.lockWallpaperValue === deletedSrc) { state.settings.lockWallpaperType = 'css'; state.settings.lockWallpaperValue = ''; }
    saveState();
    applySettingsToShell();
    closeSheet();
    renderFoto();
    toast(dbId > 0 ? 'Foto dihapus dari Database' : 'Foto dihapus');
  };
}

/* ============================================================================
 * FULL PHOTO EDITOR (Filters, Adjust, Rotate/Flip, Text Overlay, Freehand Draw)
 * ============================================================================ */
const PE_FILTERS = [
  { id: 'normal', label: 'Normal', css: '' },
  { id: 'vivid',  label: 'Vivid',  css: 'contrast(1.18) saturate(1.42)' },
  { id: 'mono',   label: 'Mono',   css: 'grayscale(1) contrast(1.15)' },
  { id: 'sepia',  label: 'Sepia',  css: 'sepia(0.85) contrast(1.06)' },
  { id: 'cinema', label: 'Cinema', css: 'contrast(1.22) saturate(0.85) brightness(0.92)' },
  { id: 'cool',   label: 'Cool',   css: 'hue-rotate(18deg) saturate(1.12) brightness(1.03)' },
  { id: 'warm',   label: 'Warm',   css: 'sepia(0.28) saturate(1.28) brightness(1.04)' },
  { id: 'fade',   label: 'Fade',   css: 'contrast(0.82) brightness(1.10) saturate(0.8)' },
  { id: 'night',  label: 'Night',  css: 'brightness(0.82) contrast(1.25) saturate(1.15)' }
];

function openPhotoEditor(photoId) {
  const photo = state.photos.find((p) => p.id === photoId);
  if (!photo) return;

  const ed = {
    tab: 'filter',
    filter: 'normal',
    brightness: 100,
    contrast: 100,
    saturate: 100,
    vignette: 0,
    rotate: 0,
    flipH: false,
    flipV: false,
    text: '',
    textColor: '#ffffff',
    textPos: 'bottom',
    textSize: 22,
    drawColor: '#facc15',
    drawSize: 5,
    strokes: []
  };

  const baseImg = new Image();
  let imgLoaded = false;

  $('sheetRoot').innerHTML = `
    <div class="pe-overlay" id="peOverlay">
      <div class="pe-top">
        <button class="pill" id="peCancel" type="button">Batal</button>
        <b style="font-size:12.5px">Edit Foto</b>
        <button class="pill" id="peReset" type="button">↺ Reset</button>
      </div>
      <div class="pe-stage" id="peStage">
        <canvas id="peCanvas" class="pe-canvas"></canvas>
      </div>
      <div class="pe-tabs">
        <button type="button" data-petab="filter" class="active">Filter</button>
        <button type="button" data-petab="adjust">Atur</button>
        <button type="button" data-petab="text">Teks</button>
        <button type="button" data-petab="draw">Gambar</button>
      </div>
      <div class="pe-panel" id="pePanel"></div>
      <div class="pe-save-row">
        <button class="btn-dark" id="peSaveCopy" type="button">Simpan Salinan</button>
        <button class="primary" id="peSaveReplace" type="button">Timpa Asli</button>
      </div>
    </div>
  `;

  const canvas = $('peCanvas');
  const ctx = canvas.getContext('2d');

  function renderEditorCanvas() {
    if (!imgLoaded) return;
    const natW = baseImg.naturalWidth || baseImg.width || 480;
    const natH = baseImg.naturalHeight || baseImg.height || 360;
    const maxDim = 600;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const sw = Math.max(1, Math.round(natW * scale));
    const sh = Math.max(1, Math.round(natH * scale));
    const swapped = (ed.rotate % 180) !== 0;
    canvas.width = swapped ? sh : sw;
    canvas.height = swapped ? sw : sh;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const preset = PE_FILTERS.find((f) => f.id === ed.filter);
    const filterStr = `${preset ? preset.css + ' ' : ''}brightness(${ed.brightness}%) contrast(${ed.contrast}%) saturate(${ed.saturate}%)`.trim();
    ctx.filter = filterStr || 'none';

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((ed.rotate * Math.PI) / 180);
    ctx.scale(ed.flipH ? -1 : 1, ed.flipV ? -1 : 1);
    ctx.drawImage(baseImg, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();

    ctx.filter = 'none';

    if (ed.vignette > 0) {
      const rOuter = Math.max(canvas.width, canvas.height) * 0.72;
      const g = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, rOuter * 0.25,
        canvas.width / 2, canvas.height / 2, rOuter
      );
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${(ed.vignette / 100 * 0.85).toFixed(2)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Freehand strokes (stored in normalized 0..1 coords)
    ed.strokes.forEach((st) => {
      if (!st.pts.length) return;
      ctx.save();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      st.pts.forEach((pt, i) => {
        const x = pt.x * canvas.width;
        const y = pt.y * canvas.height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    });

    // Text watermark overlay
    if (ed.text.trim()) {
      const txt = ed.text.trim();
      const yPos = ed.textPos === 'top' ? canvas.height * 0.14 : ed.textPos === 'mid' ? canvas.height * 0.5 : canvas.height * 0.88;
      ctx.save();
      ctx.font = `800 ${ed.textSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, ed.textSize * 0.16);
      ctx.strokeStyle = 'rgba(0,0,0,0.72)';
      ctx.strokeText(txt, canvas.width / 2, yPos, canvas.width - 28);
      ctx.fillStyle = ed.textColor;
      ctx.fillText(txt, canvas.width / 2, yPos, canvas.width - 28);
      ctx.restore();
    }
  }

  function renderPanel() {
    const p = $('pePanel');
    if (ed.tab === 'filter') {
      p.innerHTML = `<div class="pe-filters">
        ${PE_FILTERS.map((f) => `<button type="button" class="pe-filter-btn ${ed.filter === f.id ? 'active' : ''}" data-pef="${f.id}">${f.label}</button>`).join('')}
      </div>
      <div class="pe-tool-row" style="margin-top:6px">
        <button type="button" id="peRot">↻ Putar 90°</button>
        <button type="button" id="peFlipH">⇄ Flip H</button>
        <button type="button" id="peFlipV">⇅ Flip V</button>
      </div>`;
      p.querySelectorAll('[data-pef]').forEach((b) => {
        b.onclick = () => { ed.filter = b.dataset.pef; renderPanel(); renderEditorCanvas(); };
      });
      $('peRot').onclick = () => { ed.rotate = (ed.rotate + 90) % 360; renderEditorCanvas(); };
      $('peFlipH').onclick = () => { ed.flipH = !ed.flipH; renderEditorCanvas(); };
      $('peFlipV').onclick = () => { ed.flipV = !ed.flipV; renderEditorCanvas(); };
    } else if (ed.tab === 'adjust') {
      p.innerHTML = `
        <div class="pe-slider-row"><span>Cerah</span><input type="range" id="peBr" min="50" max="160" value="${ed.brightness}"><span>${ed.brightness}%</span></div>
        <div class="pe-slider-row"><span>Kontras</span><input type="range" id="peCt" min="50" max="160" value="${ed.contrast}"><span>${ed.contrast}%</span></div>
        <div class="pe-slider-row"><span>Saturasi</span><input type="range" id="peSa" min="0" max="200" value="${ed.saturate}"><span>${ed.saturate}%</span></div>
        <div class="pe-slider-row"><span>Vignette</span><input type="range" id="peVi" min="0" max="100" value="${ed.vignette}"><span>${ed.vignette}%</span></div>`;
      const bind = (id, key) => {
        const inp = $(id);
        inp.oninput = () => {
          ed[key] = Number(inp.value);
          inp.nextElementSibling.textContent = ed[key] + '%';
          renderEditorCanvas();
        };
      };
      bind('peBr', 'brightness');
      bind('peCt', 'contrast');
      bind('peSa', 'saturate');
      bind('peVi', 'vignette');
    } else if (ed.tab === 'text') {
      const colors = ['#ffffff', '#facc15', '#38bdf8', '#f43f5e', '#4ade80', '#000000'];
      p.innerHTML = `
        <input class="field" id="peTxtInp" maxlength="40" value="${esc(ed.text)}" placeholder="Tulis teks / watermark..." style="margin-bottom:6px;padding:7px 9px;font-size:12px">
        <div class="pe-tool-row" style="margin-bottom:6px">
          ${colors.map((c) => `<button type="button" class="pe-swatch ${ed.textColor === c ? 'active' : ''}" data-petc="${c}" style="flex:none;width:22px;height:22px;min-width:0;padding:0;background:${c}"></button>`).join('')}
          <button type="button" class="${ed.textPos === 'top' ? 'active' : ''}" data-petp="top">Atas</button>
          <button type="button" class="${ed.textPos === 'mid' ? 'active' : ''}" data-petp="mid">Tengah</button>
          <button type="button" class="${ed.textPos === 'bottom' ? 'active' : ''}" data-petp="bottom">Bawah</button>
        </div>
        <div class="pe-slider-row"><span>Ukuran</span><input type="range" id="peTxtSz" min="14" max="48" value="${ed.textSize}"><span>${ed.textSize}</span></div>`;
      $('peTxtInp').oninput = (e) => { ed.text = e.target.value; renderEditorCanvas(); };
      $('peTxtSz').oninput = (e) => { ed.textSize = Number(e.target.value); e.target.nextElementSibling.textContent = ed.textSize; renderEditorCanvas(); };
      p.querySelectorAll('[data-petc]').forEach((b) => { b.onclick = () => { ed.textColor = b.dataset.petc; renderPanel(); renderEditorCanvas(); }; });
      p.querySelectorAll('[data-petp]').forEach((b) => { b.onclick = () => { ed.textPos = b.dataset.petp; renderPanel(); renderEditorCanvas(); }; });
    } else if (ed.tab === 'draw') {
      const colors = ['#facc15', '#f43f5e', '#38bdf8', '#4ade80', '#ffffff', '#000000'];
      p.innerHTML = `
        <div class="muted" style="font-size:10px;margin-bottom:5px">Seret jari/mouse di atas foto untuk menggambar</div>
        <div class="pe-tool-row" style="margin-bottom:6px">
          ${colors.map((c) => `<button type="button" class="pe-swatch ${ed.drawColor === c ? 'active' : ''}" data-pedc="${c}" style="flex:none;width:22px;height:22px;min-width:0;padding:0;background:${c}"></button>`).join('')}
          <button type="button" id="peUndo">↩ Undo</button>
          <button type="button" id="peClearDraw">Hapus</button>
        </div>
        <div class="pe-slider-row"><span>Tebal</span><input type="range" id="peDrSz" min="2" max="16" value="${ed.drawSize}"><span>${ed.drawSize}</span></div>`;
      p.querySelectorAll('[data-pedc]').forEach((b) => { b.onclick = () => { ed.drawColor = b.dataset.pedc; renderPanel(); }; });
      $('peDrSz').oninput = (e) => { ed.drawSize = Number(e.target.value); e.target.nextElementSibling.textContent = ed.drawSize; };
      $('peUndo').onclick = () => { ed.strokes.pop(); renderEditorCanvas(); };
      $('peClearDraw').onclick = () => { ed.strokes = []; renderEditorCanvas(); };
    }
  }

  // Freehand draw events on canvas
  let activeStroke = null;
  const toNorm = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)))
    };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (ed.tab !== 'draw' || !imgLoaded) return;
    activeStroke = { color: ed.drawColor, size: ed.drawSize, pts: [toNorm(e)] };
    ed.strokes.push(activeStroke);
    canvas.setPointerCapture?.(e.pointerId);
    renderEditorCanvas();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!activeStroke) return;
    activeStroke.pts.push(toNorm(e));
    renderEditorCanvas();
  });
  const endStroke = () => { activeStroke = null; };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  document.querySelectorAll('[data-petab]').forEach((b) => {
    b.onclick = () => {
      ed.tab = b.dataset.petab;
      document.querySelectorAll('[data-petab]').forEach((x) => x.classList.toggle('active', x === b));
      renderPanel();
    };
  });

  $('peCancel').onclick = () => openPhotoViewer(photo.id);
  $('peReset').onclick = () => {
    ed.filter = 'normal'; ed.brightness = 100; ed.contrast = 100; ed.saturate = 100; ed.vignette = 0;
    ed.rotate = 0; ed.flipH = false; ed.flipV = false; ed.text = ''; ed.strokes = [];
    renderPanel(); renderEditorCanvas();
  };

  const commitEdit = (replaceOriginal) => {
    if (!imgLoaded) return toast('Foto belum siap');
    const rawData = canvas.toDataURL('image/jpeg', 0.84);
    compressImportedPhoto(rawData, (compressed) => {
      if (replaceOriginal) {
        photo.src = compressed;
        photo.facing = 'edited';
        photo.time = nowHHMM();
        savePhotoToDatabase(photo, Number(photo.dbId) || 0);
        saveState();
        toast(isCef ? 'Foto diperbarui di Database!' : 'Foto berhasil diperbarui!');
        openPhotoViewer(photo.id);
      } else {
        const newId = 'ph-' + Date.now();
        const reqId = 'req-' + Date.now();
        const newPhoto = {
          id: newId,
          requestId: reqId,
          src: compressed,
          label: `${(photo.label || 'Foto').slice(0, 48)} (Edit)`,
          time: nowHHMM(),
          facing: 'edited',
          zoom: photo.zoom || 1,
          isNew: true
        };
        state.photos.unshift(newPhoto);
        savePhotoToDatabase(newPhoto, 0);
        saveState();
        toast(isCef ? 'Salinan edit disimpan ke Database!' : 'Salinan edit disimpan!');
        openPhotoViewer(newId);
      }
    });
  };

  $('peSaveCopy').onclick = () => commitEdit(false);
  $('peSaveReplace').onclick = () => commitEdit(true);

  baseImg.onload = () => { imgLoaded = true; renderEditorCanvas(); };
  baseImg.src = photo.src;
  renderPanel();
}

