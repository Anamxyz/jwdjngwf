/* ============================================================================
 * 08-router-cef.js -- App Router, Pawn Event Listeners & Bootstrap
 * ============================================================================ */
'use strict';

function stopCameraAndVideo() {
  if (camAnimId) { cancelAnimationFrame(camAnimId); camAnimId = 0; }
  if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
  camPassthrough = false;
  if (currentApp === 'Kamera') {
    $('phone').classList.remove('cam-passthrough');
    $('view').classList.remove('cam-passthrough');
    window.cefPhoneBridge.emit('camera:close', {});
  }
}

function closeApp() {
    if (currentApp === 'YouTube') stopNexoraYoutube();
  stopTikTokFeed();
  stopCameraAndVideo();
  if (currentApp === 'Uber' && isCef) window.cefPhoneBridge.emit('gojek:close');
  $('phone').classList.remove('landscape');
  $('view').classList.remove('open');
  $('viewHead').style.display = 'flex';
  $('body').classList.remove('flush');
  $('body').innerHTML = '';
  $('sheetRoot').innerHTML = '';
  currentApp = '';
  if (isCef) window.cefPhoneBridge.emit('phone:openApp', { app: '' });
  if (camOpenedFromLock) {
    camOpenedFromLock = false;
    $('home').classList.remove('active');
    $('lock').classList.remove('hide');
    applySettingsToShell();
  }
}

function openApp(appId, opts = {}) {
  stopTikTokFeed();
  const fromLock = Boolean(opts.fromLock);
  if (fromLock && appId === 'Kamera') {
    camOpenedFromLock = true;
    $('phone').classList.remove('hidden-phone');
  } else {
    camOpenedFromLock = false;
    finishUnlock();
  }
  stopCameraAndVideo();
  if (currentApp === 'Uber' && appId !== 'Uber' && isCef) window.cefPhoneBridge.emit('gojek:close');
  $('phone').classList.remove('landscape');
  $('sheetRoot').innerHTML = '';
  currentApp = appId;

  if (appId === 'WhatsApp') waUnread = 0;
  if (appId === 'X') xUnread = 0;
  updateAppBadges();

  const view = $('view');
  view.className = 'view open';
  $('viewHead').style.display = 'flex';
  $('viewRight').innerHTML = '';
  $('body').classList.remove('flush');
  $('title').textContent = appId === 'Bank' ? 'Monarchy Bank' : appId;

  if (appId === 'Kamera') {
    view.classList.add('theme-full');
    $('viewHead').style.display = 'none';
    $('body').classList.add('flush');
    renderKamera();
  } else if (appId === 'Foto') {
    view.classList.add(state.settings.lightMode ? 'theme-light' : 'theme-dark');
    renderFoto();
  } else if (appId === 'Pengaturan') {
    view.classList.add(state.settings.lightMode ? 'theme-light' : 'theme-dark');
    renderPengaturan();
  } else if (appId === 'AirDrop') {
    view.classList.add('theme-light');
    renderAirDrop();
  } else if (appId === 'Bank') {
    view.classList.add('theme-dark');
    renderBank();
  } else if (appId === 'Musik') {
    view.classList.add('theme-dark');
    renderMusik();
  } else if (appId === 'Maps') {
    view.classList.add('theme-dark');
    $('body').classList.add('flush');
    renderMaps();
  } else if (appId === 'Uber') {
    view.classList.add('theme-dark');
    $('body').classList.add('flush');
    gojekLastSig = getGojekStateSig(gojekData);
    renderUber();
    if (isCef) window.cefPhoneBridge.emit('gojek:sync', {});
  } else if (appId === 'Yellow') {
    view.classList.add('theme-yellow');
    renderYellow('post');
  } else if (appId === 'Kontak') {
    view.classList.add(state.settings.lightMode ? 'theme-light' : 'theme-dark');
    renderKontak();
  } else if (appId === 'X') {
    view.classList.add('theme-x');
    $('viewHead').style.display = 'none';
    $('body').classList.add('flush');
    renderX();
  } else if (appId === 'Marketplace') {
    view.classList.add('theme-light');
    renderMarketplace();
  } else if (appId === 'Telepon') {
    view.classList.add('theme-full');
    renderTelepon();
  } else if (appId === 'Kendaraan') {
    view.classList.add('theme-dark');
    renderKendaraan();
  } else if (appId === 'WhatsApp') {
    view.classList.add('theme-wa');
    $('viewHead').style.display = 'none';
    $('body').classList.add('flush');
    renderWhatsApp();
  } else if (appId === 'TikTok') {
    view.classList.add('theme-full');
    $('body').classList.add('flush');
    renderTikTok();
  } else if (appId === 'YouTube') {
    view.classList.add('theme-full');
    $('body').classList.add('flush');
    renderYouTube();
  }
  window.cefPhoneBridge.emit('phone:openApp', { app: appId });
}

