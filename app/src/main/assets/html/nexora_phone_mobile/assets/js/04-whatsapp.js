/* ============================================================================
 * 04-whatsapp.js -- WhatsApp Full Suite (DM, Grup, Status, Panggilan, Setelan)
 * ============================================================================ */
'use strict';

const WA_STK_KEY = 'nexora_wa_stickers_v1';
const WA_EMOJIS = ['😂','🤣','❤️','🔥','👍','🙏','😎','😭','🎉','🤝','💯','🚗','💸','😡','😱','🥺','🥰','😴','🫡','🤩','💀','🤡','👀','✨'];

const WA_STICKER_PACKS = [
  { id: 'fav', label: '★' },
  { id: 'rp', label: 'RP' },
  { id: 'meme', label: 'Meme' },
  { id: 'cuan', label: 'Cuan' },
  { id: 'mine', label: 'Saya' }
];

const WA_BUILTIN_STICKERS = [
  // Pack RP Kota
  { id: 'rp_gas', pack: 'rp', top: 'GAS!', sub: 'GASSKEUN', bg1: '#f97316', bg2: '#dc2626', ico: '🏎️', rot: -6 },
  { id: 'rp_otw', pack: 'rp', top: 'OTW', sub: 'BENTAR BOS', bg1: '#0284c7', bg2: '#1d4ed8', ico: '🛵', rot: 5 },
  { id: 'rp_aman', pack: 'rp', top: 'AMAN', sub: 'TERKENDALI', bg1: '#16a34a', bg2: '#0f766e', ico: '👌', rot: -4 },
  { id: 'rp_sultan', pack: 'rp', top: 'SULTAN', sub: 'NEXORA', bg1: '#eab308', bg2: '#b45309', ico: '👑', rot: 4 },
  { id: 'rp_lspd', pack: 'rp', top: 'LSPD', sub: 'STOP!!', bg1: '#1e3a8a', bg2: '#dc2626', ico: '🚓', rot: -5 },
  { id: 'rp_ems', pack: 'rp', top: 'EMS', sub: 'TOLONG!!', bg1: '#e11d48', bg2: '#9f1239', ico: '🚑', rot: 5 },
  { id: 'rp_mech', pack: 'rp', top: 'BENGKEL', sub: 'REPAIR?', bg1: '#475569', bg2: '#0f172a', ico: '🔧', rot: -3 },
  { id: 'rp_ngopi', pack: 'rp', top: 'NGOPI', sub: 'SANTAI DULU', bg1: '#92400e', bg2: '#451a03', ico: '☕', rot: 4 },
  // Pack Meme & Ekspresi
  { id: 'mm_wkwk', pack: 'meme', top: 'WKWKWK', sub: 'NGAKAK', bg1: '#f59e0b', bg2: '#ea580c', ico: '🤣', rot: -7 },
  { id: 'mm_mantap', pack: 'meme', top: 'MANTAP', sub: 'KELAS BOS', bg1: '#22c55e', bg2: '#15803d', ico: '😎', rot: 5 },
  { id: 'mm_nope', pack: 'meme', top: 'NOPE', sub: 'GAK DULU', bg1: '#dc2626', bg2: '#7f1d1d', ico: '🙅', rot: -5 },
  { id: 'mm_sus', pack: 'meme', top: 'SUS!', sub: 'MENCURIGAKAN', bg1: '#7c3aed', bg2: '#312e81', ico: '🧐', rot: 6 },
  { id: 'mm_cinta', pack: 'meme', top: 'SAYANG', sub: 'MUACH', bg1: '#ec4899', bg2: '#be185d', ico: '😍', rot: -4 },
  { id: 'mm_panik', pack: 'meme', top: 'PANIK!', sub: 'GIMANA INI', bg1: '#ef4444', bg2: '#991b1b', ico: '😱', rot: 7 },
  { id: 'mm_sad', pack: 'meme', top: 'SAD BOY', sub: 'YAUDAHLAH', bg1: '#3b82f6', bg2: '#1e3a8a', ico: '😭', rot: -4 },
  { id: 'mm_ok', pack: 'meme', top: 'OK SIAP', sub: 'MELUNCUR', bg1: '#14b8a6', bg2: '#0f766e', ico: '🫡', rot: 4 },
  // Pack Cuan & Reaksi
  { id: 'cn_cuan', pack: 'cuan', top: 'CUAN', sub: 'GOKIL ABIS', bg1: '#10b981', bg2: '#047857', ico: '🤑', rot: -5 },
  { id: 'cn_tf', pack: 'cuan', top: 'TF DULU', sub: 'JANGAN LUPA', bg1: '#0ea5e9', bg2: '#0369a1', ico: '💸', rot: 5 },
  { id: 'cn_hehe', pack: 'cuan', top: 'HEHE', sub: 'BISA AJA', bg1: '#a855f7', bg2: '#6b21a8', ico: '🤭', rot: -4 },
  { id: 'cn_zzz', pack: 'cuan', top: 'ZZZ...', sub: 'NGANTUK', bg1: '#334155', bg2: '#0f172a', ico: '😴', rot: 4 },
  { id: 'cn_bantu', pack: 'cuan', top: 'BANTU!', sub: 'DROP LOK', bg1: '#f43f5e', bg2: '#9f1239', ico: '🆘', rot: -6 },
  { id: 'cn_keren', pack: 'cuan', top: 'KEREN', sub: 'PARAH SIH', bg1: '#06b6d4', bg2: '#155e75', ico: '🔥', rot: 5 },
  { id: 'cn_gg', pack: 'cuan', top: 'GG WP', sub: 'MENANG!', bg1: '#facc15', bg2: '#ca8a04', ico: '🏆', rot: -4 },
  { id: 'cn_thx', pack: 'cuan', top: 'MAKASIH', sub: 'BANYAK BOS', bg1: '#22c55e', bg2: '#166534', ico: '🙏', rot: 3 }
];

function loadWaStickerStore() {
  try {
    const raw = localStorage.getItem(WA_STK_KEY);
    if (!raw) return { favs: ['rp_gas', 'mm_wkwk', 'mm_mantap', 'rp_otw'], mine: [] };
    const p = JSON.parse(raw);
    return {
      favs: Array.isArray(p.favs) ? p.favs : [],
      mine: Array.isArray(p.mine) ? p.mine : []
    };
  } catch (_e) {
    return { favs: ['rp_gas', 'mm_wkwk', 'mm_mantap', 'rp_otw'], mine: [] };
  }
}

function saveWaStickerStore(store) {
  try { localStorage.setItem(WA_STK_KEY, JSON.stringify(store)); } catch (_e) {}
}

function renderBuiltinStickerSvg(stk, cls = 'wa-stk-render') {
  if (!stk) return '';
  const gid = 'g_' + stk.id;
  return `<svg class="${cls}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${stk.bg1}"/><stop offset="1" stop-color="${stk.bg2}"/></linearGradient></defs>
    <g transform="rotate(${stk.rot || 0} 60 60)">
      <rect x="10" y="14" width="100" height="92" rx="26" fill="url(#${gid})" stroke="#ffffff" stroke-width="6"/>
      <text x="60" y="54" text-anchor="middle" font-size="36">${stk.ico}</text>
      <text x="60" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="16" fill="#ffffff" stroke="#0f172a" stroke-width="3" paint-order="stroke">${esc(stk.top)}</text>
      <text x="60" y="96" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.5" fill="#fef08a" stroke="#0f172a" stroke-width="2" paint-order="stroke">${esc(stk.sub)}</text>
    </g>
  </svg>`;
}

function getStickerByCode(code) {
  const clean = String(code || '').replace(/^stk:/, '');
  return WA_BUILTIN_STICKERS.find((s) => s.id === clean) || null;
}

function renderWaStickerContent(m) {
  if (m.type === 'sticker') {
    const stk = getStickerByCode(m.extra);
    if (stk) return renderBuiltinStickerSvg(stk, 'wa-stk-render');
    return `<span>${esc(m.text || '[Stiker]')}</span>`;
  }
  if (m.type === 'stkimg') {
    const key = String(m.extra || '');
    const src = m.localImg || (waStkImgChunks[key] && waStkImgChunks[key].full) || '';
    if (src) return `<img class="wa-stk-render" data-stkimgid="${esc(key)}" src="${src}" alt="Stiker">`;
    return `<img class="wa-stk-render" data-stkimgid="${esc(key)}" alt="Memuat stiker..." style="background:#18232a;border-radius:16px">`;
  }
  return '';
}

