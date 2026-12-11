/* ============================================================
   REBUILD — Personal Discipline & Transformation OS
   100% LocalStorage, zero backend, works offline.
   ============================================================ */

const STORAGE_KEY = 'rebuild_os_v1';
const GEMINI_KEY_STORAGE = 'rebuild_gemini_key_v1';
const GEMINI_MODEL_STORAGE = 'rebuild_gemini_model_v1';
const CLOUD_URL_STORAGE = 'rebuild_cloud_url_v1';
const CLOUD_CODE_STORAGE = 'rebuild_cloud_code_v1';
const GCAL_CLIENT_ID_STORAGE = 'rebuild_gcal_client_id_v1';
const GCAL_TOKEN_SESSION = 'rebuild_gcal_token_v1';

const DEFAULT_HABITS = [
  {
    id: 'sleep',
    emoji: '🌙',
    title: 'Ngủ trước 23:00',
    desc: 'Không mang điện thoại lên giường — nạp đủ giấc cho não học cả ngày'
  },
  {
    id: 'social',
    emoji: '📱',
    title: 'Kiểm soát Social Media',
    desc: 'FB / IG / TikTok dưới 45 phút, không lướt vô thức lúc học'
  },
  {
    id: 'nosnack',
    emoji: '🥗',
    title: 'Không ăn vặt & Không ăn đêm',
    desc: 'Đói tối uống nước lọc hoặc sữa không đường'
  },
  {
    id: 'sport',
    emoji: '🏐',
    title: 'Bóng chuyền / Tập luyện',
    desc: 'Vận động đổ mồ hôi để xả stress và cải thiện vóc dáng'
  },
  {
    id: 'appearance',
    emoji: '✨',
    title: 'Ngoại hình chỉn chu',
    desc: 'Gọn gàng, vệ sinh/skincare, giữ tư thế tự tin'
  }
];

function getDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPastDateKey(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getDateKey(d);
}

function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount || 0) + 'đ';
}

const DEFAULT_STUDY_LINKS = [
  { id: 'sl_drive', emoji: '📁', title: 'Google Drive', url: 'https://drive.google.com' },
  { id: 'sl_scholar', emoji: '🎓', title: 'Google Scholar', url: 'https://scholar.google.com' },
  { id: 'sl_github', emoji: '💻', title: 'GitHub', url: 'https://github.com' }
];

const DEFAULT_HEALTH = {
  height: '',
  weight: '',
  jump: '',
  reach: '',
  runKm: '',
  runMins: '',
  otherPr: '',
  workouts: []
};

const DEFAULT_PROFILE = {
  name: 'Chiến binh REBUILD',
  mantra: 'Kỷ luật tạo nên tự do — Chỉn chu, tự tin, tập trung mỗi ngày.',
  theme: 'emerald',
  avatar: '',
  cover: '',
  wallpaper: ''
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        habits: Array.isArray(parsed.habits) && parsed.habits.length ? parsed.habits : [...DEFAULT_HABITS],
        logs: normalizeLogs(parsed.logs),
        thoughts: Array.isArray(parsed.thoughts) ? parsed.thoughts : [],
        fomo: Array.isArray(parsed.fomo) ? parsed.fomo : [],
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        debts: Array.isArray(parsed.debts) ? parsed.debts : [],
        studyLinks: Array.isArray(parsed.studyLinks) ? parsed.studyLinks : [...DEFAULT_STUDY_LINKS],
        health: {
          ...DEFAULT_HEALTH,
          ...(parsed.health || {}),
          workouts: Array.isArray(parsed.health?.workouts) ? parsed.health.workouts : []
        },
        chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
        journals: Array.isArray(parsed.journals) ? parsed.journals : [],
        profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
        updatedAt: parsed.updatedAt || 0
      };
    }
  } catch (e) {
    console.error('Failed to load state:', e);
  }
  return {
    habits: [...DEFAULT_HABITS],
    logs: {},
    thoughts: [],
    fomo: [],
    expenses: [],
    debts: [],
    studyLinks: [...DEFAULT_STUDY_LINKS],
    health: { ...DEFAULT_HEALTH, workouts: [] },
    chatHistory: [],
    journals: [],
    profile: { ...DEFAULT_PROFILE },
    updatedAt: 0
  };
}

let state = loadState();
let cloudSyncTimer = null;

function saveState(skipCloud = false) {
  if (!skipCloud) {
    state.updatedAt = Date.now();
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (!skipCloud && getCloudEndpoint()) {
    clearTimeout(cloudSyncTimer);
    setSyncBadge('syncing', 'Đang lưu...');
    cloudSyncTimer = setTimeout(() => {
      syncPush(true);
    }, 1200);
  }
}

function getDayLog(dateKey = getDateKey()) {
  if (!state.logs[dateKey]) {
    state.logs[dateKey] = {
      completed: [],
      mood: 0,
      note: '',
      focusMinutes: 0,
      focusSessions: 0
    };
  }
  if (!Array.isArray(state.logs[dateKey].completed)) {
    state.logs[dateKey].completed = [];
  }
  return state.logs[dateKey];
}

function normalizeLogs(logsObj) {
  const out = {};
  if (!logsObj || typeof logsObj !== 'object') return out;
  Object.keys(logsObj).forEach(k => {
    const l = logsObj[k] || {};
    out[k] = {
      completed: Array.isArray(l.completed) ? l.completed : [],
      mood: l.mood || 0,
      note: l.note || '',
      focusMinutes: l.focusMinutes || 0,
      focusSessions: l.focusSessions || 0
    };
  });
  return out;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ============================================================
   UNIFIED CUSTOM DIALOG (Replaces browser confirm / prompt)
   ============================================================ */
function openAppDialog({
  icon = '✨',
  title = 'Xác nhận',
  message = '',
  okText = 'Xác nhận',
  cancelText = 'Huỷ',
  danger = false,
  input = false,
  inputType = 'text',
  defaultValue = '',
  placeholder = ''
}) {
  return new Promise((resolve) => {
    const backdrop = document.getElementById('app-dialog-modal');
    const iconEl = document.getElementById('dialog-icon');
    const titleEl = document.getElementById('dialog-title');
    const msgEl = document.getElementById('dialog-message');
    const inputWrap = document.getElementById('dialog-input-wrap');
    const inputEl = document.getElementById('dialog-input');
    const okBtn = document.getElementById('dialog-btn-ok');
    const cancelBtn = document.getElementById('dialog-btn-cancel');

    iconEl.textContent = icon;
    iconEl.classList.toggle('danger', danger);
    titleEl.textContent = title;
    msgEl.textContent = message;
    okBtn.textContent = okText;
    cancelBtn.textContent = cancelText;
    okBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;

    if (input) {
      inputWrap.classList.remove('hidden');
      inputEl.type = inputType;
      inputEl.value = defaultValue;
      inputEl.placeholder = placeholder;
    } else {
      inputWrap.classList.add('hidden');
    }

    backdrop.classList.remove('hidden');
    if (input) {
      setTimeout(() => { inputEl.focus(); inputEl.select(); }, 30);
    } else {
      setTimeout(() => okBtn.focus(), 30);
    }

    const cleanup = (result) => {
      backdrop.classList.add('hidden');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      backdrop.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };

    const onOk = () => cleanup(input ? inputEl.value : true);
    const onCancel = () => cleanup(input ? null : false);
    const onBackdrop = (e) => { if (e.target === backdrop) onCancel(); };
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Enter') {
        e.preventDefault();
        onOk();
      }
    };

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    backdrop.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

function uiConfirm(opts) {
  return openAppDialog({ ...opts, input: false });
}

function uiPrompt(opts) {
  return openAppDialog({ ...opts, input: true });
}

/* ============================================================
   PROFILE, AVATAR, COVER, THEME, RPG LEVEL & PLAYER STATS
   ============================================================ */
let lastKnownLevel = null;

function getRankInfo(level) {
  if (level >= 21) return { code: 'RANK S', title: 'Huyền thoại' };
  if (level >= 15) return { code: 'RANK A', title: 'Đại cao thủ' };
  if (level >= 10) return { code: 'RANK B', title: 'Tinh anh' };
  if (level >= 6) return { code: 'RANK C', title: 'Chiến binh' };
  if (level >= 3) return { code: 'RANK D', title: 'Tập sự' };
  return { code: 'RANK E', title: 'Tân binh' };
}

function calcXPAndLevel() {
  let xp = 0;
  Object.values(state.logs).forEach(log => {
    xp += (Array.isArray(log.completed) ? log.completed.length : 0) * 20;
    xp += (log.focusSessions || 0) * 30;
  });
  xp += state.fomo.filter(i => i.status === 'skipped').length * 25;
  xp += (state.health?.workouts?.length || 0) * 30;
  xp += (state.journals?.length || 0) * 20;
  xp += (state.debts || []).filter(d => Number(d.total || 0) > 0 && Number(d.paid || 0) >= Number(d.total || 0)).length * 50;

  const xpPerLevel = 200;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const inLevelXp = xp % xpPerLevel;
  const progressPct = Math.round((inLevelXp / xpPerLevel) * 100);
  const rank = getRankInfo(level);
  return { xp, level, inLevelXp, xpPerLevel, progressPct, rank };
}

function calcRPGStats() {
  const h = state.health || DEFAULT_HEALTH;
  const workouts = Array.isArray(h.workouts) ? h.workouts : [];
  let totalFocusSessions = 0;
  let totalHabitsDone = 0;
  Object.values(state.logs).forEach(l => {
    totalFocusSessions += (l.focusSessions || 0);
    totalHabitsDone += (Array.isArray(l.completed) ? l.completed.length : 0);
  });
  const fomoWins = state.fomo.filter(i => i.status === 'skipped').length;
  const streak = calcOverallStreak();

  const str = 10 + workouts.length * 3 + (Number(h.jump) ? Math.floor(Number(h.jump) / 30) : 0) + (Number(h.runKm) ? Math.floor(Number(h.runKm)) : 0);
  const intel = 10 + totalFocusSessions * 3 + (state.journals?.length || 0) * 2;
  const wil = 10 + streak * 4 + fomoWins * 3 + Math.floor(totalHabitsDone / 2);

  const totalIn = state.expenses.filter(e => e.type === 'in').reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalOut = state.expenses.filter(e => (e.type || 'out') === 'out').reduce((s, e) => s + Number(e.amount || 0), 0);
  const gold = totalIn - totalOut;

  return { str, intel, wil, gold };
}

function spawnFloatingXP(amount, extra = '') {
  const pop = document.createElement('div');
  pop.className = 'xp-float';
  pop.textContent = `+${amount} XP${extra ? ' • ' + extra : ''}`;
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 1300);
}

function checkLevelUp(currentLevel, rank) {
  if (lastKnownLevel !== null && currentLevel > lastKnownLevel) {
    playSoftChime(523, 0.14);
    setTimeout(() => playSoftChime(784, 0.22), 140);
    showToast(`🎉 LEVEL UP! Chào mừng lên LV.${currentLevel} (${rank.code} • ${rank.title})!`);
  }
  lastKnownLevel = currentLevel;
}

function renderProfile() {
  const p = state.profile || DEFAULT_PROFILE;
  document.documentElement.setAttribute('data-theme', p.theme || 'emerald');

  const displayName = p.name || DEFAULT_PROFILE.name;
  const initial = displayName.trim().charAt(0).toUpperCase() || 'R';
  const { xp, level, inLevelXp, xpPerLevel, progressPct, rank } = calcXPAndLevel();
  const stats = calcRPGStats();

  checkLevelUp(level, rank);

  document.getElementById('header-brand-name').textContent = displayName;
  document.getElementById('header-level-badge').textContent = `LV.${level}`;
  document.getElementById('profile-display-name').textContent = displayName;
  document.getElementById('profile-level-pill').textContent = `LV.${level} • ${rank.title}`;
  document.getElementById('profile-mantra').textContent = `"${p.mantra || DEFAULT_PROFILE.mantra}"`;
  document.getElementById('xp-bar-fill').style.width = `${progressPct}%`;
  const xpNumEl = document.getElementById('xp-bar-num');
  if (xpNumEl) xpNumEl.textContent = `${inLevelXp}/${xpPerLevel}`;
  const rankTag = document.getElementById('player-rank-tag');
  if (rankTag) rankTag.textContent = `${rank.code} • ${rank.title}`;

  const strEl = document.getElementById('stat-str');
  const intEl = document.getElementById('stat-int');
  const wilEl = document.getElementById('stat-wil');
  const goldEl = document.getElementById('stat-gold');
  if (strEl) strEl.textContent = stats.str;
  if (intEl) intEl.textContent = stats.intel;
  if (wilEl) wilEl.textContent = stats.wil;
  if (goldEl) goldEl.textContent = (stats.gold < 0 ? '-' : '') + formatVND(Math.abs(stats.gold));

  // Avatar (Header + Hero)
  const hImg = document.getElementById('header-avatar-img');
  const hFb = document.getElementById('header-avatar-fallback');
  const pImg = document.getElementById('profile-avatar-img');
  const pFb = document.getElementById('profile-avatar-fallback');

  if (p.avatar) {
    hImg.src = p.avatar;
    hImg.classList.remove('hidden');
    hFb.classList.add('hidden');
    pImg.src = p.avatar;
    pImg.classList.remove('hidden');
    pFb.classList.add('hidden');
  } else {
    hImg.classList.add('hidden');
    hFb.classList.remove('hidden');
    hFb.textContent = initial;
    pImg.classList.add('hidden');
    pFb.classList.remove('hidden');
    pFb.textContent = initial;
  }

  // Cover
  const coverEl = document.getElementById('profile-cover');
  if (p.cover) {
    coverEl.style.backgroundImage = `url(${p.cover})`;
  } else {
    coverEl.style.backgroundImage = '';
  }

  // Full-app Wallpaper (iPad / iPhone / PC)
  const wpEl = document.getElementById('app-wallpaper');
  if (wpEl) {
    if (p.wallpaper) {
      wpEl.style.backgroundImage = `url(${p.wallpaper})`;
      wpEl.classList.add('active');
      document.body.classList.add('has-wallpaper');
    } else {
      wpEl.style.backgroundImage = '';
      wpEl.classList.remove('active');
      document.body.classList.remove('has-wallpaper');
    }
  }
}

function compressImage(file, maxW, maxH, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        const ratio = Math.min(maxW / w, maxH / h, 1);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function openProfileModal() {
  const p = state.profile || DEFAULT_PROFILE;
  document.getElementById('input-profile-name').value = p.name || '';
  document.getElementById('input-profile-mantra').value = p.mantra || '';
  document.querySelectorAll('#theme-picker .theme-dot').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === (p.theme || 'emerald'));
  });
  document.getElementById('profile-modal').classList.remove('hidden');
}