/* --- Pawn -> CEF Event Listeners --- */
onPawn('phone:setVisible', (vis) => {
  const show = vis === true || vis === 1 || vis === 'true' || vis === '1';
  $('phone').classList.toggle('hidden-phone', !show);
  if (show) {
    tickClock(true);
  } else {
    setShadeOpen(false);
    closeApp();
  }
});

onPawn('phone:syncComplete', () => {
  syncing = false;
});

onPawn('phone:init', (d) => {
  if (!d || typeof d !== 'object') return;
  state.profile.playerid = d.playerid ?? state.profile.playerid;
  state.profile.name = d.name || state.profile.name;
  state.profile.phone = d.number || state.profile.phone;
  state.profile.bankAccount = d.bankAccount || state.profile.bankAccount;
  state.profile.job = d.job || state.profile.job;
  state.profile.bio = d.bio ?? state.profile.bio;
  state.profile.pin = d.pin ?? state.profile.pin;

  if (typeof d.money === 'number') state.bank.balance = d.money;
  if (Array.isArray(d.bankHistory)) state.bank.history = d.bankHistory;
  if (d.pos) state.pos = { ...state.pos, ...d.pos };

  if (typeof d.lightMode === 'boolean') state.settings.lightMode = d.lightMode;
  if (typeof d.airplane === 'boolean') state.settings.airplane = d.airplane;
  if (typeof d.notifEnabled === 'boolean') state.settings.notifEnabled = d.notifEnabled;
  if (typeof d.brightness === 'number') state.settings.brightness = d.brightness;
  if (typeof d.volume === 'number') state.settings.volume = d.volume;

  applySettingsToShell();
  if (currentApp === 'Bank') renderBank();
  if (currentApp === 'Pengaturan') renderPengaturan();
});

onPawn('phone:posUpdate', (p) => {
  if (!p || typeof p !== 'object') return;
  state.pos = { ...state.pos, x: p.x, y: p.y, z: p.z, angle: p.angle };
  if (typeof p.money === 'number') state.bank.balance = p.money;
  if (currentApp === 'Maps') {
    const c = $('mapCanvas');
    if (c) drawSanAndreasMap(c);
  }
  if (currentApp === 'Uber') {
    const gc = $('gojekCanvas');
    if (gc && typeof drawGojekMap === 'function') drawGojekMap(gc);
  }
});

onPawn('phone:gpsArrived', () => {
  state.gpsCheckpoint = null;
  saveState();
  if (currentApp === 'Maps') renderMaps();
});

onPawn('phone:contacts', (d) => {
  if (!d || !Array.isArray(d.contacts)) return;
  if (d.reset) state.contacts = d.contacts;
  else {
    const merged = new Map(state.contacts.map((c) => [c.number, c]));
    for (const c of d.contacts) merged.set(c.number, c);
    state.contacts = Array.from(merged.values());
  }
  if (currentApp === 'Kontak') renderKontak();
  if (currentApp === 'WhatsApp' && !waActivePeer && waActiveGroupId === null) renderWhatsApp();
});

onPawn('phone:waMsg', (m) => {
  if (!m || typeof m !== 'object') return;
  if (state.waMsgs.some((x) => x.seq && m.seq && x.seq === m.seq)) return;
  state.waMsgs.push(m);

  const isIncoming = m.fromNum !== state.profile.phone;
  const inActiveChat = currentApp === 'WhatsApp' && waActivePeer &&
    ((m.fromNum === state.profile.phone && m.toNum === waActivePeer) || (m.fromNum === waActivePeer && m.toNum === state.profile.phone));

  if (isIncoming && !inActiveChat && !syncing) waUnread++;
  updateAppBadges();

  if (currentApp === 'WhatsApp') {
    if (inActiveChat || (!waActivePeer && waActiveGroupId === null && waTab === 'chat')) renderWhatsApp();
  }
});