function buildWaDrawerHtml() {
  const store = loadWaStickerStore();
  let body = '';
  if (waDrawerTab === 'emoji') {
    body = `<div class="wa-stk-grid emoji-mode">
      ${WA_EMOJIS.map((em) => `<button type="button" class="wa-stk-cell em" data-waem="${em}">${em}</button>`).join('')}
    </div>`;
  } else {
    let items = [];
    if (waStkPack === 'fav') {
      items = store.favs.map((id) => WA_BUILTIN_STICKERS.find((s) => s.id === id)).filter(Boolean);
    } else if (waStkPack === 'mine') {
      items = store.mine;
    } else {
      items = WA_BUILTIN_STICKERS.filter((s) => s.pack === waStkPack);
    }
    body = `
      <div class="wa-stk-packs">
        ${WA_STICKER_PACKS.map((p) => `<button type="button" class="${waStkPack === p.id ? 'active' : ''}" data-wastkpack="${p.id}">${p.label}</button>`).join('')}
        <button type="button" id="waMakeStkTop" style="margin-left:auto;color:#25d366">+ Buat</button>
      </div>
      <div class="wa-stk-grid">
        ${waStkPack === 'mine' ? `<button type="button" class="wa-stk-cell add" id="waMakeStkCell">＋<br>Buat</button>` : ''}
        ${waStkPack === 'mine'
          ? items.map((c, i) => `<button type="button" class="wa-stk-cell" data-wamystk="${i}"><img src="${c.src}" alt="Stiker"></button>`).join('')
          : items.map((s) => `<button type="button" class="wa-stk-cell" data-wastk="${s.id}" title="${esc(s.top)}">${renderBuiltinStickerSvg(s, '')}</button>`).join('')}
        ${!items.length && waStkPack !== 'mine' ? `<div class="muted" style="grid-column:1/-1;text-align:center;padding:18px 8px;font-size:11px">Belum ada stiker favorit.<br>Ketuk stiker di chat untuk menyimpan ★</div>` : ''}
      </div>`;
  }
  return `
    <div class="wa-stk-drawer ${waDrawerOpen ? 'open' : ''}" id="waStkDrawer">
      ${body}
      <div class="wa-stk-modebar">
        <button type="button" class="${waDrawerTab === 'emoji' ? 'active' : ''}" data-wadrawtab="emoji">😊 Emoji</button>
        <button type="button" class="${waDrawerTab === 'sticker' ? 'active' : ''}" data-wadrawtab="sticker">🏷 Stiker</button>
      </div>
    </div>`;
}

function sendWaSticker(target, isGroup, stkId) {
  const store = loadWaStickerStore();
  if (!store.favs.includes(stkId)) {
    store.favs.unshift(stkId);
    store.favs = store.favs.slice(0, 12);
    saveWaStickerStore(store);
  }
  if (isGroup) {
    if (isCef) {
      window.cefPhoneBridge.emit('phone:waGroupSend', { groupId: target.id, type: 'sticker', text: '[Stiker]', extra: 'stk:' + stkId });
    } else {
      state.waGroupMsgs.push({ seq: Date.now(), groupId: target.id, fromNum: state.profile.phone, fromName: state.profile.name, type: 'sticker', text: '[Stiker]', extra: 'stk:' + stkId, time: nowHHMM() });
      renderWhatsApp();
    }
  } else {
    if (isCef) {
      window.cefPhoneBridge.emit('phone:waSend', { to: target.number, type: 'sticker', text: '[Stiker]', extra: 'stk:' + stkId });
    } else {
      state.waMsgs.push({ id: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum: target.number, toName: target.name, type: 'sticker', text: '[Stiker]', extra: 'stk:' + stkId, time: nowHHMM() });
      renderWhatsApp();
    }
  }
}

function sendWaCustomSticker(target, isGroup, dataUrl) {
  if (isGroup) {
    if (isCef) {
      uploadChunkedImage('phone:waStkChunk', 'phone:waGroupSend', dataUrl, { groupId: target.id, type: 'stkimg', text: '[Stiker]', extra: '' });
    } else {
      state.waGroupMsgs.push({ seq: Date.now(), groupId: target.id, fromNum: state.profile.phone, fromName: state.profile.name, type: 'stkimg', text: '[Stiker]', extra: 'loc-' + Date.now(), localImg: dataUrl, time: nowHHMM() });
      renderWhatsApp();
    }
  } else {
    if (isCef) {
      uploadChunkedImage('phone:waStkChunk', 'phone:waSend', dataUrl, { to: target.number, type: 'stkimg', text: '[Stiker]', extra: '' });
    } else {
      state.waMsgs.push({ id: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum: target.number, toName: target.name, type: 'stkimg', text: '[Stiker]', extra: 'loc-' + Date.now(), localImg: dataUrl, time: nowHHMM() });
      renderWhatsApp();
    }
  }
}

function openWaStickerMaker(target, isGroup) {
  let src = (state.photos[0] && state.photos[0].src) || '';
  let caption = '';

  const renderPreview = (cb) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    if (!src) { cb(''); return; }
    const img = new Image();
    img.onload = () => {
      // Die-cut rounded square sticker with white border
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(6, 6, 116, 116, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(11, 11, 106, 106, 18);
      ctx.clip();
      const scale = Math.max(106 / (img.width || 1), 106 / (img.height || 1));
      const dw = (img.width || 1) * scale;
      const dh = (img.height || 1) * scale;
      ctx.drawImage(img, 64 - dw / 2, 64 - dh / 2, dw, dh);
      if (caption.trim()) {
        ctx.font = '900 16px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(caption.trim().slice(0, 14).toUpperCase(), 64, 108);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(caption.trim().slice(0, 14).toUpperCase(), 64, 108);
      }
      ctx.restore();
      let q = 0.72;
      let out = c.toDataURL('image/jpeg', q);
      while (out.length > 14200 && q > 0.32) {
        q -= 0.1;
        out = c.toDataURL('image/jpeg', q);
      }
      cb(out);
    };
    img.onerror = () => cb(src);
    img.src = src;
  };

  const drawModal = () => {
    showSheet(`
      <b>Buat Stiker WhatsApp</b>
      <div style="display:grid;place-items:center;padding:8px;background:#0b141a;border-radius:12px">
        <img id="waMkPrev" src="" style="width:112px;height:112px;object-fit:contain;border-radius:16px">
      </div>
      <label class="pill" style="text-align:center;cursor:pointer">📁 Pilih File / F8<input type="file" accept="image/*" id="waMkFile" style="display:none"></label>
      <div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:3px">
        ${state.photos.slice(0, 8).map((p, i) => `<button type="button" data-wamkgal="${i}" style="width:42px;height:42px;flex:none;border-radius:8px;background:url('${p.src}') center/cover;border:${src === p.src ? '2px solid #25d366' : '1px solid #ffffff30'}"></button>`).join('')}
      </div>
      <input class="field" id="waMkCap" value="${esc(caption)}" maxlength="14" placeholder="Teks stiker (opsional, maks 14)">
      <div style="display:flex;gap:6px">
        <button class="pill" id="waMkSaveOnly" style="flex:1" type="button">Simpan Saja</button>
        <button class="primary" id="waMkSaveSend" style="flex:1;background:var(--wa-green);color:#06251f" type="button">Simpan &amp; Kirim</button>
      </div>
    `);
    const updatePrev = () => renderPreview((out) => { const el = $('waMkPrev'); if (el && out) el.src = out; });
    updatePrev();
    document.querySelectorAll('[data-wamkgal]').forEach((b) => {
      b.onclick = () => { src = state.photos[Number(b.dataset.wamkgal)].src; drawModal(); };
    });
    $('waMkFile').onchange = (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f || !/^image\//.test(f.type)) return;
      const r = new FileReader();
      r.onload = () => { src = r.result; drawModal(); };
      r.readAsDataURL(f);
    };
    $('waMkCap').oninput = (e) => { caption = e.target.value; updatePrev(); };
    const finish = (andSend) => {
      renderPreview((out) => {
        if (!out) return toast('Pilih foto terlebih dahulu');
        const store = loadWaStickerStore();
        store.mine.unshift({ id: 'my-' + Date.now(), src: out });
        store.mine = store.mine.slice(0, 12);
        saveWaStickerStore(store);
        waStkPack = 'mine';
        closeSheet();
        if (andSend) {
          waDrawerOpen = false;
          sendWaCustomSticker(target, isGroup, out);
          toast('Stiker dibuat & dikirim!');
        } else {
          toast('Stiker disimpan ke pack Saya!');
          renderWhatsApp();
        }
      });
    };
    $('waMkSaveOnly').onclick = () => finish(false);
    $('waMkSaveSend').onclick = () => finish(true);
  };
  drawModal();
}

