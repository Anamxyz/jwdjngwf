/* ============================================================================
 * 05-social-apps.js -- X Social, Yellow Pages, Kontak & AirDrop
 * ============================================================================ */
'use strict';

function renderX() {
  const colors = ['', '#0ea5e9', '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444'];
  let mainHtml = '';

  if (xSubView === 'feed') {
    const posts = [...state.xPosts].sort((a, b) => Number(b.id) - Number(a.id));
    const list = xTab === 'following' ? posts.filter((p) => p.author === state.profile.name) : posts;
    mainHtml = `
      <div style="padding:46px 14px 8px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #27272a">
        <button class="back" id="xBackHome" type="button">‹</button>
        <b style="font-size:16px">𝕏</b>
        <button class="pill" id="xOpenCompose" type="button">+</button>
      </div>
      <div class="tabs" style="margin:8px 12px;background:#18181b">
        <button type="button" class="${xTab === 'foryou' ? 'sel' : ''}" id="xTabForYou">Untuk Anda</button>
        <button type="button" class="${xTab === 'following' ? 'sel' : ''}" id="xTabFollow">Postingan Saya</button>
      </div>
      <div style="flex:1;overflow-y:auto;padding:0 12px">
        ${list.map((p) => `
          <div style="border-bottom:1px solid #27272a;padding:10px 0">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
              <div class="avatar" style="width:28px;height:28px">${esc((p.author || '?')[0].toUpperCase())}</div>
              <b style="font-size:12.5px">${esc(p.author)}</b>
              <span class="muted">@${esc(p.handle || '')} · ${esc(p.time)}</span>
              ${p.canDelete || (!isCef && p.author === state.profile.name) ? `<button type="button" data-xdel="${p.id}" title="Hapus Post" style="margin-left:auto;color:#f87171;font-size:12px">🗑</button>` : ''}
            </div>
            ${p.bg ? `<div style="background:${esc(p.bg)};color:#fff;padding:24px 14px;border-radius:14px;text-align:center;font-weight:700;margin-bottom:6px">${esc(p.text)}</div>` : `<div style="font-size:13px;margin-bottom:6px">${esc(p.text)}</div>`}
            ${p.photo ? `<img src="${esc(p.photo)}" data-zoomimg="${esc(p.photo)}" alt="Post" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin-bottom:6px;cursor:pointer">` : ''}
            <div style="display:flex;gap:16px;font-size:12px;color:#94a3b8">
              <button type="button" data-xlike="${p.id}" style="color:${p.liked ? '#f43f5e' : '#94a3b8'}">${p.liked ? '♥' : '♡'} ${Number(p.likes || 0)}</button>
              <button type="button" data-xcom="${p.id}" style="color:#94a3b8">💬 ${(p.comments || []).length}</button>
            </div>
          </div>`).join('') || '<div class="muted" style="text-align:center;padding:28px 0">Belum ada postingan.</div>'}
      </div>`;
  } else if (xSubView === 'compose') {
    mainHtml = `
      <div style="padding:46px 14px 10px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #27272a">
        <button class="back" id="xCancelCompose" type="button">‹</button>
        <b style="font-size:14px">Postingan baru</b>
        <button class="primary" id="xPublishPost" style="padding:6px 12px;font-size:11.5px" type="button">Bagikan</button>
      </div>
      <div style="flex:1;overflow-y:auto;padding:12px">
        <textarea class="field" id="xDraftText" rows="4" style="background:${xDraftBg || '#18181b'};color:#fff" placeholder="Apa yang sedang terjadi di kota?"></textarea>
        <div class="muted">WARNA LATAR</div>
        <div class="swatches">
          ${colors.map((c) => `<button type="button" class="swatch ${xDraftBg === c ? 'active' : ''}" data-xcol="${c}" style="background:${c || '#18181b'}"></button>`).join('')}
        </div>
        <input class="field" id="xPhotoUrl" value="${esc(/^https?:\/\//i.test(xDraftPhoto) ? xDraftPhoto : '')}" placeholder="URL Foto (opsional https://...)">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">
          <label class="pill" style="text-align:center;cursor:pointer">📁 Import Foto<input type="file" accept="image/*" id="xImportFile" style="display:none"></label>
          <button class="pill" id="xOpenCamBtn" type="button">📷 Buka Kamera</button>
        </div>
        ${xDraftPhoto ? `<div style="position:relative;margin-bottom:8px;border-radius:12px;overflow:hidden;border:1px solid #38bdf8">
          <img src="${esc(xDraftPhoto)}" alt="Preview" style="width:100%;max-height:170px;object-fit:cover;display:block">
          <button type="button" id="xClearDraftPhoto" style="position:absolute;top:6px;right:6px;background:#000000cc;color:#fff;border-radius:999px;padding:3px 8px;font-size:11px;font-weight:700">✕ Hapus</button>
        </div>` : ''}
        <div class="muted" style="margin-bottom:6px">PILIH DARI GALERI (SIAP UPLOAD)</div>
        <div class="photogrid">
          ${state.photos.map((p, i) => `<div class="photo-tile" data-xgal="${i}" style="background-image:url('${p.src}');border:${xDraftPhoto === p.src ? '2px solid #38bdf8' : 'none'}"></div>`).join('')}
        </div>
      </div>`;
  } else if (xSubView === 'profile') {
    mainHtml = `
      <div style="padding:46px 14px 10px;display:flex;align-items:center;gap:10px;border-bottom:1px solid #27272a">
        <button class="back" id="xProfBack" type="button">‹</button>
        <b style="font-size:15px">Profil X</b>
      </div>
      <div style="padding:16px;flex:1">
        <div class="avatar" style="width:62px;height:62px;margin-bottom:10px;background-image:url('${state.profile.avatar}')"></div>
        <b style="font-size:16px">${esc(state.profile.name)}</b>
        <div class="muted" style="margin:4px 0 12px">${esc(state.profile.bio)}</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn-dark" id="xEditBioBtn" type="button">Ubah Bio</button>
          <button class="primary" id="xAvatarBtn" type="button">Ganti foto profil</button>
        </div>
      </div>`;
  } else if (xSubView === 'chat') {
    const peers = getAllContacts().filter((c) => !c.system);
    mainHtml = `
      <div style="padding:46px 14px 10px;display:flex;align-items:center;gap:10px;border-bottom:1px solid #27272a">
        <button class="back" id="xDmBack" type="button">‹</button>
        <b style="font-size:15px">Direct Messages</b>
      </div>
      <div style="padding:10px;flex:1;overflow-y:auto">
        ${peers.map((c) => {
          const msgs = state.xDms.filter((m) => m.fromNum === c.number || m.toNum === c.number);
          const last = msgs[msgs.length - 1];
          return `<div class="row" data-xdm="${esc(c.number)}" data-xdmname="${esc(c.name)}">
            <div class="avatar">${esc((c.name || '?')[0].toUpperCase())}</div>
            <div class="rowmain"><b>${esc(c.name)}</b><p>${esc(last ? last.text : 'Ketuk untuk kirim DM')}</p></div>
          </div>`;
        }).join('') || '<div class="muted" style="padding:20px;text-align:center">Belum ada pengguna online.</div>'}
      </div>`;
  } else if (xSubView === 'dmroom' && xActiveDmPeer) {
    const msgs = state.xDms.filter((m) => m.fromNum === xActiveDmPeer.number || m.toNum === xActiveDmPeer.number);
    mainHtml = `
      <div style="padding:46px 14px 10px;display:flex;align-items:center;gap:10px;border-bottom:1px solid #27272a">
        <button class="back" id="xDmRoomBack" type="button">‹</button>
        <b style="font-size:14px">${esc(xActiveDmPeer.name)}</b>
      </div>
      <div style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:6px">
        ${msgs.map((m) => {
          const mine = m.fromNum === state.profile.phone;
          return `<div class="bubble ${mine ? 'mine' : ''}" style="${mine ? 'background:#0ea5e9' : 'background:#27272a'}">${esc(m.text)}<span class="bubble-meta">${esc(m.time || '')}</span></div>`;
        }).join('')}
      </div>
      <div class="composer" style="background:#000">
        <input id="xDmInput" placeholder="Kirim pesan...">
        <button class="send" id="xDmSend" style="background:#0ea5e9;color:#fff" type="button">↑</button>
      </div>`;
  }

  $('body').innerHTML = `${mainHtml}
    <nav class="app-bottom-nav">
      <button type="button" class="${xSubView === 'feed' ? 'active' : ''}" id="xNavFeed">⌂<span>Beranda</span></button>
      <button type="button" class="${xSubView === 'compose' ? 'active' : ''}" id="xNavCompose">＋<span>Post</span></button>
      <button type="button" class="${xSubView === 'chat' || xSubView === 'dmroom' ? 'active' : ''}" id="xNavChat">✉<span>Chat</span></button>
      <button type="button" class="${xSubView === 'profile' ? 'active' : ''}" id="xNavProf">◉<span>Profil</span></button>
    </nav>`;

  if ($('xBackHome')) $('xBackHome').onclick = () => closeApp();
  if ($('xOpenCompose')) $('xOpenCompose').onclick = () => { xSubView = 'compose'; renderX(); };
  if ($('xTabForYou')) $('xTabForYou').onclick = () => { xTab = 'foryou'; renderX(); };
  if ($('xTabFollow')) $('xTabFollow').onclick = () => { xTab = 'following'; renderX(); };
  document.querySelectorAll('[data-xlike]').forEach((b) => {
    b.onclick = () => {
      const id = Number(b.dataset.xlike);
      if (isCef) window.cefPhoneBridge.emit('x:like', { id });
      else {
        const p = state.xPosts.find((x) => Number(x.id) === id);
        if (p) { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; renderX(); }
      }
    };
  });
  document.querySelectorAll('[data-xcom]').forEach((b) => {
    b.onclick = () => {
      const id = Number(b.dataset.xcom);
      const p = state.xPosts.find((x) => Number(x.id) === id);
      if (!p) return;
      showSheet(`
        <b>Komentar</b>
        <div style="max-height:170px;overflow-y:auto">${(p.comments || []).map((c) => `<div style="font-size:12px;margin-bottom:5px"><b>@${esc(c.author)}</b> ${esc(c.text)}</div>`).join('') || '<div class="muted">Belum ada komentar.</div>'}</div>
        <input class="field" id="xComInp" placeholder="Tulis balasan...">
        <button class="primary" id="xComSend" type="button">Kirim</button>
      `);
      $('xComSend').onclick = () => {
        const text = $('xComInp').value.trim();
        if (!text) return;
        closeSheet();
        if (isCef) window.cefPhoneBridge.emit('x:comment', { id, text });
        else { p.comments = p.comments || []; p.comments.push({ author: state.profile.name, text }); renderX(); }
      };
    };
  });
  document.querySelectorAll('[data-xdel]').forEach((b) => {
    b.onclick = () => {
      const id = Number(b.dataset.xdel);
      if (isCef) {
        window.cefPhoneBridge.emit('x:deletePost', { id });
      }
      state.xPosts = state.xPosts.filter((x) => Number(x.id) !== id);
      toast('Postingan dihapus');
      renderX();
    };
  });
  document.querySelectorAll('[data-zoomimg]').forEach((img) => {
    img.onclick = () => {
      const src = img.dataset.zoomimg;
      showSheet(`<img src="${esc(src)}" style="width:100%;max-height:320px;object-fit:contain;border-radius:12px;margin-bottom:8px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
          <button class="primary" id="xSaveToGalBtn" type="button">💾 Simpan ke Galeri</button>
          <button class="pill" id="xCloseZoomBtn" type="button">Tutup</button>
        </div>`);
      $('xCloseZoomBtn').onclick = closeSheet;
      $('xSaveToGalBtn').onclick = () => {
        const photo = {
          id: 'ph-' + Date.now(),
          requestId: 'req-' + Date.now(),
          src,
          label: 'Dari 𝕏',
          time: nowHHMM(),
          facing: 'rear',
          zoom: 1,
          isNew: true
        };
        state.photos.unshift(photo);
        if (typeof savePhotoToDatabase === 'function') savePhotoToDatabase(photo, 0);
        saveState();
        closeSheet();
        toast(isCef ? 'Disimpan ke Database Galeri!' : 'Foto disimpan ke Galeri!');
      };
    };
  });
  if ($('xCancelCompose')) $('xCancelCompose').onclick = () => { xSubView = 'feed'; renderX(); };
  if ($('xOpenCamBtn')) $('xOpenCamBtn').onclick = () => openApp('Kamera');
  if ($('xClearDraftPhoto')) $('xClearDraftPhoto').onclick = () => { xDraftPhoto = ''; renderX(); };
  if ($('xImportFile')) {
    $('xImportFile').onchange = (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !/^image\//.test(file.type)) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof compressForServer === 'function') {
          compressForServer(reader.result, 26800, (compressed) => {
            xDraftPhoto = compressed;
            renderX();
          });
        } else {
          xDraftPhoto = reader.result;
          renderX();
        }
      };
      reader.readAsDataURL(file);
    };
  }
  document.querySelectorAll('[data-xcol]').forEach((b) => { b.onclick = () => { xDraftBg = b.dataset.xcol; renderX(); }; });
  document.querySelectorAll('[data-xgal]').forEach((b) => {
    b.onclick = () => {
      const p = state.photos[Number(b.dataset.xgal)];
      xDraftPhoto = xDraftPhoto === p.src ? '' : p.src;
      renderX();
    };
  });
  if ($('xPublishPost')) {
    $('xPublishPost').onclick = () => {
      const text = $('xDraftText').value.trim();
      const urlInp = ($('xPhotoUrl')?.value || '').trim();
      const rawPhoto = /^https?:\/\/[^\s]+$/i.test(urlInp) ? urlInp : xDraftPhoto;
      const bg = xDraftBg;
      if (!text && !rawPhoto) return toast('Isi teks atau pilih foto');

      const finishReset = () => {
        xDraftBg = ''; xDraftPhoto = ''; xSubView = 'feed';
        toast('Postingan dibagikan!');
        renderX();
      };

      if (isCef) {
        if (rawPhoto && rawPhoto.startsWith('data:image/')) {
          toast('Mengunggah foto ke 𝕏...');
          const doSend = (compressed) => {
            uploadChunkedImage('x:photoChunk', 'x:createPost', compressed, { text, bg });
            finishReset();
          };
          if (typeof compressForServer === 'function' && rawPhoto.length > 26800) {
            compressForServer(rawPhoto, 26800, doSend);
          } else {
            doSend(rawPhoto);
          }
          return;
        }
        const safeUrl = /^https?:\/\/[^\s]+$/i.test(rawPhoto) ? rawPhoto : '';
        window.cefPhoneBridge.emit('x:createPost', { text, bg, photo: safeUrl });
        finishReset();
      } else {
        state.xPosts.unshift({ id: Date.now(), author: state.profile.name, handle: 'warga', text, bg, photo: rawPhoto || '', likes: 0, liked: false, canDelete: true, time: nowHHMM(), comments: [] });
        finishReset();
      }
    };
  }
  if ($('xProfBack')) $('xProfBack').onclick = () => { xSubView = 'feed'; renderX(); };
  if ($('xEditBioBtn')) {
    $('xEditBioBtn').onclick = () => {
      showSheet(`<b>Ubah Bio</b><input class="field" id="xNewBio" value="${esc(state.profile.bio)}"><button class="primary" id="xSaveBio" type="button">Simpan</button>`);
      $('xSaveBio').onclick = () => {
        state.profile.bio = $('xNewBio').value.trim() || 'Belum ada bio';
        saveState();
        window.cefPhoneBridge.emit('x:updateProfile', { bio: state.profile.bio });
        closeSheet(); renderX();
      };
    };
  }
  if ($('xAvatarBtn')) {
    $('xAvatarBtn').onclick = () => {
      showSheet(`<b>PILIH FOTO</b><div class="photogrid">${state.photos.map((p, i) => `<div class="photo-tile" data-xav="${i}" style="background-image:url('${p.src}')"></div>`).join('')}</div>`);
      document.querySelectorAll('[data-xav]').forEach((el) => {
        el.onclick = () => { state.profile.avatar = state.photos[Number(el.dataset.xav)].src; saveState(); closeSheet(); renderX(); };
      });
    };
  }
  if ($('xDmBack')) $('xDmBack').onclick = () => { xSubView = 'feed'; renderX(); };
  document.querySelectorAll('[data-xdm]').forEach((el) => {
    el.onclick = () => { xActiveDmPeer = { number: el.dataset.xdm, name: el.dataset.xdmname }; xSubView = 'dmroom'; renderX(); };
  });
  if ($('xDmRoomBack')) $('xDmRoomBack').onclick = () => { xSubView = 'chat'; renderX(); };
  if ($('xDmSend')) {
    const sendDm = () => {
      const text = $('xDmInput').value.trim();
      if (!text) return;
      $('xDmInput').value = '';
      if (isCef) window.cefPhoneBridge.emit('x:dm', { to: xActiveDmPeer.number, text });
      else {
        state.xDms.push({ seq: Date.now(), fromNum: state.profile.phone, fromName: state.profile.name, toNum: xActiveDmPeer.number, toName: xActiveDmPeer.name, text, time: nowHHMM() });
        renderX();
      }
    };
    $('xDmSend').onclick = sendDm;
    $('xDmInput').onkeydown = (e) => { if (e.key === 'Enter') sendDm(); };
  }
  $('xNavFeed').onclick = () => { xSubView = 'feed'; renderX(); };
  $('xNavCompose').onclick = () => { xSubView = 'compose'; renderX(); };
  $('xNavChat').onclick = () => { xSubView = 'chat'; renderX(); };
  $('xNavProf').onclick = () => { xSubView = 'profile'; renderX(); };
}