onPawn('phone:waGroup', (g) => {
  if (!g || typeof g !== 'object') return;
  const idx = state.waGroups.findIndex((x) => Number(x.id) === Number(g.id));
  if (idx >= 0) state.waGroups[idx] = { ...state.waGroups[idx], ...g };
  else state.waGroups.push(g);
  if (currentApp === 'WhatsApp' && !waActivePeer) renderWhatsApp();
});

onPawn('phone:waGroupMsg', (m) => {
  if (!m || typeof m !== 'object') return;
  if (state.waGroupMsgs.some((x) => Number(x.seq) === Number(m.seq) && Number(x.groupId) === Number(m.groupId))) return;
  state.waGroupMsgs.push(m);
  const active = currentApp === 'WhatsApp' && Number(waActiveGroupId) === Number(m.groupId);
  if (m.fromNum !== state.profile.phone && !active && !syncing) waUnread++;
  updateAppBadges();
  if (currentApp === 'WhatsApp' && (active || (!waActivePeer && waActiveGroupId === null))) renderWhatsApp();
});

onPawn('phone:waGroupRemoved', (d) => {
  if (!d) return;
  state.waGroups = state.waGroups.filter((g) => Number(g.id) !== Number(d.id));
  if (Number(waActiveGroupId) === Number(d.id)) waActiveGroupId = null;
  if (currentApp === 'WhatsApp') renderWhatsApp();
});

onPawn('phone:waStatusImgChunk', (c) => {
  if (!c || typeof c !== 'object' || !c.id) return;
  const key = String(c.id);
  if (!waStImgChunks[key] || Number(c.idx) === 0) {
    waStImgChunks[key] = { total: Number(c.total) || 1, parts: [] };
  }
  waStImgChunks[key].parts[Number(c.idx)] = c.data || '';
  if (waStImgChunks[key].parts.filter((x) => x !== undefined).length >= waStImgChunks[key].total) {
    const fullImg = waStImgChunks[key].parts.join('');
    waStImgChunks[key].full = fullImg;
    const st = state.waStatuses.find((x) => Number(x.id) === Number(c.id));
    if (st) {
      st.img = fullImg;
      if (currentApp === 'WhatsApp' && waTab === 'pembaruan') renderWhatsApp();
    }
  }
});

onPawn('phone:waStkImgChunk', (c) => {
  if (!c || typeof c !== 'object' || !c.id) return;
  const key = String(c.id);
  if (!waStkImgChunks[key] || Number(c.idx) === 0) {
    waStkImgChunks[key] = { total: Number(c.total) || 1, parts: [] };
  }
  waStkImgChunks[key].parts[Number(c.idx)] = c.data || '';
  if (waStkImgChunks[key].parts.filter((x) => x !== undefined).length >= waStkImgChunks[key].total) {
    waStkImgChunks[key].full = waStkImgChunks[key].parts.join('');
    if (currentApp === 'WhatsApp' && (waActivePeer || waActiveGroupId !== null)) {
      const imgs = document.querySelectorAll(`[data-stkimgid="${key}"]`);
      imgs.forEach((img) => { img.src = waStkImgChunks[key].full; });
    }
  }
});

onPawn('phone:waStatus', (s) => {
  if (!s) return;
  const key = String(s.id);
  if (s.imgChunked && waStImgChunks[key] && waStImgChunks[key].full) {
    s.img = waStImgChunks[key].full;
  }
  const idx = state.waStatuses.findIndex((x) => Number(x.id) === Number(s.id));
  if (idx >= 0) state.waStatuses[idx] = s;
  else state.waStatuses.unshift(s);
  if (currentApp === 'WhatsApp' && waTab === 'pembaruan') renderWhatsApp();
});