function bindWaDrawerEvents(target, isGroup) {
  const toggle = $('waEmojiToggle');
  const drawer = $('waStkDrawer');
  if (toggle && drawer) {
    toggle.onclick = () => {
      waDrawerOpen = !waDrawerOpen;
      drawer.classList.toggle('open', waDrawerOpen);
      const box = $('waMsgsBox');
      if (box) box.scrollTop = box.scrollHeight;
    };
  }
  document.querySelectorAll('[data-wadrawtab]').forEach((b) => {
    b.onclick = () => { waDrawerTab = b.dataset.wadrawtab; waDrawerOpen = true; renderWhatsApp(); };
  });
  document.querySelectorAll('[data-wastkpack]').forEach((b) => {
    b.onclick = () => { waStkPack = b.dataset.wastkpack; waDrawerOpen = true; renderWhatsApp(); };
  });
  document.querySelectorAll('[data-waem]').forEach((b) => {
    b.onclick = () => {
      const inp = isGroup ? $('waGrpInput') : $('waMsgInput');
      if (inp) { inp.value += b.dataset.waem; inp.focus(); }
    };
  });
  document.querySelectorAll('[data-wastk]').forEach((b) => {
    b.onclick = () => {
      waDrawerOpen = false;
      sendWaSticker(target, isGroup, b.dataset.wastk);
    };
  });
  document.querySelectorAll('[data-wamystk]').forEach((b) => {
    b.onclick = () => {
      const store = loadWaStickerStore();
      const item = store.mine[Number(b.dataset.wamystk)];
      if (!item) return;
      waDrawerOpen = false;
      sendWaCustomSticker(target, isGroup, item.src);
    };
  });
  if ($('waMakeStkTop')) $('waMakeStkTop').onclick = () => openWaStickerMaker(target, isGroup);
  if ($('waMakeStkCell')) $('waMakeStkCell').onclick = () => openWaStickerMaker(target, isGroup);
}

function getWaConversations() {
  const map = new Map();
  for (const c of getAllContacts()) {
    map.set(c.number, { number: c.number, name: c.name, lastText: 'Ketuk untuk mulai chat', lastTime: '', lastSeq: 0, msgs: [] });
  }
  for (const m of state.waMsgs) {
    const isMe = m.fromNum === state.profile.phone;
    const peerNum = isMe ? m.toNum : m.fromNum;
    const peerName = isMe ? m.toName : m.fromName;
    if (!map.has(peerNum)) {
      map.set(peerNum, { number: peerNum, name: peerName || peerNum, lastText: '', lastTime: '', lastSeq: 0, msgs: [] });
    }
    const conv = map.get(peerNum);
    conv.msgs.push(m);
    conv.lastText = m.text;
    conv.lastTime = m.time;
    conv.lastSeq = Number(m.seq || m.id || conv.lastSeq || 0);
  }
  return Array.from(map.values()).sort((a, b) => b.lastSeq - a.lastSeq);
}

function buildWaBubbleHtml(m) {
  const isMe = m.fromNum === state.profile.phone;
  if (m.type === 'sticker' || m.type === 'stkimg') {
    const favAttr = m.type === 'sticker' ? `data-favstk="${esc(String(m.extra || '').replace(/^stk:/, ''))}"` : '';
    return `<div class="bubble sticker-bubble ${isMe ? 'mine' : ''}" ${favAttr} title="Ketuk untuk simpan favorit">${renderWaStickerContent(m)}<span class="bubble-meta">${esc(m.time)} ${isMe ? '✓✓' : ''}</span></div>`;
  }
  let content = `<span>${esc(m.text)}</span>`;
  if (m.type === 'img') {
    const key = String(m.extra || '');
    const isUrl = /^https?:\/\//i.test(key);
    const src = m.localImg || (isUrl ? key : (waStkImgChunks[key] && waStkImgChunks[key].full) || '');
    const cap = m.text && m.text !== '[Foto]' ? `<div style="margin-top:4px">${esc(m.text)}</div>` : '';
    content = `<img class="wa-chat-photo" ${isUrl ? '' : `data-stkimgid="${esc(key)}"`} data-waphoto="${esc(src ? src : key)}" src="${src}" alt="Foto" style="width:185px;max-height:220px;object-fit:cover;border-radius:10px;display:block;background:#18232a;cursor:pointer">${cap}`;
  } else if (m.type === 'loc' && m.extra) {
    content = `<div>📍 ${esc(m.text)}</div><button class="pill" data-waloc="${esc(m.extra)}" data-walocname="${esc(m.fromName)}" style="margin-top:6px;width:100%;background:#16a34a;color:#fff" type="button">Set GPS Waypoint</button>`;
  } else if (m.type === 'yt' && m.extra) {
    content = `<div>▶️ ${esc(m.text)}</div><button class="pill" data-wayt="${esc(m.extra)}" data-wayttitle="${esc(m.text)}" style="margin-top:6px;width:100%;background:#ef4444;color:#fff" type="button">Tonton di YouTube</button>`;
  } else if (m.type === 'money') {
    content = `<b style="color:#4ade80">💵 ${esc(m.text)}</b>`;
  }
  return `<div class="bubble ${isMe ? 'mine' : ''}">${content}<span class="bubble-meta">${esc(m.time)} ${isMe ? '✓✓' : ''}</span></div>`;
}

function sendWaChatPhoto(target, isGroup, rawSrc, caption) {
  const txt = (caption || '').trim() || '[Foto]';
  const sendNow = (finalSrc) => {
    const isUrl = /^https?:\/\//i.test(finalSrc);
    if (isGroup) {
      if (isCef) {
        if (isUrl) window.cefPhoneBridge.emit('phone:waGroupSend', { groupId: target.id, type: 'img', text: txt, extra: finalSrc });
        else uploadChunkedImage('phone:waStkChunk', 'phone:waGroupSend', finalSrc, { groupId: target.id, type: 'img', text: txt, extra: '' });
      } else {
        state.waGroupMsgs.push({ seq: Date.now(), groupId: target.id, fromNum: state.profile.phone, fromName: state.profile.name, type: 'img', text: txt, extra: isUrl ? finalSrc : 'loc-' + Date.now(), localImg: finalSrc, time: nowHHMM() });
        renderWhatsApp();
      }
    } else {
      if (isCef) {
        if (isUrl) window.cefPhoneBridge.emit('phone:waSend', { to: target.number, type: 'img', text: txt, extra: finalSrc });
        else uploadChunkedImage('phone:waStkChunk', 'phone:waSend', finalSrc, { to: target.number, type: 'img', text: txt, extra: '' });
      } else {
        state.waMsgs.push({ id: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum: target.number, toName: target.name, type: 'img', text: txt, extra: isUrl ? finalSrc : 'loc-' + Date.now(), localImg: finalSrc, time: nowHHMM() });
        renderWhatsApp();
      }
    }
    toast('Foto dikirim!');
  };
  if (rawSrc.startsWith('data:image/') && typeof compressForServer === 'function' && rawSrc.length > 26000) {
    compressForServer(rawSrc, 26000, sendNow);
  } else {
    sendNow(rawSrc);
  }
}

