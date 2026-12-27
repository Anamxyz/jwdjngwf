/* ============================================================================
 * 01-shell-os.js -- OS Shell, Lock Screen, Dynamic Island, Control Center, Spotlight
 * ============================================================================ */
'use strict';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function money(n) {
  return '$' + Math.max(0, Math.round(Number(n) || 0)).toLocaleString('en-US');
}

function nowHHMM() {
  const d = new Date();
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDial(raw) {
  const digits = String(raw || '').replace(/[^0-9*#-]/g, '');
  if (/^[0-9]+$/.test(digits) && digits.length > 4) {
    return digits.slice(0, 4) + '-' + digits.slice(4, 8) + (digits.length > 8 ? '-' + digits.slice(8, 12) : '');
  }
  return digits;
}

function getAllContacts() {
  const map = new Map();
  for (const c of state.contacts || []) {
    if (!c.isSelf) map.set(c.number, c);
  }
  for (const c of state.customContacts || []) {
    if (!map.has(c.number)) map.set(c.number, c);
  }
  return Array.from(map.values());
}

function toast(msg, onTap = null) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('actionable', typeof onTap === 'function');
  el.onclick = typeof onTap === 'function'
    ? () => {
        el.classList.remove('show', 'actionable');
        el.onclick = null;
        onTap();
      }
    : null;
  el.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    el.classList.remove('show', 'actionable');
    el.onclick = null;
  }, onTap ? 3400 : 2400);
}

function setIsland(html, live = false, expand = false) {
  const island = $('island');
  if (!island) return;
  $('islandContent').innerHTML = html || '';
  island.classList.toggle('live', Boolean(live));
  island.classList.toggle('expanded', Boolean(expand && html));
}

function updateAppBadges() {
  const waB = $('badge-WhatsApp');
  if (waB) {
    waB.textContent = waUnread;
    waB.classList.toggle('show', waUnread > 0);
  }
  const xB = $('badge-X');
  if (xB) {
    xB.textContent = xUnread;
    xB.classList.toggle('show', xUnread > 0);
  }
}

function showSheet(html, light = false) {
  $('sheetRoot').innerHTML = `<div class="sheet-backdrop" id="sheetBackdrop">
    <div class="sheet-card ${light ? 'light' : ''}">${html}</div>
  </div>`;
  $('sheetBackdrop').onclick = (e) => {
    if (e.target.id === 'sheetBackdrop') $('sheetRoot').innerHTML = '';
  };
}

function closeSheet() {
  $('sheetRoot').innerHTML = '';
}

function renderStatusBarIcons() {
  if (state.settings.airplane) {
    return `<svg width="14" height="12" viewBox="0 0 24 24" fill="currentColor" aria-label="Pesawat"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
      <svg width="21" height="11" viewBox="0 0 25 12" fill="none"><rect x="1" y="1" width="20" height="10" rx="3" stroke="currentColor" stroke-opacity=".55" stroke-width="1.3"/><rect x="2.8" y="2.8" width="15.4" height="6.4" rx="1.6" fill="currentColor"/><rect x="22.3" y="4" width="1.8" height="4" rx=".9" fill="currentColor" fill-opacity=".55"/></svg>`;
  }
  return `<svg width="15" height="11" viewBox="0 0 17 11" fill="currentColor" aria-label="Sinyal">
      <rect x="0.5" y="7" width="2.8" height="3.8" rx="1"/>
      <rect x="4.6" y="5" width="2.8" height="5.8" rx="1"/>
      <rect x="8.7" y="2.8" width="2.8" height="8" rx="1"/>
      <rect x="12.8" y="0.6" width="2.8" height="10.2" rx="1"/>
    </svg>
    <svg width="14" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-label="Wi-Fi">
      <path d="M1.5 4.3a10 10 0 0 1 13 0"/>
      <path d="M4.2 7a6.3 6.3 0 0 1 7.6 0"/>
      <circle cx="8" cy="10" r="1.15" fill="currentColor" stroke="none"/>
    </svg>
    <svg width="21" height="11" viewBox="0 0 25 12" fill="none" aria-label="Baterai">
      <rect x="1" y="1" width="20" height="10" rx="3" stroke="currentColor" stroke-opacity=".55" stroke-width="1.3"/>
      <rect x="2.8" y="2.8" width="15.4" height="6.4" rx="1.6" fill="currentColor"/>
      <rect x="22.3" y="4" width="1.8" height="4" rx=".9" fill="currentColor" fill-opacity=".55"/>
    </svg>`;
}