onPawn('phone:waStatusRemoved', (d) => {
  if (!d) return;
  state.waStatuses = state.waStatuses.filter((s) => Number(s.id) !== Number(d.id));
  if (currentApp === 'WhatsApp' && waTab === 'pembaruan') renderWhatsApp();
});

onPawn('phone:xPostImgChunk', (c) => {
  if (!c || typeof c !== 'object' || !c.id) return;
  const key = String(c.id);
  if (!xPostImgChunks[key] || Number(c.idx) === 0) {
    xPostImgChunks[key] = { total: Number(c.total) || 1, parts: [] };
  }
  xPostImgChunks[key].parts[Number(c.idx)] = c.data || '';
  if (xPostImgChunks[key].parts.filter((x) => x !== undefined).length >= xPostImgChunks[key].total) {
    const fullImg = xPostImgChunks[key].parts.join('');
    xPostImgChunks[key].full = fullImg;
    const post = state.xPosts.find((x) => Number(x.id) === Number(c.id));
    if (post) {
      post.photo = fullImg;
      if (currentApp === 'X' && xSubView === 'feed') renderX();
    }
  }
});

onPawn('phone:xPost', (p) => {
  if (!p || typeof p !== 'object') return;
  const key = String(p.id);
  if (p.imgChunked && xPostImgChunks[key] && xPostImgChunks[key].full) {
    p.photo = xPostImgChunks[key].full;
  }
  const idx = state.xPosts.findIndex((x) => Number(x.id) === Number(p.id));
  if (idx >= 0) state.xPosts[idx] = p;
  else {
    state.xPosts.push(p);
    if (currentApp !== 'X' && !syncing) xUnread++;
    updateAppBadges();
  }
  if (currentApp === 'X' && xSubView === 'feed') renderX();
});

onPawn('phone:xPostRemoved', (d) => {
  if (!d) return;
  state.xPosts = state.xPosts.filter((x) => Number(x.id) !== Number(d.id));
  if (currentApp === 'X' && xSubView === 'feed') renderX();
});

/* --- MySQL Gallery Sync Listeners --- */
onPawn('phone:galImgChunk', (c) => {
  if (!c || typeof c !== 'object' || !c.id) return;
  const key = String(c.id);
  if (!galImgChunks[key] || Number(c.idx) === 0) {
    galImgChunks[key] = { total: Number(c.total) || 1, parts: [] };
  }
  galImgChunks[key].parts[Number(c.idx)] = c.data || '';
  if (galImgChunks[key].parts.filter((x) => x !== undefined).length >= galImgChunks[key].total) {
    const fullImg = galImgChunks[key].parts.join('');
    galImgChunks[key].full = fullImg;
    const ph = state.photos.find((x) => Number(x.dbId) === Number(c.id));
    if (ph) {
      ph.src = fullImg;
      if (currentApp === 'Foto') renderFoto();
    }
  }
});

onPawn('phone:galPhoto', (g) => {
  if (!g || typeof g !== 'object' || !g.id) return;
  const key = String(g.id);
  const src = (g.imgChunked && galImgChunks[key] && galImgChunks[key].full) ? galImgChunks[key].full : (g.src || '');
  const existing = state.photos.find((x) => Number(x.dbId) === Number(g.id));
  if (existing) {
    existing.label = g.label || existing.label;
    existing.facing = g.facing || existing.facing;
    existing.zoom = Number(g.zoom) || existing.zoom || 1;
    existing.time = g.time || existing.time;
    if (src) existing.src = src;
  } else {
    // Place DB photos cleanly (remove duplicate placeholder defaults once DB has real photos)
    state.photos.push({
      id: 'db-' + g.id,
      dbId: Number(g.id),
      src,
      label: g.label || 'Foto GTA',
      facing: g.facing || 'front',
      zoom: Number(g.zoom) || 1,
      time: g.time || '',
      isNew: false
    });
  }
  if (currentApp === 'Foto') renderFoto();
});

onPawn('phone:galSaved', (d) => {
  if (!d || typeof d !== 'object') return;
  const target = d.requestId
    ? state.photos.find((p) => p.requestId === d.requestId)
    : state.photos.find((p) => Number(p.dbId) === Number(d.dbId));
  if (target && d.dbId > 0) {
    target.dbId = Number(d.dbId);
    if (!d.replaced) target.id = 'db-' + d.dbId;
    if (d.label) target.label = d.label;
  }
  if (currentApp === 'Foto') renderFoto();
});