function openWaChatPhotoComposer(target, isGroup) {
  let selectedImg = (state.photos[0] && state.photos[0].src) || '';
  let cap = '';
  const draw = () => {
    showSheet(`
      <b>Kirim Foto di Chat</b>
      <div id="waPhPrev" style="height:150px;border-radius:12px;background:#0b141a;border:1px solid #ffffff22;display:grid;place-items:center;overflow:hidden">
        ${selectedImg ? `<img src="${esc(selectedImg)}" style="max-width:100%;max-height:100%;object-fit:contain">` : '<span class="muted">Pilih foto di bawah</span>'}
      </div>
      <div style="display:flex;gap:6px">
        <label class="pill" style="flex:1;text-align:center;cursor:pointer">📁 Pilih File / F8<input type="file" accept="image/*" id="waPhFile" style="display:none"></label>
        <button class="pill" id="waPhCam" type="button">📷 Kamera</button>
      </div>
      <input class="field" id="waPhUrl" placeholder="Atau URL gambar https://..." value="${esc(/^https?:\/\//i.test(selectedImg) ? selectedImg : '')}" style="margin-bottom:4px">
      <div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:3px">
        ${state.photos.slice(0, 8).map((p, i) => `<button type="button" data-waphgal="${i}" style="width:44px;height:52px;flex:none;border-radius:8px;background:url('${p.src}') center/cover;border:${selectedImg === p.src ? '2px solid #25d366' : '1px solid #ffffff30'}"></button>`).join('')}
      </div>
      <input class="field" id="waPhCap" value="${esc(cap)}" placeholder="Tambahkan keterangan (opsional)..." style="margin-bottom:4px">
      <button class="primary" id="waPhSendBtn" style="background:var(--wa-green);color:#06251f" type="button">Kirim Foto</button>
    `);
    document.querySelectorAll('[data-waphgal]').forEach((b) => {
      b.onclick = () => { selectedImg = state.photos[Number(b.dataset.waphgal)].src; draw(); };
    });
    $('waPhCam').onclick = () => { closeSheet(); openApp('Kamera'); };
    $('waPhUrl').oninput = (e) => {
      const val = e.target.value.trim();
      if (/^https?:\/\/[^\s]+$/i.test(val)) {
        selectedImg = val;
        const p = $('waPhPrev');
        if (p) p.innerHTML = `<img src="${esc(val)}" style="max-width:100%;max-height:100%;object-fit:contain">`;
      }
    };
    $('waPhCap').oninput = (e) => { cap = e.target.value; };
    $('waPhFile').onchange = (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f || !/^image\//.test(f.type)) return;
      const r = new FileReader();
      r.onload = () => {
        if (typeof compressForServer === 'function') {
          compressForServer(r.result, 26000, (out) => { selectedImg = out; draw(); });
        } else {
          selectedImg = r.result;
          draw();
        }
      };
      r.readAsDataURL(f);
    };
    $('waPhSendBtn').onclick = () => {
      const urlVal = ($('waPhUrl')?.value || '').trim();
      const src = /^https?:\/\/[^\s]+$/i.test(urlVal) ? urlVal : selectedImg;
      if (!src) return toast('Pilih foto terlebih dahulu');
      closeSheet();
      sendWaChatPhoto(target, isGroup, src, cap);
    };
  };
  draw();
}

function bindWaBubbleActions() {
  document.querySelectorAll('.wa-chat-photo').forEach((img) => {
    img.onclick = () => {
      const src = img.currentSrc || img.src;
      if (!src || src === location.href) return toast('Foto masih dimuat...');
      showSheet(`
        <b>Foto WhatsApp</b>
        <div style="display:grid;place-items:center;background:#05070c;border-radius:12px;overflow:hidden;max-height:360px">
          <img src="${src}" style="max-width:100%;max-height:350px;object-fit:contain">
        </div>
        <button class="primary" id="waSavePhotoToGal" style="background:var(--wa-green);color:#06251f" type="button">💾 Simpan ke Galeri</button>
      `);
      $('waSavePhotoToGal').onclick = () => {
        const reqId = 'req-' + Date.now();
        const photo = { id: 'ph-' + Date.now(), requestId: reqId, src, label: 'Foto WhatsApp', time: nowHHMM(), facing: 'rear', zoom: 1, isNew: true };
        state.photos.unshift(photo);
        if (typeof savePhotoToDatabase === 'function') savePhotoToDatabase(photo, 0);
        else saveState();
        closeSheet();
        toast(isCef ? 'Foto disimpan ke Database Galeri!' : 'Foto disimpan ke Galeri!');
      };
    };
  });
  document.querySelectorAll('[data-favstk]').forEach((el) => {
    el.onclick = () => {
      const id = el.dataset.favstk;
      if (!id) return;
      const store = loadWaStickerStore();
      if (store.favs.includes(id)) {
        store.favs = store.favs.filter((x) => x !== id);
        toast('Stiker dihapus dari Favorit');
      } else {
        store.favs.unshift(id);
        store.favs = store.favs.slice(0, 12);
        toast('Stiker disimpan ke Favorit ★');
      }
      saveWaStickerStore(store);
    };
  });
  document.querySelectorAll('[data-waloc]').forEach((b) => {
    b.onclick = () => {
      const [wx, wy, wz] = b.dataset.waloc.split(',').map(Number);
      state.gpsCheckpoint = { name: `Lokasi ${b.dataset.walocname}`, wx, wy, wz: wz || 14 };
      saveState();
      window.cefPhoneBridge.emit('gps:setCheckpoint', { label: state.gpsCheckpoint.name, wx: String(wx), wy: String(wy), wz: String(wz || 14) });
      toast(`GPS diarahkan ke ${b.dataset.walocname}`);
      openApp('Maps');
    };
  });
  document.querySelectorAll('[data-wayt]').forEach((b) => {
    b.onclick = () => {
      ytActiveVideo = { id: b.dataset.wayt, title: b.dataset.wayttitle || 'YouTube Share', channel: 'WhatsApp Share', views: '' };
      openApp('YouTube');
    };
  });
}

function openOrCreateWaChat(name, phone) {
  waTab = 'chat';
  waActiveGroupId = null;
  waActivePeer = phone;
  if (!getAllContacts().some((c) => c.number === phone)) {
    state.customContacts.push({ name, number: phone, bio: 'Dari WhatsApp', online: false });
    saveState();
  }
  openApp('WhatsApp');
}