function applySettingsToShell() {
  const phone = $('phone');
  phone.style.filter = `brightness(${state.settings.brightness / 100})`;
  phone.classList.toggle('light-theme', state.settings.lightMode);
  $('ccBrightness').value = state.settings.brightness;
  $('ccVolume').value = state.settings.volume;

  const isLocked = !$('lock').classList.contains('hide');
  const wpType = isLocked ? (state.settings.lockWallpaperType || state.settings.wallpaperType) : state.settings.wallpaperType;
  const wpVal = isLocked ? (state.settings.lockWallpaperValue || state.settings.wallpaperValue) : state.settings.wallpaperValue;

  const wall = $('wall');
  if (wpType === 'photo' && wpVal) {
    wall.style.backgroundImage = `url("${wpVal.replace(/"/g, '\\"')}")`;
    wall.style.backgroundSize = 'cover';
    wall.style.backgroundPosition = 'center';
    wall.classList.add('custom-photo');
  } else if (wpType === 'css' && wpVal) {
    wall.style.backgroundImage = wpVal;
    wall.classList.remove('custom-photo');
  } else {
    wall.style.backgroundImage = '';
    wall.classList.remove('custom-photo');
  }

  $('statusIcons').innerHTML = renderStatusBarIcons();
}

function pushSettingsToPawn() {
  window.cefPhoneBridge.emit('phone:saveSettings', {
    lightMode: state.settings.lightMode ? 1 : 0,
    airplane: state.settings.airplane ? 1 : 0,
    notifEnabled: state.settings.notifEnabled ? 1 : 0,
    brightness: state.settings.brightness,
    volume: state.settings.volume,
    pin: state.profile.pin || ''
  });
}

function applyWallpaperFromPhoto(photo, target = 'both') {
  if (!photo || !photo.src) return;
  if (target === 'both' || target === 'home') {
    state.settings.wallpaperType = 'photo';
    state.settings.wallpaperValue = photo.src;
  }
  if (target === 'both' || target === 'lock') {
    state.settings.lockWallpaperType = 'photo';
    state.settings.lockWallpaperValue = photo.src;
  }
  saveState();
  applySettingsToShell();
  window.cefPhoneBridge.emit('phone:setWallpaper', { target, type: 'photo', value: photo.id || '' });
}

function isPhotoActiveWallpaper(src) {
  const homeMatch = state.settings.wallpaperType === 'photo' && state.settings.wallpaperValue === src;
  const lockMatch = state.settings.lockWallpaperType === 'photo' && state.settings.lockWallpaperValue === src;
  if (homeMatch && lockMatch) return 'WP';
  if (lockMatch) return 'KUNCI';
  if (homeMatch) return 'UTAMA';
  return '';
}

let __lastClockKey = '';
let __lastDayKey = '';
function tickClock(force = false) {
  if (!force && isCefEnv && $('phone')?.classList.contains('hidden-phone')) return;
  const d = new Date();
  const hhmm = nowHHMM();
  if (force || hhmm !== __lastClockKey) {
    __lastClockKey = hhmm;
    $('clock').textContent = hhmm;
    $('statusTime').textContent = hhmm;
  }
  const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  if (force || dayKey !== __lastDayKey) {
    __lastDayKey = dayKey;
    $('date').textContent = d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric' });
    $('calDayName').textContent = d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
    $('calDayNum').textContent = String(d.getDate());
  }
}

function renderHomeIcons() {
  $('homeApps').innerHTML = HOME_APPS.map(
    (a) => `<button class="app" data-open="${a.id}" type="button">
      <span class="ico ${a.cls}">${ICONS[a.id]}<span class="app-badge" id="badge-${a.id}">0</span></span>
      <small>${a.label}</small>
    </button>`
  ).join('');

  $('homeDock').innerHTML = DOCK_APPS.map(
    (a) => `<button class="app" data-open="${a.id}" type="button" aria-label="${a.label}">
      <span class="ico ${a.cls}">${ICONS[a.id]}<span class="app-badge" id="badge-${a.id}">0</span></span>
    </button>`
  ).join('');
  updateAppBadges();
}

function renderWeatherWidget() {
  const w = WEATHER_STATES[state.weatherIndex % WEATHER_STATES.length];
  $('weatherCity').textContent = w.city;
  $('weatherTemp').textContent = w.temp;
  $('weatherDesc').innerHTML = `${w.icon}<br>${w.desc}<br>${w.hl}`;
}