function closeProfileModal() {
  document.getElementById('profile-modal').classList.add('hidden');
}

/* ============================================================
   CLOUD SYNC (FIREBASE REALTIME DATABASE — PC / iPhone / iPad)
   ============================================================ */
function hashSyncCode(str) {
  // Deterministic dual-32-bit FNV-1a hash (works on file:// & https://)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return 'u_' + (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function getCloudEndpoint() {
  const rawUrl = (localStorage.getItem(CLOUD_URL_STORAGE) || '').trim().replace(/\/+$/, '');
  const code = (localStorage.getItem(CLOUD_CODE_STORAGE) || '').trim();
  if (!rawUrl || code.length < 6) return null;
  const bucket = hashSyncCode(code);
  return `${rawUrl}/rebuild_sync/${bucket}.json`;
}

function setSyncBadge(status, label) {
  const pill = document.getElementById('btn-open-sync');
  const textEl = document.getElementById('header-sync-label');
  const modalStatus = document.getElementById('sync-modal-status');
  if (!pill || !textEl) return;
  pill.classList.remove('synced', 'error');
  if (status === 'synced') pill.classList.add('synced');
  if (status === 'error') pill.classList.add('error');
  textEl.textContent = label;
  if (modalStatus) {
    if (status === 'synced') modalStatus.textContent = `✅ ${label} (${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`;
    else if (status === 'error') modalStatus.textContent = `⚠️ ${label}`;
    else if (status === 'syncing') modalStatus.textContent = `🔄 ${label}`;
    else modalStatus.textContent = 'Chưa kết nối Cloud';
  }
}

async function syncPush(silent = false) {
  const endpoint = getCloudEndpoint();
  if (!endpoint) {
    if (!silent) showToast('Vui lòng nhập Firebase URL và Mã đồng bộ trước!');
    return false;
  }
  setSyncBadge('syncing', 'Đang đẩy...');
  try {
    const payload = {
      ...state,
      _syncPrefs: {
        geminiKey: localStorage.getItem(GEMINI_KEY_STORAGE) || '',
        geminiModel: getSelectedModel(),
        gcalClientId: localStorage.getItem(GCAL_CLIENT_ID_STORAGE) || ''
      }
    };
    const res = await fetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    setSyncBadge('synced', 'Đã đồng bộ');
    if (!silent) showToast('☁️ Đã đẩy dữ liệu lên Cloud thành công!');
    return true;
  } catch (err) {
    setSyncBadge('error', 'Lỗi Sync');
    if (!silent) showToast(`⚠️ Lỗi đồng bộ Cloud: ${err.message}`);
    return false;
  }
}

function applySyncedPrefs(cloudData) {
  const prefs = cloudData?._syncPrefs;
  if (!prefs) return;
  if (prefs.geminiKey && !localStorage.getItem(GEMINI_KEY_STORAGE)) {
    localStorage.setItem(GEMINI_KEY_STORAGE, prefs.geminiKey);
  }
  if (prefs.geminiModel) {
    localStorage.setItem(GEMINI_MODEL_STORAGE, prefs.geminiModel);
  }
  if (prefs.gcalClientId && !localStorage.getItem(GCAL_CLIENT_ID_STORAGE)) {
    localStorage.setItem(GCAL_CLIENT_ID_STORAGE, prefs.gcalClientId);
  }
}

async function syncPull(silent = false) {
  const endpoint = getCloudEndpoint();
  if (!endpoint) {
    if (!silent) showToast('Vui lòng nhập Firebase URL và Mã đồng bộ trước!');
    return false;
  }
  setSyncBadge('syncing', 'Đang tải...');
  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cloudData = await res.json();
    if (!cloudData || !cloudData.habits) {
      setSyncBadge('synced', 'Cloud trống');
      if (!silent) showToast('Cloud chưa có dữ liệu — bấm Đẩy lên Cloud để khởi tạo!');
      return false;
    }
    state = {
      habits: Array.isArray(cloudData.habits) && cloudData.habits.length ? cloudData.habits : [...DEFAULT_HABITS],
      logs: normalizeLogs(cloudData.logs),
      thoughts: Array.isArray(cloudData.thoughts) ? cloudData.thoughts : [],
      fomo: Array.isArray(cloudData.fomo) ? cloudData.fomo : [],
      expenses: Array.isArray(cloudData.expenses) ? cloudData.expenses : [],
      debts: Array.isArray(cloudData.debts) ? cloudData.debts : [],
      studyLinks: Array.isArray(cloudData.studyLinks) ? cloudData.studyLinks : [...DEFAULT_STUDY_LINKS],
      health: {
        ...DEFAULT_HEALTH,
        ...(cloudData.health || {}),
        workouts: Array.isArray(cloudData.health?.workouts) ? cloudData.health.workouts : []
      },
      chatHistory: Array.isArray(cloudData.chatHistory) ? cloudData.chatHistory : [],
      journals: Array.isArray(cloudData.journals) ? cloudData.journals : [],
      profile: { ...DEFAULT_PROFILE, ...(cloudData.profile || {}) },
      updatedAt: cloudData.updatedAt || Date.now()
    };
    applySyncedPrefs(cloudData);
    saveState(true);
    renderAll();
    setSyncBadge('synced', 'Đã đồng bộ');
    if (!silent) showToast('☁️ Đã tải dữ liệu mới nhất từ Cloud!');
    return true;
  } catch (err) {
    setSyncBadge('error', 'Lỗi Sync');
    if (!silent) showToast(`⚠️ Không tải được từ Cloud: ${err.message}`);
    return false;
  }
}

async function syncSmart(silent = true) {
  const endpoint = getCloudEndpoint();
  if (!endpoint) {
    setSyncBadge('idle', 'Cloud Sync');
    return;
  }
  setSyncBadge('syncing', 'Đang đồng bộ...');
  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cloudData = await res.json();
    const cloudTime = cloudData?.updatedAt || 0;
    const localTime = state.updatedAt || 0;

    if (cloudData && cloudData.habits && cloudTime > localTime) {
      state = {
        habits: Array.isArray(cloudData.habits) && cloudData.habits.length ? cloudData.habits : [...DEFAULT_HABITS],
        logs: normalizeLogs(cloudData.logs),
        thoughts: Array.isArray(cloudData.thoughts) ? cloudData.thoughts : [],
        fomo: Array.isArray(cloudData.fomo) ? cloudData.fomo : [],
        expenses: Array.isArray(cloudData.expenses) ? cloudData.expenses : [],
        debts: Array.isArray(cloudData.debts) ? cloudData.debts : [],
        studyLinks: Array.isArray(cloudData.studyLinks) ? cloudData.studyLinks : [...DEFAULT_STUDY_LINKS],
        health: {
          ...DEFAULT_HEALTH,
          ...(cloudData.health || {}),
          workouts: Array.isArray(cloudData.health?.workouts) ? cloudData.health.workouts : []
        },
        chatHistory: Array.isArray(cloudData.chatHistory) ? cloudData.chatHistory : [],
        journals: Array.isArray(cloudData.journals) ? cloudData.journals : [],
        profile: { ...DEFAULT_PROFILE, ...(cloudData.profile || {}) },
        updatedAt: cloudTime
      };
      saveState(true);
      renderAll();
      setSyncBadge('synced', 'Đã đồng bộ');
      if (!silent) showToast('☁️ Đã cập nhật dữ liệu mới nhất từ Cloud!');
    } else {
      await syncPush(silent);
    }
  } catch (err) {
    setSyncBadge('error', 'Lỗi Sync');
    if (!silent) showToast(`⚠️ Lỗi kết nối Firebase: ${err.message}`);
  }
}

function openSyncModal() {
  document.getElementById('input-firebase-url').value = localStorage.getItem(CLOUD_URL_STORAGE) || '';
  document.getElementById('input-sync-code').value = localStorage.getItem(CLOUD_CODE_STORAGE) || '';
  document.getElementById('sync-modal').classList.remove('hidden');
}

function closeSyncModal() {
  document.getElementById('sync-modal').classList.add('hidden');
}

/* ============================================================
   COACH BANNER & HEADER
   ============================================================ */