onPawn('phone:galRenamed', (d) => {
  if (!d || !d.id) return;
  const target = state.photos.find((p) => Number(p.dbId) === Number(d.id));
  if (target && d.label) target.label = d.label;
  if (currentApp === 'Foto') renderFoto();
});

onPawn('phone:galRemoved', (d) => {
  if (!d || !d.id) return;
  state.photos = state.photos.filter((p) => Number(p.dbId) !== Number(d.id));
  if (currentApp === 'Foto') renderFoto();
});

onPawn('phone:galSyncDone', () => {
  galSyncing = false;
  if (currentApp === 'Foto') renderFoto();
});

onPawn('phone:gojek:state', (d) => {
  if (!d || typeof d !== 'object') return;
  gojekData = {
    isDriver: Boolean(d.isDriver),
    driverCount: Number(d.driverCount) || 0,
    drivers: Array.isArray(d.drivers) ? d.drivers : [],
    active: d.active || null,
    pending: Array.isArray(d.pending) ? d.pending : []
  };
  if (currentApp === 'Uber') {
    const sig = getGojekStateSig(gojekData);
    if (sig !== gojekLastSig) {
      gojekLastSig = sig;
      renderUber();
    } else {
      const gc = $('gojekCanvas');
      if (gc && typeof drawGojekMap === 'function') drawGojekMap(gc);
    }
  }
});

onPawn('phone:xDm', (m) => {
  if (!m || typeof m !== 'object') return;
  if (state.xDms.some((x) => x.seq && m.seq && x.seq === m.seq)) return;
  state.xDms.push(m);
  if (currentApp === 'X' && (xSubView === 'chat' || xSubView === 'dmroom')) renderX();
});

onPawn('phone:yellowAd', (ad) => {
  if (!ad || typeof ad !== 'object') return;
  const idx = state.yellowAds.findIndex((x) => Number(x.id) === Number(ad.id));
  if (idx >= 0) state.yellowAds[idx] = ad;
  else state.yellowAds.unshift(ad);
  if (currentApp === 'Yellow') renderYellow('list');
});

onPawn('phone:marketList', (d) => {
  if (!d || !Array.isArray(d.items)) return;
  state.marketplace = d.items;
  if (currentApp === 'Marketplace') renderMarketplace();
});

onPawn('phone:vehicles', (d) => {
  if (!d || !Array.isArray(d.vehicles)) return;
  state.vehicles = d.vehicles;
  if (currentApp === 'Kendaraan') {
    const curTitle = $('title')?.textContent;
    const sel = state.vehicles.find((v) => v.name === curTitle);
    renderKendaraan(sel ? sel.id : null);
  }
  if (currentApp === 'Maps') {
    const c = $('mapCanvas');
    if (c) drawSanAndreasMap(c);
  }
  if (currentApp === 'Uber') {
    const gc = $('gojekCanvas');
    if (gc && typeof drawGojekMap === 'function') drawGojekMap(gc);
  }
});

onPawn('phone:airdropNearby', (d) => {
  if (!d || !Array.isArray(d.players)) return;
  state.airdropNearby = d.players;
  if (currentApp === 'AirDrop') renderAirDrop();
});

onPawn('phone:airdropReceive', (d) => {
  if (!d) return;
  toast(`AirDrop dari ${d.fromName}: ${d.label}`, () => {
    if (!getAllContacts().some((c) => c.number === d.fromNum)) {
      state.customContacts.push({ name: d.fromName, number: d.fromNum, bio: 'Via AirDrop' });
      saveState();
    }
    openApp('Kontak');
  });
});