function unlock() {
  if (state.profile.pin && state.profile.pin.length === 4 && !$('lock').classList.contains('hide')) {
    showSheet(`
      <b>Masukkan PIN 4 Digit</b>
      <input class="field" id="unlockPinInp" type="password" maxlength="4" placeholder="****" style="text-align:center;font-size:20px;letter-spacing:8px">
      <button class="primary" id="unlockPinBtn" type="button">Buka</button>
    `);
    const submitPin = () => {
      if ($('unlockPinInp').value === state.profile.pin) {
        closeSheet();
        finishUnlock();
      } else {
        toast('PIN salah!');
      }
    };
    $('unlockPinBtn').onclick = submitPin;
    $('unlockPinInp').onkeydown = (e) => { if (e.key === 'Enter') submitPin(); };
    setTimeout(() => $('unlockPinInp')?.focus(), 50);
    return;
  }
  finishUnlock();
}

function finishUnlock() {
  $('phone').classList.remove('hidden-phone');
  $('lock').classList.add('hide');
  $('home').classList.add('active');
  applySettingsToShell();
  window.cefPhoneBridge.emit('phone:unlock', {});
}

function lockPhone() {
  closeApp();
  setShadeOpen(false);
  $('home').classList.remove('active');
  $('lock').classList.remove('hide');
  applySettingsToShell();
}

function hidePhoneToGame() {
  setShadeOpen(false);
  closeApp();
  if (isCef) {
    window.cefPhoneBridge.emit('phone:exit');
  } else {
    $('phone').classList.add('hidden-phone');
    toast('HP disimpan · Buka lagi lewat Menu Radial (/hp di GTA)');
  }
}

function toggleTrack(track) {
  if (activeTrack && activeTrack.id === track.id && musicPlaying) {
    musicPlaying = false;
    clearInterval(musicTimer);
    setIsland('', false, false);
    toast(`Dijeda: ${track.title}`);
    if (currentApp === 'Musik') renderMusik();
    return;
  }
  activeTrack = track;
  musicPlaying = true;
  clearInterval(musicTimer);
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC && !audioCtx) audioCtx = new AC();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  } catch (_e) {}

  let step = 0;
  const playNote = () => {
    if (!musicPlaying || !audioCtx || state.settings.volume <= 0) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = track.freqs[step % track.freqs.length];
    const vol = (state.settings.volume / 100) * 0.05;
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.66);
    step++;
  };
  playNote();
  musicTimer = setInterval(playNote, 700);
  setIsland(
    `<span>♫ <b>${esc(track.title)}</b><br><small style="color:#94a3b8">${esc(track.artist)}</small></span>
     <button class="island-pill-btn" id="islandToggleMusic" type="button">❚❚</button>`,
    true,
    false
  );
  toast(`Memutar: ${track.title}`);
  if (currentApp === 'Musik') renderMusik();
}

function setShadeProgress(ratio, dragging = false) {
  const clamped = Math.max(0, Math.min(1, ratio));
  shadeProgress = clamped;
  const ctrl = $('control');
  const phone = $('phone');
  phone.style.setProperty('--shade-progress', clamped.toFixed(3));
  phone.classList.toggle('shade-dragging', dragging);
  ctrl.classList.toggle('dragging', dragging);
  if (dragging) {
    ctrl.style.opacity = String(Math.min(1, 0.15 + clamped * 0.95));
    ctrl.style.transform = `translateY(${((clamped - 1) * 100).toFixed(2)}%)`;
    ctrl.style.pointerEvents = clamped > 0.04 ? 'auto' : 'none';
  } else {
    ctrl.style.opacity = '';
    ctrl.style.transform = '';
    ctrl.style.pointerEvents = '';
  }
}

function setShadeOpen(open) {
  const ctrl = $('control');
  const phone = $('phone');
  if (open) renderControlCenter();
  setShadeProgress(open ? 1 : 0, false);
  ctrl.classList.toggle('open', Boolean(open));
  phone.classList.toggle('shade-open', Boolean(open));
}