function renderHeaderAndBanner() {
  const now = new Date();
  const days = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const dateStr = `${days[now.getDay()]}, ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
  document.getElementById('today-date-label').textContent = dateStr;

  const overallStreak = calcOverallStreak();
  document.getElementById('header-streak').textContent = `${overallStreak} ngày`;

  const savedTotal = state.fomo
    .filter(item => item.status === 'skipped')
    .reduce((sum, item) => sum + Number(item.price || 0), 0);
  document.getElementById('header-saved').textContent = formatVND(savedTotal);

  const hour = now.getHours();
  const min = now.getMinutes();
  const banner = document.getElementById('coach-banner');
  const msgEl = document.getElementById('coach-message');
  banner.classList.remove('warning');

  if (hour >= 22 && (hour > 22 || min >= 30)) {
    banner.classList.add('warning');
    msgEl.textContent = '⏰ Qua 22:30 — chuẩn bị cất điện thoại ngủ trước 23:00.';
  } else if (hour < 8) {
    msgEl.textContent = '🌅 Chào buổi sáng — bắt đầu nhẹ nhàng & tập trung.';
  } else if (hour < 17) {
    msgEl.textContent = '🎯 Giờ học tập — giữ sự tập trung nhé.';
  } else {
    msgEl.textContent = '🌙 Buổi tối — vận động, viết nhật ký và ngủ sớm.';
  }
}

/* ============================================================
   HABITS & STREAKS
   ============================================================ */
function calcDayPercent(dateKey) {
  const log = state.logs[dateKey];
  if (!log || !state.habits.length) return 0;
  const validIds = new Set(state.habits.map(h => h.id));
  const doneCount = (log.completed || []).filter(id => validIds.has(id)).length;
  return Math.round((doneCount / state.habits.length) * 100);
}

function calcOverallStreak() {
  let streak = 0;
  const todayPct = calcDayPercent(getDateKey());
  let startOffset = todayPct >= 80 ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    if (calcDayPercent(getPastDateKey(i)) >= 80) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function calcHabitStreak(habitId) {
  let streak = 0;
  const todayLog = state.logs[getDateKey()];
  const doneToday = todayLog && Array.isArray(todayLog.completed) && todayLog.completed.includes(habitId);
  let startOffset = doneToday ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const log = state.logs[getPastDateKey(i)];
    if (log && Array.isArray(log.completed) && log.completed.includes(habitId)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function renderTodayTab() {
  const todayKey = getDateKey();
  const log = getDayLog(todayKey);
  const validIds = new Set(state.habits.map(h => h.id));
  const doneCount = log.completed.filter(id => validIds.has(id)).length;
  const total = state.habits.length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  // Ring
  const circumference = 2 * Math.PI * 52;
  const ring = document.getElementById('today-ring-fg');
  ring.style.strokeDashoffset = circumference - (pct / 100) * circumference;
  document.getElementById('today-percent').textContent = `${pct}%`;

  // Status text
  const titleEl = document.getElementById('today-status-title');
  const subEl = document.getElementById('today-status-sub');
  if (pct === 100) {
    titleEl.textContent = '🔥 Ngày hoàn hảo! Đỉnh cao kỷ luật!';
    subEl.textContent = 'Bạn đã chiến thắng phiên bản cũ của chính mình hôm nay.';
  } else if (pct >= 80) {
    titleEl.textContent = '💪 Tuyệt vời! Đã giữ vững chuỗi kỷ luật!';
    subEl.textContent = 'Chỉ còn 1 chút nữa là đạt 100% hôm nay.';
  } else if (pct > 0) {
    titleEl.textContent = '⚡ Đang vào guồng — tiếp tục nhé!';
    subEl.textContent = 'Từng hành động nhỏ đang tái lập trình lại não bộ của bạn.';
  } else {
    titleEl.textContent = 'Sẵn sàng chinh phục ngày mới!';
    subEl.textContent = 'Hoàn thành ít nhất 80% các mục cốt lõi để nối dài chuỗi kỷ luật.';
  }

  // Mini metrics
  document.getElementById('today-done-count').textContent = `${doneCount}/${total}`;
  document.getElementById('today-focus-mins').textContent = `${log.focusMinutes || 0} phút`;
  const todaySpent = state.expenses
    .filter(e => e.date === todayKey && (e.type || 'out') === 'out')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  document.getElementById('today-spent').textContent = formatVND(todaySpent);

  // Habits list
  const listEl = document.getElementById('habits-list');
  listEl.innerHTML = '';
  state.habits.forEach(habit => {
    const isDone = log.completed.includes(habit.id);
    const hStreak = calcHabitStreak(habit.id);
    const div = document.createElement('div');
    div.className = `habit-item ${isDone ? 'done' : ''}`;
    div.innerHTML = `
      <div class="habit-left">
        <div class="habit-check">${isDone ? '✓' : ''}</div>
        <span class="habit-emoji">${habit.emoji}</span>
        <div class="habit-info">
          <strong>${escapeHtml(habit.title)}</strong>
          ${habit.desc ? `<small>${escapeHtml(habit.desc)}</small>` : ''}
        </div>
      </div>
      <div class="habit-right">
        <span class="habit-streak-tag">🔥 ${hStreak}d</span>
        <button type="button" class="btn-delete-habit" title="Xoá thói quen" data-id="${habit.id}">×</button>
      </div>
    `;
    div.addEventListener('click', async (e) => {
      if (e.target.closest('.btn-delete-habit')) {
        e.stopPropagation();
        const ok = await uiConfirm({
          icon: '🗑️',
          title: 'Xoá thói quen',
          message: `Bạn có chắc muốn xoá thói quen "${habit.title}" không?`,
          okText: 'Xoá',
          danger: true
        });
        if (ok) {
          state.habits = state.habits.filter(h => h.id !== habit.id);
          saveState();
          renderAll();
          showToast(`Đã xoá thói quen "${habit.title}".`);
        }
        return;
      }
      toggleHabit(habit.id);
    });
    listEl.appendChild(div);
  });

  // Mood & Note
  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.mood) === Number(log.mood));
  });
  const noteEl = document.getElementById('daily-note');
  if (document.activeElement !== noteEl) {
    noteEl.value = log.note || '';
  }
}

function toggleHabit(habitId) {
  const log = getDayLog();
  const idx = log.completed.indexOf(habitId);
  if (idx >= 0) {
    log.completed.splice(idx, 1);
  } else {
    log.completed.push(habitId);
    playSoftChime(580, 0.08);
    spawnFloatingXP(20, 'WIL');
  }
  saveState();
  renderAll();
}

function copyCoachReport() {
  const todayKey = getDateKey();
  const log = getDayLog(todayKey);
  const pct = calcDayPercent(todayKey);
  const moodMap = { 1: '😫 (1/5)', 2: '😕 (2/5)', 3: '🙂 (3/5)', 4: '💪 (4/5)', 5: '🔥 (5/5)' };
  const lines = [
    `📋 CHECK-IN NGÀY ${todayKey} (Điểm kỷ luật: ${pct}%)`,
    ...state.habits.map(h => `${log.completed.includes(h.id) ? '✅' : '⬜'} ${h.title}`),
    `🎯 Tập trung: ${log.focusMinutes || 0} phút (${log.focusSessions || 0} phiên)`,
    `⚡ Năng lượng: ${moodMap[log.mood] || 'Chưa chọn'}`,
    `📝 Ghi chú: ${log.note ? log.note.trim() : '(Trống)'}`
  ];
  navigator.clipboard.writeText(lines.join('\n')).then(() => {
    showToast('Đã copy báo cáo! Dán vào khung chat gửi Coach nhé 💪');
  }).catch(() => {
    showToast('Không copy tự động được — hãy kiểm tra quyền trình duyệt.');
  });
}

/* ============================================================
   FOCUS MODE (POMODORO + AMBIENT NOISE + THOUGHT PARKING)
   ============================================================ */
const timer = {
  workMins: 40,
  breakMins: 10,
  isBreak: false,
  remainingSec: 40 * 60,
  totalSec: 40 * 60,
  running: false,
  interval: null
};

function renderTimer() {
  const m = String(Math.floor(timer.remainingSec / 60)).padStart(2, '0');
  const s = String(timer.remainingSec % 60).padStart(2, '0');
  document.getElementById('timer-clock').textContent = `${m}:${s}`;

  const circumference = 2 * Math.PI * 88;
  const progress = timer.totalSec ? (timer.totalSec - timer.remainingSec) / timer.totalSec : 0;
  const ring = document.getElementById('timer-ring-fg');
  ring.style.strokeDashoffset = circumference * progress;
  ring.style.stroke = timer.isBreak ? 'var(--emerald)' : 'var(--cyan)';

  const badge = document.getElementById('focus-mode-badge');
  badge.textContent = timer.isBreak ? 'Nghỉ giải lao' : 'Đang học';
  badge.className = `badge ${timer.isBreak ? 'badge-emerald' : 'badge-cyan'}`;

  document.getElementById('timer-session-label').textContent = timer.isBreak
    ? 'Nghỉ ngắn'
    : 'Tập trung';

  document.getElementById('btn-timer-toggle').textContent = timer.running ? '⏸ Tạm dừng' : '▶ Bắt đầu';
  const log = getDayLog();
  document.getElementById('focus-sessions-count').textContent = log.focusSessions || 0;
}

function toggleTimer() {
  if (timer.running) {
    clearInterval(timer.interval);
    timer.running = false;
  } else {
    timer.running = true;
    timer.interval = setInterval(() => {
      if (timer.remainingSec > 0) {
        timer.remainingSec--;
        renderTimer();
      } else {
        onTimerComplete();
      }
    }, 1000);
  }
  renderTimer();
}

function onTimerComplete() {
  clearInterval(timer.interval);
  timer.running = false;
  playSoftChime(740, 0.25);

  if (!timer.isBreak) {
    const log = getDayLog();
    log.focusMinutes = (log.focusMinutes || 0) + timer.workMins;
    log.focusSessions = (log.focusSessions || 0) + 1;
    saveState();
    showToast(`🎉 Hoàn thành ${timer.workMins} phút tập trung! Nghỉ ${timer.breakMins} phút nhé.`);
    timer.isBreak = true;
    timer.totalSec = timer.breakMins * 60;
    timer.remainingSec = timer.totalSec;
  } else {
    showToast('⚡ Hết giờ nghỉ! Sẵn sàng cho phiên tập trung tiếp theo.');
    timer.isBreak = false;
    timer.totalSec = timer.workMins * 60;
    timer.remainingSec = timer.totalSec;
  }
  renderAll();
}

function resetTimer() {
  clearInterval(timer.interval);
  timer.running = false;
  timer.totalSec = (timer.isBreak ? timer.breakMins : timer.workMins) * 60;
  timer.remainingSec = timer.totalSec;
  renderTimer();
}

function skipTimerPhase() {
  clearInterval(timer.interval);
  timer.running = false;
  timer.isBreak = !timer.isBreak;
  timer.totalSec = (timer.isBreak ? timer.breakMins : timer.workMins) * 60;
  timer.remainingSec = timer.totalSec;
  renderTimer();
}

// Web Audio API: Soft Chime + Focus Sound Studio (Piano, Alpha/Theta Brainwaves, Rain)
let audioCtx = null;
let soundMasterGain = null;
let activeSoundNodes = [];
let pianoInterval = null;
let currentSoundMode = 'off';
let soundVolume = 0.45;

function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playSoftChime(freq = 620, duration = 0.15) {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function stopFocusSound() {
  if (pianoInterval) {
    clearInterval(pianoInterval);
    pianoInterval = null;
  }
  activeSoundNodes.forEach(node => {
    try {
      if (typeof node.stop === 'function') node.stop();
      if (typeof node.disconnect === 'function') node.disconnect();
    } catch (e) {}
  });
  activeSoundNodes = [];
  if (soundMasterGain) {
    try { soundMasterGain.disconnect(); } catch (e) {}
    soundMasterGain = null;
  }
}

function playSoftPianoNote(ctx, dest, freq, startTime, duration = 2.6, amp = 0.12) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, startTime);
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, startTime);
  filter.frequency.exponentialRampToValueAtTime(360, startTime + duration);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(amp, startTime + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.05);
  osc2.stop(startTime + duration + 0.05);
}

function startFocusSound(mode) {
  stopFocusSound();
  currentSoundMode = mode;

  document.querySelectorAll('#sound-modes .sound-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sound === mode);
  });

  if (mode === 'off') return;

  try {
    const ctx = getAudioCtx();
    soundMasterGain = ctx.createGain();
    soundMasterGain.gain.value = soundVolume;
    soundMasterGain.connect(ctx.destination);

    if (mode === 'rain') {
      const bufferSize = 3 * ctx.sampleRate;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = output[i];
        output[i] *= 0.35;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      source.connect(filter);
      filter.connect(soundMasterGain);
      source.start();
      activeSoundNodes.push(source, filter);
      showToast('🌧️ Đang phát tiếng mưa dịu êm');
    } else if (mode === 'alpha' || mode === 'theta') {
      // Binaural Beats: Alpha = 10Hz focus, Theta = 6Hz deep calm
      const baseFreq = mode === 'alpha' ? 200 : 174;
      const beatDiff = mode === 'alpha' ? 10 : 6;

      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.22;

      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = baseFreq;
      oscR.frequency.value = baseFreq + beatDiff;

      if (panL && panR) {
        panL.pan.value = -0.85;
        panR.pan.value = 0.85;
        oscL.connect(panL);
        oscR.connect(panR);
        panL.connect(subGain);
        panR.connect(subGain);
        activeSoundNodes.push(panL, panR);
      } else {
        oscL.connect(subGain);
        oscR.connect(subGain);
      }
      subGain.connect(soundMasterGain);
      oscL.start();
      oscR.start();
      activeSoundNodes.push(oscL, oscR, subGain);
      showToast(mode === 'alpha'
        ? '🧠 Sóng Alpha 10Hz (Tập trung sâu — đeo tai nghe để hiệu quả nhất!)'
        : '🌌 Sóng Theta 6Hz (Thư giãn & sáng tạo — đeo tai nghe để hiệu quả nhất!)');
    } else if (mode === 'piano') {
      // Warm procedural ambient piano: Cmaj7 -> Am7 -> Fmaj7 -> G6
      const chords = [
        [261.63, 329.63, 392.00, 493.88], // Cmaj7
        [220.00, 261.63, 329.63, 392.00], // Am7
        [174.61, 220.00, 261.63, 329.63], // Fmaj7
        [196.00, 246.94, 293.66, 329.63]  // G6
      ];
      const melodyPool = [523.25, 587.33, 659.25, 783.99, 880.00];
      let step = 0;

      const playBar = () => {
        if (currentSoundMode !== 'piano' || !soundMasterGain) return;
        const now = ctx.currentTime;
        const chord = chords[step % chords.length];
        chord.forEach((f, idx) => {
          playSoftPianoNote(ctx, soundMasterGain, f, now + idx * 0.22, 3.2, 0.11);
        });
        // Gentle sparse melody note
        if (Math.random() > 0.25) {
          const mel = melodyPool[Math.floor(Math.random() * melodyPool.length)];
          playSoftPianoNote(ctx, soundMasterGain, mel, now + 1.4, 2.4, 0.08);
        }
        step++;
      };

      playBar();
      pianoInterval = setInterval(playBar, 3400);
      showToast('🎹 Đang phát nhạc Piano không lời nhẹ nhàng');
    }
  } catch (e) {
    showToast('Trình duyệt chặn âm thanh tự động — bấm lại lần nữa nhé!');
  }
}

// Study Launchpad (Quick Links)
function renderStudyLinks() {
  const grid = document.getElementById('study-links-grid');
  if (!grid) return;
  const links = Array.isArray(state.studyLinks) ? state.studyLinks : [];
  grid.innerHTML = '';

  if (!links.length) {
    grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">Chưa có lối tắt nào. Bấm <strong>+ Thêm trang học</strong> để lưu các trang bạn hay dùng!</div>';
    return;
  }

  links.forEach(item => {
    let host = item.url;
    try { host = new URL(item.url).hostname.replace(/^www\./, ''); } catch (e) {}

    const card = document.createElement('div');
    card.className = 'study-link-card';
    card.innerHTML = `
      <a class="study-link-main" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
        <div class="study-link-icon">${escapeHtml(item.emoji || '📚')}</div>
        <div class="study-link-info">
          <strong>${escapeHtml(item.title)}</strong>
          <small>${escapeHtml(host)}</small>
        </div>
      </a>
      <button type="button" class="btn-delete-habit" title="Xoá lối tắt">×</button>
    `;
    card.querySelector('.btn-delete-habit').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.studyLinks = state.studyLinks.filter(l => l.id !== item.id);
      saveState();
      renderStudyLinks();
    });
    grid.appendChild(card);
  });
}

// Thought Parking Lot
function renderThoughts() {
  const listEl = document.getElementById('thoughts-list');
  listEl.innerHTML = '';
  if (!state.thoughts.length) {
    listEl.innerHTML = '<li class="empty-state">Chưa có suy nghĩ nào bị "đỗ xe". Tâm trí đang rất sạch sẽ!</li>';
    return;
  }
  state.thoughts.forEach(item => {
    const li = document.createElement('li');
    li.className = `thought-item ${item.done ? 'done' : ''}`;
    li.innerHTML = `
      <div class="thought-left">
        <input type="checkbox" ${item.done ? 'checked' : ''} />
        <span>${escapeHtml(item.text)}</span>
      </div>
      <button class="btn-delete-habit" title="Xoá">×</button>
    `;
    li.querySelector('.thought-left').addEventListener('click', () => {
      item.done = !item.done;
      saveState();
      renderThoughts();
    });
    li.querySelector('.btn-delete-habit').addEventListener('click', () => {
      state.thoughts = state.thoughts.filter(t => t.id !== item.id);
      saveState();
      renderThoughts();
    });
    listEl.appendChild(li);
  });
}

/* ============================================================
   ANTI-FOMO 48H VAULT & EXPENSE TRACKER
   ============================================================ */
function formatCountdown(ms) {
  if (ms <= 0) return 'Đã mở khoá 48h';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `Còn ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderFomoTab() {
  const now = Date.now();
  const savedItems = state.fomo.filter(i => i.status === 'skipped');
  const lockedItems = state.fomo.filter(i => i.status === 'waiting');

  const savedTotal = savedItems.reduce((s, i) => s + Number(i.price || 0), 0);
  const lockedTotal = lockedItems.reduce((s, i) => s + Number(i.price || 0), 0);

  document.getElementById('fomo-saved-total').textContent = formatVND(savedTotal);
  document.getElementById('fomo-wins-count').textContent = `${savedItems.length} lần thắng cơn thèm mua`;
  document.getElementById('fomo-locked-total').textContent = formatVND(lockedTotal);
  document.getElementById('fomo-locked-count').textContent = `${lockedItems.length} món`;
  const lockedBadge = document.getElementById('fomo-locked-badge');
  if (lockedBadge) lockedBadge.textContent = lockedItems.length;

  // Cashflow KPIs (Income vs Expense)
  const totalIn = state.expenses
    .filter(e => e.type === 'in')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalOut = state.expenses
    .filter(e => (e.type || 'out') === 'out')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const balance = totalIn - totalOut;
  const balEl = document.getElementById('fin-balance-total');
  if (balEl) {
    balEl.textContent = (balance < 0 ? '-' : '') + formatVND(Math.abs(balance));
    balEl.className = `big-num ${balance < 0 ? 'text-rose' : 'text-cyan'}`;
  }
  const inOutEl = document.getElementById('fin-in-out-summary');
  if (inOutEl) inOutEl.textContent = `Thu: ${formatVND(totalIn)} • Chi: ${formatVND(totalOut)}`;

  const todayKey = getDateKey();
  const last7Keys = new Set(Array.from({ length: 7 }, (_, i) => getPastDateKey(i)));
  const todayExp = state.expenses
    .filter(e => e.date === todayKey && (e.type || 'out') === 'out')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const weekExp = state.expenses
    .filter(e => last7Keys.has(e.date) && (e.type || 'out') === 'out')
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  document.getElementById('expense-today-total').textContent = formatVND(todayExp);
  document.getElementById('expense-week-total').textContent = `7 ngày: ${formatVND(weekExp)}`;

  // Debts KPIs & List
  const debts = Array.isArray(state.debts) ? state.debts : [];
  const unpaidDebts = debts.filter(d => Number(d.total || 0) - Number(d.paid || 0) > 0);
  const totalDebtRem = unpaidDebts.reduce((s, d) => s + Math.max(0, Number(d.total || 0) - Number(d.paid || 0)), 0);

  const debtTotalEl = document.getElementById('fin-debt-total');
  if (debtTotalEl) debtTotalEl.textContent = formatVND(totalDebtRem);
  const debtCountEl = document.getElementById('fin-debt-count');
  if (debtCountEl) debtCountEl.textContent = `${unpaidDebts.length} khoản chưa trả hết`;

  const debtList = document.getElementById('debt-list');
  if (debtList) {
    debtList.innerHTML = '';
    if (!debts.length) {
      debtList.innerHTML = '<div class="empty-state">Chưa có khoản nợ nào. Nếu có nợ Shopee/bạn bè, thêm vào đây để lên kế hoạch trả dứt điểm nhé!</div>';
    } else {
      const sorted = [...debts].sort((a, b) => {
        const remA = Math.max(0, Number(a.total) - Number(a.paid || 0));
        const remB = Math.max(0, Number(b.total) - Number(b.paid || 0));
        if ((remA === 0) !== (remB === 0)) return remA === 0 ? 1 : -1;
        return (a.due || '9999').localeCompare(b.due || '9999');
      });

      sorted.forEach(d => {
        const total = Number(d.total || 0);
        const paid = Math.min(total, Number(d.paid || 0));
        const rem = Math.max(0, total - paid);
        const pct = total > 0 ? Math.round((paid / total) * 100) : 100;
        const isPaid = rem === 0;

        const div = document.createElement('div');
        div.className = `debt-item ${isPaid ? 'paid' : ''}`;
        div.innerHTML = `
          <div class="debt-top">
            <div>
              <strong>${escapeHtml(d.name)}</strong>
              <div class="muted small">${escapeHtml(d.type || 'Khoản nợ')}${d.due ? ` • Hạn: ${escapeHtml(d.due)}` : ''}</div>
            </div>
            <span class="debt-remaining">${isPaid ? '✅ Đã trả hết' : 'Còn ' + formatVND(rem)}</span>
          </div>
          <div class="debt-progress-track">
            <div class="debt-progress-fill" style="width: ${pct}%"></div>
          </div>
          <div class="debt-foot">
            <span class="muted small">Đã trả ${formatVND(paid)} / ${formatVND(total)} (${pct}%)</span>
            <div class="btn-group">
              ${!isPaid && d.due ? '<button type="button" class="btn btn-ghost btn-sm btn-debt-cal" title="Thêm nhắc hạn trả vào Google Calendar">📅 Nhắc lịch</button>' : ''}
              ${!isPaid ? '<button type="button" class="btn btn-accent btn-sm btn-pay-part">💸 Trả bớt</button>' : ''}
              ${!isPaid ? '<button type="button" class="btn btn-primary btn-sm btn-pay-all">✅ Trả hết</button>' : ''}
              <button type="button" class="btn-delete-habit btn-del-debt" title="Xoá khoản nợ">×</button>
            </div>
          </div>
        `;

        const debtCalBtn = div.querySelector('.btn-debt-cal');
        if (debtCalBtn) {
          debtCalBtn.addEventListener('click', () => {
            createGCalEvent({
              summary: `💸 Hạn trả nợ: ${d.name} (${formatVND(rem)})`,
              date: d.due,
              allDay: true,
              description: `Khoản nợ ${d.type || ''} trong REBUILD. Số tiền còn lại: ${formatVND(rem)}.`
            });
          });
        }

        const payPartBtn = div.querySelector('.btn-pay-part');
        if (payPartBtn) {
          payPartBtn.addEventListener('click', async () => {
            const raw = await uiPrompt({
              icon: '💸',
              title: `Trả bớt "${d.name}"`,
              message: `Còn nợ ${formatVND(rem)}. Số tiền trả sẽ tự động trừ vào Số dư ví:`,
              okText: 'Ghi nhận',
              inputType: 'number',
              defaultValue: String(Math.min(rem, 100000)),
              placeholder: 'Ví dụ: 100000'
            });
            const amt = Number(raw);
            if (!amt || amt <= 0) return;
            const actual = Math.min(rem, amt);
            d.paid = paid + actual;
            state.expenses.unshift({
              id: Date.now().toString(),
              type: 'out',
              name: `Trả nợ: ${d.name}`,
              amount: actual,
              category: 'Trả nợ',
              date: getDateKey()
            });
            saveState();
            showToast(`💪 Tuyệt vời! Đã trả ${formatVND(actual)} cho "${d.name}"`);
            renderAll();
          });
        }

        const payAllBtn = div.querySelector('.btn-pay-all');
        if (payAllBtn) {
          payAllBtn.addEventListener('click', async () => {
            const ok = await uiConfirm({
              icon: '🎉',
              title: 'Xác nhận trả hết nợ',
              message: `Trả hết ${formatVND(rem)} cho "${d.name}" (tự động trừ vào Số dư ví)?`,
              okText: 'Đã trả hết!'
            });
            if (!ok) return;
            d.paid = total;
            state.expenses.unshift({
              id: Date.now().toString(),
              type: 'out',
              name: `Trả dứt điểm: ${d.name}`,
              amount: rem,
              category: 'Trả nợ',
              date: getDateKey()
            });
            saveState();
            showToast(`🎉 Chúc mừng! Bạn đã xoá sạch nợ "${d.name}"!`);
            renderAll();
          });
        }

        div.querySelector('.btn-del-debt').addEventListener('click', async () => {
          const ok = await uiConfirm({
            icon: '🗑️',
            title: 'Xoá khoản nợ',
            message: `Bạn có chắc muốn xoá khoản nợ "${d.name}" khỏi sổ không?`,
            okText: 'Xoá',
            danger: true
          });
          if (ok) {
            state.debts = state.debts.filter(item => item.id !== d.id);
            saveState();
            renderAll();
            showToast(`Đã xoá khoản nợ "${d.name}".`);
          }
        });

        debtList.appendChild(div);
      });
    }
  }

  // FOMO list
  const fomoList = document.getElementById('fomo-list');
  fomoList.innerHTML = '';
  if (!lockedItems.length) {
    fomoList.innerHTML = '<div class="empty-state">Hộp cách ly đang trống. Rất tốt — không có cơn FOMO nào!</div>';
  } else {
    lockedItems.forEach(item => {
      const rem = item.unlockAt - now;
      const unlocked = rem <= 0;
      const div = document.createElement('div');
      div.className = 'fomo-item';
      div.innerHTML = `
        <div class="fomo-top">
          <strong>${escapeHtml(item.name)}</strong>
          <span class="fomo-price">${formatVND(item.price)}</span>
        </div>
        ${item.reason ? `<p class="muted small">Lý do: ${escapeHtml(item.reason)}</p>` : ''}
        <div class="fomo-meta">
          <span class="countdown-tag ${unlocked ? 'unlocked' : ''}" data-unlock="${item.unlockAt}">
            ${formatCountdown(rem)}
          </span>
          <div class="btn-group">
            <button class="btn btn-primary btn-sm btn-skip-fomo">🛡️ Bỏ qua (Tiết kiệm)</button>
            ${unlocked ? '<button class="btn btn-ghost btn-sm btn-buy-fomo">Mua</button>' : ''}
          </div>
        </div>
      `;
      div.querySelector('.btn-skip-fomo').addEventListener('click', () => {
        item.status = 'skipped';
        saveState();
        showToast(`🔥 Tuyệt vời! Bạn vừa cứu được ${formatVND(item.price)} khỏi FOMO!`);
        renderAll();
      });
      const buyBtn = div.querySelector('.btn-buy-fomo');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          item.status = 'bought';
          state.expenses.unshift({
            id: Date.now().toString(),
            type: 'out',
            name: item.name,
            amount: item.price,
            category: 'Khác',
            date: getDateKey()
          });
          saveState();
          showToast('Đã chuyển vào danh sách chi tiêu hôm nay.');
          renderAll();
        });
      }
      fomoList.appendChild(div);
    });
  }

  // Cashflow list (latest 30)
  const expList = document.getElementById('expense-list');
  expList.innerHTML = '';
  const recentExp = state.expenses.slice(0, 30);
  if (!recentExp.length) {
    expList.innerHTML = '<div class="empty-state">Chưa ghi giao dịch tiền vào / tiền ra nào.</div>';
  } else {
    recentExp.forEach(exp => {
      const isIn = exp.type === 'in';
      const div = document.createElement('div');
      div.className = 'expense-item';
      div.innerHTML = `
        <div>
          <strong>${isIn ? '🟢 ' : '🔴 '}${escapeHtml(exp.name)}</strong>
          <div class="muted small">${escapeHtml(exp.category)} • ${exp.date}</div>
        </div>
        <div class="btn-group" style="align-items:center">
          <span class="${isIn ? 'income-amount' : 'expense-amount'}">${isIn ? '+' : '-'}${formatVND(exp.amount)}</span>
          <button class="btn-delete-habit" title="Xoá">×</button>
        </div>
      `;
      div.querySelector('.btn-delete-habit').addEventListener('click', () => {
        state.expenses = state.expenses.filter(e => e.id !== exp.id);
        saveState();
        renderAll();
      });
      expList.appendChild(div);
    });
  }
}