onPawn('phone:callState', (c) => {
  if (!c) return;
  activeCall.state = c.state;
  activeCall.mode = c.mode || activeCall.mode || 'voice';
  activeCall.peerNumber = c.peerNumber || '';
  activeCall.peerName = c.peerName || '';
  if (typeof c.peerSkin === 'number') activeCall.peerSkin = c.peerSkin;
  if (typeof c.selfSkin === 'number') activeCall.selfSkin = c.selfSkin;
  activeCall.duration = c.duration || 0;
  if (c.state === 'connected' && activeCall.mode === 'video') activeCall.camMode = 'front';
  if (c.state === 'ended') {
    activeCall.passthrough = false;
    $('phone').classList.remove('vc-passthrough');
  }
  if (c.state === 'incoming') {
    state.callLog.unshift({ name: c.peerName, phone: c.peerNumber, type: activeCall.mode === 'video' ? 'VC Masuk' : 'Masuk', time: nowHHMM() });
    saveState();
  }
  showCallSheet();
});

onPawn('phone:notify', (n) => {
  if (!n) return;
  setIsland(`<span>🔔 <b>${esc(n.title)}</b><br><small style="color:#94a3b8">${esc(n.body)}</small></span>`, true, true);
  setTimeout(() => { if (activeCall.state !== 'connected' && !musicPlaying) setIsland('', false, false); }, 3500);
  toast(`${n.title}: ${n.body}`);
});

onPawn('phone:camera:receivePhoto', (d) => {
  if (!d) return;
  window.cefPhoneCamera.receivePhoto(d.src, d);
});
onPawn('phone:camera:setPassthrough', (enabled) => {
  window.cefPhoneCamera.setPassthrough(Boolean(Number(enabled)) || enabled === true || enabled === 'true');
});
onPawn('phone:camera:pushFrame', (dataUrl) => {
  window.cefPhoneCamera.pushFrame(dataUrl);
});

