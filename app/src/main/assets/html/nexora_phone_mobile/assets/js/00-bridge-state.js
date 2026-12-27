/* ============================================================================
 * 00-bridge-state.js -- CEF / Standalone Bridge, Catalogs & Shared State
 * ============================================================================ */
'use strict';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'monarchy_iphone18_cef_v2';
const isCef = !!(window.cef && typeof window.cef.emit === 'function');
const isCefEnv = isCef || location.hostname === 'cef' || location.protocol === 'cef:';

window.cefPhoneBridge = {
  emit(eventName, payload) {
    try {
      if (isCef) {
        if (payload === undefined) window.cef.emit(eventName);
        else window.cef.emit(eventName, typeof payload === 'object' ? JSON.stringify(payload) : String(payload));
      } else if (typeof window.mp === 'object' && window.mp && typeof window.mp.trigger === 'function') {
        window.mp.trigger(eventName, payload === undefined ? '' : JSON.stringify(payload));
      } else if (window.AndroidBridge && typeof window.AndroidBridge.onPhoneEvent === 'function') {
        window.AndroidBridge.onPhoneEvent(eventName, payload === undefined ? '' : JSON.stringify(payload));
      }
    } catch (_err) {
      // Standalone browser preview mode
    }
    window.dispatchEvent(new CustomEvent('cef:phone', { detail: { eventName, payload: payload === undefined ? {} : payload } }));
  }
};

function onPawn(name, handler) {
  if (isCef && window.cef && typeof window.cef.on === 'function') {
    window.cef.on(name, (raw, ...rest) => {
      if (rest.length > 0) {
        handler(raw, ...rest);
        return;
      }
      if (typeof raw === 'string') {
        try {
          handler(JSON.parse(raw));
        } catch (_e) {
          handler(raw);
        }
      } else {
        handler(raw);
      }
    });
  }
}