/* ============================================================
   PROGRESS & ANALYTICS
   ============================================================ */
function renderProgressTab() {
  // 7-day bar chart
  const chartEl = document.getElementById('weekly-chart');
  chartEl.innerHTML = '';
  const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    const pct = calcDayPercent(key);
    const col = document.createElement('div');
    col.className = 'bar-col';
    col.innerHTML = `
      <span class="bar-val">${pct}%</span>
      <div class="bar-track">
        <div class="bar-fill" style="height: ${pct}%"></div>
      </div>
      <span class="bar-label">${i === 0 ? 'Nay' : dayLabels[d.getDay()]}</span>
    `;
    chartEl.appendChild(col);
  }

  // 28-day heatmap
  const heatEl = document.getElementById('heatmap-grid');
  heatEl.innerHTML = '';
  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    const pct = calcDayPercent(key);
    let lvl = 0;
    if (pct === 100) lvl = 4;
    else if (pct >= 75) lvl = 3;
    else if (pct >= 40) lvl = 2;
    else if (pct > 0) lvl = 1;

    const box = document.createElement('div');
    box.className = `heat-box lvl-${lvl}`;
    box.title = `${key}: ${pct}% kỷ luật`;
    box.textContent = d.getDate();
    heatEl.appendChild(box);
  }

  // Achievements Grid
  const achGrid = document.getElementById('achievements-grid');
  const achLabel = document.getElementById('ach-count-label');
  if (achGrid) {
    let totalDone = 0;
    let totalFocusMins = 0;
    Object.values(state.logs).forEach(l => {
      totalDone += (Array.isArray(l.completed) ? l.completed.length : 0);
      totalFocusMins += (l.focusMinutes || 0);
    });
    const streak = calcOverallStreak();
    const fomoWins = state.fomo.filter(i => i.status === 'skipped').length;
    const workouts = state.health?.workouts?.length || 0;
    const journals = state.journals?.length || 0;
    const debtsPaid = (state.debts || []).filter(d => Number(d.total || 0) > 0 && Number(d.paid || 0) >= Number(d.total || 0)).length;

    const badges = [
      { icon: '🌅', title: 'Khởi hành', desc: 'Xong nhiệm vụ đầu', ok: totalDone >= 1 },
      { icon: '🔥', title: 'Bất bại 3 ngày', desc: 'Chuỗi ≥ 3 ngày', ok: streak >= 3 },
      { icon: '🧠', title: 'Học giả', desc: 'Luyện công ≥ 120p', ok: totalFocusMins >= 120 },
      { icon: '🏐', title: 'Chiến thần sân bóng', desc: 'Tập ≥ 3 buổi', ok: workouts >= 3 },
      { icon: '🛡️', title: 'Kháng cám dỗ', desc: 'Thắng FOMO ≥ 1 lần', ok: fomoWins >= 1 },
      { icon: '📜', title: 'Người ghi sử', desc: 'Viết ≥ 1 biên niên', ok: journals >= 1 },
      { icon: '👑', title: 'Diệt Boss Nợ', desc: 'Trả hết ≥ 1 khoản nợ', ok: debtsPaid >= 1 }
    ];

    const unlockedCount = badges.filter(b => b.ok).length;
    if (achLabel) achLabel.textContent = `${unlockedCount}/${badges.length}`;
    achGrid.innerHTML = '';
    badges.forEach(b => {
      const el = document.createElement('div');
      el.className = `ach-card ${b.ok ? 'unlocked' : ''}`;
      el.innerHTML = `
        <span class="ach-icon">${b.icon}</span>
        <div class="ach-info">
          <strong>${b.title}</strong>
          <small>${b.desc}</small>
        </div>
      `;
      achGrid.appendChild(el);
    });
  }

  // Per-habit streaks
  const streaksEl = document.getElementById('habit-streaks-grid');
  streaksEl.innerHTML = '';
  state.habits.forEach(h => {
    const st = calcHabitStreak(h.id);
    const card = document.createElement('div');
    card.className = 'streak-card';
    card.innerHTML = `
      <div>
        <span>${h.emoji}</span> <strong>${escapeHtml(h.title)}</strong>
      </div>
      <span class="streak-num">🔥 ${st}d</span>
    `;
    streaksEl.appendChild(card);
  });
}