/* --- Bootstrap & Input Wiring --- */
function init() {
  if (isCefEnv) {
    document.documentElement.classList.add('cef-transparent');
    document.body.classList.add('cef-transparent');
    $('phone').classList.add('hidden-phone');
    if ($('radialTrigger')) $('radialTrigger').style.display = 'none';
  } else {
    document.body.classList.add('browser-preview');
  }

  applySettingsToShell();
  renderHomeIcons();
  renderWeatherWidget();
  tickClock(true);
  setInterval(tickClock, 5000);

  $('home').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open]');
    if (btn) openApp(btn.dataset.open);
  });

  $('btnUnlock').onclick = unlock;
  $('btnLockCamera').onclick = () => openApp('Kamera', { fromLock: true });
  $('btnFlashlight').onclick = () => {
    $('phone').classList.toggle('flashlight-on');
    toast($('phone').classList.contains('flashlight-on') ? 'Senter menyala' : 'Senter mati');
  };
  $('weatherWidget').onclick = () => {
    state.weatherIndex = (state.weatherIndex + 1) % WEATHER_STATES.length;
    saveState(); renderWeatherWidget();
  };
  $('calendarWidget').onclick = () => toast('Tidak ada jadwal roleplay hari ini');
  $('viewBack').onclick = () => {
    if (currentApp === 'Kendaraan' && $('title').textContent !== 'Kendaraan') return renderKendaraan(null);
    if (currentApp === 'Pengaturan' && $('title').textContent === 'Wallpaper') return openApp('Pengaturan');
    closeApp();
  };
  $('homeIndicator').onclick = () => {
    if ($('control').classList.contains('open')) return setShadeOpen(false);
    if ($('sheetRoot').innerHTML) return closeSheet();
    if ($('view').classList.contains('open')) {
      if (currentApp === 'YouTube' && ytActiveVideo) { ytActiveVideo = null; return renderYouTube(); }
      return closeApp();
    }
    if ($('spotlightOverlay').classList.contains('open')) return $('spotlightOverlay').classList.remove('open');
    if ($('home').classList.contains('active')) return hidePhoneToGame();
    unlock();
  };

  $('spotlightBtn').onclick = () => {
    $('spotlightOverlay').classList.add('open');
    $('spotlightInput').value = '';
    renderSpotlight('');
    setTimeout(() => $('spotlightInput').focus(), 80);
  };
  $('spotlightClose').onclick = () => $('spotlightOverlay').classList.remove('open');
  $('spotlightInput').oninput = (e) => renderSpotlight(e.target.value);

  $('island').onclick = (e) => {
    if (e.target.id === 'islandToggleMusic' && activeTrack) { toggleTrack(activeTrack); return; }
    if (e.target.id === 'islandEndCall') { window.cefPhoneBridge.emit('phone:callHangup', {}); return; }
    if (activeCall.state !== 'ended') { showCallSheet(); return; }
    if (activeTrack) $('island').classList.toggle('expanded');
    else setShadeOpen(!$('control').classList.contains('open'));
  };
  $('controlDone').onclick = () => setShadeOpen(false);
  $('ccBrightness').oninput = (e) => {
    state.settings.brightness = Number(e.target.value);
    applySettingsToShell(); saveState(); pushSettingsToPawn();
  };
  $('ccVolume').oninput = (e) => {
    state.settings.volume = Number(e.target.value);
    saveState(); pushSettingsToPawn();
  };
  $('btnLockPhone').onclick = lockPhone;
  $('btnHidePhone').onclick = hidePhoneToGame;

  if ($('radialTrigger')) {
    $('radialTrigger').onclick = () => $('radialOverlay').classList.add('open');
    $('radialClose').onclick = () => $('radialOverlay').classList.remove('open');
    $('radialOverlay').onclick = (e) => { if (e.target.id === 'radialOverlay') $('radialOverlay').classList.remove('open'); };
    document.querySelectorAll('[data-radial]').forEach((item) => {
      item.onclick = () => {
        const act = item.dataset.radial;
        $('radialOverlay').classList.remove('open');
        if (act === 'hp') {
          $('phone').classList.remove('hidden-phone');
          toast('Membuka smartphone');
        } else if (act === 'kendaraan') {
          openApp('Kendaraan');
        } else {
          toast(`Menu CEF: ${act.toUpperCase()}`);
        }
        window.cefPhoneBridge.emit('radial:select', { action: act });
      };
    });
  }

  // Pull-down Top Shade
  const topNav = $('topNavBar');
  let pullStartY = null;
  let pullMoved = false;
  const getPhoneHeight = () => Math.max(320, $('phone').getBoundingClientRect().height || 720);

  topNav.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#island')) return;
    pullStartY = e.clientY; pullMoved = false;
    renderControlCenter();
    topNav.setPointerCapture?.(e.pointerId);
  });
  topNav.addEventListener('pointermove', (e) => {
    if (pullStartY === null) return;
    const dy = e.clientY - pullStartY;
    if (dy > 6) { pullMoved = true; setShadeProgress(dy / (getPhoneHeight() * 0.62), true); }
  });
  const finishPullDown = (e) => {
    if (pullStartY === null) return;
    const dy = (e.clientY ?? pullStartY) - pullStartY;
    pullStartY = null;
    if (!pullMoved) { setShadeOpen(!$('control').classList.contains('open')); return; }
    setShadeOpen(dy > 75 || shadeProgress > 0.16);
  };
  topNav.addEventListener('pointerup', finishPullDown);
  topNav.addEventListener('pointercancel', finishPullDown);

  const shadeHandle = $('shadeHandle');
  let closeStartY = null;
  shadeHandle.addEventListener('pointerdown', (e) => { closeStartY = e.clientY; shadeHandle.setPointerCapture?.(e.pointerId); });
  shadeHandle.addEventListener('pointermove', (e) => {
    if (closeStartY === null) return;
    const dy = e.clientY - closeStartY;
    if (dy < -4) setShadeProgress(1 + dy / (getPhoneHeight() * 0.58), true);
  });
  const finishPullUp = (e) => {
    if (closeStartY === null) return;
    const dy = (e.clientY ?? closeStartY) - closeStartY;
    closeStartY = null;
    setShadeOpen(!(dy < -55 || shadeProgress < 0.84));
  };
  shadeHandle.addEventListener('pointerup', finishPullUp);
  shadeHandle.addEventListener('pointercancel', finishPullUp);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('control').classList.contains('open')) setShadeOpen(false);
      else if ($('radialOverlay')?.classList.contains('open')) $('radialOverlay').classList.remove('open');
      else if ($('sheetRoot').innerHTML) closeSheet();
      else if ($('view').classList.contains('open')) closeApp();
      else if (isCef) window.cefPhoneBridge.emit('phone:exit');
    }
  });

  if (isCef) window.cefPhoneBridge.emit('phone:uiLoaded', {});
}

init();
