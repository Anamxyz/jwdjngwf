/* ============================================================================
 * 06-media-apps.js -- Musik & YouTube (Embed + Search + Direct Full WebView)
 * ============================================================================ */
'use strict';

function extractYtId(url) {
  if (!url) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return url.trim();
  const m = String(url).match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function renderMusik() {
  $('body').innerHTML = `
    <h3 style="margin:2px 0 12px;font-size:18px">Selamat datang</h3>
    <div class="grid" style="margin-bottom:16px">
      <button class="card" data-playlist="0" type="button" style="background:linear-gradient(145deg,#2563eb,#1d4ed8);padding:14px;text-align:left"><b>Lagu Favorit</b><div class="muted" style="color:#dbeafe">Playlist</div></button>
      <button class="card" data-playlist="1" type="button" style="background:linear-gradient(145deg,#4f46e5,#312e81);padding:14px;text-align:left"><b>Malam di Kota</b><div class="muted" style="color:#e0e7ff">Chill RP</div></button>
      <button class="card" data-playlist="2" type="button" style="background:linear-gradient(145deg,#9333ea,#581c87);padding:14px;text-align:left"><b>Monarchy Pop</b><div class="muted" style="color:#f3e8ff">Hits 2026</div></button>
      <button class="card" data-playlist="0" type="button" style="background:linear-gradient(145deg,#ea580c,#9a3412);padding:14px;text-align:left"><b>Santai Sore</b><div class="muted" style="color:#ffedd5">Acoustic</div></button>
    </div>
    <b style="font-size:13px">Diputar Baru</b>
    <div style="margin-top:6px">
      ${MUSIC_TRACKS.map((tr) => {
        const isNow = activeTrack && activeTrack.id === tr.id && musicPlaying;
        return `<div class="row" data-track="${tr.id}">
          <div class="avatar" style="border-radius:10px;background:#1e293b">♫</div>
          <div class="rowmain"><b>${esc(tr.title)}</b><p>${esc(tr.artist)}</p></div>
          <button class="pill" type="button">${isNow ? '❚❚' : '▶'}</button>
        </div>`;
      }).join('')}
    </div>
  `;
  document.querySelectorAll('[data-playlist]').forEach((el) => {
    el.onclick = () => {
      const tr = MUSIC_TRACKS[Number(el.dataset.playlist)] || MUSIC_TRACKS[0];
      if (tr) toggleTrack(tr);
    };
  });
  document.querySelectorAll('[data-track]').forEach((el) => {
    el.onclick = () => {
      const tr = MUSIC_TRACKS.find((x) => x.id === el.dataset.track);
      toggleTrack(tr);
    };
  });
}

let nexoraYtResults = [];
let nexoraYtQuery = '';
let nexoraYtLoading = false;
let nexoraYtError = '';
const NEXORA_YT_LATEST_QUERY = 'GTA SAMP Roleplay Indonesia';

async function nexoraSearchYouTube(query) {
  const q = String(query || '').trim() || NEXORA_YT_LATEST_QUERY;
  nexoraYtQuery = q;
  nexoraYtError = '';
  const directId = extractYtId(q);
  if (directId) {
    ytActiveVideo = { id: directId, title: 'Video YouTube', channel: 'YouTube' };
    renderYouTube();
    return;
  }
  if (!q) {
    nexoraYtResults = [];
    nexoraYtError = 'Masukkan kata kunci atau link video YouTube.';
    renderYouTube();
    return;
  }
  const key = String(window.NEXORA_YOUTUBE_API_KEY || '').trim();
  if (!key) {
    nexoraYtResults = [];
    nexoraYtError = 'API key YouTube belum terisi di youtube-config.js.';
    renderYouTube();
    return;
  }
  nexoraYtLoading = true;
  nexoraYtResults = [];
  renderYouTube();
  try {
    const params = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '12', safeSearch: 'moderate', order: 'date', q, key });
    const res = await fetch('https://www.googleapis.com/youtube/v3/search?' + params.toString());
    const data = await res.json();
    if (!res.ok || data.error) {
      nexoraYtError = data?.error?.message || 'Pencarian YouTube gagal.';
    } else {
      nexoraYtResults = (data.items || []).map((item) => ({
        id: item.id?.videoId || '',
        title: item.snippet?.title || 'Video YouTube',
        channel: item.snippet?.channelTitle || 'YouTube',
        thumb: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || ''
      })).filter((item) => item.id);
      if (!nexoraYtResults.length) nexoraYtError = 'Tidak ada video yang cocok.';
    }
  } catch (_) {
    nexoraYtError = 'Koneksi pencarian YouTube gagal dari CEF.';
  }
  nexoraYtLoading = false;
  if (currentApp === 'YouTube') renderYouTube();
}