function renderYellow(tab = 'post') {
  $('body').innerHTML = `
    <div class="tabs">
      <button type="button" class="${tab === 'post' ? 'sel' : ''}" id="ylTabPost">Pasang Iklan</button>
      <button type="button" class="${tab === 'list' ? 'sel' : ''}" id="ylTabList">Iklan (${state.yellowAds.length})</button>
    </div>
    ${tab === 'post' ? `
      <div class="card">
        <textarea class="field" id="ylText" rows="5" placeholder="Tulis iklan Anda..."></textarea>
        <div class="muted" style="margin-bottom:10px">CP: ${esc(state.profile.name)} | Ph: ${esc(state.profile.phone)}</div>
        <button class="btn-dark" id="ylPublish" style="width:100%" type="button">Pasang Iklan</button>
      </div>` : `
      <div>
        ${state.yellowAds.map((ad, i) => `
          <div class="card" data-ylidx="${i}" style="margin-bottom:10px;cursor:pointer">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
              <span class="avatar" style="width:28px;height:28px;background:#facc15;color:#111827;font-size:12px">${esc((ad.author || 'Y')[0].toUpperCase())}</span>
              <b style="font-size:12.5px">${esc(ad.author)}</b>
              <span class="muted" style="margin-left:auto">${esc(ad.time)}</span>
            </div>
            <div style="font-size:12.5px">${esc(ad.text)}</div>
          </div>`).join('')}
      </div>`}
  `;
  $('ylTabPost').onclick = () => renderYellow('post');
  $('ylTabList').onclick = () => renderYellow('list');

  if ($('ylPublish')) {
    $('ylPublish').onclick = () => {
      const txt = $('ylText').value.trim();
      if (!txt) return toast('Tulis isi iklan dulu');
      if (isCef) window.cefPhoneBridge.emit('yellow:post', { text: txt });
      else state.yellowAds.unshift({ id: Date.now(), author: state.profile.name, phone: state.profile.phone, text: txt, time: nowHHMM() });
      toast('Iklan Anda tayang di kota!');
      renderYellow('list');
    };
  }
  document.querySelectorAll('[data-ylidx]').forEach((el) => {
    el.onclick = () => {
      const ad = state.yellowAds[Number(el.dataset.ylidx)];
      showSheet(`
        <b style="font-size:14px">${esc(ad.author)}</b>
        <div style="font-size:12px;opacity:.8;margin-bottom:6px">${esc(ad.text)}</div>
        <button class="pill" id="ylSaveCt" type="button">Simpan kontak</button>
        <button class="pill" id="ylOpenWa" type="button">Chat WhatsApp</button>
        <button class="pill" id="ylCall" type="button">Telepon</button>
        <button class="btn-dark" id="ylCloseSheet" type="button">Tutup</button>
      `, true);
      $('ylSaveCt').onclick = () => {
        if (!getAllContacts().some((c) => c.number === ad.phone)) {
          state.customContacts.push({ name: ad.author, number: ad.phone, bio: 'Dari Yellow Pages' });
          saveState();
        }
        closeSheet(); toast('Kontak disimpan');
      };
      $('ylOpenWa').onclick = () => { closeSheet(); openOrCreateWaChat(ad.author, ad.phone); };
      $('ylCall').onclick = () => { closeSheet(); startCall(ad.author, ad.phone); };
      $('ylCloseSheet').onclick = closeSheet;
    };
  });
}