/* ============================================================
   GEMINI COACH AI
   ============================================================ */
let coachBusy = false;

function formatSimpleMarkdown(text) {
  const escaped = escapeHtml(text);
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function buildCoachSystemPrompt() {
  const shareContext = document.getElementById('coach-share-context')?.checked ?? true;
  const p = state.profile || DEFAULT_PROFILE;
  const userName = p.name && p.name !== DEFAULT_PROFILE.name ? p.name : 'bạn';
  let base = `Bạn là Coach cá nhân về kỷ luật và phát triển bản thân trong ứng dụng REBUILD.
Phong cách giao tiếp:
- Nói tiếng Việt tự nhiên, gần gũi, thẳng thắn, thực tế và truyền động lực (không giáo điều sáo rỗng).
- Câu trả lời ngắn gọn, súc tích, dễ hành động ngay lập tức.
- Tên người dùng: ${userName}. Câu tuyên ngôn cá nhân: "${p.mantra || DEFAULT_PROFILE.mantra}".
- Người dùng là sinh viên đang thay đổi bản thân: mục tiêu ngủ trước 23:00 (dậy 5h15), giảm lướt mạng xã hội, tăng tập trung học tập, không ăn vặt/ăn đêm, chống FOMO chi tiêu, chơi bóng chuyền/tập luyện, nghe nhạc và chăm chút ngoại hình chỉn chu.`;

  if (!shareContext) return base;

  const todayKey = getDateKey();
  const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const log = getDayLog(todayKey);
  const pct = calcDayPercent(todayKey);
  const overallStreak = calcOverallStreak();
  const doneHabits = state.habits.filter(h => log.completed.includes(h.id)).map(h => h.title);
  const todoHabits = state.habits.filter(h => !log.completed.includes(h.id)).map(h => h.title);
  const fomoWaiting = state.fomo.filter(i => i.status === 'waiting').map(i => `${i.name} (${formatVND(i.price)})`);
  const fomoSaved = state.fomo
    .filter(i => i.status === 'skipped')
    .reduce((s, i) => s + Number(i.price || 0), 0);
  const todaySpent = state.expenses
    .filter(e => e.date === todayKey && (e.type || 'out') === 'out')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalDebtRem = (state.debts || [])
    .reduce((s, d) => s + Math.max(0, Number(d.total || 0) - Number(d.paid || 0)), 0);
  const todayCalText = getTodayGCalSummaryForCoach();
  const h = state.health || DEFAULT_HEALTH;
  const healthSummary = [
    h.height ? `Cao ${h.height}cm` : '',
    h.weight ? `Nặng ${h.weight}kg` : '',
    h.jump ? `Sức bật chạm ${h.jump}cm` : '',
    h.runKm ? `Chạy xa nhất ${h.runKm}km${h.runMins ? ' (' + h.runMins + 'p)' : ''}` : ''
  ].filter(Boolean).join(', ') || 'Chưa cập nhật';

  return `${base}

DỮ LIỆU THỰC TẾ HÔM NAY (${todayKey}, hiện tại ${nowStr}):
- Điểm kỷ luật hôm nay: ${pct}% | Chuỗi kỷ luật (>=80%): ${overallStreak} ngày
- Đã hoàn thành: ${doneHabits.length ? doneHabits.join(', ') : 'Chưa có'}
- Chưa hoàn thành: ${todoHabits.length ? todoHabits.join(', ') : 'Đã xong hết!'}
- Tập trung hôm nay: ${log.focusMinutes || 0} phút (${log.focusSessions || 0} phiên Pomodoro)
- Chi tiêu hôm nay: ${formatVND(todaySpent)} | Tổng nợ còn lại: ${formatVND(totalDebtRem)} | Tiền đã cứu khỏi FOMO: ${formatVND(fomoSaved)}
- Sức khoẻ & thể lực: ${healthSummary}
- Lịch Google Calendar hôm nay: ${todayCalText}
- Đang cách ly 48h FOMO: ${fomoWaiting.length ? fomoWaiting.join(', ') : 'Không có'}
- Mức năng lượng (1-5): ${log.mood || 'Chưa chọn'} | Ghi chú: ${log.note || '(Trống)'}`;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getSelectedModel() {
  const saved = localStorage.getItem(GEMINI_MODEL_STORAGE);
  if (!saved || saved === 'gemini-2.5-flash' || saved === 'gemini-2.0-flash') {
    localStorage.setItem(GEMINI_MODEL_STORAGE, DEFAULT_GEMINI_MODEL);
    return DEFAULT_GEMINI_MODEL;
  }
  return saved;
}

function renderCoachTab() {
  const savedKey = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  const savedModel = getSelectedModel();
  const keyInput = document.getElementById('gemini-api-key');
  const modelSelect = document.getElementById('gemini-model');
  const keyBox = document.getElementById('coach-key-box');
  const statusText = document.getElementById('coach-status-text');

  if (keyInput && !keyInput.value && savedKey) keyInput.value = savedKey;
  if (modelSelect) modelSelect.value = savedModel;

  if (savedKey) {
    statusText.textContent = `Đã kết nối (${savedModel}) • Sẵn sàng đồng hành`;
    if (!keyBox.dataset.userToggled) keyBox.classList.add('hidden');
  } else {
    statusText.textContent = 'Chưa có Gemini API Key — dán key ở khung trên để bắt đầu';
    keyBox.classList.remove('hidden');
  }

  const msgWrap = document.getElementById('chat-messages');
  msgWrap.innerHTML = '';

  if (!state.chatHistory.length) {
    const welcome = document.createElement('div');
    welcome.className = 'chat-msg model';
    welcome.innerHTML = formatSimpleMarkdown(
      'Chào bạn! Mình là **Coach AI** ngay trong app REBUILD. Mình có thể đọc trực tiếp tiến độ hôm nay của bạn để đánh giá, kéo bạn lại khi mất tập trung hoặc giúp bạn vượt qua cơn FOMO. Bấm một gợi ý ở trên hoặc nhắn bất cứ điều gì nhé!'
    );
    msgWrap.appendChild(welcome);
  } else {
    state.chatHistory.forEach(m => {
      const div = document.createElement('div');
      div.className = `chat-msg ${m.role}`;
      div.innerHTML = formatSimpleMarkdown(m.text);
      msgWrap.appendChild(div);
    });
  }

  if (coachBusy) {
    const typing = document.createElement('div');
    typing.className = 'chat-msg model';
    typing.textContent = 'Coach đang suy nghĩ...';
    msgWrap.appendChild(typing);
  }

  msgWrap.scrollTop = msgWrap.scrollHeight;
}

async function sendChatMessage(userText) {
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  const model = getSelectedModel();

  if (!apiKey) {
    showToast('Vui lòng nhập và lưu Gemini API Key trước nhé!');
    document.getElementById('coach-key-box').classList.remove('hidden');
    document.getElementById('gemini-api-key').focus();
    return;
  }
  if (coachBusy || !userText.trim()) return;

  state.chatHistory.push({ role: 'user', text: userText.trim() });
  if (state.chatHistory.length > 40) {
    state.chatHistory = state.chatHistory.slice(-40);
  }
  saveState();
  coachBusy = true;
  document.getElementById('btn-chat-send').disabled = true;
  renderCoachTab();

  try {
    const recentTurns = state.chatHistory
      .filter(m => m.role === 'user' || m.role === 'model')
      .slice(-16)
      .map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildCoachSystemPrompt() }]
        },
        contents: recentTurns
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }

    const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || 'Coach chưa nhận được phản hồi, bạn thử nhắn lại nhé!';
    state.chatHistory.push({ role: 'model', text: reply });
    saveState();
  } catch (err) {
    state.chatHistory.push({
      role: 'error',
      text: `⚠️ Không gọi được Gemini API: ${err.message}. Hãy kiểm tra lại API Key, kết nối mạng hoặc thử đổi model khác trong phần Cài đặt.`
    });
  } finally {
    coachBusy = false;
    document.getElementById('btn-chat-send').disabled = false;
    renderCoachTab();
  }
}

/* ============================================================
   HEALTH & ATHLETIC STATS
   ============================================================ */