function createStarterPortrait(variant) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 420;
  const ctx = c.getContext('2d');

  if (variant === 'bucket') {
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, '#3a4659');
    sky.addColorStop(1, '#1e2532');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 360, 420);

    ctx.strokeStyle = '#ffffff26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(84, 150, 56, 0, Math.PI * 2);
    ctx.stroke();

    const cols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(i * 30, 120 + Math.sin(i * 0.5) * 8);
      ctx.lineTo(i * 30 + 24, 122 + Math.sin(i * 0.5) * 8);
      ctx.lineTo(i * 30 + 12, 142 + Math.sin(i * 0.5) * 8);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#383028';
    ctx.fillRect(0, 250, 360, 170);

    ctx.fillStyle = '#d1d5db';
    ctx.beginPath();
    ctx.roundRect(70, 282, 220, 160, 52);
    ctx.fill();
    ctx.fillStyle = '#4c1d24';
    ctx.beginPath();
    ctx.ellipse(180, 290, 52, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c89b7b';
    ctx.fillRect(154, 240, 52, 54);
    ctx.beginPath();
    ctx.ellipse(180, 198, 52, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5e0d5';
    ctx.beginPath();
    ctx.roundRect(122, 114, 116, 62, [28, 28, 6, 6]);
    ctx.fill();
    ctx.fillStyle = '#d6d0c2';
    ctx.beginPath();
    ctx.ellipse(180, 174, 82, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(172, 146, 16, 12);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 360, 420);
    bg.addColorStop(0, '#5a6b5f');
    bg.addColorStop(1, '#2a332e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 360, 420);

    ctx.fillStyle = '#8b1e24';
    ctx.beginPath();
    ctx.roundRect(75, 292, 210, 150, 48);
    ctx.fill();
    ctx.fillStyle = '#c29574';
    ctx.fillRect(156, 246, 48, 52);
    ctx.beginPath();
    ctx.ellipse(180, 196, 48, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f242d';
    ctx.beginPath();
    ctx.ellipse(180, 152, 50, 28, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  return c.toDataURL('image/jpeg', 0.85);
}

const DEFAULT_PHOTOS = [
  { id: 'ph-1', src: createStarterPortrait('bucket'), label: 'Selfie Pier Santa Maria', time: '01:18', facing: 'front', zoom: 0.5 },
  { id: 'ph-2', src: createStarterPortrait('red'), label: 'Profil Warga', time: '00:54', facing: 'rear', zoom: 1 }
];

const WALLPAPER_PRESETS = [
  { id: 'default', name: 'Liquid Glass Swirl', type: 'css', value: '' },
  {
    id: 'emerald',
    name: 'Monarchy Emerald',
    type: 'css',
    value: 'radial-gradient(ellipse at 30% 25%, #10b98166, transparent 42%), radial-gradient(ellipse at 75% 70%, #0ea5e955, transparent 48%), linear-gradient(155deg, #071916, #090d16)'
  },
  {
    id: 'sunset',
    name: 'Santa Maria Dusk',
    type: 'css',
    value: 'radial-gradient(ellipse at 25% 22%, #fb923c66, transparent 38%), radial-gradient(ellipse at 75% 65%, #a855f766, transparent 45%), linear-gradient(160deg, #1f172a, #090c15)'
  }
];

const ICONS = {
  TikTok: `<svg viewBox="0 0 32 32" fill="none"><path d="M18 5v15a5 5 0 1 1-5-5" stroke="#25f4ee" stroke-width="3.5" stroke-linecap="round"/><path d="M19 6c0 5 3 7 7 7M19 7v14a5 5 0 1 1-5-5" stroke="#fe2c55" stroke-width="3.5" stroke-linecap="round"/><path d="M18.5 5.5c0 5 3 7.5 7 7.5M18.5 6v14.5a5 5 0 1 1-5-5" stroke="white" stroke-width="2.3" stroke-linecap="round"/></svg>`,
  AirDrop: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="11" stroke="#fff" stroke-width="2.2" stroke-dasharray="56 16"/><circle cx="16" cy="16" r="7" stroke="#fff" stroke-width="2.2" stroke-dasharray="36 10"/><circle cx="16" cy="16" r="2.8" fill="#fff"/></svg>`,
  Bank: `<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="8" width="24" height="16" rx="3" stroke="#f5b942" stroke-width="2.2"/><path d="M4 13h24M9 19h5" stroke="#f5b942" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  Musik: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="12" fill="#1ed760"/><path d="M10.5 13.2c3.8-1.1 7.9-.9 11.2.8M11.3 16.8c3.2-.8 6.6-.6 9.4.8M12.2 20.1c2.5-.6 5.2-.4 7.4.6" stroke="#06210f" stroke-width="2.1" stroke-linecap="round"/></svg>`,
  Maps: `<svg viewBox="0 0 32 32" fill="none"><path d="M5 8l7-3 8 3 7-3v19l-7 3-8-3-7 3V8z" fill="#e2f8e9" stroke="#1e293b" stroke-width="1.5"/><circle cx="19" cy="14" r="4" fill="#ef4444"/><circle cx="19" cy="14" r="1.6" fill="#fff"/></svg>`,
  Uber: `<span style="font-size:13px;font-weight:700;letter-spacing:-.4px">Uber</span>`,
  Yellow: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 22l5-12h4l-2 6h5l3-6h3l-5 12h-4l2-4h-5l-2 4H7z" fill="#111827"/></svg>`,
  Kontak: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="12" r="4.5" fill="#475569"/><path d="M8.5 24c1.3-4 4.1-6 7.5-6s6.2 2 7.5 6" stroke="#475569" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  X: `<svg viewBox="0 0 32 32" fill="none"><path d="M8 7h4.2l11.8 18h-4.2L8 7zm15.2 0L8.8 25" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  Marketplace: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 13h18v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V13z" stroke="#1677ff" stroke-width="2.2"/><path d="M5 13l2.2-6h17.6L27 13H5z" fill="#1677ff"/></svg>`,
  Kamera: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="10" width="22" height="14" rx="3.5" fill="#111827"/><circle cx="16" cy="17" r="4.5" stroke="#9ca3af" stroke-width="2.2"/><rect x="11" y="7" width="6" height="3" rx="1" fill="#111827"/></svg>`,
  Foto: `<svg viewBox="0 0 32 32" fill="none"><ellipse cx="16" cy="9" rx="3.5" ry="5.5" fill="#f97316"/><ellipse cx="16" cy="23" rx="3.5" ry="5.5" fill="#0ea5e9"/><ellipse cx="9" cy="16" rx="5.5" ry="3.5" fill="#22c55e"/><ellipse cx="23" cy="16" rx="5.5" ry="3.5" fill="#ec4899"/></svg>`,
  Pengaturan: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="5" stroke="#0f172a" stroke-width="2.6"/><circle cx="16" cy="16" r="10" stroke="#0f172a" stroke-width="3" stroke-dasharray="3.2 3.1"/></svg>`,
  Telepon: `<svg viewBox="0 0 32 32" fill="none"><path d="M11 7l3 5-2.5 2.5a12 12 0 0 0 6 6L20 18l5 3-2 4c-8.5 0-16-7.5-16-16l4-2z" fill="#fff"/></svg>`,
  Kendaraan: `<svg viewBox="0 0 32 32" fill="none"><path d="M6 19l2-6h16l2 6v5h-3v-2H9v2H6v-5z" fill="#93c5fd"/><circle cx="10.5" cy="19" r="1.6" fill="#0f172a"/><circle cx="21.5" cy="19" r="1.6" fill="#0f172a"/></svg>`,
  WhatsApp: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 5a10.5 10.5 0 0 0-9 15.9L6 26l5.3-1.1A10.5 10.5 0 1 0 16 5z" stroke="#fff" stroke-width="2.2"/><path d="M12.5 11.5c1 3 3.5 5.5 6.5 6.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  YouTube: `<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="8" width="24" height="16" rx="5" fill="#ff0000"/><path d="M13.5 12l7.5 4-7.5 4v-8z" fill="#fff"/></svg>`
};

const HOME_APPS = [
  { id: 'AirDrop', label: 'AirDrop', cls: 'ico-airdrop' },
  { id: 'Bank', label: 'Bank', cls: 'ico-bank' },
  { id: 'Musik', label: 'Musik', cls: 'ico-musik' },
  { id: 'Maps', label: 'Maps', cls: 'ico-maps' },
  { id: 'Uber', label: 'Uber', cls: 'ico-uber' },
  { id: 'Yellow', label: 'Yellow', cls: 'ico-yellow' },
  { id: 'Kontak', label: 'Kontak', cls: 'ico-kontak' },
  { id: 'X', label: 'X', cls: 'ico-x' },
  { id: 'TikTok', label: 'TikTok', cls: 'ico-tiktok' },
  { id: 'Marketplace', label: 'Marketplace', cls: 'ico-market' },
  { id: 'Kamera', label: 'Kamera', cls: 'ico-kamera' },
  { id: 'Foto', label: 'Foto', cls: 'ico-foto' },
  { id: 'Pengaturan', label: 'Pengaturan', cls: 'ico-pengaturan' }
];

const DOCK_APPS = [
  { id: 'Telepon', label: 'Telepon', cls: 'ico-telepon' },
  { id: 'Kendaraan', label: 'Kendaraan', cls: 'ico-kendaraan' },
  { id: 'WhatsApp', label: 'WhatsApp', cls: 'ico-wa' },
  { id: 'YouTube', label: 'YouTube', cls: 'ico-yt' }
];

const WEATHER_STATES = [
  { city: 'Monarchy City', temp: '25°', icon: '☀️', desc: 'Mostly Sunny', hl: 'H:28° L:21°' },
  { city: 'Santa Maria Pier', temp: '23°', icon: '⛅', desc: 'Angin Laut', hl: 'H:26° L:20°' },
  { city: 'Carnaval Strip', temp: '27°', icon: '🌙', desc: 'Malam Cerah', hl: 'H:29° L:22°' }
];

const GPS_LOCATIONS = [
  { id: 'gps-1', name: 'Balai Kota', cat: 'Umum', wx: 1481.0, wy: -1771.0, wz: 18.8 },
  { id: 'gps-2', name: 'Bandara LSIA', cat: 'Umum', wx: 1961.4, wy: -2189.2, wz: 13.5 },
  { id: 'gps-3', name: 'Kantor Polisi LSPD', cat: 'Layanan', wx: 1552.0, wy: -1675.6, wz: 16.2 },
  { id: 'gps-4', name: 'Rumah Sakit All Saints', cat: 'Layanan', wx: 1177.8, wy: -1323.9, wz: 14.1 },
  { id: 'gps-5', name: 'Penjara / Dillimore PD', cat: 'Layanan', wx: 627.5, wy: -571.8, wz: 17.6 },
  { id: 'gps-6', name: 'Kantor Pewarta Berita', cat: 'Umum', wx: 758.0, wy: -1345.0, wz: 13.5 },
  { id: 'gps-7', name: 'Santa Maria Pier', cat: 'Santai', wx: 374.5, wy: -2051.2, wz: 7.8 },
  { id: 'gps-8', name: 'Unity Station (Spawn)', cat: 'Umum', wx: 1759.0, wy: -1898.1, wz: 13.6 },
  { id: 'gps-9', name: 'Grove Street', cat: 'Santai', wx: 2495.3, wy: -1687.4, wz: 13.5 },
  { id: 'gps-10', name: 'Garasi Carnaval', cat: 'Layanan', wx: 1041.0, wy: -1028.0, wz: 32.1 },
  { id: 'gps-11', name: 'San Fierro City Hall', cat: 'Umum', wx: -2765.0, wy: 375.5, wz: 6.3 },
  { id: 'gps-12', name: 'Las Venturas Strip', cat: 'Santai', wx: 2025.0, wy: 1343.0, wz: 10.8 }
];

const MUSIC_TRACKS = [
  { id: 'tr-1', title: 'Monarchy Anthem', artist: 'Adenn Beat Lab', freqs: [220, 277.18, 329.63, 440] },
  { id: 'tr-2', title: 'Malam di Kota', artist: 'Los Santos Lo-Fi', freqs: [196, 246.94, 293.66, 392] },
  { id: 'tr-3', title: 'Lampu Pasar', artist: 'Pier Synthwave', freqs: [174.61, 220, 261.63, 349.23] }
];

const YT_VIDEOS = [
  { id: 'R06RybRFvIs', title: 'GAMEMODE CEF MIRIP FIVEM TERBARU 2026 || GTA SAMP INDONESIA', channel: 'Adenn (AC)', views: 'Showcase Monarchy RP' },
  { id: 'jfKfPfyJRdk', title: 'lofi hip hop radio - beats to relax/study to', channel: 'Lofi Girl', views: 'Live Radio 24/7' },
  { id: 'W4VTq0sa9yg', title: 'GTA San Andreas Theme Song (Full HD)', channel: 'Rockstar Classics', views: 'San Andreas OST' }
];

function createDefaultState() {
  return {
    profile: {
      playerid: 0,
      name: 'David Renaldy',
      phone: '0812-8800-1000',
      bankAccount: '457250',
      job: 'Warga Monarchy City',
      bio: 'Belum ada bio',
      avatar: DEFAULT_PHOTOS[1].src,
      pin: ''
    },
    settings: {
      airplane: false,
      brightness: 100,
      volume: 70,
      lightMode: false,
      wallpaperType: 'css',
      wallpaperValue: '',
      lockWallpaperType: 'css',
      lockWallpaperValue: '',
      notifEnabled: true
    },
    airdrop: { enabled: true, mode: 'Semua Orang' },
    airdropNearby: [],
    bank: { balance: 25000, history: [] },
    pos: { x: 1759.0, y: -1898.1, z: 13.6, angle: 90.0 },
    photos: DEFAULT_PHOTOS.map((p) => ({ ...p })),
    contacts: isCef
      ? []
      : [
          { name: 'iPhone Assistant', number: '0800-1000', online: true, system: true, bio: 'Asisten Kota' },
          { name: 'LSPD Dispatch 911', number: '911', online: true, system: true, bio: 'Layanan Darurat' },
          { name: 'Rizky Pratama', number: '0812-9001-2233', online: true, bio: 'Mekanik Carnaval' }
        ],
    customContacts: [],
    blockedNumbers: [],
    waMsgs: [],
    waGroups: [],
    waGroupMsgs: [],
    waStatuses: isCef ? [] : [{ id: 1, num: '0800-1000', name: 'iPhone Assistant', text: 'Selamat datang di WhatsApp Monarchy!', color: '#0f766e', time: '09:00' }],
    callLog: [],
    xPosts: isCef
      ? []
      : [
          {
            id: 1,
            author: 'Carl Johnson',
            handle: 'cj_grove',
            text: 'Malam cerah di Santa Maria Beach!',
            bg: '',
            photo: DEFAULT_PHOTOS[0].src,
            likes: 12,
            liked: false,
            time: 'Baru saja',
            comments: []
          }
        ],
    xDms: [],
    yellowAds: isCef
      ? []
      : [{ id: 1, author: 'Dealer Carnaval', phone: '0800-1000', text: 'Jual Elegy & Infernus mulus siap balap!', time: '01:15' }],
    marketplace: isCef
      ? []
      : [
          { id: 1, title: 'Air Mineral', price: 50, seller: 'Warung Pier', tag: 'Minuman', itemKey: 'water' },
          { id: 2, title: 'Medi Kit', price: 450, seller: 'Klinik LS', tag: 'Medis', itemKey: 'medikit' },
          { id: 3, title: 'Lockpick Pro', price: 350, seller: 'Bengkel Carnaval', tag: 'Alat', itemKey: 'lockpick' }
        ],
    vehicles: isCef
      ? []
      : [
          { id: 'vh-0', name: 'Elegy', plate: 'MN 1000 LS', status: 'Garasi Unity', locked: false, engine: true, lights: false, fuel: 84, x: 1774.0, y: -1891.0, z: 13.4 },
          { id: 'vh-1', name: 'Premier', plate: 'MN 1001 LS', status: 'Terparkir di Kota', locked: true, engine: false, lights: false, fuel: 76, x: 1552.0, y: -1685.0, z: 13.5 },
          { id: 'vh-2', name: 'Infernus', plate: 'MN 1002 LS', status: 'Garasi Carnaval', locked: true, engine: false, lights: false, fuel: 95, x: 1041.0, y: -1028.0, z: 32.1 }
        ],
    gpsCheckpoint: null,
    weatherIndex: 0
  };
}

function loadState() {
  const base = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      airdrop: { ...base.airdrop, ...(parsed.airdrop || {}) }
    };
  } catch (_e) {
    return base;
  }
}

let state = loadState();

function saveState() {
  try {
    const compact = {
      profile: { bio: state.profile.bio, avatar: state.profile.avatar, pin: state.profile.pin },
      settings: state.settings,
      airdrop: state.airdrop,
      photos: isCef ? [] : state.photos.slice(0, 12),
      customContacts: state.customContacts,
      blockedNumbers: state.blockedNumbers,
      callLog: state.callLog.slice(0, 20),
      weatherIndex: state.weatherIndex
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
  } catch (_e) {
    // Ignore quota errors
  }
}

function uploadChunkedImage(chunkEvent, finishEvent, dataUrl, extraPayload = {}, chunkSize = 1800) {
  if (!isCef || !dataUrl || !dataUrl.startsWith('data:image/')) {
    window.cefPhoneBridge.emit(finishEvent, extraPayload);
    return;
  }
  const uploadId = 'up' + Date.now().toString(36) + Math.floor(Math.random() * 999).toString(36);
  const total = Math.ceil(dataUrl.length / chunkSize);
  for (let i = 0; i < total; i++) {
    window.cefPhoneBridge.emit(chunkEvent, {
      uploadId,
      idx: i,
      total,
      data: dataUrl.slice(i * chunkSize, (i + 1) * chunkSize)
    });
  }
  window.cefPhoneBridge.emit(finishEvent, { ...extraPayload, uploadId });
}

// Runtime UI state
let syncing = isCef;
let currentApp = '';
let waTab = 'chat';
let waFilter = 'semua';
let waActivePeer = null;
let waActiveGroupId = null;
let waUnread = 0;
let xTab = 'foryou';
let xSubView = 'feed';
let xActiveDmPeer = null;
let xDraftBg = '';
let xDraftPhoto = '';
let xUnread = 0;
let camFacing = 'front';
let camZoom = 0.5;
let camFlash = false;
let camStream = null;
let camAnimId = 0;
let camPassthrough = false;
let camOpenedFromLock = false;
let camExternalFrame = null;
let camPanYaw = 0;
let galFilter = 'all';
let galViewerPhotoId = null;
let shadeProgress = 0;
let dialBuffer = '';
let selectedGpsId = GPS_LOCATIONS[0].id;
let mapFilterCat = 'Semua';
let mapSearchQuery = '';
let mapCustomPin = null;
let mapZoom = 1.25;
let mapPanX = 0;
let mapPanY = 0;
let audioCtx = null;
let musicTimer = null;
let activeTrack = null;
let musicPlaying = false;
let ytActiveVideo = null;
let waStImgChunks = {};
let waStkImgChunks = {};
let waDrawerOpen = false;
let waDrawerTab = 'sticker';
let waStkPack = 'rp';
let galImgChunks = {};
let galSyncing = false;
let xPostImgChunks = {};
let gojekData = {
  isDriver: false,
  driverCount: isCef ? 0 : 2,
  drivers: isCef
    ? []
    : [
        { id: 1, name: 'Budi Santoso', x: 1620.0, y: -1780.0, busy: false },
        { id: 2, name: 'Andi Wijaya', x: 1410.0, y: -1620.0, busy: true }
      ],
  active: null,
  pending: []
};
let gojekService = 'goride';
let gojekTab = 'order';
let gojekDest = null;
let gojekSearch = '';
let gojekZoom = 1.55;
let gojekPanX = 0;
let gojekPanY = 0;
let gojekLastSig = '';
let activeCall = { state: 'ended', mode: 'voice', peerNumber: '', peerName: '', peerSkin: 0, selfSkin: 0, camMode: 'front', passthrough: false, duration: 0, timer: null };