function renderKontak() {
  const list = getAllContacts();
  $('viewRight').innerHTML = `<button class="pill" id="ctAddBtn" type="button">+</button>`;
  $('body').innerHTML = `
    <input class="search" id="ctSearch" placeholder="Cari">
    <div id="ctList">
      ${list.map((c) => `
        <div class="row" data-ctnum="${esc(c.number)}" data-ctname="${esc(c.name)}">
          <div class="avatar">${esc((c.name || '?')[0].toUpperCase())}</div>
          <div class="rowmain"><b>${esc(c.name)} ${c.online ? '<small style="color:#22c55e">●</small>' : ''}</b><p>${esc(c.number)}</p></div>
        </div>`).join('')}
    </div>
  `;
  $('ctSearch').oninput = (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#ctList .row').forEach((r) => { r.style.display = r.innerText.toLowerCase().includes(q) ? 'flex' : 'none'; });
  };
  $('ctAddBtn').onclick = () => {
    showSheet(`<b>Tambah Kontak</b><input class="field" id="newCtName" placeholder="Nama"><input class="field" id="newCtPhone" placeholder="Nomor telepon"><button class="primary" id="saveNewCt" type="button">Simpan</button>`);
    $('saveNewCt').onclick = () => {
      const name = $('newCtName').value.trim();
      const number = $('newCtPhone').value.trim();
      if (!name || !number) return toast('Lengkapi nama & nomor');
      state.customContacts.push({ name, number, bio: 'Kontak manual' });
      saveState(); closeSheet(); toast('Kontak disimpan'); renderKontak();
    };
  };
  document.querySelectorAll('[data-ctnum]').forEach((el) => {
    el.onclick = () => {
      const number = el.dataset.ctnum;
      const name = el.dataset.ctname;
      showSheet(`
        <b>${esc(name)}</b>
        <div class="muted">${esc(number)}</div>
        <button class="primary" id="ctDoCall" type="button">Telepon</button>
        <button class="pill" id="ctDoWa" type="button">Chat WhatsApp</button>
      `);
      $('ctDoCall').onclick = () => { closeSheet(); startCall(name, number); };
      $('ctDoWa').onclick = () => { closeSheet(); openOrCreateWaChat(name, number); };
    };
  });
}