function renderHealthTab() {
  const h = state.health || DEFAULT_HEALTH;
  const height = Number(h.height || 0);
  const weight = Number(h.weight || 0);

  const bodyEl = document.getElementById('hl-body-val');
  const bmiEl = document.getElementById('hl-bmi-val');
  if (bodyEl) {
    bodyEl.textContent = height && weight ? `${height}cm • ${weight}kg` : (height ? `${height} cm` : (weight ? `${weight} kg` : '--'));
  }
  if (bmiEl) {
    if (height > 0 && weight > 0) {
      const bmi = weight / ((height / 100) ** 2);
      const bmiFixed = bmi.toFixed(1);
      let label = 'Cân đối';
      if (bmi < 18.5) label = 'Thiếu cân';
      else if (bmi >= 25) label = 'Thừa cân';
      bmiEl.textContent = `BMI: ${bmiFixed} (${label})`;
    } else {
      bmiEl.textContent = 'BMI: --';
    }
  }

  const jumpEl = document.getElementById('hl-jump-val');
  const extraEl = document.getElementById('hl-extra-val');
  if (jumpEl) jumpEl.textContent = h.jump ? `${h.jump} cm` : '-- cm';
  if (extraEl) extraEl.textContent = h.otherPr || 'Tầm bật chạm tối đa 350cm';

  const runEl = document.getElementById('hl-run-val');
  const runTimeEl = document.getElementById('hl-run-time');
  if (runEl) runEl.textContent = h.runKm ? `${h.runKm} km` : '-- km';
  if (runTimeEl) {
    if (h.runKm && h.runMins) {
      const pace = (Number(h.runMins) / Number(h.runKm)).toFixed(1);
      runTimeEl.textContent = `${h.runMins} phút • ${pace} p/km`;
    } else {
      runTimeEl.textContent = h.runMins ? `${h.runMins} phút` : '-- phút';
    }
  }

  // Sync form inputs if not actively editing
  const map = [
    ['hl-height', h.height],
    ['hl-weight', h.weight],
    ['hl-jump', h.jump],
    ['hl-run-km', h.runKm],
    ['hl-run-mins', h.runMins],
    ['hl-other-pr', h.otherPr]
  ];
  map.forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = val ?? '';
  });

  // Workouts (7 days KPI + list)
  const workouts = Array.isArray(h.workouts) ? h.workouts : [];
  const last7 = new Set(Array.from({ length: 7 }, (_, i) => getPastDateKey(i)));
  const weekWks = workouts.filter(w => last7.has(w.date));
  const weekMins = weekWks.reduce((s, w) => s + Number(w.mins || 0), 0);

  const wkSessEl = document.getElementById('hl-week-sessions');
  const wkMinsEl = document.getElementById('hl-week-mins');
  if (wkSessEl) wkSessEl.textContent = `${weekWks.length} buổi`;
  if (wkMinsEl) wkMinsEl.textContent = `${weekMins} phút`;

  const listEl = document.getElementById('workout-list');
  if (!listEl) return;
  listEl.innerHTML = '';
  if (!workouts.length) {
    listEl.innerHTML = '<div class="empty-state">Chưa ghi buổi tập nào.</div>';
    return;
  }

  workouts.slice(0, 25).forEach(w => {
    const row = document.createElement('div');
    row.className = 'expense-item';
    row.innerHTML = `
      <div>
        <strong>${escapeHtml(w.sport)}</strong>
        <div class="muted small">${w.date}${w.note ? ' • ' + escapeHtml(w.note) : ''}</div>
      </div>
      <div class="btn-group" style="align-items:center">
        <span class="income-amount">${w.mins}p</span>
        <button type="button" class="btn-delete-habit" title="Xoá">×</button>
      </div>
    `;
    row.querySelector('.btn-delete-habit').addEventListener('click', () => {
      state.health.workouts = state.health.workouts.filter(item => item.id !== w.id);
      saveState();
      renderHealthTab();
    });
    listEl.appendChild(row);
  });
}

/* ============================================================
   GOOGLE CALENDAR 2-WAY INTEGRATION (OAUTH + CALENDAR API v3)
   ============================================================ */
let gcalEvents = [];
let gcalTokenClient = null;

function getGCalToken() {
  try {
    const raw = sessionStorage.getItem(GCAL_TOKEN_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.token && parsed.expiresAt > Date.now() + 60000) {
      return parsed.token;
    }
  } catch (e) {}
  return null;
}

function saveGCalToken(token, expiresInSec = 3500) {
  sessionStorage.setItem(GCAL_TOKEN_SESSION, JSON.stringify({
    token,
    expiresAt: Date.now() + expiresInSec * 1000
  }));
}

function getTodayGCalSummaryForCoach() {
  if (!gcalEvents.length) return getGCalToken() ? 'Hôm nay chưa có sự kiện nào' : 'Chưa kết nối Google Calendar';
  const todayKey = getDateKey();
  const todayEvs = gcalEvents.filter(ev => {
    const s = ev.start?.dateTime || ev.start?.date || '';
    return s.startsWith(todayKey);
  });
  if (!todayEvs.length) return 'Hôm nay trống lịch';
  return todayEvs.map(ev => {
    const t = ev.start?.dateTime
      ? new Date(ev.start.dateTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      : 'Cả ngày';
    return `${t} ${ev.summary || '(Không tên)'}`;
  }).join('; ');
}

function renderCalendarTab() {
  const dateInput = document.getElementById('gcal-date');
  if (dateInput && !dateInput.value) dateInput.value = getDateKey();

  const clientId = (localStorage.getItem(GCAL_CLIENT_ID_STORAGE) || '').trim();
  const idInput = document.getElementById('input-gcal-client-id');
  const cfgBox = document.getElementById('gcal-config-box');
  const statusEl = document.getElementById('gcal-status-text');
  const btnConnect = document.getElementById('btn-gcal-connect');
  const btnRefresh = document.getElementById('btn-gcal-refresh');
  const btnSignout = document.getElementById('btn-gcal-signout');

  if (idInput && !idInput.value && clientId) idInput.value = clientId;

  const token = getGCalToken();
  if (token) {
    statusEl.textContent = '✅ Đã kết nối Google Calendar (Đồng bộ 2 chiều)';
    btnConnect.classList.add('hidden');
    btnRefresh.classList.remove('hidden');
    btnSignout.classList.remove('hidden');
    if (!cfgBox.dataset.userToggled) cfgBox.classList.add('hidden');
  } else if (clientId) {
    statusEl.textContent = 'Đã lưu Client ID — bấm "🔗 Kết nối Google" để xem & đồng bộ lịch';
    btnConnect.classList.remove('hidden');
    btnRefresh.classList.add('hidden');
    btnSignout.classList.add('hidden');
    if (!cfgBox.dataset.userToggled) cfgBox.classList.add('hidden');
  } else {
    statusEl.textContent = 'Chưa cấu hình Client ID — dán OAuth Client ID bên dưới (hoặc tạo nhanh sự kiện)';
    btnConnect.classList.remove('hidden');
    btnRefresh.classList.add('hidden');
    btnSignout.classList.add('hidden');
    cfgBox.classList.remove('hidden');
  }

  const listEl = document.getElementById('gcal-events-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (!token) {
    listEl.innerHTML = '<div class="empty-state">Bấm <strong>🔗 Kết nối Google</strong> để hiển thị lịch học & lịch cá nhân 7 ngày tới ngay tại đây.</div>';
    return;
  }

  if (!gcalEvents.length) {
    listEl.innerHTML = '<div class="empty-state">7 ngày tới chưa có sự kiện nào trên Google Calendar.</div>';
    return;
  }

  const todayKey = getDateKey();
  let lastDay = '';
  gcalEvents.forEach(ev => {
    const startRaw = ev.start?.dateTime || ev.start?.date || '';
    const dayKey = startRaw.slice(0, 10);
    if (dayKey !== lastDay) {
      lastDay = dayKey;
      const hd = document.createElement('div');
      hd.className = 'gcal-day-header';
      hd.textContent = dayKey === todayKey ? `📌 Hôm nay (${dayKey})` : `📅 ${dayKey}`;
      listEl.appendChild(hd);
    }

    let timeLabel = 'Cả ngày';
    if (ev.start?.dateTime) {
      const sTime = new Date(ev.start.dateTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const eTime = ev.end?.dateTime ? new Date(ev.end.dateTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
      timeLabel = eTime ? `${sTime} – ${eTime}` : sTime;
    }

    const row = document.createElement('div');
    row.className = 'gcal-event-item';
    row.innerHTML = `
      <div>
        <div class="gcal-event-time">${escapeHtml(timeLabel)}</div>
        <div class="gcal-event-title">${escapeHtml(ev.summary || '(Không tiêu đề)')}</div>
        ${ev.description ? `<div class="muted small">${escapeHtml(ev.description.slice(0, 90))}</div>` : ''}
      </div>
      <div class="btn-group">
        ${ev.htmlLink ? `<a href="${escapeHtml(ev.htmlLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm" title="Mở trên Google Calendar">↗</a>` : ''}
        <button type="button" class="btn-delete-habit btn-del-gcal" title="Xoá sự kiện này khỏi Google Calendar">×</button>
      </div>
    `;
    row.querySelector('.btn-del-gcal').addEventListener('click', async () => {
      const ok = await uiConfirm({
        icon: '📅',
        title: 'Xoá sự kiện Google Calendar',
        message: `Xoá sự kiện "${ev.summary || 'này'}" khỏi Google Calendar của bạn?`,
        okText: 'Xoá sự kiện',
        danger: true
      });
      if (ok) {
        deleteGCalEvent(ev.id);
      }
    });
    listEl.appendChild(row);
  });
}

function connectGoogleCalendar() {
  const clientId = (localStorage.getItem(GCAL_CLIENT_ID_STORAGE) || '').trim();
  if (!clientId) {
    showToast('Vui lòng dán và Lưu Google OAuth Client ID trước nhé!');
    document.getElementById('gcal-config-box').classList.remove('hidden');
    document.getElementById('input-gcal-client-id').focus();
    return;
  }
  if (!window.google || !google.accounts || !google.accounts.oauth2) {
    showToast('Đang tải thư viện Google — chờ 2 giây rồi bấm lại nhé!');
    return;
  }
  gcalTokenClient = google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: 'https://www.googleapis.com/auth/calendar.events',
    callback: (resp) => {
      if (resp.error) {
        showToast(`⚠️ Đăng nhập Google thất bại: ${resp.error}`);
        return;
      }
      saveGCalToken(resp.access_token, Number(resp.expires_in || 3500));
      showToast('✅ Đã kết nối Google Calendar 2 chiều!');
      fetchGCalEvents();
    }
  });
  gcalTokenClient.requestAccessToken({ prompt: '' });
}

async function fetchGCalEvents(silent = false) {
  const token = getGCalToken();
  if (!token) {
    renderCalendarTab();
    return;
  }
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const next7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(startOfDay)}&timeMax=${encodeURIComponent(next7)}&singleEvents=true&orderBy=startTime&maxResults=40`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 401) {
      sessionStorage.removeItem(GCAL_TOKEN_SESSION);
      gcalEvents = [];
      renderCalendarTab();
      if (!silent) showToast('Phiên Google đã hết hạn — bấm Kết nối Google lại nhé!');
      return;
    }
    const data = await res.json();
    gcalEvents = Array.isArray(data.items) ? data.items : [];
    renderCalendarTab();
    if (!silent) showToast(`📅 Đã tải ${gcalEvents.length} sự kiện từ Google Calendar!`);
  } catch (err) {
    if (!silent) showToast(`⚠️ Lỗi tải Google Calendar: ${err.message}`);
  }
}

async function createGCalEvent({ summary, date, startTime = '17:00', endTime = '18:00', allDay = false, description = '' }) {
  const token = getGCalToken();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';

  // Fallback to quick-add Google Calendar URL if not connected via OAuth yet
  if (!token) {
    const dClean = date.replace(/-/g, '');
    let datesParam = `${dClean}/${dClean}`;
    if (!allDay) {
      datesParam = `${dClean}T${startTime.replace(':', '')}00/${dClean}T${endTime.replace(':', '')}00`;
    }
    const gUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(summary)}&dates=${datesParam}&details=${encodeURIComponent(description)}`;
    window.open(gUrl, '_blank', 'noopener,noreferrer');
    showToast('📅 Đã mở Google Calendar tạo sự kiện (hoặc Kết nối Google để lưu trực tiếp 1 chạm!)');
    return true;
  }

  let body;
  if (allDay) {
    const nextDay = new Date(date + 'T00:00:00');
    nextDay.setDate(nextDay.getDate() + 1);
    body = {
      summary,
      description,
      start: { date },
      end: { date: getDateKey(nextDay) }
    };
  } else {
    body = {
      summary,
      description,
      start: { dateTime: `${date}T${startTime}:00`, timeZone: tz },
      end: { dateTime: `${date}T${endTime}:00`, timeZone: tz }
    };
  }

  try {
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `HTTP ${res.status}`);
    }
    showToast(`✅ Đã thêm "${summary}" lên Google Calendar!`);
    await fetchGCalEvents(true);
    return true;
  } catch (err) {
    showToast(`⚠️ Không tạo được sự kiện: ${err.message}`);
    return false;
  }
}

async function deleteGCalEvent(eventId) {
  const token = getGCalToken();
  if (!token || !eventId) return;
  try {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
    showToast('🗑 Đã xoá sự kiện khỏi Google Calendar!');
    await fetchGCalEvents(true);
  } catch (err) {
    showToast(`⚠️ Lỗi xoá sự kiện: ${err.message}`);
  }
}

/* ============================================================
   AI JOURNAL (NHẬT KÝ THÔNG MINH)
   ============================================================ */
let selectedJournalMood = '🙂';
let journalBusy = false;