function renderWhatsApp() {
  // Active Group Chat Room
  if (waActiveGroupId !== null) {
    const grp = state.waGroups.find((g) => Number(g.id) === Number(waActiveGroupId));
    if (!grp) { waActiveGroupId = null; return renderWhatsApp(); }
    const msgs = state.waGroupMsgs.filter((m) => Number(m.groupId) === Number(grp.id));
    const isAdmin = grp.ownerNum === state.profile.phone || (grp.members || []).some((m) => m.number === state.profile.phone && m.admin);

    $('body').innerHTML = `
      <div style="padding:46px 12px 10px;background:var(--wa-panel);display:flex;align-items:center;gap:9px;border-bottom:1px solid #222d34">
        <button class="back" id="waGrpBack" type="button">‹</button>
        <div class="avatar" id="waGrpInfoBtn" style="width:34px;height:34px;background:#0f766e">👥</div>
        <div class="rowmain" id="waGrpInfoText"><b>${esc(grp.name)}</b><p>${Number(grp.memberCount || 1)} anggota</p></div>
        ${isAdmin ? `<button class="pill" id="waGrpAddBtn" type="button">+ Anggota</button>` : ''}
      </div>
      <div class="wa-chat-bg" id="waMsgsBox">
        ${msgs.length ? msgs.map((m) => {
          const mine = m.fromNum === state.profile.phone;
          if (m.type === 'sticker' || m.type === 'stkimg') {
            const favAttr = m.type === 'sticker' ? `data-favstk="${esc(String(m.extra || '').replace(/^stk:/, ''))}"` : '';
            return `<div class="bubble sticker-bubble ${mine ? 'mine' : ''}" ${favAttr} title="Ketuk untuk simpan favorit">${mine ? '' : `<div class="bubble-sender">${esc(m.fromName)}</div>`}${renderWaStickerContent(m)}<span class="bubble-meta">${esc(m.time)} ${mine ? '✓✓' : ''}</span></div>`;
          }
          if (m.type === 'img') {
            const key = String(m.extra || '');
            const isUrl = /^https?:\/\//i.test(key);
            const src = m.localImg || (isUrl ? key : (waStkImgChunks[key] && waStkImgChunks[key].full) || '');
            const cap = m.text && m.text !== '[Foto]' ? `<div style="margin-top:4px">${esc(m.text)}</div>` : '';
            return `<div class="bubble ${mine ? 'mine' : ''}">${mine ? '' : `<div class="bubble-sender">${esc(m.fromName)}</div>`}<img class="wa-chat-photo" ${isUrl ? '' : `data-stkimgid="${esc(key)}"`} src="${src}" alt="Foto" style="width:185px;max-height:220px;object-fit:cover;border-radius:10px;display:block;background:#18232a;cursor:pointer">${cap}<span class="bubble-meta">${esc(m.time)} ${mine ? '✓✓' : ''}</span></div>`;
          }
          return `<div class="bubble ${mine ? 'mine' : ''}">${mine ? '' : `<div class="bubble-sender">${esc(m.fromName)}</div>`}<span>${esc(m.text)}</span><span class="bubble-meta">${esc(m.time)} ${mine ? '✓✓' : ''}</span></div>`;
        }).join('') : `<div class="muted" style="text-align:center;margin-top:24px">Grup dibuat. Mulai percakapan!</div>`}
      </div>
      ${buildWaDrawerHtml()}
      <div class="composer">
        <button class="pill" id="waEmojiToggle" type="button" title="Emoji & Stiker">🏷</button>
        <button class="pill" id="waGrpPhotoBtn" type="button" title="Kirim Foto">📷</button>
        <input id="waGrpInput" placeholder="Pesan ke grup...">
        <button class="send" id="waGrpSend" type="button">➤</button>
      </div>
    `;
    bindWaBubbleActions();
    bindWaDrawerEvents(grp, true);
    $('waGrpPhotoBtn').onclick = () => openWaChatPhotoComposer(grp, true);
    $('waGrpBack').onclick = () => { waDrawerOpen = false; waActiveGroupId = null; renderWhatsApp(); };
    $('waGrpInfoBtn').onclick = () => renderWaGroupInfo(grp, isAdmin);
    $('waGrpInfoText').onclick = () => renderWaGroupInfo(grp, isAdmin);
    if ($('waGrpAddBtn')) $('waGrpAddBtn').onclick = () => openWaAddGroupMember(grp.id);
    const sendGrp = () => {
      const txt = $('waGrpInput').value.trim();
      if (!txt) return;
      $('waGrpInput').value = '';
      if (isCef) {
        window.cefPhoneBridge.emit('phone:waGroupSend', { groupId: grp.id, text: txt });
      } else {
        state.waGroupMsgs.push({ seq: Date.now(), groupId: grp.id, fromNum: state.profile.phone, fromName: state.profile.name, text: txt, time: nowHHMM() });
        renderWhatsApp();
      }
    };
    $('waGrpSend').onclick = sendGrp;
    $('waGrpInput').onkeydown = (e) => { if (e.key === 'Enter') sendGrp(); };
    const box = $('waMsgsBox'); if (box) box.scrollTop = box.scrollHeight;
    return;
  }

  // Active 1-on-1 DM Room
  if (waActivePeer) {
    const conv = getWaConversations().find((c) => c.number === waActivePeer) || { number: waActivePeer, name: waActivePeer, msgs: [] };
    $('body').innerHTML = `
      <div style="padding:46px 12px 10px;background:var(--wa-panel);display:flex;align-items:center;gap:6px;border-bottom:1px solid #222d34">
        <button class="back" id="waRoomBack" type="button">‹</button>
        <div class="avatar" id="waOpenInfo" style="width:34px;height:34px">${esc((conv.name || '?')[0].toUpperCase())}</div>
        <div class="rowmain" id="waOpenInfoText"><b>${esc(conv.name)}</b><p>${esc(conv.number)}</p></div>
        <button class="pill" id="waSendLocBtn" type="button" title="Kirim Lokasi GPS">📍</button>
        <button class="pill" id="waSendMoneyBtn" type="button" title="Kirim Uang">💵</button>
        <button class="pill" id="waVideoCallPeer" type="button" title="Video Call">📹</button>
        <button class="pill" id="waCallPeer" type="button" title="Telepon">☎</button>
      </div>
      <div class="wa-chat-bg" id="waMsgsBox">
        ${conv.msgs.length ? conv.msgs.map(buildWaBubbleHtml).join('') : `<div class="muted" style="text-align:center;margin-top:24px">Mulai percakapan dengan ${esc(conv.name)}</div>`}
      </div>
      ${buildWaDrawerHtml()}
      <div class="composer">
        <button class="pill" id="waEmojiToggle" type="button" title="Emoji & Stiker">🏷</button>
        <button class="pill" id="waDmPhotoBtn" type="button" title="Kirim Foto">📷</button>
        <input id="waMsgInput" placeholder="Pesan">
        <button class="send" id="waMsgSend" type="button">➤</button>
      </div>
    `;
    bindWaBubbleActions();
    bindWaDrawerEvents(conv, false);
    $('waDmPhotoBtn').onclick = () => openWaChatPhotoComposer(conv, false);
    $('waRoomBack').onclick = () => { waDrawerOpen = false; waActivePeer = null; renderWhatsApp(); };
    $('waVideoCallPeer').onclick = () => startCall(conv.name, conv.number, 'video');
    $('waCallPeer').onclick = () => startCall(conv.name, conv.number, 'voice');
    $('waOpenInfo').onclick = () => renderWaPeerInfo(conv);
    $('waOpenInfoText').onclick = () => renderWaPeerInfo(conv);
    $('waSendLocBtn').onclick = () => {
      if (isCef) window.cefPhoneBridge.emit('phone:waSendLoc', { to: conv.number });
      else {
        state.waMsgs.push({
          id: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum: conv.number, toName: conv.name,
          type: 'loc', text: `Lokasi GPS (${state.pos.x.toFixed(1)}, ${state.pos.y.toFixed(1)})`,
          extra: `${state.pos.x.toFixed(2)},${state.pos.y.toFixed(2)},${state.pos.z.toFixed(2)}`, time: nowHHMM()
        });
        renderWhatsApp();
      }
      toast('Lokasi GPS dikirim!');
    };
    $('waSendMoneyBtn').onclick = () => {
      showSheet(`
        <b>Kirim Uang ke ${esc(conv.name)}</b>
        <div class="muted">Saldo Anda: ${money(state.bank.balance)}</div>
        <input class="field" id="waMoneyAmt" type="number" min="1" value="100" placeholder="Nominal ($)">
        <button class="primary" id="waMoneyConfirm" style="background:var(--wa-green);color:#06251f" type="button">Kirim</button>
      `);
      $('waMoneyConfirm').onclick = () => {
        const amt = Math.floor(Number($('waMoneyAmt').value));
        closeSheet();
        if (!amt || amt < 1) return toast('Nominal tidak valid');
        if (isCef) {
          window.cefPhoneBridge.emit('phone:waSendMoney', { to: conv.number, amount: amt });
        } else {
          if (state.bank.balance < amt) return toast('Saldo tidak cukup');
          state.bank.balance -= amt;
          state.waMsgs.push({ id: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum: conv.number, toName: conv.name, type: 'money', text: `Transfer uang sebesar $${amt}`, extra: String(amt), time: nowHHMM() });
          renderWhatsApp();
        }
      };
    };

    const sendNow = () => {
      const val = $('waMsgInput').value.trim();
      if (!val) return;
      $('waMsgInput').value = '';
      sendWaDmText(conv.number, conv.name, val);
    };
    $('waMsgSend').onclick = sendNow;
    $('waMsgInput').onkeydown = (e) => { if (e.key === 'Enter') sendNow(); };
    const box = $('waMsgsBox'); if (box) box.scrollTop = box.scrollHeight;
    return;
  }

  // Main WhatsApp Tabs
  let content = '';
  if (waTab === 'chat') {
    const convs = getWaConversations();
    const groups = state.waGroups || [];
    content = `
      <div style="padding:46px 14px 8px;background:var(--wa-panel);display:flex;justify-content:space-between;align-items:center">
        <button class="back" id="waExit" type="button">‹</button>
        <b style="font-size:17px">${waFilter === 'grup' ? 'Grup' : 'WhatsApp'}</b>
        <button class="pill" id="waNewGroupBtn" type="button">+ Grup</button>
      </div>
      <div style="padding:10px 12px;flex:1;overflow-y:auto">
        <input class="search" id="waSearch" placeholder="Cari kontak atau grup">
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <button class="pill" id="waFilAll" style="background:${waFilter === 'semua' ? 'var(--wa-green)' : '#202c33'};color:${waFilter === 'semua' ? '#06251f' : '#fff'}" type="button">Semua</button>
          <button class="pill" id="waFilGrp" style="background:${waFilter === 'grup' ? 'var(--wa-green)' : '#202c33'};color:${waFilter === 'grup' ? '#06251f' : '#fff'}" type="button">Grup (${groups.length})</button>
        </div>
        <div id="waListContainer">
          ${groups.map((g) => {
            const last = (state.waGroupMsgs || []).filter((m) => Number(m.groupId) === Number(g.id)).slice(-1)[0];
            return `<div class="row wa-list-row" data-wagroup="${g.id}">
              <div class="avatar" style="background:#0f766e">👥</div>
              <div class="rowmain"><b>${esc(g.name)}</b><p>${esc(last ? `${last.fromName}: ${last.text}` : `${Number(g.memberCount || 1)} anggota`)}</p></div>
              <span class="timeago">${esc(last ? last.time : '')}</span>
            </div>`;
          }).join('')}
          ${waFilter === 'semua' ? convs.map((c) => `
            <div class="row wa-list-row" data-wapeer="${esc(c.number)}">
              <div class="avatar" style="${c.number === '911' ? 'background:#dc2626' : ''}">${esc((c.name || '?')[0].toUpperCase())}</div>
              <div class="rowmain"><b>${esc(c.name)}</b><p>${esc(c.lastText)}</p></div>
              <span class="timeago">${esc(c.lastTime)}</span>
            </div>`).join('') : (!groups.length ? '<div class="muted" style="text-align:center;padding:24px 0">Belum ada grup. Ketuk + Grup.</div>' : '')}
        </div>
      </div>`;
  } else if (waTab === 'pembaruan') {
    const myStatuses = state.waStatuses.filter((st) => st.num === state.profile.phone);
    const otherStatuses = state.waStatuses.filter((st) => st.num !== state.profile.phone);
    content = `
      <div style="padding:46px 14px 10px;background:var(--wa-panel);display:flex;justify-content:space-between;align-items:center;gap:6px">
        <button class="back" id="waExit" type="button">‹</button>
        <b style="font-size:17px;flex:1">Pembaruan</b>
        <button class="pill" id="waPhotoStatusBtn" type="button">📷 Foto</button>
        <button class="pill" id="waTextStatusBtn" type="button">✎ Teks</button>
      </div>
      <div style="padding:12px;flex:1;overflow-y:auto">
        <div class="row" id="waMyStatusRow" style="margin-bottom:6px">
          <div class="wa-st-ring" style="${myStatuses.length ? '' : 'border-color:#334155'}">
            <div style="background-image:url('${state.profile.avatar}');background-color:#0f766e">${myStatuses.length ? '' : '+'}</div>
          </div>
          <div class="rowmain">
            <b>Status saya</b>
            <p>${myStatuses.length ? `${myStatuses.length} pembaruan · Ketuk untuk lihat` : 'Ketuk 📷 Foto atau ✎ Teks untuk buat status'}</p>
          </div>
          <button class="pill" id="waAddMyStatus" type="button" style="background:var(--wa-green);color:#06251f">+</button>
        </div>
        <div class="muted" style="margin:10px 0 8px">Pembaruan terkini (${otherStatuses.length})</div>
        ${state.waStatuses.map((st, i) => `
          <div class="row" data-stidx="${i}">
            <div class="wa-st-ring">
              <div style="${st.img ? `background-image:url('${st.img}')` : `background:${esc(st.color || '#0f766e')}`}">${st.img ? '' : esc((st.name || 'S')[0].toUpperCase())}</div>
            </div>
            <div class="rowmain"><b>${esc(st.name)}</b><p>${st.img ? '📷 ' : ''}${esc(st.text || 'Foto')} · ${esc(st.time)}</p></div>
            ${st.num === state.profile.phone ? `<button class="pill" data-delst="${st.id}" type="button">Hapus</button>` : ''}
          </div>`).join('') || '<div class="muted">Belum ada status terbaru.</div>'}
      </div>`;
  } else if (waTab === 'panggilan') {
    content = `
      <div style="padding:46px 14px 10px;background:var(--wa-panel);display:flex;align-items:center;gap:10px">
        <button class="back" id="waExit" type="button">‹</button>
        <b style="font-size:17px">Panggilan</b>
      </div>
      <div style="padding:12px;flex:1;overflow-y:auto">
        ${state.callLog.length ? state.callLog.map((cl) => `
          <div class="row" data-redial="${esc(cl.phone)}" data-redialnm="${esc(cl.name)}">
            <div class="avatar">${esc((cl.name || '?')[0].toUpperCase())}</div>
            <div class="rowmain"><b>${esc(cl.name)}</b><p>${esc(cl.type || 'Keluar')} · ${esc(cl.time)}</p></div>
            <span>📞</span>
          </div>`).join('') : `<div class="muted" style="text-align:center;padding:38px 0">Belum ada panggilan</div>`}
      </div>`;
  } else {
    content = `
      <div style="padding:46px 14px 10px;background:var(--wa-panel);display:flex;align-items:center;gap:10px">
        <button class="back" id="waExit" type="button">‹</button>
        <b style="font-size:17px">Setelan</b>
      </div>
      <div style="padding:12px;flex:1;overflow-y:auto">
        <div class="row">
          <div class="avatar" style="width:52px;height:52px;background-image:url('${state.profile.avatar}')"></div>
          <div class="rowmain"><b>${esc(state.profile.name)}</b><p>${esc(state.profile.phone)}</p></div>
        </div>
        <div class="row" id="waChangePhotoRow"><span>Foto profil</span><span class="muted" style="margin-left:auto">Ganti ›</span></div>
        <div class="row" id="waChangeBioRow"><span>Bio</span><span class="muted" style="margin-left:auto">${esc(state.profile.bio)}</span></div>
        <div class="row"><span>Notifikasi pesan</span><button class="switch ${state.settings.notifEnabled ? 'on' : ''}" id="waNotifSw" style="margin-left:auto" type="button"></button></div>
      </div>`;
  }

  $('body').innerHTML = `${content}
    <nav class="app-bottom-nav">
      <button type="button" class="${waTab === 'chat' ? 'active' : ''}" data-watab="chat">💬<span>Chat</span></button>
      <button type="button" class="${waTab === 'pembaruan' ? 'active' : ''}" data-watab="pembaruan">◎<span>Pembaruan</span></button>
      <button type="button" class="${waTab === 'panggilan' ? 'active' : ''}" data-watab="panggilan">☎<span>Panggilan</span></button>
      <button type="button" class="${waTab === 'setelan' ? 'active' : ''}" data-watab="setelan">⚙<span>Setelan</span></button>
    </nav>`;

  if ($('waExit')) $('waExit').onclick = () => closeApp();
  document.querySelectorAll('[data-watab]').forEach((b) => { b.onclick = () => { waTab = b.dataset.watab; renderWhatsApp(); }; });
  if ($('waFilAll')) $('waFilAll').onclick = () => { waFilter = 'semua'; renderWhatsApp(); };
  if ($('waFilGrp')) $('waFilGrp').onclick = () => { waFilter = 'grup'; renderWhatsApp(); };
  if ($('waSearch')) {
    $('waSearch').oninput = (e) => {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll('.wa-list-row').forEach((r) => { r.style.display = r.innerText.toLowerCase().includes(q) ? 'flex' : 'none'; });
    };
  }
  document.querySelectorAll('[data-wapeer]').forEach((el) => {
    el.onclick = () => { waActivePeer = el.dataset.wapeer; renderWhatsApp(); };
  });
  document.querySelectorAll('[data-wagroup]').forEach((el) => {
    el.onclick = () => { waActiveGroupId = Number(el.dataset.wagroup); renderWhatsApp(); };
  });
  document.querySelectorAll('[data-redial]').forEach((el) => {
    el.onclick = () => startCall(el.dataset.redialnm, el.dataset.redial);
  });

  if ($('waNewGroupBtn')) {
    $('waNewGroupBtn').onclick = () => {
      showSheet(`<b>Buat Grup WhatsApp</b><input class="field" id="grpName" maxlength="31" placeholder="Nama grup"><button class="primary" id="grpCreateBtn" style="background:var(--wa-green);color:#06251f" type="button">Buat Grup</button>`);
      $('grpCreateBtn').onclick = () => {
        const name = $('grpName').value.trim();
        if (!name) return toast('Isi nama grup');
        closeSheet();
        if (isCef) {
          window.cefPhoneBridge.emit('phone:waGroupCreate', { name });
        } else {
          const id = Date.now();
          state.waGroups.unshift({ id, name, ownerNum: state.profile.phone, memberCount: 1, members: [{ name: state.profile.name, number: state.profile.phone, admin: true }] });
          waActiveGroupId = id;
          renderWhatsApp();
        }
      };
    };
  }

  if ($('waMyStatusRow')) {
    $('waMyStatusRow').onclick = (e) => {
      if (e.target.id === 'waAddMyStatus') return;
      const idx = state.waStatuses.findIndex((s) => s.num === state.profile.phone);
      if (idx >= 0) openWaStatusViewer(idx);
      else openWaPhotoStatusComposer();
    };
  }
  if ($('waAddMyStatus')) $('waAddMyStatus').onclick = openWaPhotoStatusComposer;
  if ($('waPhotoStatusBtn')) $('waPhotoStatusBtn').onclick = openWaPhotoStatusComposer;

  if ($('waTextStatusBtn')) {
    $('waTextStatusBtn').onclick = () => {
      showSheet(`
        <b>Ketik Status WhatsApp</b>
        <textarea class="field" id="waStText" rows="3" placeholder="Apa yang terjadi di kota?"></textarea>
        <select class="field" id="waStColor">
          <option value="#0f766e">Emerald</option>
          <option value="#1d4ed8">Blue</option>
          <option value="#7e22ce">Purple</option>
          <option value="#be123c">Rose</option>
        </select>
        <button class="primary" id="waStPost" style="background:var(--wa-green);color:#06251f" type="button">Bagikan</button>
      `);
      $('waStPost').onclick = () => {
        const text = $('waStText').value.trim();
        const color = $('waStColor').value;
        if (!text) return;
        closeSheet();
        if (isCef) {
          window.cefPhoneBridge.emit('phone:waPostStatus', { text, color });
        } else {
          state.waStatuses.unshift({ id: Date.now(), num: state.profile.phone, name: state.profile.name, text, color, img: '', time: nowHHMM() });
          renderWhatsApp();
        }
      };
    };
  }

  document.querySelectorAll('[data-stidx]').forEach((el) => {
    el.onclick = (e) => {
      if (e.target.dataset.delst) return;
      openWaStatusViewer(Number(el.dataset.stidx));
    };
  });
  document.querySelectorAll('[data-delst]').forEach((btn) => {
    btn.onclick = () => {
      const sid = Number(btn.dataset.delst);
      if (isCef) window.cefPhoneBridge.emit('phone:waDelStatus', { id: sid });
      else { state.waStatuses = state.waStatuses.filter((s) => Number(s.id) !== sid); renderWhatsApp(); }
    };
  });
  if ($('waChangePhotoRow')) {
    $('waChangePhotoRow').onclick = () => {
      showSheet(`<b>Foto profil</b><div class="photogrid">${state.photos.map((p, i) => `<div class="photo-tile" data-waav="${i}" style="background-image:url('${p.src}')"></div>`).join('')}</div>`);
      document.querySelectorAll('[data-waav]').forEach((el) => {
        el.onclick = () => { state.profile.avatar = state.photos[Number(el.dataset.waav)].src; saveState(); closeSheet(); toast('Foto profil diperbarui'); renderWhatsApp(); };
      });
    };
  }
  if ($('waChangeBioRow')) {
    $('waChangeBioRow').onclick = () => {
      showSheet(`<b>Ubah Bio</b><input class="field" id="newWaBio" value="${esc(state.profile.bio)}"><button class="primary" id="saveWaBio" type="button">Simpan</button>`);
      $('saveWaBio').onclick = () => {
        state.profile.bio = $('newWaBio').value.trim() || 'Belum ada bio';
        saveState();
        window.cefPhoneBridge.emit('x:updateProfile', { bio: state.profile.bio });
        closeSheet(); renderWhatsApp();
      };
    };
  }
  if ($('waNotifSw')) {
    $('waNotifSw').onclick = () => {
      state.settings.notifEnabled = !state.settings.notifEnabled;
      saveState(); pushSettingsToPawn(); renderWhatsApp();
    };
  }
}