function renderYouTube() {
  $('viewHead').style.display = 'none';
  $('title').textContent = 'YouTube';
  $('viewRight').innerHTML = '';
  $('body').classList.add('flush');
  const activeId = ytActiveVideo ? extractYtId(ytActiveVideo.id) : null;
  const frameParams = new URLSearchParams({
    autoplay: '1', playsinline: '1', enablejsapi: '1', rel: '0',
    origin: location.origin, widget_referrer: location.href
  });
  $('body').innerHTML = `
    <div style="height:100%;min-height:0;display:flex;flex-direction:column;background:#0f0f0f;color:#f1f5f9">
      <div style="padding:12px 12px 9px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #27272a">
        <button class="back" id="ytBackBtn" type="button" style="color:#fff">‹</button>
        <b style="font-size:15px"><span style="color:#ff0033">▶</span> YouTube</b>
        ${activeId ? '<button class="pill" id="ytBackResults" type="button" style="margin-left:auto">Hasil</button>' : ''}
      </div>
      <form id="ytSearchForm" style="display:flex;gap:6px;padding:9px 10px;border-bottom:1px solid #27272a">
        <input id="ytSearchInput" value="${esc(nexoraYtQuery)}" placeholder="Cari video YouTube..." style="flex:1;min-width:0;background:#1f1f1f;border:1px solid #3f3f46;color:#fff;border-radius:999px;padding:8px 11px;font-size:12px;outline:none">
        <button type="submit" class="pill">Cari</button>
      </form>
      <div style="flex:1;min-height:0;overflow-y:auto;padding:10px">
        ${activeId ? `<div style="position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:8px;overflow:hidden;margin-bottom:9px"><iframe id="ytPhonePlayer" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeId)}?${frameParams.toString()}" style="width:100%;height:100%;border:0" allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="origin"></iframe><button id="ytEnableSound" type="button" style="position:absolute;right:8px;top:8px;z-index:2;background:#111d;color:#fff;border:1px solid #ffffff55;border-radius:999px;padding:7px 10px;font-size:11px">🔊 Aktifkan suara</button></div><b style="display:block;font-size:12px;line-height:1.35;margin-bottom:10px">${esc(ytActiveVideo.title || 'Video YouTube')}</b>` : ''}
        ${nexoraYtLoading ? '<div style="text-align:center;padding:24px;color:#a1a1aa;font-size:12px">Mencari video...</div>' : ''}
        ${nexoraYtError ? `<div style="background:#3f1d1d;color:#fecaca;padding:9px 10px;border-radius:9px;font-size:11px;margin-bottom:9px">${esc(nexoraYtError)}</div>` : ''}
        ${!activeId && !nexoraYtLoading && !nexoraYtError && !nexoraYtResults.length ? '<div style="text-align:center;color:#a1a1aa;font-size:12px;padding:26px 8px">Cari dulu, lalu pilih hasil untuk memutar video di layar HP.</div>' : ''}
        ${nexoraYtResults.map((v) => `<button data-ytplay="${esc(v.id)}" data-yttitle="${esc(v.title)}" data-ytch="${esc(v.channel)}" type="button" style="display:flex;width:100%;text-align:left;gap:9px;padding:0;margin:0 0 12px;background:#181818;color:#f8fafc;border-radius:9px;overflow:hidden"><img src="${esc(v.thumb)}" alt="" style="width:42%;aspect-ratio:16/9;object-fit:cover;background:#27272a;flex:none"><span style="padding:7px 6px 6px 0;min-width:0"><b style="display:block;font-size:11.5px;line-height:1.3">${esc(v.title)}</b><small style="display:block;color:#a1a1aa;margin-top:5px;font-size:10px">${esc(v.channel)}</small></span></button>`).join('')}
      </div>
    </div>`;
  $('ytBackBtn').onclick = () => closeApp();
  if ($('ytBackResults')) $('ytBackResults').onclick = () => { ytActiveVideo = null; renderYouTube(); };
  $('ytSearchForm').onsubmit = (e) => { e.preventDefault(); nexoraSearchYouTube($('ytSearchInput').value); };
  document.querySelectorAll('[data-ytplay]').forEach((el) => {
    el.onclick = () => { ytActiveVideo = { id: el.dataset.ytplay, title: el.dataset.yttitle, channel: el.dataset.ytch }; renderYouTube(); };
  });
  if (activeId) nexoraAttachYouTubePlayer();
  if (!activeId && !nexoraYtQuery && !nexoraYtLoading && !nexoraYtError && !nexoraYtResults.length) nexoraSearchYouTube(NEXORA_YT_LATEST_QUERY);
}
onPawn('phone:ytClosed', () => { if (currentApp === 'YouTube') closeApp(); });

/* TikTok's official embedded player stays inside the phone browser. */
let ttActivePost = null;
let ttFeedOffset = 0;
function stopTikTokFeed() {
  ttActivePost = null;
}
function stopNexoraYoutube() {
  const frame = $('ytPhonePlayer');
  if (frame) frame.src = 'about:blank';
  ytActiveVideo = null;
}
function ttPostId(input) {
  const text = String(input || '').trim();
  if (/^\d{18,20}$/.test(text)) return text;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || !['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(url.hostname.toLowerCase())) return null;
    return url.pathname.match(/\/video\/(\d{18,20})(?:\/|$)/)?.[1] || null;
  } catch (_) { return null; }
}
function renderTikTok() {
  $('viewHead').style.display = 'none';
  $('title').textContent = 'TikTok';
  $('viewRight').innerHTML = '';
  $('body').classList.add('flush');
  const ids = Array.isArray(window.NEXORA_TT_POST_IDS) ? window.NEXORA_TT_POST_IDS : [];
  if (!ttActivePost && ids.length) ttActivePost = ids[ttFeedOffset % ids.length];
  const activeId = ttPostId(ttActivePost);
  const playerUrl = activeId
    ? `https://www.tiktok.com/player/v1/${encodeURIComponent(activeId)}?music_info=1&description=1`
    : '';
  $('body').innerHTML = `
    <div style="position:relative;width:100%;height:100%;min-height:0;overflow:hidden;background:#000;color:#fff;font-family:inherit">
      <div style="position:absolute;z-index:2;top:0;left:0;right:0;height:46px;display:flex;align-items:center;justify-content:center;gap:16px;background:linear-gradient(#080808ef,#080808aa);font-size:13px;font-weight:700">
        <span style="color:#bdbdbd">Mengikuti</span><span style="height:100%;display:flex;align-items:center;border-bottom:2px solid #fff">Saran</span>
        <button id="ttSearchBtn" type="button" aria-label="Cari TikTok" style="position:absolute;right:12px;color:#fff;font-size:19px">⌕</button>
      </div>
      ${activeId ? `<iframe id="ttPhonePlayer" src="${esc(playerUrl)}" title="Pemutar TikTok" style="position:absolute;top:46px;left:0;width:100%;height:calc(100% - 91px);border:0;background:#000" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : '<div style="position:absolute;inset:46px 0 45px;display:grid;place-items:center;color:#aaa;font-size:12px">Video TikTok tidak tersedia.</div>'}
      <div style="position:absolute;z-index:2;right:8px;bottom:62px;display:flex;flex-direction:column;align-items:center;gap:14px;text-shadow:0 1px 4px #000">
        <button id="ttNextBtn" type="button" aria-label="Video berikutnya" style="width:42px;height:42px;border-radius:50%;background:#111b;color:#fff;font-size:24px">↓</button><small style="font-size:9px">Berikutnya</small>
      </div>
      <div style="position:absolute;z-index:2;left:9px;right:55px;bottom:55px;font-size:10px;text-shadow:0 1px 4px #000;pointer-events:none"><b>@TikTok</b><div style="margin-top:4px">Video dari TikTok · geser atau tekan panah untuk video berikutnya</div></div>
      <div style="position:absolute;z-index:3;left:0;right:0;bottom:0;height:45px;display:flex;align-items:center;justify-content:space-around;background:#090909;border-top:1px solid #ffffff20;font-size:9px">
        <span style="text-align:center;color:#fff">⌂<br>Beranda</span><span style="text-align:center;color:#aaa">♙<br>Teman</span><span style="font-size:23px;color:#fff">⊞</span><span style="text-align:center;color:#aaa">✉<br>Kotak Masuk</span><span style="text-align:center;color:#aaa">♙<br>Profil</span>
      </div>
    </div>`;
  $('ttNextBtn').onclick = () => {
    if (!ids.length) return;
    ttFeedOffset = (ttFeedOffset + 1) % ids.length;
    ttActivePost = ids[ttFeedOffset];
    renderTikTok();
  };
  $('ttSearchBtn').onclick = () => toast('Gunakan tombol berikutnya untuk melihat video saran lain');
}
onPawn('phone:ttClosed', () => { if (currentApp === 'TikTok') closeApp(); });

// The iframe still works if the optional YouTube API cannot load.
let nexoraYtApiPromise = null;
let nexoraYtPlayer = null;
function nexoraAttachYouTubePlayer() {
  const frame = $('ytPhonePlayer');
  if (!frame) return;
  const attach = () => {
    if (!frame.isConnected || !window.YT || !window.YT.Player) return;
    try {
      nexoraYtPlayer = new window.YT.Player(frame, {
        events: {
          onReady: (event) => {
            try {
              event.target.unMute();
              event.target.setVolume(100);
              const soundButton = $('ytEnableSound');
              if (soundButton) soundButton.onclick = () => {
                event.target.unMute();
                event.target.setVolume(100);
                event.target.playVideo();
                soundButton.textContent = '🔊 Suara aktif';
                soundButton.disabled = true;
              };
            } catch (_) { /* Keep YouTube's own player controls available. */ }
          },
          onError: (event) => {
            const status = $('ytPlaybackStatus');
            if (!status) return;
            const messages = {
              2: 'Link video tidak valid.',
              5: 'Format video tidak didukung CEF ini.',
              100: 'Video tidak tersedia atau privat.',
              101: 'Pemilik video menonaktifkan pemutaran di HP.',
              150: 'Pemilik video menonaktifkan pemutaran di HP.',
              153: 'YouTube tidak menerima identitas halaman pemutar.'
            };
            status.textContent = messages[event.data] || 'Video gagal diputar. Coba video lain.';
          }
        }
      });
    } catch (_) { /* Leave the regular iframe available. */ }
  };
  if (window.YT && window.YT.Player) return attach();
  if (!nexoraYtApiPromise) {
    nexoraYtApiPromise = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previous === 'function') previous();
        resolve(Boolean(window.YT && window.YT.Player));
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }
  nexoraYtApiPromise.then((ready) => { if (ready) attach(); });
}