function renderJournalTab() {
  const dateInput = document.getElementById('journal-date');
  if (dateInput && !dateInput.value) {
    dateInput.value = getDateKey();
  }

  const query = (document.getElementById('journal-search')?.value || '').trim().toLowerCase();
  const listEl = document.getElementById('journal-list');
  const countEl = document.getElementById('journal-count-label');
  if (!listEl) return;

  const all = Array.isArray(state.journals) ? state.journals : [];
  countEl.textContent = `${all.length} trang nhật ký • Tự động đồng bộ Cloud`;

  const filtered = all.filter(j => {
    if (!query) return true;
    return (
      (j.title || '').toLowerCase().includes(query) ||
      (j.content || '').toLowerCase().includes(query) ||
      (j.raw || '').toLowerCase().includes(query) ||
      (j.date || '').includes(query)
    );
  });

  listEl.innerHTML = '';
  if (!filtered.length) {
    listEl.innerHTML = `<div class="empty-state">${query ? 'Không tìm thấy trang nhật ký nào khớp từ khoá.' : 'Chưa có trang nhật ký nào. Hãy kể lại ngày hôm nay ở khung phía trên nhé!'}</div>`;
    return;
  }

  filtered.forEach(entry => {
    const div = document.createElement('article');
    div.className = 'journal-entry';
    const hasRaw = entry.raw && entry.raw.trim() && entry.raw.trim() !== entry.content.trim();
    div.innerHTML = `
      <div class="journal-entry-head">
        <div class="journal-entry-title">${escapeHtml(entry.mood || '📖')} ${escapeHtml(entry.title || 'Nhật ký ngày ' + entry.date)}</div>
        <span class="journal-date-pill">${escapeHtml(entry.date)}</span>
      </div>
      <div class="journal-body">${formatSimpleMarkdown(entry.content || '')}</div>
      ${hasRaw ? `<div class="journal-raw-box hidden"><strong>Bản bạn đã kể:</strong><br>${formatSimpleMarkdown(entry.raw)}</div>` : ''}
      <div class="journal-entry-foot">
        <div class="btn-group">
          ${hasRaw ? '<button type="button" class="btn btn-ghost btn-sm btn-toggle-raw">👀 Xem bản gốc</button>' : ''}
          <button type="button" class="btn btn-ghost btn-sm btn-edit-journal">✏️ Viết lại</button>
        </div>
        <button type="button" class="btn-delete-habit btn-del-journal" title="Xoá trang nhật ký">×</button>
      </div>
    `;

    const toggleRawBtn = div.querySelector('.btn-toggle-raw');
    if (toggleRawBtn) {
      toggleRawBtn.addEventListener('click', () => {
        const rawBox = div.querySelector('.journal-raw-box');
        const hidden = rawBox.classList.toggle('hidden');
        toggleRawBtn.textContent = hidden ? '👀 Xem bản gốc' : '🙈 Ẩn bản gốc';
      });
    }

    div.querySelector('.btn-edit-journal').addEventListener('click', () => {
      document.getElementById('journal-date').value = entry.date || getDateKey();
      document.getElementById('journal-raw-input').value = entry.raw || entry.content || '';
      document.getElementById('journal-raw-input').focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Đã đưa nội dung lên khung viết để bạn chỉnh sửa!');
    });

    div.querySelector('.btn-del-journal').addEventListener('click', async () => {
      const ok = await uiConfirm({
        icon: '📖',
        title: 'Xoá trang nhật ký',
        message: `Bạn có chắc muốn xoá nhật ký "${entry.title}" không?`,
        okText: 'Xoá',
        danger: true
      });
      if (ok) {
        state.journals = state.journals.filter(j => j.id !== entry.id);
        saveState();
        renderJournalTab();
        showToast('Đã xoá trang nhật ký.');
      }
    });

    listEl.appendChild(div);
  });
}

async function handleJournalSave(useAI) {
  const rawInput = document.getElementById('journal-raw-input');
  const rawText = rawInput.value.trim();
  const dateVal = document.getElementById('journal-date').value || getDateKey();
  const styleVal = document.getElementById('journal-style').value;

  if (!rawText) {
    showToast('Hãy kể vài dòng về ngày hôm nay trước nhé!');
    rawInput.focus();
    return;
  }

  if (!useAI) {
    const firstLine = rawText.split('\n')[0].slice(0, 60);
    state.journals.unshift({
      id: 'j_' + Date.now(),
      date: dateVal,
      mood: selectedJournalMood,
      title: firstLine || `Nhật ký ngày ${dateVal}`,
      content: rawText,
      raw: rawText,
      createdAt: Date.now()
    });
    saveState();
    rawInput.value = '';
    renderJournalTab();
    showToast('💾 Đã lưu nhật ký & đồng bộ Cloud!');
    return;
  }

  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    showToast('Vui lòng nhập Gemini API Key ở tab 🤖 Coach AI trước khi dùng AI viết nhật ký!');
    return;
  }
  if (journalBusy) return;

  const btnAi = document.getElementById('btn-journal-ai');
  journalBusy = true;
  btnAi.disabled = true;
  btnAi.textContent = '✨ AI đang viết nhật ký...';

  const styleMap = {
    concise: 'Ngắn gọn, mạch lạc, rõ ràng: gồm 1 tiêu đề ngắn và 3-4 gạch đầu dòng súc tích + 1 câu đúc kết điểm sáng của ngày.',
    warm: 'Nhẹ nhàng, chân thật, giàu cảm xúc như một trang sổ tay đẹp và ấm áp, độ dài khoảng 4-6 câu gọn gàng.',
    growth: 'Tập trung vào sự trưởng thành & kỷ luật: gồm 1 tiêu đề ngắn, điều làm tốt hôm nay, điều cần rút kinh nghiệm và 1 lời nhắn cho ngày mai.'
  };

  try {
    const model = getSelectedModel();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const prompt = `Hãy giúp người dùng viết lại nhật ký cho ngày ${dateVal} (tâm trạng: ${selectedJournalMood}) dựa trên những gì họ kể bên dưới.
Yêu cầu:
- Phong cách: ${styleMap[styleVal] || styleMap.concise}
- Viết bằng ngôi thứ nhất ("Mình..." hoặc tự nhiên như người dùng tự viết), tiếng Việt tự nhiên, KHÔNG bịa thêm sự kiện không có thật.
- Định dạng bắt buộc:
  Dòng đầu tiên CHỈ ghi tiêu đề ngắn gọn (tối đa 10 từ, không ghi chữ "Tiêu đề:").
  Từ dòng thứ hai trở đi ghi nội dung nhật ký.

Những gì người dùng kể:
"""
${rawText}
"""`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

    const aiText = (data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '').trim();
    if (!aiText) throw new Error('AI không trả về nội dung.');

    const lines = aiText.split('\n').map(l => l.trim()).filter(Boolean);
    const title = (lines[0] || `Nhật ký ngày ${dateVal}`).replace(/^#+\s*/, '').replace(/\*\*/g, '');
    const body = lines.slice(1).join('\n') || aiText;

    state.journals.unshift({
      id: 'j_' + Date.now(),
      date: dateVal,
      mood: selectedJournalMood,
      title,
      content: body,
      raw: rawText,
      createdAt: Date.now()
    });
    saveState();
    rawInput.value = '';
    renderJournalTab();
    showToast('✨ AI đã viết lại & lưu trang nhật ký vào Cloud!');
  } catch (err) {
    showToast(`⚠️ Lỗi AI viết nhật ký: ${err.message}`);
  } finally {
    journalBusy = false;
    btnAi.disabled = false;
    btnAi.textContent = '✨ AI viết lại & Lưu';
  }
}

/* ============================================================
   UTILITIES & EVENTS
   ============================================================ */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderAll() {
  renderProfile();
  renderHeaderAndBanner();
  renderTodayTab();
  renderTimer();
  renderThoughts();
  renderStudyLinks();
  renderFomoTab();
  renderHealthTab();
  renderCalendarTab();
  renderJournalTab();
  renderProgressTab();
  renderCoachTab();
}

function initEvents() {
  // Tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });
  });

  // Add Habit form
  const addForm = document.getElementById('add-habit-form');
  document.getElementById('btn-add-habit').addEventListener('click', () => {
    addForm.classList.toggle('hidden');
    if (!addForm.classList.contains('hidden')) {
      document.getElementById('new-habit-title').focus();
    }
  });
  document.getElementById('btn-cancel-habit').addEventListener('click', () => {
    addForm.classList.add('hidden');
  });
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const emoji = document.getElementById('new-habit-emoji').value.trim() || '⭐';
    const title = document.getElementById('new-habit-title').value.trim();
    const desc = document.getElementById('new-habit-desc').value.trim();
    if (!title) return;
    state.habits.push({ id: 'h_' + Date.now(), emoji, title, desc });
    saveState();
    addForm.reset();
    document.getElementById('new-habit-emoji').value = '⭐';
    addForm.classList.add('hidden');
    showToast('Đã thêm thói quen mới!');
    renderAll();
  });

  // Mood buttons
  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const log = getDayLog();
      log.mood = Number(btn.dataset.mood);
      saveState();
      renderTodayTab();
    });
  });

  // Daily Note autosave
  document.getElementById('daily-note').addEventListener('input', (e) => {
    const log = getDayLog();
    log.note = e.target.value;
    saveState();
  });

  // Copy Coach Report
  document.getElementById('btn-copy-coach').addEventListener('click', copyCoachReport);

  // Focus Presets
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      clearInterval(timer.interval);
      timer.running = false;
      timer.isBreak = false;
      timer.workMins = Number(btn.dataset.work);
      timer.breakMins = Number(btn.dataset.break);
      timer.totalSec = timer.workMins * 60;
      timer.remainingSec = timer.totalSec;
      renderTimer();
    });
  });

  document.getElementById('btn-timer-toggle').addEventListener('click', toggleTimer);
  document.getElementById('btn-timer-reset').addEventListener('click', resetTimer);
  document.getElementById('btn-timer-skip').addEventListener('click', skipTimerPhase);

  // Focus Sound Studio Events
  document.querySelectorAll('#sound-modes .sound-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      startFocusSound(btn.dataset.sound);
    });
  });
  document.getElementById('sound-volume').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    soundVolume = val / 100;
    document.getElementById('sound-volume-label').textContent = `${val}%`;
    if (soundMasterGain) {
      soundMasterGain.gain.value = soundVolume;
    }
  });

  // Study Launchpad Events
  const linkForm = document.getElementById('study-link-form');
  document.getElementById('btn-toggle-link-form').addEventListener('click', () => {
    linkForm.classList.toggle('hidden');
    if (!linkForm.classList.contains('hidden')) {
      document.getElementById('link-title').focus();
    }
  });
  document.getElementById('btn-cancel-link').addEventListener('click', () => {
    linkForm.classList.add('hidden');
  });
  linkForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const emoji = document.getElementById('link-emoji').value.trim() || '📚';
    const title = document.getElementById('link-title').value.trim();
    let url = document.getElementById('link-url').value.trim();
    if (!title || !url) return;
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }
    if (!Array.isArray(state.studyLinks)) state.studyLinks = [];
    state.studyLinks.push({ id: 'sl_' + Date.now(), emoji, title, url });
    saveState();
    linkForm.reset();
    document.getElementById('link-emoji').value = '📚';
    linkForm.classList.add('hidden');
    renderStudyLinks();
    showToast(`📚 Đã lưu lối tắt "${title}" & đồng bộ Cloud!`);
  });