function renderAirDrop() {
  const active = state.airdrop.enabled;
  const nearby = state.airdropNearby || [];
  $('body').innerHTML = `
    <div style="text-align:center;padding:8px 0">
      <div class="radar ${active ? 'active' : ''}">
        <div class="radar-ring" style="width:150px;height:150px"></div>
        <div class="radar-ring" style="width:105px;height:105px"></div>
        <div style="width:54px;height:54px;border-radius:50%;background:${active ? '#2563eb' : '#cbd5e1'};color:${active ? '#fff' : '#475569'};display:grid;place-items:center;font-weight:700">◎</div>
      </div>
      <b style="font-size:15px">${active ? 'Mencari perangkat' : 'AirDrop mati'}</b>
      <p class="muted">${active ? `Perangkat terlihat (${esc(state.airdrop.mode)})` : 'Aktifkan AirDrop untuk berbagi ke warga sekitar'}</p>
    </div>
    <div class="card" style="margin:12px 0">
      ${['Penerimaan Mati', 'Hanya Kontak', 'Semua Orang'].map((m) => `
        <div class="row" data-admode="${m}" style="justify-content:space-between">
          <span style="font-size:12.5px">${m}</span>
          <span>${state.airdrop.mode === m ? '✓' : ''}</span>
        </div>`).join('')}
    </div>
    ${active ? `<b style="font-size:11px">Warga Sekitar (${nearby.length})</b>
      ${nearby.map((n) => `<div class="row" data-adsend="${esc(n.number)}" data-adname="${esc(n.name)}"><div class="avatar">${esc((n.name || '?')[0].toUpperCase())}</div><div class="rowmain"><b>${esc(n.name)}</b><p>${n.dist} m · Ketuk untuk kirim kartu kontak</p></div></div>`).join('') || '<div class="muted" style="padding:8px 0">Tidak ada warga dengan AirDrop aktif dalam jarak 15m.</div>'}` : ''}
    <button class="${active ? 'primary' : 'btn-dark'}" id="btnToggleAd" style="width:100%;margin-top:14px" type="button">
      ${active ? 'AirDrop aktif' : 'Aktifkan AirDrop'}
    </button>
  `;
  document.querySelectorAll('[data-admode]').forEach((el) => {
    el.onclick = () => {
      state.airdrop.mode = el.dataset.admode;
      state.airdrop.enabled = el.dataset.admode !== 'Penerimaan Mati';
      saveState();
      window.cefPhoneBridge.emit('airdrop:setMode', { enabled: state.airdrop.enabled ? 1 : 0, mode: state.airdrop.mode });
      renderAirDrop();
    };
  });
  $('btnToggleAd').onclick = () => {
    state.airdrop.enabled = !state.airdrop.enabled;
    saveState();
    window.cefPhoneBridge.emit('airdrop:setMode', { enabled: state.airdrop.enabled ? 1 : 0, mode: state.airdrop.mode });
    renderAirDrop();
  };
  document.querySelectorAll('[data-adsend]').forEach((el) => {
    el.onclick = () => {
      window.cefPhoneBridge.emit('airdrop:send', { to: el.dataset.adsend, kind: 'contact', label: `${state.profile.name} (${state.profile.phone})` });
      toast(`AirDrop dikirim ke ${el.dataset.adname}`);
    };
  });
}