function sendWaDmText(toNum, toName, text) {
  if (isCef) {
    window.cefPhoneBridge.emit('phone:waSend', { to: toNum, text, type: 'text', extra: '' });
  } else {
    state.waMsgs.push({ id: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum, toName, type: 'text', text, extra: '', time: nowHHMM() });
    renderWhatsApp();
  }
}

function openWaAddGroupMember(groupId) {
  const options = getAllContacts().filter((c) => c.online && !c.system);
  if (!options.length) return toast('Tidak ada pemain online lain.');
  showSheet(`
    <b>Tambah Anggota Grup</b>
    <select class="field" id="waGrpAddSel">${options.map((c) => `<option value="${esc(c.number)}">${esc(c.name)} (${esc(c.number)})</option>`).join('')}</select>
    <button class="primary" id="waGrpAddConfirm" style="background:var(--wa-green);color:#06251f" type="button">Tambah</button>
  `);
  $('waGrpAddConfirm').onclick = () => {
    const number = $('waGrpAddSel').value;
    closeSheet();
    window.cefPhoneBridge.emit('phone:waGroupAdd', { groupId, number });
  };
}

function renderWaPeerInfo(conv) {
  showSheet(`
    <b>Info Kontak</b>
    <div style="text-align:center;margin:6px 0">
      <div class="avatar" style="width:54px;height:54px;margin:0 auto 6px">${esc((conv.name || '?')[0].toUpperCase())}</div>
      <b>${esc(conv.name)}</b>
      <div class="muted">${esc(conv.number)}</div>
    </div>
    <button class="primary" id="waInfoCall" type="button">Telepon</button>
    <button class="pill" id="waInfoVc" style="background:var(--wa-green);color:#06251f" type="button">📹 Video Call</button>
  `);
  $('waInfoCall').onclick = () => { closeSheet(); startCall(conv.name, conv.number, 'voice'); };
  $('waInfoVc').onclick = () => { closeSheet(); startCall(conv.name, conv.number, 'video'); };
}