// Thought Parking Lot
  document.getElementById('thought-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('thought-input');
    const text = input.value.trim();
    if (!text) return;
    state.thoughts.unshift({ id: Date.now().toString(), text, done: false });
    saveState();
    input.value = '';
    renderThoughts();
  });

  document.getElementById('btn-clear-thoughts').addEventListener('click', () => {
    state.thoughts = state.thoughts.filter(t => !t.done);
    saveState();
    renderThoughts();
  });

  // FOMO Form
  document.getElementById('fomo-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('fomo-item').value.trim();
    const price = Number(document.getElementById('fomo-price').value);
    const reason = document.getElementById('fomo-reason').value.trim();
    if (!name || !price) return;
    state.fomo.unshift({
      id: Date.now().toString(),
      name,
      price,
      reason,
      createdAt: Date.now(),
      unlockAt: Date.now() + 48 * 60 * 60 * 1000,
      status: 'waiting'
    });
    saveState();
    e.target.reset();
    showToast('🔒 Đã khoá món đồ 48 giờ! Quay lại sau 2 ngày nếu còn cần.');
    renderAll();
  });

  // Quick Add Income to Wallet Balance
  document.getElementById('btn-quick-income').addEventListener('click', async () => {
    const raw = await uiPrompt({
      icon: '💵',
      title: 'Thêm tiền vào ví',
      message: 'Nhập số tiền thu vào / đang có trong ví (VNĐ):',
      okText: 'Cộng vào ví',
      inputType: 'number',
      defaultValue: '',
      placeholder: 'Ví dụ: 2000000'
    });
    const amt = Number(raw);
    if (!amt || amt <= 0) return;
    state.expenses.unshift({
      id: Date.now().toString(),
      type: 'in',
      name: 'Tiền vào ví',
      amount: amt,
      category: 'Thu nhập / Trợ cấp',
      date: getDateKey()
    });
    saveState();
    renderAll();
    showToast(`🟢 Đã cộng +${formatVND(amt)} vào Số dư ví!`);
  });

  // Finance Sub-tabs
  document.querySelectorAll('#finance-subtabs .sub-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#finance-subtabs .sub-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('#tab-fomo .sub-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`subtab-${btn.dataset.subtab}`).classList.add('active');
    });
  });

  // Debt Form
  document.getElementById('debt-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('debt-name').value.trim();
    const total = Number(document.getElementById('debt-amount').value);
    const type = document.getElementById('debt-type').value;
    const due = document.getElementById('debt-due').value;
    if (!name || !total) return;
    if (!Array.isArray(state.debts)) state.debts = [];
    state.debts.unshift({
      id: 'd_' + Date.now(),
      name,
      total,
      paid: 0,
      type,
      due,
      createdAt: Date.now()
    });
    saveState();
    e.target.reset();
    showToast(`📋 Đã thêm khoản nợ "${name}" (${formatVND(total)})`);
    renderAll();
  });

  // Cashflow (Income / Expense) Form
  document.getElementById('expense-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('tx-type').value || 'out';
    const name = document.getElementById('expense-name').value.trim();
    const amount = Number(document.getElementById('expense-amount').value);
    const category = document.getElementById('expense-category').value;
    if (!name || !amount) return;
    state.expenses.unshift({
      id: Date.now().toString(),
      type,
      name,
      amount,
      category,
      date: getDateKey()
    });
    saveState();
    e.target.reset();
    showToast(type === 'in' ? `🟢 Đã ghi tiền vào +${formatVND(amount)}` : `🔴 Đã ghi tiền ra -${formatVND(amount)}`);
    renderAll();
  });

  // Export / Import
  document.getElementById('btn-export-data').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rebuild-backup-${getDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải file sao lưu JSON!');
  });

  document.getElementById('input-import-data').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (imported && imported.habits && imported.logs) {
          state = imported;
          saveState();
          renderAll();
          showToast('Khôi phục dữ liệu thành công!');
        } else {
          showToast('File JSON không đúng định dạng.');
        }
      } catch (err) {
        showToast('Lỗi đọc file JSON.');
      }
    };
    reader.readAsText(file);
  });

  // Coach AI Events
  document.getElementById('btn-toggle-key-box').addEventListener('click', () => {
    const box = document.getElementById('coach-key-box');
    box.dataset.userToggled = '1';
    box.classList.toggle('hidden');
  });

  document.getElementById('btn-save-key').addEventListener('click', () => {
    const key = document.getElementById('gemini-api-key').value.trim();
    const model = document.getElementById('gemini-model').value;
    if (!key) {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
      showToast('Đã xoá API Key.');
    } else {
      localStorage.setItem(GEMINI_KEY_STORAGE, key);
      localStorage.setItem(GEMINI_MODEL_STORAGE, model);
      const box = document.getElementById('coach-key-box');
      delete box.dataset.userToggled;
      box.classList.add('hidden');
      saveState();
      showToast('✅ Đã lưu & đồng bộ Gemini API Key! Bắt đầu chat với Coach thôi.');
    }
    renderCoachTab();
  });

  document.getElementById('gemini-model').addEventListener('change', (e) => {
    localStorage.setItem(GEMINI_MODEL_STORAGE, e.target.value);
    renderCoachTab();
  });

  document.querySelectorAll('#quick-prompts .chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sendChatMessage(btn.dataset.prompt);
    });
  });

  document.getElementById('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendChatMessage(text);
  });

  document.getElementById('btn-clear-chat').addEventListener('click', async () => {
    if (!state.chatHistory.length) return;
    const ok = await uiConfirm({
      icon: '🤖',
      title: 'Xoá lịch sử trò chuyện',
      message: 'Bạn có chắc muốn xoá toàn bộ tin nhắn cũ với Coach AI không?',
      okText: 'Xoá hết',
      danger: true
    });
    if (ok) {
      state.chatHistory = [];
      saveState();
      renderCoachTab();
      showToast('Đã làm mới cuộc trò chuyện với Coach.');
    }
  });

  // Profile & Personalization Events
  document.getElementById('btn-open-profile').addEventListener('click', openProfileModal);
  document.getElementById('header-avatar-btn').addEventListener('click', openProfileModal);
  document.getElementById('btn-close-profile').addEventListener('click', closeProfileModal);
  document.getElementById('profile-modal').addEventListener('click', (e) => {
    if (e.target.id === 'profile-modal') closeProfileModal();
  });

  document.getElementById('btn-change-avatar').addEventListener('click', () => {
    document.getElementById('input-avatar-file').click();
  });
  document.getElementById('btn-change-cover').addEventListener('click', () => {
    document.getElementById('input-cover-file').click();
  });

  document.getElementById('input-avatar-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state.profile.avatar = await compressImage(file, 320, 320, 0.85);
      saveState();
      renderProfile();
      showToast('✨ Đã cập nhật ảnh đại diện của bạn!');
    } catch {
      showToast('Không đọc được file ảnh này.');
    }
    e.target.value = '';
  });

  document.getElementById('input-cover-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state.profile.cover = await compressImage(file, 1200, 420, 0.82);
      saveState();
      renderProfile();
      showToast('🌄 Đã cập nhật ảnh bìa!');
    } catch {
      showToast('Không đọc được file ảnh này.');
    }
    e.target.value = '';
  });

  document.querySelectorAll('#theme-picker .theme-dot').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#theme-picker .theme-dot').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.profile.theme = btn.dataset.theme;
      document.documentElement.setAttribute('data-theme', state.profile.theme);
    });
  });

  document.getElementById('profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('input-profile-name').value.trim();
    const mantra = document.getElementById('input-profile-mantra').value.trim();
    state.profile.name = name || DEFAULT_PROFILE.name;
    state.profile.mantra = mantra || DEFAULT_PROFILE.mantra;
    saveState();
    renderProfile();
    closeProfileModal();
    showToast('✅ Đã lưu hồ sơ cá nhân!');
  });

  document.getElementById('input-wallpaper-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state.profile.wallpaper = await compressImage(file, 1440, 1440, 0.78);
      saveState();
      renderProfile();
      showToast('🎨 Đã cập nhật ảnh nền toàn ứng dụng!');
    } catch {
      showToast('Không đọc được file ảnh này.');
    }
    e.target.value = '';
  });

  document.getElementById('btn-reset-photos').addEventListener('click', () => {
    state.profile.avatar = '';
    state.profile.cover = '';
    state.profile.wallpaper = '';
    saveState();
    renderProfile();
    showToast('Đã xoá ảnh đại diện, ảnh bìa và ảnh nền.');
  });

  // Cloud Sync Modal Events
  document.getElementById('btn-open-sync').addEventListener('click', openSyncModal);
  document.getElementById('btn-close-sync').addEventListener('click', closeSyncModal);
  document.getElementById('sync-modal').addEventListener('click', (e) => {
    if (e.target.id === 'sync-modal') closeSyncModal();
  });

  document.getElementById('sync-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = document.getElementById('input-firebase-url').value.trim().replace(/\/+$/, '');
    const code = document.getElementById('input-sync-code').value.trim();
    if (!url || code.length < 6) {
      showToast('Nhập đầy đủ Firebase URL và Mã đồng bộ (tối thiểu 6 ký tự)!');
      return;
    }
    localStorage.setItem(CLOUD_URL_STORAGE, url);
    localStorage.setItem(CLOUD_CODE_STORAGE, code);
    closeSyncModal();
    await syncSmart(false);
  });

  document.getElementById('btn-sync-pull').addEventListener('click', async () => {
    const url = document.getElementById('input-firebase-url').value.trim().replace(/\/+$/, '');
    const code = document.getElementById('input-sync-code').value.trim();
    if (url && code.length >= 6) {
      localStorage.setItem(CLOUD_URL_STORAGE, url);
      localStorage.setItem(CLOUD_CODE_STORAGE, code);
    }
    await syncPull(false);
  });

  document.getElementById('btn-sync-push').addEventListener('click', async () => {
    const url = document.getElementById('input-firebase-url').value.trim().replace(/\/+$/, '');
    const code = document.getElementById('input-sync-code').value.trim();
    if (url && code.length >= 6) {
      localStorage.setItem(CLOUD_URL_STORAGE, url);
      localStorage.setItem(CLOUD_CODE_STORAGE, code);
    }
    await syncPush(false);
  });

  // Auto-sync when returning to tab / iPhone PWA app
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && getCloudEndpoint()) {
      syncSmart(true);
    }
  });

  // Health & Workouts Events
  document.getElementById('health-metrics-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.health) state.health = { ...DEFAULT_HEALTH, workouts: [] };
    const jumpVal = document.getElementById('hl-jump').value.trim();
    if (jumpVal && Number(jumpVal) > 350) {
      showToast('Sức bật tối đa là 350 cm nhé!');
      return;
    }
    state.health.height = document.getElementById('hl-height').value.trim();
    state.health.weight = document.getElementById('hl-weight').value.trim();
    state.health.jump = jumpVal;
    state.health.runKm = document.getElementById('hl-run-km').value.trim();
    state.health.runMins = document.getElementById('hl-run-mins').value.trim();
    state.health.otherPr = document.getElementById('hl-other-pr').value.trim();
    saveState();
    renderHealthTab();
    showToast('💪 Đã lưu chỉ số sức khoẻ & đồng bộ Cloud!');
  });

  document.getElementById('workout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const sport = document.getElementById('wk-sport').value;
    const mins = Number(document.getElementById('wk-mins').value);
    const note = document.getElementById('wk-note').value.trim();
    if (!mins) return;
    if (!state.health) state.health = { ...DEFAULT_HEALTH, workouts: [] };
    if (!Array.isArray(state.health.workouts)) state.health.workouts = [];
    state.health.workouts.unshift({
      id: 'wk_' + Date.now(),
      sport,
      mins,
      note,
      date: getDateKey()
    });
    saveState();
    e.target.reset();
    renderHealthTab();
    renderProfile();
    spawnFloatingXP(30, 'STR');
    showToast(`🔥 Đã ghi ${sport} (${mins} phút)!`);
  });

  // Google Calendar Events
  document.getElementById('btn-gcal-toggle-cfg').addEventListener('click', () => {
    const box = document.getElementById('gcal-config-box');
    box.dataset.userToggled = '1';
    box.classList.toggle('hidden');
  });

  document.getElementById('btn-gcal-save-id').addEventListener('click', () => {
    const id = document.getElementById('input-gcal-client-id').value.trim();
    if (!id) {
      localStorage.removeItem(GCAL_CLIENT_ID_STORAGE);
      showToast('Đã xoá Google Client ID.');
    } else {
      localStorage.setItem(GCAL_CLIENT_ID_STORAGE, id);
      const box = document.getElementById('gcal-config-box');
      delete box.dataset.userToggled;
      box.classList.add('hidden');
      saveState();
      showToast('✅ Đã lưu & đồng bộ Google Client ID! Bấm "🔗 Kết nối Google" nhé.');
    }
    renderCalendarTab();
  });

  document.getElementById('btn-gcal-connect').addEventListener('click', connectGoogleCalendar);
  document.getElementById('btn-gcal-refresh').addEventListener('click', () => fetchGCalEvents(false));
  document.getElementById('btn-gcal-signout').addEventListener('click', () => {
    sessionStorage.removeItem(GCAL_TOKEN_SESSION);
    gcalEvents = [];
    renderCalendarTab();
    showToast('Đã đăng xuất Google Calendar.');
  });

  document.getElementById('gcal-create-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const summary = document.getElementById('gcal-title').value.trim();
    const date = document.getElementById('gcal-date').value;
    const startTime = document.getElementById('gcal-start').value;
    const endTime = document.getElementById('gcal-end').value;
    const description = document.getElementById('gcal-desc').value.trim();
    if (!summary || !date) return;
    const ok = await createGCalEvent({ summary, date, startTime, endTime, description });
    if (ok) {
      document.getElementById('gcal-title').value = '';
      document.getElementById('gcal-desc').value = '';
    }
  });

  document.getElementById('btn-gcal-ask-coach').addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelector('.nav-tab[data-tab="coach"]').classList.add('active');
    document.getElementById('tab-coach').classList.add('active');
    sendChatMessage('Dựa vào lịch Google Calendar hôm nay và các thói quen mình chưa làm, hãy sắp xếp giúp mình khung giờ tự học, chơi bóng chuyền/tập luyện và đi ngủ trước 23:00 thật hợp lý nhé!');
  });

  // AI Journal Events
  document.querySelectorAll('#journal-mood-buttons .mood-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#journal-mood-buttons .mood-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedJournalMood = btn.dataset.jmood;
    });
  });

  document.getElementById('btn-journal-save-raw').addEventListener('click', () => handleJournalSave(false));
  document.getElementById('btn-journal-ai').addEventListener('click', () => handleJournalSave(true));
  document.getElementById('journal-search').addEventListener('input', () => renderJournalTab());

  // Live countdown ticker for FOMO 48h items
  setInterval(() => {
    document.querySelectorAll('.countdown-tag[data-unlock]').forEach(el => {
      const unlockAt = Number(el.dataset.unlock);
      const rem = unlockAt - Date.now();
      el.textContent = formatCountdown(rem);
      if (rem <= 0) el.classList.add('unlocked');
    });
  }, 1000);
}

initEvents();
renderAll();
syncSmart(true);
if (getGCalToken()) fetchGCalEvents(true);

// Register PWA Service Worker when served over HTTP/HTTPS
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