function renderControlCenter() {
  const latest = state.photos[0];
  $('shadeNotifSlot').innerHTML = latest
    ? `<div class="shade-notif">
        <div class="shade-notif-thumb" style="background-image:url('${latest.src}')"></div>
        <div class="shade-notif-body">
          <b>Foto tersimpan di Galeri</b>
          <small>${esc(latest.label)} · ${esc(latest.time)}</small>
        </div>
        <button class="pill" id="shadeOpenPhoto" type="button" style="font-size:10px;padding:5px 9px">Lihat</button>
      </div>`
    : '';
  if ($('shadeOpenPhoto') && latest) {
    $('shadeOpenPhoto').onclick = () => {
      setShadeOpen(false);
      galFilter = 'all';
      galViewerPhotoId = latest.id;
      openApp('Foto');
    };
  }

  const flashOn = $('phone').classList.contains('flashlight-on');
  const tiles = [
    { id: 'wifi', label: 'Wi-Fi', sub: state.settings.airplane ? 'Mati' : 'Terhubung', on: !state.settings.airplane },
    { id: 'airdrop', label: 'AirDrop', sub: state.airdrop.enabled ? state.airdrop.mode : 'Mati', on: state.airdrop.enabled },
    { id: 'airplane', label: 'Mode Pesawat', sub: state.settings.airplane ? 'Aktif' : 'Mati', on: state.settings.airplane },
    { id: 'theme', label: state.settings.lightMode ? 'Mode Terang' : 'Mode Gelap', sub: 'Tampilan', on: state.settings.lightMode },
    { id: 'flashlight', label: 'Senter', sub: flashOn ? 'Menyala' : 'Mati', on: flashOn },
    { id: 'camera', label: 'Kamera', sub: 'Buka Selfie', on: currentApp === 'Kamera' }
  ];
  $('controlTiles').innerHTML = tiles.map((t) => `
    <button class="tile ${t.on ? 'on' : ''}" data-cctile="${t.id}" type="button">
      <b>${t.label}</b><small>${t.sub}</small>
    </button>`).join('');

  document.querySelectorAll('[data-cctile]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.cctile;
      if (id === 'airplane' || id === 'wifi') state.settings.airplane = !state.settings.airplane;
      if (id === 'airdrop') {
        state.airdrop.enabled = !state.airdrop.enabled;
        window.cefPhoneBridge.emit('airdrop:setMode', { enabled: state.airdrop.enabled ? 1 : 0, mode: state.airdrop.mode });
      }
      if (id === 'theme') state.settings.lightMode = !state.settings.lightMode;
      if (id === 'flashlight') {
        $('phone').classList.toggle('flashlight-on');
        toast($('phone').classList.contains('flashlight-on') ? 'Senter menyala' : 'Senter mati');
      }
      if (id === 'camera') {
        setShadeOpen(false);
        openApp('Kamera');
        return;
      }
      saveState();
      applySettingsToShell();
      pushSettingsToPawn();
      renderControlCenter();
    };
  });
}

function renderSpotlight(query = '') {
  const q = query.toLowerCase().trim();
  const allApps = [...HOME_APPS, ...DOCK_APPS].filter((a) => !q || a.label.toLowerCase().includes(q));
  const contacts = getAllContacts().filter((c) => q && (c.name.toLowerCase().includes(q) || c.number.includes(q)));
  const spots = GPS_LOCATIONS.filter((g) => q && (g.name.toLowerCase().includes(q) || g.cat.toLowerCase().includes(q)));
  $('spotlightResults').innerHTML = `
    <div class="muted" style="margin-bottom:6px">Aplikasi</div>
    ${allApps.map((a) => `<div class="row" data-spotapp="${a.id}"><b>${esc(a.label)}</b><span class="muted" style="margin-left:auto">Buka ›</span></div>`).join('')}
    ${contacts.length ? `<div class="muted" style="margin:12px 0 6px">Kontak</div>` +
      contacts.map((c) => `<div class="row" data-spotct="${esc(c.number)}" data-spotnm="${esc(c.name)}"><b>${esc(c.name)}</b><span class="muted" style="margin-left:auto">${esc(c.number)}</span></div>`).join('') : ''}
    ${spots.length ? `<div class="muted" style="margin:12px 0 6px">Lokasi GPS</div>` +
      spots.map((g) => `<div class="row" data-spotgps="${g.id}"><b>📍 ${esc(g.name)}</b><span class="muted" style="margin-left:auto">${esc(g.cat)}</span></div>`).join('') : ''}
  `;
  document.querySelectorAll('[data-spotapp]').forEach((el) => {
    el.onclick = () => {
      $('spotlightOverlay').classList.remove('open');
      openApp(el.dataset.spotapp);
    };
  });
  document.querySelectorAll('[data-spotct]').forEach((el) => {
    el.onclick = () => {
      $('spotlightOverlay').classList.remove('open');
      startCall(el.dataset.spotnm, el.dataset.spotct);
    };
  });
  document.querySelectorAll('[data-spotgps]').forEach((el) => {
    el.onclick = () => {
      $('spotlightOverlay').classList.remove('open');
      selectedGpsId = el.dataset.spotgps;
      openApp('Maps');
    };
  });
}