function compressWaStatusImage(srcUrl, cb) {
  const img = new Image();
  img.onload = () => {
    const maxW = 240;
    const maxH = 320;
    const scale = Math.min(1, maxW / Math.max(1, img.width), maxH / Math.max(1, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    let q = 0.62;
    let out = c.toDataURL('image/jpeg', q);
    while (out.length > 15500 && q > 0.25) {
      q -= 0.1;
      out = c.toDataURL('image/jpeg', q);
    }
    cb(out);
  };
  img.onerror = () => cb(srcUrl);
  img.src = srcUrl;
}

function openWaPhotoStatusComposer() {
  let selectedImg = (state.photos[0] && state.photos[0].src) || '';
  const renderComposer = () => {
    showSheet(`
      <b>Upload Status Gambar WhatsApp</b>
      <div id="waStImgPrev" style="height:150px;border-radius:14px;background:#0b141a center/contain no-repeat;border:1px solid #ffffff22;display:grid;place-items:center;overflow:hidden">
        ${selectedImg ? `<img src="${esc(selectedImg)}" style="max-width:100%;max-height:100%;object-fit:contain">` : '<span class="muted">Pilih gambar di bawah</span>'}
      </div>
      <div style="display:flex;gap:6px">
        <label class="pill" style="flex:1;text-align:center;cursor:pointer">📁 Pilih File / F8<input type="file" accept="image/*" id="waStFileInp" style="display:none"></label>
      </div>
      <input class="field" id="waStImgUrl" placeholder="Atau tempel URL gambar https://..." value="${esc(/^https?:\/\//i.test(selectedImg) ? selectedImg : '')}" style="margin-bottom:4px">
      <div class="muted">Atau pilih dari Galeri HP:</div>
      <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px">
        ${state.photos.slice(0, 8).map((p, i) => `<button type="button" data-wastgal="${i}" style="width:46px;height:58px;flex:none;border-radius:8px;background:url('${p.src}') center/cover;border:${selectedImg === p.src ? '2px solid #25d366' : '1px solid #ffffff30'}"></button>`).join('')}
      </div>
      <input class="field" id="waStCaption" placeholder="Tambahkan keterangan (caption)..." style="margin-bottom:4px">
      <button class="primary" id="waStUploadBtn" style="background:var(--wa-green);color:#06251f" type="button">Kirim Status</button>
    `);

    document.querySelectorAll('[data-wastgal]').forEach((b) => {
      b.onclick = () => {
        selectedImg = state.photos[Number(b.dataset.wastgal)].src;
        renderComposer();
      };
    });
    $('waStImgUrl').oninput = (e) => {
      const val = e.target.value.trim();
      if (/^https?:\/\/[^\s]+$/i.test(val)) {
        selectedImg = val;
        const prev = $('waStImgPrev');
        if (prev) prev.innerHTML = `<img src="${esc(val)}" style="max-width:100%;max-height:100%;object-fit:contain">`;
      }
    };
    $('waStFileInp').onchange = (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !/^image\//.test(file.type)) return;
      const reader = new FileReader();
      reader.onload = () => {
        compressWaStatusImage(reader.result, (compressed) => {
          selectedImg = compressed;
          renderComposer();
        });
      };
      reader.readAsDataURL(file);
    };
    $('waStUploadBtn').onclick = () => {
      const urlVal = ($('waStImgUrl')?.value || '').trim();
      const rawImg = /^https?:\/\/[^\s]+$/i.test(urlVal) ? urlVal : selectedImg;
      const text = ($('waStCaption')?.value || '').trim();
      if (!rawImg && !text) return toast('Pilih gambar atau tulis caption');
      closeSheet();

      const publish = (finalImg) => {
        if (isCef) {
          if (finalImg && !/^https?:\/\//i.test(finalImg)) {
            const uploadId = 'st' + Date.now().toString(36);
            const chunkSize = 1800;
            const total = Math.ceil(finalImg.length / chunkSize);
            for (let i = 0; i < total; i++) {
              window.cefPhoneBridge.emit('phone:waStatusImgChunk', {
                uploadId,
                idx: i,
                total,
                data: finalImg.slice(i * chunkSize, (i + 1) * chunkSize)
              });
            }
            window.cefPhoneBridge.emit('phone:waPostStatus', { text, color: '#0f766e', uploadId });
          } else {
            window.cefPhoneBridge.emit('phone:waPostStatus', { text, color: '#0f766e', img: finalImg || '' });
          }
          toast('Status gambar dikirim!');
        } else {
          state.waStatuses.unshift({
            id: Date.now(), num: state.profile.phone, name: state.profile.name,
            text, color: '#0f766e', img: finalImg || '', time: nowHHMM()
          });
          toast('Status gambar dibagikan!');
          renderWhatsApp();
        }
      };

      if (rawImg && rawImg.startsWith('data:') && rawImg.length > 15500) {
        compressWaStatusImage(rawImg, publish);
      } else {
        publish(rawImg);
      }
    };
  };
  renderComposer();
}

function openWaStatusViewer(startIdx) {
  const list = state.waStatuses || [];
  if (!list.length) return;
  let idx = Math.max(0, Math.min(list.length - 1, Number(startIdx) || 0));
  const st = list[idx];
  const isMine = st.num === state.profile.phone;

  $('sheetRoot').innerHTML = `
    <div class="wa-st-viewer" id="waStViewer">
      <div>
        <div class="wa-st-bars">
          ${list.map((_, i) => `<span class="${i < idx ? 'done' : i === idx ? 'active' : ''}"></span>`).join('')}
        </div>
        <div style="display:flex;align-items:center;gap:9px">
          <button class="back" id="waStClose" type="button">‹</button>
          <div class="avatar" style="width:34px;height:34px;background:${esc(st.color || '#0f766e')}">${esc((st.name || 'S')[0].toUpperCase())}</div>
          <div class="rowmain"><b>${esc(st.name)}</b><p>${esc(st.time)}</p></div>
          ${isMine ? `<button class="btn-danger" id="waStViewDel" style="padding:6px 10px;font-size:11px" type="button">Hapus</button>` : ''}
        </div>
      </div>
      <div class="wa-st-stage" style="${st.img ? '' : `background:${esc(st.color || '#0f766e')}`}">
        ${st.img
          ? `<img src="${esc(st.img)}" alt="Status">${st.text ? `<div class="wa-st-caption">${esc(st.text)}</div>` : ''}`
          : `<div style="padding:24px;text-align:center;font-size:18px;font-weight:700">${esc(st.text)}</div>`}
        ${list.length > 1 ? `<button class="pv-nav prev" id="waStPrev" type="button">‹</button><button class="pv-nav next" id="waStNext" type="button">›</button>` : ''}
      </div>
      ${!isMine ? `
        <div class="composer" style="padding:8px 0 0;background:transparent;border-top:0">
          <input id="waStReplyInp" placeholder="Balas status ${esc(st.name)}...">
          <button class="send" id="waStReplySend" type="button">➤</button>
        </div>` : '<div class="muted" style="text-align:center">Status Anda · Ketuk panah untuk navigasi</div>'}
    </div>
  `;

  $('waStClose').onclick = closeSheet;
  if ($('waStPrev')) $('waStPrev').onclick = () => openWaStatusViewer((idx - 1 + list.length) % list.length);
  if ($('waStNext')) $('waStNext').onclick = () => openWaStatusViewer((idx + 1) % list.length);
  if ($('waStViewDel')) {
    $('waStViewDel').onclick = () => {
      closeSheet();
      if (isCef) window.cefPhoneBridge.emit('phone:waDelStatus', { id: Number(st.id) });
      else { state.waStatuses = state.waStatuses.filter((x) => Number(x.id) !== Number(st.id)); renderWhatsApp(); }
    };
  }
  if ($('waStReplySend')) {
    const reply = () => {
      const txt = $('waStReplyInp').value.trim();
      if (!txt) return;
      closeSheet();
      sendWaDmText(st.num, st.name, `[Balas Status] ${txt}`);
      toast(`Balasan dikirim ke ${st.name}`);
    };
    $('waStReplySend').onclick = reply;
    $('waStReplyInp').onkeydown = (e) => { if (e.key === 'Enter') reply(); };
  }
}

function renderWaGroupInfo(grp, isAdmin) {
  const members = grp.members || [];
  showSheet(`
    <b>Info Grup · ${esc(grp.name)}</b>
    <div class="muted">${Number(grp.memberCount || members.length)} anggota</div>
    ${members.map((m) => `
      <div class="row" style="justify-content:space-between">
        <span>${esc(m.name)} ${m.admin ? '<small style="color:#25d366">(Admin)</small>' : ''}</span>
        ${isAdmin && m.number !== state.profile.phone && m.number !== grp.ownerNum ? `
          <span style="display:flex;gap:4px">
            ${!m.admin ? `<button class="pill" data-grppro="${esc(m.number)}" type="button">Admin</button>` : ''}
            <button class="btn-danger" data-grpkick="${esc(m.number)}" style="padding:5px 8px;font-size:10px" type="button">Kick</button>
          </span>` : ''}
      </div>`).join('')}
    <button class="btn-danger" id="waLeaveGrp" type="button">Keluar dari grup</button>
  `);
  document.querySelectorAll('[data-grppro]').forEach((b) => {
    b.onclick = () => { closeSheet(); window.cefPhoneBridge.emit('phone:waGroupPromote', { groupId: grp.id, number: b.dataset.grppro }); };
  });
  document.querySelectorAll('[data-grpkick]').forEach((b) => {
    b.onclick = () => { closeSheet(); window.cefPhoneBridge.emit('phone:waGroupKick', { groupId: grp.id, number: b.dataset.grpkick }); };
  });
  $('waLeaveGrp').onclick = () => {
    closeSheet();
    window.cefPhoneBridge.emit('phone:waGroupLeave', { groupId: grp.id });
    if (!isCef) { state.waGroups = state.waGroups.filter((g) => g.id !== grp.id); waActiveGroupId = null; renderWhatsApp(); }
  };
}
