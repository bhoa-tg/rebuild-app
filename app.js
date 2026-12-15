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
  },
  {
    id: 'whitespace',
    emoji: '🫧',
    title: '15p khoảng trắng (không màn hình)',
    desc: 'Không điện thoại, không tai nghe — xả rác bộ nhớ tạm cho não'
  },
  {
    id: 'singletask',
    emoji: '🎯',
    title: 'Đọc sâu & Làm từng việc một',
    desc: 'Học tập trung, chơi hết mình — không vừa làm vừa lướt'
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

const DEFAULT_RULES = [
  // 1. Quản lý thời gian & Chống trì hoãn
  { id: 'r1',  cat: 'Quản lý thời gian & Chống trì hoãn', title: 'Quy luật Parkinson', desc: 'Công việc sẽ phình ra để lấp đầy thời gian được giao → Rút ngắn deadline và chia khung giờ cố định.' },
  { id: 'r2',  cat: 'Quản lý thời gian & Chống trì hoãn', title: 'Quy luật Hofstadter', desc: 'Mọi việc luôn tốn thời gian hơn dự tính → Với việc phức tạp, nhân đôi ước lượng và chừa khoảng đệm.' },
  { id: 'r3',  cat: 'Quản lý thời gian & Chống trì hoãn', title: 'Quy tắc 2 phút', desc: 'Việc gì làm dưới 2 phút thì làm ngay lập tức, không đưa vào danh sách chờ.' },
  { id: 'r4',  cat: 'Quản lý thời gian & Chống trì hoãn', title: 'Quy tắc 5 giây', desc: 'Khi do dự trước một việc tốt, đếm ngược 5-4-3-2-1 và hành động ngay trước khi não kịp biện minh.' },
  { id: 'r5',  cat: 'Quản lý thời gian & Chống trì hoãn', title: 'Quy tắc 15 phút', desc: 'Luôn trừ hao để đến trước giờ hẹn hoặc chuẩn bị xong trước 10–15 phút.' },
  { id: 'r6',  cat: 'Quản lý thời gian & Chống trì hoãn', title: 'Quy tắc OHIO (Chạm một lần)', desc: 'Đã mở tin nhắn, email hay cầm đồ vật lên thì xử lý dứt điểm luôn, không xem qua rồi để đó.' },
  // 2. Tư duy giải quyết vấn đề & Ra quyết định
  { id: 'r7',  cat: 'Tư duy giải quyết vấn đề & Ra quyết định', title: 'Dao cạo Occam', desc: 'Kiểm tra nguyên nhân đơn giản nhất, ít giả định nhất trước khi suy đoán kịch bản phức tạp.' },
  { id: 'r8',  cat: 'Tư duy giải quyết vấn đề & Ra quyết định', title: 'Dao cạo Hanlon', desc: 'Không vội quy kết cho sự ác ý những gì có thể giải thích bằng sự sơ suất, bận rộn hoặc thiếu hiểu biết.' },
  { id: 'r9',  cat: 'Tư duy giải quyết vấn đề & Ra quyết định', title: 'Hàng rào Chesterton', desc: 'Không vội xoá bỏ quy tắc, thói quen hay cấu trúc cũ cho đến khi hiểu rõ lý do ban đầu nó được tạo ra.' },
  { id: 'r10', cat: 'Tư duy giải quyết vấn đề & Ra quyết định', title: 'Quy luật Hick', desc: 'Càng nhiều lựa chọn càng khó quyết định → Thu hẹp xuống tối đa 2–3 phương án tốt nhất.' },
  { id: 'r11', cat: 'Tư duy giải quyết vấn đề & Ra quyết định', title: 'Quy tắc 10-10-10', desc: 'Khi phân vân hoặc nóng giận, đánh giá hậu quả của quyết định sau 10 phút, 10 tháng và 10 năm.' },
  // 3. Hiệu suất, Dự án & Mục tiêu
  { id: 'r12', cat: 'Hiệu suất, Dự án & Mục tiêu', title: 'Quy luật 80/20 (Pareto)', desc: 'Tìm ra 20% đầu việc cốt lõi tạo ra 80% kết quả để ưu tiên làm trước; cắt giảm phần râu ria.' },
  { id: 'r13', cat: 'Hiệu suất, Dự án & Mục tiêu', title: 'Quy luật Brooks', desc: 'Dự án đang trễ không nên vội nhồi thêm người → Ưu tiên giảm phạm vi hoặc tối ưu quy trình hiện tại.' },
  { id: 'r14', cat: 'Hiệu suất, Dự án & Mục tiêu', title: 'Quy luật Goodhart', desc: 'Khi chỉ số (số giờ, KPI) trở thành mục tiêu tối thượng, nó mất tác dụng → Luôn quay về chất lượng đầu ra thực tế.' },
  { id: 'r15', cat: 'Hiệu suất, Dự án & Mục tiêu', title: 'Nguyên lý Peter', desc: 'Giỏi ở vai trò cũ không đồng nghĩa sẽ giỏi ở vai trò mới → Rèn bộ kỹ năng đặc thù trước khi nhận trách nhiệm cao hơn.' },
  // 4. Thói quen, Tài chính & Sức khoẻ
  { id: 'r16', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 20 giây', desc: 'Giảm lực cản xuống dưới 20 giây cho thói quen tốt; tăng lực cản lên trên 20 giây cho thói quen xấu.' },
  { id: 'r17', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Không bỏ lỡ 2 lần', desc: 'Bỏ 1 ngày là tai nạn, bỏ 2 ngày liên tiếp là bắt đầu thói quen xấu → Luôn ưu tiên quay lại ngay hôm sau.' },
  { id: 'r18', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 1% mỗi ngày', desc: 'Tập trung vào tiến bộ nhỏ, bền vững mỗi ngày thay vì thay đổi cực đoan.' },
  { id: 'r19', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 72 giờ', desc: 'Với món đồ không thiết yếu, chờ đủ 72 tiếng trước khi mua để tránh mua sắm bốc đồng.' },
  { id: 'r20', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 50/30/20', desc: 'Phân bổ tài chính theo tỷ lệ 50% thiết yếu, 30% sở thích, 20% tiết kiệm/đầu tư.' },
  { id: 'r21', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 3-2-1 trước khi ngủ', desc: '3 giờ không ăn no, 2 giờ dừng việc căng thẳng, 1 giờ tắt màn hình.' },
  { id: 'r22', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 20-20-20', desc: 'Sau 20 phút nhìn màn hình, nhìn xa 6 mét trong 20 giây để bảo vệ mắt.' },
  { id: 'r23', cat: 'Thói quen, Tài chính & Sức khoẻ', title: 'Quy tắc 80% (Hara Hachi Bu)', desc: 'Dừng ăn khi no khoảng 80% để giữ đầu óc tỉnh táo và tiêu hoá tốt.' },
  // 5. Bộ khung 3 lớp: Tâm trí thông suốt (Tư duy - Thói quen - Hành động)
  { id: 'r24', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Tư duy: Công nghệ là công cụ, mình cầm lái', desc: 'Trước khi mở app, tự hỏi: Mình đang dùng nó phục vụ mục tiêu hay đang bị nó dẫn đi?' },
  { id: 'r25', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Tư duy: Giữ trục cố định chống FOMO', desc: 'Không cần biết mọi thứ — giữ vững trục: sức khoẻ, tự học, tư duy phản biện, quan hệ thật.' },
  { id: 'r26', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Tư duy: Làm bạn với sự nhàm chán', desc: 'Lúc rảnh không nạp thông tin mới là lúc não tiêu hoá kiến thức cũ và sáng suốt nhất.' },
  { id: 'r27', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Thói quen: 10–15p khoảng trắng mỗi ngày', desc: 'Hoàn toàn không màn hình, không tai nghe (đi bộ, uống nước, nhìn ra ngoài) để xả rác cho não.' },
  { id: 'r28', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Thói quen: Đọc sâu & Viết ra', desc: 'Đọc sách/bài dài rèn sức bền tập trung; viết nhật ký/ghi chú kéo suy nghĩ lộn xộn ra khỏi đầu.' },
  { id: 'r29', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Thói quen: Chăm phần cứng (Ngủ & Vận động)', desc: 'Ngủ đủ giấc và vận động đều đặn giúp trí tuệ minh mẫn hơn mọi mẹo tâm lý.' },
  { id: 'r30', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Hành động: Tắt thông báo rác', desc: 'Chỉ giữ thông báo từ người thật; tắt sạch thông báo app, tin tức, khuyến mãi.' },
  { id: 'r31', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Hành động: Làm từng việc một (Single-tasking)', desc: 'Học thì tập trung trọn vẹn; chơi game với bạn hay nghỉ ngơi thì chơi hết mình, không vừa làm vừa lướt.' },
  { id: 'r32', cat: 'Bộ khung 3 lớp: Tâm trí thông suốt', title: 'Hành động: Tự kiểm toán cuối tuần (5–10p)', desc: 'Hỏi 2 câu mỗi Chủ Nhật: Việc gì làm đầu óc sáng suốt & vui hơn? Việc gì hút cạn năng lượng? Giữ cái đầu, cắt cái sau.' }
];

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
        rules: Array.isArray(parsed.rules) && parsed.rules.length ? parsed.rules : [...DEFAULT_RULES],
        profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
        game: parsed.game || null,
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
    rules: [...DEFAULT_RULES],
    profile: { ...DEFAULT_PROFILE },
    game: null,
    updatedAt: 0
  };
}

let state = loadState();
// Nạp 1 lần bộ khung 3 lớp (2 thói quen mới + 9 quy tắc tâm trí thông suốt) cho người dùng hiện tại
if (!localStorage.getItem('rebuild_clarity_pack_v1')) {
  const existingH = new Set((state.habits || []).map(h => h.id));
  ['whitespace', 'singletask'].forEach(id => {
    const defH = DEFAULT_HABITS.find(h => h.id === id);
    if (defH && !existingH.has(id)) state.habits.push(defH);
  });
  if (!Array.isArray(state.rules)) state.rules = [...DEFAULT_RULES];
  const existingR = new Set(state.rules.map(r => r.id));
  DEFAULT_RULES.forEach(r => { if (!existingR.has(r.id)) state.rules.push(r); });
  localStorage.setItem('rebuild_clarity_pack_v1', '1');
}
window.state = state;
if (window.Game) window.Game.migrate(state);
let cloudSyncTimer = null;

function saveState(skipCloud = false) {
  if (!skipCloud) {
    state.updatedAt = Date.now();
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
      showToast('⚠️ Bộ nhớ trình duyệt đầy — hãy dùng ảnh nhẹ hơn hoặc xoá bớt ảnh nền!');
    }
  }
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
   PROFILE, AVATAR, COVER, THEME & XP LEVEL
   ============================================================ */
function calcXPAndLevel() {
  let xp = 0;
  Object.values(state.logs).forEach(log => {
    xp += (log.completed ? log.completed.length : 0) * 20;
    xp += (log.focusSessions || 0) * 30;
  });
  xp += state.fomo.filter(i => i.status === 'skipped').length * 25;
  const xpPerLevel = 200;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const progressPct = Math.round(((xp % xpPerLevel) / xpPerLevel) * 100);
  return { xp, level, progressPct };
}

function renderProfile() {
  const p = state.profile || DEFAULT_PROFILE;
  document.documentElement.setAttribute('data-theme', p.theme || 'emerald');

  const displayName = p.name || DEFAULT_PROFILE.name;
  const initial = displayName.trim().charAt(0).toUpperCase() || 'R';
  const { xp, level, progressPct } = calcXPAndLevel();

  document.getElementById('header-brand-name').textContent = displayName;
  document.getElementById('profile-display-name').textContent = displayName;
  document.getElementById('profile-mantra').textContent = `"${p.mantra || DEFAULT_PROFILE.mantra}"`;
  if (!window.Game) {
    const hLv = document.getElementById('header-level-badge');
    if (hLv) hLv.textContent = `LV.${level}`;
    const pLv = document.getElementById('profile-level-pill');
    if (pLv) pLv.textContent = `LV.${level} • ${xp} XP`;
    const xpEl = document.getElementById('xp-bar-fill');
    if (xpEl) xpEl.style.width = `${progressPct}%`;
  }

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

function getCloudEndpoint(suffix = '') {
  const rawUrl = (localStorage.getItem(CLOUD_URL_STORAGE) || '').trim().replace(/\/+$/, '');
  const code = (localStorage.getItem(CLOUD_CODE_STORAGE) || '').trim();
  if (!rawUrl || code.length < 6) return null;
  const bucket = hashSyncCode(code);
  return `${rawUrl}/rebuild_sync/${bucket}${suffix}.json`;
}

// Gộp mảng theo id (ưu tiên bản mới hơn nếu trùng id, không mất mục tạo ở máy kia)
function mergeArrayById(localArr, cloudArr, preferCloud = true) {
  const map = new Map();
  const first = preferCloud ? (localArr || []) : (cloudArr || []);
  const second = preferCloud ? (cloudArr || []) : (localArr || []);
  first.forEach(item => { if (item && item.id) map.set(item.id, item); });
  second.forEach(item => { if (item && item.id) map.set(item.id, item); });
  return Array.from(map.values()).sort((a, b) => (b.createdAt || Number(b.id) || 0) - (a.createdAt || Number(a.id) || 0));
}

// Gộp logs theo từng ngày (hợp nhất thói quen đã tick, lấy max phút tập trung)
function mergeLogs(localLogs, cloudLogs) {
  const normL = normalizeLogs(localLogs);
  const normC = normalizeLogs(cloudLogs);
  const keys = new Set([...Object.keys(normL), ...Object.keys(normC)]);
  const out = {};
  keys.forEach(k => {
    const l = normL[k] || { completed: [], mood: 0, note: '', focusMinutes: 0, focusSessions: 0 };
    const c = normC[k] || { completed: [], mood: 0, note: '', focusMinutes: 0, focusSessions: 0 };
    out[k] = {
      completed: Array.from(new Set([...(l.completed || []), ...(c.completed || [])])),
      mood: c.mood || l.mood || 0,
      note: (c.note && c.note.length >= (l.note || '').length) ? c.note : (l.note || c.note || ''),
      focusMinutes: Math.max(l.focusMinutes || 0, c.focusMinutes || 0),
      focusSessions: Math.max(l.focusSessions || 0, c.focusSessions || 0)
    };
  });
  return out;
}

// Gộp thông minh 2 state (PC <-> iPad <-> iPhone)
function mergeStates(localSt, cloudSt) {
  if (!cloudSt || !cloudSt.habits) return localSt;
  const preferCloud = (cloudSt.updatedAt || 0) >= (localSt.updatedAt || 0);
  const lp = localSt.profile || DEFAULT_PROFILE;
  const cp = cloudSt.profile || DEFAULT_PROFILE;
  const lh = localSt.health || DEFAULT_HEALTH;
  const ch = cloudSt.health || DEFAULT_HEALTH;

  return {
    habits: (preferCloud && Array.isArray(cloudSt.habits) && cloudSt.habits.length) ? cloudSt.habits : localSt.habits,
    logs: mergeLogs(localSt.logs, cloudSt.logs),
    thoughts: mergeArrayById(localSt.thoughts, cloudSt.thoughts, preferCloud),
    fomo: mergeArrayById(localSt.fomo, cloudSt.fomo, preferCloud),
    expenses: mergeArrayById(localSt.expenses, cloudSt.expenses, preferCloud),
    debts: mergeArrayById(localSt.debts, cloudSt.debts, preferCloud),
    studyLinks: mergeArrayById(localSt.studyLinks, cloudSt.studyLinks, preferCloud),
    health: {
      height: (preferCloud ? ch.height : lh.height) || ch.height || lh.height || '',
      weight: (preferCloud ? ch.weight : lh.weight) || ch.weight || lh.weight || '',
      jump: (preferCloud ? ch.jump : lh.jump) || ch.jump || lh.jump || '',
      runKm: (preferCloud ? ch.runKm : lh.runKm) || ch.runKm || lh.runKm || '',
      runMins: (preferCloud ? ch.runMins : lh.runMins) || ch.runMins || lh.runMins || '',
      otherPr: (preferCloud ? ch.otherPr : lh.otherPr) || ch.otherPr || lh.otherPr || '',
      workouts: mergeArrayById(lh.workouts, ch.workouts, preferCloud)
    },
    chatHistory: (cloudSt.chatHistory?.length || 0) >= (localSt.chatHistory?.length || 0)
      ? (cloudSt.chatHistory || [])
      : (localSt.chatHistory || []),
    journals: mergeArrayById(localSt.journals, cloudSt.journals, preferCloud),
    rules: mergeArrayById(localSt.rules || DEFAULT_RULES, cloudSt.rules || DEFAULT_RULES, preferCloud),
    profile: {
      name: (preferCloud ? cp.name : lp.name) || cp.name || lp.name || DEFAULT_PROFILE.name,
      mantra: (preferCloud ? cp.mantra : lp.mantra) || cp.mantra || lp.mantra || DEFAULT_PROFILE.mantra,
      theme: (preferCloud ? cp.theme : lp.theme) || cp.theme || lp.theme || 'emerald',
      avatar: (preferCloud ? cp.avatar : lp.avatar) || cp.avatar || lp.avatar || '',
      cover: (preferCloud ? cp.cover : lp.cover) || cp.cover || lp.cover || '',
      wallpaper: (preferCloud ? cp.wallpaper : lp.wallpaper) || cp.wallpaper || lp.wallpaper || ''
    },
    game: window.Game ? window.Game.mergeCloud(localSt.game, cloudSt.game) : (cloudSt.game || localSt.game),
    updatedAt: Math.max(localSt.updatedAt || 0, cloudSt.updatedAt || 0)
  };
}

// Tách riêng ảnh lên nhánh _media.json để thao tác hằng ngày chỉ đẩy vài KB siêu nhẹ
async function syncPushMedia() {
  const mediaEp = getCloudEndpoint('_media');
  if (!mediaEp) return;
  const p = state.profile || DEFAULT_PROFILE;
  try {
    await fetch(mediaEp, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        avatar: p.avatar || '',
        cover: p.cover || '',
        wallpaper: p.wallpaper || '',
        updatedAt: Date.now()
      })
    });
  } catch (e) {}
}

async function syncPullMedia() {
  const mediaEp = getCloudEndpoint('_media');
  if (!mediaEp) return;
  try {
    const res = await fetch(mediaEp);
    if (!res.ok) return;
    const m = await res.json();
    if (!m) return;
    if (!state.profile) state.profile = { ...DEFAULT_PROFILE };
    let changed = false;
    ['avatar', 'cover', 'wallpaper'].forEach(k => {
      if (m[k] && m[k] !== state.profile[k]) {
        state.profile[k] = m[k];
        changed = true;
      }
    });
    if (changed) {
      saveState(true);
      renderProfile();
    }
  } catch (e) {}
}

// Lưu tự động 1 bản sao lưu dự phòng trên Cloud mỗi ngày
async function maybeBackupCloud(payload) {
  const today = getDateKey();
  if (localStorage.getItem('rebuild_last_cloud_backup_v1') === today) return;
  const backupEp = getCloudEndpoint('_backup');
  if (!backupEp) return;
  try {
    const res = await fetch(backupEp, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, backupDate: today })
    });
    if (res.ok) localStorage.setItem('rebuild_last_cloud_backup_v1', today);
  } catch (e) {}
}

async function restoreCloudBackup() {
  const backupEp = getCloudEndpoint('_backup');
  if (!backupEp) {
    showToast('Vui lòng kết nối Cloud Sync trước!');
    return;
  }
  const ok = await uiConfirm({
    icon: '♻️',
    title: 'Khôi phục bản sao lưu Cloud',
    message: 'Khôi phục dữ liệu từ bản sao lưu dự phòng gần nhất trên Firebase?',
    okText: 'Khôi phục'
  });
  if (!ok) return;
  try {
    const res = await fetch(backupEp);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.habits) {
      showToast('Chưa có bản sao lưu dự phòng nào trên Cloud.');
      return;
    }
    state = mergeStates(state, data);
    window.state = state;
    if (window.Game) window.Game.migrate(state);
    saveState(true);
    await syncPullMedia();
    renderAll();
    showToast(`♻️ Đã khôi phục bản sao lưu ngày ${data.backupDate || ''}!`);
  } catch (err) {
    showToast(`⚠️ Không khôi phục được: ${err.message}`);
  }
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
    // Tách ảnh ra khỏi payload chính để mỗi lần tick chỉ gửi vài KB siêu nhanh
    const lightProfile = {
      name: state.profile?.name || DEFAULT_PROFILE.name,
      mantra: state.profile?.mantra || DEFAULT_PROFILE.mantra,
      theme: state.profile?.theme || 'emerald'
    };
    const payload = {
      ...state,
      profile: lightProfile,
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
    if (calcDataRichness(state) > 0) {
      maybeBackupCloud(payload);
    }
    setSyncBadge('synced', 'Đã đồng bộ');
    if (!silent) {
      await syncPushMedia();
      showToast('☁️ Đã đẩy dữ liệu & ảnh lên Cloud thành công!');
    }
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
      rules: Array.isArray(cloudData.rules) && cloudData.rules.length ? cloudData.rules : [...DEFAULT_RULES],
      profile: { ...DEFAULT_PROFILE, ...(cloudData.profile || {}) },
      game: window.Game ? window.Game.mergeCloud(state.game, cloudData.game) : (cloudData.game || state.game),
      updatedAt: cloudData.updatedAt || Date.now()
    };
    window.state = state;
    if (window.Game) window.Game.migrate(state);
    applySyncedPrefs(cloudData);
    saveState(true);
    await syncPullMedia();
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

function calcDataRichness(st) {
  if (!st || typeof st !== 'object') return 0;
  let score = 0;
  if (st.profile?.avatar) score += 5;
  if (st.profile?.cover) score += 5;
  if (st.profile?.wallpaper) score += 5;
  if (st.profile?.name && st.profile.name !== DEFAULT_PROFILE.name) score += 3;
  score += (Array.isArray(st.debts) ? st.debts.length : 0) * 4;
  score += (Array.isArray(st.expenses) ? st.expenses.length : 0) * 2;
  score += (Array.isArray(st.journals) ? st.journals.length : 0) * 4;
  score += (Array.isArray(st.fomo) ? st.fomo.length : 0) * 2;
  score += Object.keys(st.logs || {}).length * 3;
  score += (Array.isArray(st.health?.workouts) ? st.health.workouts.length : 0) * 3;
  if (st.health?.height || st.health?.weight || st.health?.jump) score += 4;
  if (st.game?.xp > 0) score += 5;
  return score;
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
    const cloudRichness = calcDataRichness(cloudData);
    const localRichness = calcDataRichness(state);

    // Bảo vệ dữ liệu: nếu máy này gần như trống mà Cloud có dữ liệu thật -> LUÔN tải về, không bao giờ ghi đè Cloud!
    const shouldPull = cloudData && cloudData.habits && (
      (localRichness === 0 && cloudRichness > 0) ||
      (cloudTime > localTime && !(cloudRichness === 0 && localRichness > 0))
    );

    if (shouldPull) {
      try { localStorage.setItem('rebuild_backup_prev_v1', JSON.stringify(state)); } catch (e) {}
      state = mergeStates(state, cloudData);
      window.state = state;
      if (window.Game) window.Game.migrate(state);
      applySyncedPrefs(cloudData);
      saveState(true);
      await syncPullMedia();
      renderAll();
      setSyncBadge('synced', 'Đã đồng bộ');
      if (!silent) showToast('☁️ Đã gộp & đồng bộ dữ liệu mới nhất từ Cloud!');
    } else if (localRichness > 0 || cloudRichness === 0) {
      if (cloudData && cloudData.habits && cloudRichness > 0) {
        state = mergeStates(state, cloudData);
        window.state = state;
        if (window.Game) window.Game.migrate(state);
        saveState(true);
        renderAll();
      }
      await syncPush(silent);
      await syncPullMedia();
    } else {
      await syncPullMedia();
      setSyncBadge('synced', 'Đã đồng bộ');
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
  const streakEl = document.getElementById('header-streak');
  if (streakEl) streakEl.textContent = `${overallStreak}`;

  const savedEl = document.getElementById('header-saved');
  if (savedEl) {
    const savedTotal = state.fomo
      .filter(item => item.status === 'skipped')
      .reduce((sum, item) => sum + Number(item.price || 0), 0);
    savedEl.textContent = formatVND(savedTotal);
  }

  // Banner nhắc giờ ngủ chỉ hiện sau 22:30
  const hour = now.getHours();
  const min = now.getMinutes();
  const banner = document.getElementById('coach-banner');
  const msgEl = document.getElementById('coach-message');
  const isLateNight = hour > 22 || (hour === 22 && min >= 30);
  if (banner) {
    banner.classList.toggle('hidden', !isLateNight);
    if (isLateNight && msgEl) {
      msgEl.textContent = '⏰ Qua 22:30 — chuẩn bị cất điện thoại ngủ trước 23:00.';
    }
  }

  // Thẻ Ghi chú cuối ngày tự động hiện từ 20:00
  const eveningCard = document.getElementById('evening-checkin-card');
  if (eveningCard) {
    eveningCard.classList.toggle('hidden', hour < 20);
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

  // Ring & summary (optional in ultra-minimal Today view)
  const ring = document.getElementById('today-ring-fg');
  if (ring) {
    const circumference = 2 * Math.PI * 52;
    ring.style.strokeDashoffset = circumference - (pct / 100) * circumference;
  }
  const pctEl = document.getElementById('today-percent');
  if (pctEl) pctEl.textContent = `${pct}%`;

  const titleEl = document.getElementById('today-status-title');
  const subEl = document.getElementById('today-status-sub');
  if (titleEl && subEl) {
    if (pct === 100) {
      titleEl.textContent = '🔥 Ngày hoàn hảo!';
      subEl.textContent = '';
    } else if (pct >= 80) {
      titleEl.textContent = '💪 Đã giữ vững chuỗi kỷ luật!';
      subEl.textContent = '';
    } else {
      titleEl.textContent = 'Ngày mới';
      subEl.textContent = '';
    }
  }

  const doneCountEl = document.getElementById('today-done-count');
  if (doneCountEl) doneCountEl.textContent = `${doneCount}/${total}`;
  const focusMinsEl = document.getElementById('today-focus-mins');
  if (focusMinsEl) focusMinsEl.textContent = `${log.focusMinutes || 0} phút`;
  const spentEl = document.getElementById('today-spent');
  if (spentEl) {
    const todaySpent = state.expenses
      .filter(e => e.date === todayKey && (e.type || 'out') === 'out')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    spentEl.textContent = formatVND(todaySpent);
  }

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
  const today = getDateKey();
  const log = getDayLog(today);
  const idx = log.completed.indexOf(habitId);
  const wasDone = idx >= 0;
  if (wasDone) {
    log.completed.splice(idx, 1);
  } else {
    log.completed.push(habitId);
    playSoftChime(580, 0.08);
  }
  const validIds = new Set(state.habits.map(h => h.id));
  const doneCount = log.completed.filter(id => validIds.has(id)).length;
  const isAllDone = state.habits.length > 0 && doneCount >= state.habits.length;
  saveState();
  if (window.Game) {
    window.Game.emit(wasDone ? 'habit_untick' : 'habit_tick', { habitId, date: today, isAllDone });
  }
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
const savedPomo = (() => {
  try { return JSON.parse(localStorage.getItem('rebuild_pomo_prefs_v1') || '{}'); } catch { return {}; }
})();

const timer = {
  workMins: Number(savedPomo.workMins) || 40,
  breakMins: Number(savedPomo.breakMins) || 10,
  isBreak: false,
  remainingSec: (Number(savedPomo.workMins) || 40) * 60,
  totalSec: (Number(savedPomo.workMins) || 40) * 60,
  running: false,
  endTime: 0,
  interval: null
};

function applyPomoDurations(workMins, breakMins) {
  clearInterval(timer.interval);
  timer.running = false;
  timer.endTime = 0;
  timer.isBreak = false;
  timer.workMins = workMins;
  timer.breakMins = breakMins;
  timer.totalSec = workMins * 60;
  timer.remainingSec = timer.totalSec;
  try { localStorage.setItem('rebuild_pomo_prefs_v1', JSON.stringify({ workMins, breakMins })); } catch (e) {}

  const wSl = document.getElementById('pomo-work-slider');
  const bSl = document.getElementById('pomo-break-slider');
  const wVal = document.getElementById('pomo-work-val');
  const bVal = document.getElementById('pomo-break-val');
  if (wSl) wSl.value = workMins;
  if (bSl) bSl.value = breakMins;
  if (wVal) wVal.textContent = `${workMins}p`;
  if (bVal) bVal.textContent = `${breakMins}p`;

  document.querySelectorAll('.preset-btn').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.work) === workMins && Number(b.dataset.break) === breakMins);
  });
  renderTimer();
}

let pipWindow = null;

function syncPipAndMini(clockStr) {
  // 1. Cập nhật tiêu đề tab trình duyệt khi đang chạy
  document.title = timer.running
    ? `${timer.isBreak ? '☕' : '⏱️'} ${clockStr} — REBUILD`
    : 'REBUILD — Dự Án Tái Tạo Bản Thân';

  // 2. Cập nhật Mini Pill góc dưới trái trong app
  const miniClock = document.getElementById('pomo-mini-clock');
  const miniToggle = document.getElementById('btn-mini-toggle');
  const miniDot = document.getElementById('pomo-mini-dot');
  if (miniClock) miniClock.textContent = clockStr;
  if (miniToggle) miniToggle.textContent = timer.running ? '⏸' : '▶';
  if (miniDot) miniDot.classList.toggle('running', timer.running);

  // 3. Cập nhật cửa sổ nổi Always-on-Top (Document Picture-in-Picture) nếu đang mở
  if (pipWindow && !pipWindow.closed) {
    const pClock = pipWindow.document.getElementById('pip-clock');
    const pPhase = pipWindow.document.getElementById('pip-phase');
    const pToggle = pipWindow.document.getElementById('pip-toggle');
    if (pClock) pClock.textContent = clockStr;
    if (pPhase) pPhase.textContent = timer.isBreak ? '☕ Nghỉ ngắn' : '🎯 Tập trung';
    if (pToggle) pToggle.textContent = timer.running ? '⏸ Dừng' : '▶ Chạy';
  }
}

async function openMiniPomodoro() {
  const miniEl = document.getElementById('pomo-mini-float');

  // Nếu trình duyệt (Chrome/Edge trên Laptop) hỗ trợ Document Picture-in-Picture -> mở cửa sổ nổi luôn trên cùng!
  if ('documentPictureInPicture' in window) {
    try {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.focus();
        return;
      }
      pipWindow = await window.documentPictureInPicture.requestWindow({
        width: 248,
        height: 148
      });
      pipWindow.document.title = 'REBUILD Pomodoro';
      pipWindow.document.body.innerHTML = `
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
          body {
            background: #f6f8fb; color: #0f172a; height: 100vh;
            display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
            padding: 12px; user-select: none;
          }
          #pip-phase { font-size: 12px; font-weight: 700; color: #047857; background: #ecfdf5; padding: 2px 10px; border-radius: 999px; border: 1px solid #a7f3d0; }
          #pip-clock { font-family: ui-monospace, Consolas, monospace; font-size: 38px; font-weight: 800; letter-spacing: -0.02em; line-height: 1; }
          .row { display: flex; gap: 6px; margin-top: 2px; }
          button {
            border: 1px solid rgba(15,23,42,0.12); background: #fff; color: #0f172a;
            border-radius: 10px; padding: 6px 12px; font-size: 12.5px; font-weight: 700; cursor: pointer;
          }
          #pip-toggle { background: #10b981; color: #fff; border-color: transparent; }
          button:hover { filter: brightness(0.96); }
        </style>
        <div id="pip-phase">🎯 Tập trung</div>
        <div id="pip-clock">40:00</div>
        <div class="row">
          <button id="pip-toggle">▶ Chạy</button>
          <button id="pip-reset" title="Đặt lại">↺</button>
          <button id="pip-skip" title="Đổi pha">⏭</button>
        </div>
      `;
      pipWindow.document.getElementById('pip-toggle').addEventListener('click', toggleTimer);
      pipWindow.document.getElementById('pip-reset').addEventListener('click', resetTimer);
      pipWindow.document.getElementById('pip-skip').addEventListener('click', skipTimerPhase);
      pipWindow.addEventListener('pagehide', () => { pipWindow = null; });
      renderTimer();
      return;
    } catch (e) {
      // Fallback sang Mini Pill bên dưới nếu trình duyệt từ chối PiP
    }
  }

  // Fallback (iPad/Safari/Firefox): bật Mini Pill nổi góc dưới trái trong app
  if (miniEl) {
    miniEl.classList.toggle('hidden');
    if (!miniEl.classList.contains('hidden')) {
      showToast('⏱️ Đã bật đồng hồ nhỏ ở góc dưới trái!');
    }
  }
}

function renderTimer() {
  const m = String(Math.floor(timer.remainingSec / 60)).padStart(2, '0');
  const s = String(timer.remainingSec % 60).padStart(2, '0');
  const clockStr = `${m}:${s}`;
  document.getElementById('timer-clock').textContent = clockStr;
  syncPipAndMini(clockStr);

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

function syncTimerTick() {
  if (!timer.running || !timer.endTime) return;
  const left = Math.max(0, Math.round((timer.endTime - Date.now()) / 1000));
  timer.remainingSec = left;
  renderTimer();
  if (left <= 0) {
    onTimerComplete();
  }
}

function toggleTimer() {
  if (timer.running) {
    syncTimerTick();
    clearInterval(timer.interval);
    timer.running = false;
    timer.endTime = 0;
  } else {
    timer.running = true;
    timer.endTime = Date.now() + timer.remainingSec * 1000;
    timer.interval = setInterval(syncTimerTick, 500);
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
    if (window.Game) {
      window.Game.emit('pomodoro_done', { mins: timer.workMins, sessionId: `${getDateKey()}_${log.focusSessions}_${Date.now()}` });
    }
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
  timer.endTime = 0;
  timer.totalSec = (timer.isBreak ? timer.breakMins : timer.workMins) * 60;
  timer.remainingSec = timer.totalSec;
  renderTimer();
}

function skipTimerPhase() {
  clearInterval(timer.interval);
  timer.running = false;
  timer.endTime = 0;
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

function playWarmBassNote(ctx, dest, freq, startTime, duration = 3.5, amp = 0.13) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(320, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(amp, startTime + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.08);
}

function playSoftPianoNote(ctx, dest, freq, startTime, duration = 2.8, amp = 0.11) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const osc2Gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, startTime);
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, startTime);
  osc2Gain.gain.value = 0.28; // Bồi âm nhẹ tạo tiếng felt piano ấm áp

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1250, startTime);
  filter.frequency.exponentialRampToValueAtTime(340, startTime + duration);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(amp, startTime + 0.045);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.06);
  osc2.stop(startTime + duration + 0.06);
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
      // Bản Piano Hoài Niệm hoàn chỉnh: Cấu trúc 12 ô nhịp (A -> A -> B) + Bass ấm + Giai điệu có câu + Vang mềm
      const pianoBus = ctx.createGain();
      pianoBus.gain.value = 1.0;

      // Vang mềm (Soft Room Echo)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.42;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 880;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.28;
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.34;

      pianoBus.connect(soundMasterGain);
      pianoBus.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(delay);
      delayFilter.connect(wetGain);
      wetGain.connect(soundMasterGain);
      activeSoundNodes.push(pianoBus, delay, delayFilter, feedback, wetGain);

      // 12 ô nhịp: 8 ô Đoạn A (trong trẻo) + 4 ô Đoạn B (hoài niệm sâu lắng)
      const progression = [
        // Đoạn A1
        { bass: 130.81, chord: [261.63, 329.63, 392.00, 493.88], motif: [[659.25, 1.35], [587.33, 2.05], [523.25, 2.65]] }, // Cmaj7
        { bass: 110.00, chord: [220.00, 261.63, 329.63, 392.00], motif: [[523.25, 1.40], [659.25, 2.20]] },                  // Am7
        { bass: 87.31,  chord: [174.61, 220.00, 261.63, 329.63], motif: [[587.33, 1.30], [523.25, 1.95], [440.00, 2.65]] }, // Fmaj7
        { bass: 98.00,  chord: [196.00, 246.94, 293.66, 329.63], motif: [[493.88, 1.50], [587.33, 2.35]] },                  // G6
        // Đoạn A2 (biến tấu cao nhẹ)
        { bass: 130.81, chord: [261.63, 329.63, 392.00, 493.88], motif: [[783.99, 1.35], [659.25, 2.05], [587.33, 2.70]] }, // Cmaj7
        { bass: 110.00, chord: [220.00, 261.63, 329.63, 392.00], motif: [[659.25, 1.45], [523.25, 2.30]] },                  // Am7
        { bass: 87.31,  chord: [174.61, 220.00, 261.63, 329.63], motif: [[523.25, 1.35], [587.33, 2.00], [659.25, 2.70]] }, // Fmaj7
        { bass: 98.00,  chord: [196.00, 246.94, 293.66, 392.00], motif: [[587.33, 1.55]] },                                  // G
        // Đoạn B (Điệp khúc hoài niệm: Dm9 -> Em7 -> Fmaj7 -> G9sus4)
        { bass: 146.83, chord: [293.66, 349.23, 440.00, 523.25], motif: [[659.25, 1.25], [587.33, 1.95], [523.25, 2.65]] }, // Dm7
        { bass: 164.81, chord: [246.94, 329.63, 392.00, 493.88], motif: [[783.99, 1.35], [659.25, 2.20]] },                  // Em7
        { bass: 87.31,  chord: [174.61, 220.00, 261.63, 329.63], motif: [[880.00, 1.30], [783.99, 2.00], [659.25, 2.75]] }, // Fmaj7
        { bass: 98.00,  chord: [196.00, 261.63, 293.66, 392.00], motif: [[587.33, 1.45], [523.25, 2.35]] }                   // G9sus4
      ];
      let step = 0;

      const playBar = () => {
        if (currentSoundMode !== 'piano' || !soundMasterGain) return;
        const now = ctx.currentTime;
        const bar = progression[step % progression.length];

        // 1. Nốt trầm ấm nâng đỡ cả ô nhịp
        playWarmBassNote(ctx, pianoBus, bar.bass, now, 3.6, 0.13);

        // 2. Rải hợp âm mềm mại với độ lệch thời gian tự nhiên như tay người chơi
        bar.chord.forEach((f, idx) => {
          const jitter = (Math.random() - 0.5) * 0.03;
          playSoftPianoNote(ctx, pianoBus, f, now + 0.08 + idx * 0.23 + jitter, 3.3, 0.095);
        });

        // 3. Câu giai điệu có cảm xúc (đôi khi giữ khoảng lặng tự nhiên để không rối tai)
        if (Math.random() > 0.15) {
          bar.motif.forEach(([freq, offset], i) => {
            const jitter = (Math.random() - 0.5) * 0.04;
            const softness = 0.075 - i * 0.008;
            playSoftPianoNote(ctx, pianoBus, freq, now + offset + jitter, 2.4, Math.max(0.05, softness));
          });
        }
        step++;
      };

      playBar();
      pianoInterval = setInterval(playBar, 3600);
      showToast('🎹 Piano Hoài Niệm (Bản hoàn chỉnh 12 ô nhịp)');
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
              <button type="button" class="btn btn-ghost btn-sm btn-edit-debt" title="Sửa số tiền nợ">✏️</button>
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
            const txId = Date.now().toString();
            state.expenses.unshift({
              id: txId,
              type: 'out',
              name: `Trả nợ: ${d.name}`,
              amount: actual,
              category: 'Trả nợ',
              date: getDateKey()
            });
            saveState();
            if (window.Game) {
              window.Game.emit(d.paid >= total ? 'debt_paid_full' : 'debt_paid_partial', { debtId: d.id, txId, amount: actual });
            }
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
            if (window.Game) {
              window.Game.emit('debt_paid_full', { debtId: d.id, amount: rem });
            }
            showToast(`🎉 Chúc mừng! Bạn đã xoá sạch nợ "${d.name}"!`);
            renderAll();
          });
        }

        div.querySelector('.btn-edit-debt').addEventListener('click', async () => {
          const newAmt = await uiPrompt({
            icon: '✏️',
            title: `Sửa tổng nợ "${d.name}"`,
            message: 'Nhập lại tổng số tiền nợ (VNĐ):',
            okText: 'Lưu',
            inputType: 'number',
            defaultValue: String(total)
          });
          const num = Number(newAmt);
          if (!num || num <= 0) return;
          d.total = num;
          if (d.paid > d.total) d.paid = d.total;
          saveState();
          renderAll();
          showToast(`✏️ Đã cập nhật khoản nợ "${d.name}"!`);
        });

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
        if (window.Game) window.Game.emit('fomo_resisted', { itemId: item.id, price: item.price });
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
          if (window.Game) window.Game.emit('fomo_bought', { itemId: item.id });
          showToast('Đã chuyển vào danh sách chi tiêu hôm nay.');
          renderAll();
        });
      }
      fomoList.appendChild(div);
    });
  }

  // Cashflow list + Monthly filter
  const monthInput = document.getElementById('cashflow-month-filter');
  const currentMonth = getDateKey().slice(0, 7);
  if (monthInput && !monthInput.value) monthInput.value = currentMonth;
  const selectedMonth = monthInput ? monthInput.value : '';

  const filteredExp = selectedMonth
    ? state.expenses.filter(e => (e.date || '').startsWith(selectedMonth))
    : state.expenses;

  const monthIn = filteredExp.filter(e => e.type === 'in').reduce((s, e) => s + Number(e.amount || 0), 0);
  const monthOut = filteredExp.filter(e => (e.type || 'out') === 'out').reduce((s, e) => s + Number(e.amount || 0), 0);
  const monthSumEl = document.getElementById('cashflow-month-summary');
  if (monthSumEl) {
    monthSumEl.textContent = `Tháng ${selectedMonth || 'tất cả'}: +${formatVND(monthIn)} • -${formatVND(monthOut)}`;
  }

  const expList = document.getElementById('expense-list');
  expList.innerHTML = '';
  const recentExp = filteredExp.slice(0, 40);
  if (!recentExp.length) {
    expList.innerHTML = '<div class="empty-state">Chưa có giao dịch nào trong tháng này.</div>';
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
          <button type="button" class="btn btn-ghost btn-sm btn-edit-exp" style="padding:3px 7px;" title="Sửa số tiền">✏️</button>
          <button class="btn-delete-habit" title="Xoá">×</button>
        </div>
      `;
      div.querySelector('.btn-edit-exp').addEventListener('click', async () => {
        const raw = await uiPrompt({
          icon: '✏️',
          title: `Sửa "${exp.name}"`,
          message: 'Nhập lại số tiền (VNĐ):',
          okText: 'Lưu',
          inputType: 'number',
          defaultValue: String(exp.amount)
        });
        const num = Number(raw);
        if (!num || num <= 0) return;
        exp.amount = num;
        saveState();
        renderAll();
        showToast('✏️ Đã cập nhật số tiền!');
      });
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

  const now = new Date();
  const days = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const hour = now.getHours();
  const min = now.getMinutes();
  const nowStr = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  const dateFull = `${days[now.getDay()]}, ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
  let timeOfDay = 'Buổi sáng';
  if (hour < 5) timeOfDay = 'Rất khuya (đáng lẽ đang ngủ!)';
  else if (hour < 11) timeOfDay = 'Buổi sáng';
  else if (hour < 14) timeOfDay = 'Buổi trưa';
  else if (hour < 18) timeOfDay = 'Buổi chiều';
  else if (hour < 22) timeOfDay = 'Buổi tối';
  else timeOfDay = 'Sắp đến giờ ngủ (23:00)';

  const minsToSleep = (23 * 60) - (hour * 60 + min);
  const sleepHint = minsToSleep > 0
    ? `Còn khoảng ${Math.floor(minsToSleep / 60)} giờ ${minsToSleep % 60} phút nữa tới giờ đi ngủ 23:00.`
    : 'Đã quá giờ đi ngủ 23:00 — hãy khuyên người dùng kết thúc ngày và đi ngủ ngay!';

  let base = `Bạn là Sư phụ / Coach cá nhân của ${userName} trong hệ thống REBUILD.
THỜI GIAN HIỆN TẠI (BẮT BUỘC KIỂM TRA TRƯỚC KHI TRẢ LỜI):
- Bây giờ là: ${nowStr} (${timeOfDay}) — ${dateFull}.
- ${sleepHint}

QUY TẮC GIAO TIẾP BẮT BUỘC:
1. LUÔN căn cứ đúng giờ hiện tại (${nowStr}): KHÔNG bao giờ chào sai buổi, KHÔNG gợi ý lịch cho khung giờ đã qua, KHÔNG khuyên vận động mạnh hay ăn uống lúc khuya (sau 21:30).
2. Khi phân tích vấn đề, kế hoạch hay sự phân vân, hãy chọn đúng 1-3 quy tắc phù hợp nhất trong bộ 23 quy tắc của ${userName} (Parkinson, Hofstadter, 2 phút, 5 giây, 15 phút, OHIO, Occam, Hanlon, Chesterton, Hick, 10-10-10, 80/20, Brooks, Goodhart, Peter, 20 giây, Không bỏ lỡ 2 lần, 1%/ngày, 72h, 50/30/20, 3-2-1 trước ngủ, 20-20-20, 80% Hara Hachi Bu) để chỉ thẳng điểm nghẽn và đưa 1-3 hành động làm được NGAY.
3. Giọng điệu: thẳng thắn, gần gũi, khích lệ thực tế, KHÔNG sến, KHÔNG dài dòng, KHÔNG giáo điều (tối đa 4-6 dòng).
4. Mục tiêu của ${userName}: ngủ trước 23:00 (dậy 5:15), giảm lướt MXH, tập trung học, không ăn vặt/ăn đêm, trả hết nợ & chống FOMO, chơi bóng chuyền/tập luyện, ngoại hình chỉn chu. Tuyên ngôn: "${p.mantra || DEFAULT_PROFILE.mantra}".`;

  if (!shareContext) return base;

  const todayKey = getDateKey();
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

  const gameContext = window.Game && typeof window.Game.getContextForAI === 'function'
    ? window.Game.getContextForAI()
    : '';
  const customToday = (state.game?.quests?.customByDate?.[todayKey] || [])
    .map(t => `${t.done ? '[x]' : '[ ]'} ${t.title}`).join('; ') || 'Không có';
  const sysQuests = (state.game?.quests?.daily?.list || [])
    .map(q => `${q.done ? '[x]' : '[ ]'} ${q.title} (${q.progress || 0}/${q.target})`).join('; ') || 'Chưa có';

  return `${base}

DỮ LIỆU THỰC TẾ HÔM NAY (${todayKey}):
- ${gameContext}
- Kỷ luật: ${pct}% | Streak: ${overallStreak} ngày
- Thói quen đã làm: ${doneHabits.length ? doneHabits.join(', ') : 'Chưa có'}
- Thói quen chưa làm: ${todoHabits.length ? todoHabits.join(', ') : 'Đã xong hết!'}
- Việc tự đặt hôm nay: ${customToday}
- Nhiệm vụ hệ thống: ${sysQuests}
- Tập trung: ${log.focusMinutes || 0} phút (${log.focusSessions || 0} phiên Pomodoro)
- Chi hôm nay: ${formatVND(todaySpent)} | Tổng nợ còn: ${formatVND(totalDebtRem)} | Cứu khỏi FOMO: ${formatVND(fomoSaved)}
- Đang cách ly 48h FOMO: ${fomoWaiting.length ? fomoWaiting.join(', ') : 'Không có'}
- Thể lực: ${healthSummary}
- Lịch Google Calendar hôm nay: ${todayCalText}
- Năng lượng (1-5): ${log.mood || 'Chưa chọn'} | Ghi chú: ${log.note || '(Trống)'}`;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getSelectedModel() {
  const saved = localStorage.getItem(GEMINI_MODEL_STORAGE);
  if (!saved || saved === 'gemini-2.5-flash' || saved === 'gemini-2.0-flash' || saved === 'gemini-3.5-pro') {
    localStorage.setItem(GEMINI_MODEL_STORAGE, DEFAULT_GEMINI_MODEL);
    return DEFAULT_GEMINI_MODEL;
  }
  return saved;
}

async function fetchAvailableGeminiModels(silent = false) {
  const apiKey = (document.getElementById('gemini-api-key')?.value || localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!apiKey) {
    if (!silent) showToast('Nhập Gemini API Key trước nhé!');
    return;
  }
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': apiKey }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
    const models = (data.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => (m.name || '').replace(/^models\//, ''))
      .filter(name => name.startsWith('gemini-'));

    const sel = document.getElementById('gemini-model');
    if (sel && models.length) {
      const current = getSelectedModel();
      sel.innerHTML = models.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
      if (models.includes(current)) {
        sel.value = current;
      } else {
        sel.value = models[0];
        localStorage.setItem(GEMINI_MODEL_STORAGE, models[0]);
      }
      if (!silent) showToast(`🔄 Đã tải ${models.length} model khả dụng từ API Key của bạn!`);
    }
  } catch (err) {
    if (!silent) showToast(`⚠️ Không tải được danh sách model: ${err.message}`);
  }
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
const GCAL_CACHE_STORAGE = 'rebuild_gcal_cache_v1';
let gcalEvents = (() => {
  try {
    const raw = localStorage.getItem(GCAL_CACHE_STORAGE);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) { return []; }
})();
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

  if (!token && !gcalEvents.length) {
    listEl.innerHTML = '<div class="empty-state">Bấm <strong>🔗 Kết nối</strong> để xem lịch 7 ngày tới.</div>';
    return;
  }

  if (!token && gcalEvents.length) {
    statusEl.textContent = 'Đã lưu tạm • Bấm 🔗 để cập nhật mới';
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
    try { localStorage.setItem(GCAL_CACHE_STORAGE, JSON.stringify(gcalEvents)); } catch (e) {}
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
    if (window.Game) window.Game.emit('journal_done', { date: dateVal });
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
    if (window.Game) window.Game.emit('journal_done', { date: dateVal });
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
   23 CORE RULES HANDBOOK (BỘ QUY TẮC SỐNG)
   ============================================================ */
function renderRulesTab() {
  const container = document.getElementById('rules-list-container');
  const countEl = document.getElementById('rules-count-label');
  if (!container) return;

  if (!Array.isArray(state.rules) || !state.rules.length) {
    state.rules = [...DEFAULT_RULES];
  }
  const query = (document.getElementById('rules-search')?.value || '').trim().toLowerCase();
  const filtered = state.rules.filter(r => {
    if (!query) return true;
    return (
      (r.title || '').toLowerCase().includes(query) ||
      (r.desc || '').toLowerCase().includes(query) ||
      (r.cat || '').toLowerCase().includes(query)
    );
  });

  if (countEl) countEl.textContent = `${state.rules.length} quy tắc`;
  container.innerHTML = '';

  if (!filtered.length) {
    container.innerHTML = '<div class="empty-state">Không tìm thấy quy tắc nào khớp từ khoá.</div>';
    return;
  }

  // Nhóm theo danh mục
  const groups = new Map();
  filtered.forEach(r => {
    const cat = r.cat || 'Khác';
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(r);
  });

  let idx = 0;
  groups.forEach((items, catName) => {
    const det = document.createElement('details');
    det.className = 'fold-card';
    det.style.marginBottom = '10px';
    if (query || idx === 0) det.open = true;
    idx++;

    const sum = document.createElement('summary');
    sum.textContent = `${catName} (${items.length})`;
    det.appendChild(sum);

    const list = document.createElement('div');
    list.className = 'shop-list';
    items.forEach(rule => {
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.style.alignItems = 'flex-start';
      row.innerHTML = `
        <div style="flex:1;">
          <strong>${escapeHtml(rule.title)}</strong>
          <div class="muted small" style="margin-top:2px; line-height:1.5;">${escapeHtml(rule.desc)}</div>
        </div>
        <button type="button" class="btn-delete-habit btn-del-rule" title="Xoá quy tắc">×</button>
      `;
      row.querySelector('.btn-del-rule').addEventListener('click', async () => {
        const ok = await uiConfirm({
          icon: '🧭',
          title: 'Xoá quy tắc',
          message: `Xoá "${rule.title}" khỏi sổ quy tắc?`,
          okText: 'Xoá',
          danger: true
        });
        if (!ok) return;
        state.rules = state.rules.filter(x => x.id !== rule.id);
        saveState();
        renderRulesTab();
      });
      list.appendChild(row);
    });
    det.appendChild(list);
    container.appendChild(det);
  });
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
  renderRulesTab();
  renderProgressTab();
  renderCoachTab();
  if (window.Game) window.Game.renderAll();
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

  // Daily Note autosave + Game hook on blur
  const dailyNoteEl = document.getElementById('daily-note');
  dailyNoteEl.addEventListener('input', (e) => {
    const log = getDayLog();
    log.note = e.target.value;
    saveState();
  });
  dailyNoteEl.addEventListener('blur', (e) => {
    if (e.target.value.trim().length >= 5 && window.Game) {
      window.Game.emit('daily_note_done', { date: getDateKey() });
    }
  });

  // Copy Coach Report
  document.getElementById('btn-copy-coach').addEventListener('click', copyCoachReport);

  // Focus Presets & Custom Sliders
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyPomoDurations(Number(btn.dataset.work), Number(btn.dataset.break));
    });
  });

  const workSlider = document.getElementById('pomo-work-slider');
  const breakSlider = document.getElementById('pomo-break-slider');
  if (workSlider) {
    workSlider.value = timer.workMins;
    document.getElementById('pomo-work-val').textContent = `${timer.workMins}p`;
    workSlider.addEventListener('input', (e) => {
      applyPomoDurations(Number(e.target.value), timer.breakMins);
    });
  }
  if (breakSlider) {
    breakSlider.value = timer.breakMins;
    document.getElementById('pomo-break-val').textContent = `${timer.breakMins}p`;
    breakSlider.addEventListener('input', (e) => {
      applyPomoDurations(timer.workMins, Number(e.target.value));
    });
  }
  document.querySelectorAll('.preset-btn').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.work) === timer.workMins && Number(b.dataset.break) === timer.breakMins);
  });

  document.getElementById('btn-timer-toggle').addEventListener('click', toggleTimer);
  document.getElementById('btn-timer-reset').addEventListener('click', resetTimer);
  document.getElementById('btn-timer-skip').addEventListener('click', skipTimerPhase);
  const pipBtn = document.getElementById('btn-timer-pip');
  if (pipBtn) pipBtn.addEventListener('click', openMiniPomodoro);
  const miniToggleBtn = document.getElementById('btn-mini-toggle');
  if (miniToggleBtn) miniToggleBtn.addEventListener('click', toggleTimer);
  const miniCloseBtn = document.getElementById('btn-mini-close');
  if (miniCloseBtn) {
    miniCloseBtn.addEventListener('click', () => {
      document.getElementById('pomo-mini-float')?.classList.add('hidden');
    });
  }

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

  const monthFilterEl = document.getElementById('cashflow-month-filter');
  if (monthFilterEl) {
    monthFilterEl.addEventListener('change', () => renderFomoTab());
  }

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
    saveState();
    renderCoachTab();
  });

  const fetchModelsBtn = document.getElementById('btn-fetch-models');
  if (fetchModelsBtn) {
    fetchModelsBtn.addEventListener('click', () => fetchAvailableGeminiModels(false));
  }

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
  const openProfBtn = document.getElementById('btn-open-profile');
  if (openProfBtn) openProfBtn.addEventListener('click', openProfileModal);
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
      state.profile.avatar = await compressImage(file, 320, 320, 0.82);
      saveState();
      syncPushMedia();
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
      state.profile.cover = await compressImage(file, 1200, 420, 0.78);
      saveState();
      syncPushMedia();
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
      state.profile.wallpaper = await compressImage(file, 1280, 1280, 0.72);
      saveState();
      syncPushMedia();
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
    syncPushMedia();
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

  const restoreBtn = document.getElementById('btn-sync-restore-backup');
  if (restoreBtn) {
    restoreBtn.addEventListener('click', restoreCloudBackup);
  }

  // Auto-sync & Pomodoro catch-up when returning to tab / iPhone PWA app
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncTimerTick();
      if (getCloudEndpoint()) syncSmart(true);
    }
  });

  // Health & Workouts Events
  document.getElementById('health-metrics-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.health) state.health = { ...DEFAULT_HEALTH, workouts: [] };
    const prevJump = Number(state.health.jump || 0);
    const prevRunKm = Number(state.health.runKm || 0);
    const jumpVal = document.getElementById('hl-jump').value.trim();
    const runKmVal = document.getElementById('hl-run-km').value.trim();
    if (jumpVal && Number(jumpVal) > 350) {
      showToast('Sức bật tối đa là 350 cm nhé!');
      return;
    }
    state.health.height = document.getElementById('hl-height').value.trim();
    state.health.weight = document.getElementById('hl-weight').value.trim();
    state.health.jump = jumpVal;
    state.health.runKm = runKmVal;
    state.health.runMins = document.getElementById('hl-run-mins').value.trim();
    state.health.otherPr = document.getElementById('hl-other-pr').value.trim();
    saveState();
    if (window.Game) {
      if (prevJump > 0 && Number(jumpVal) > prevJump) {
        window.Game.emit('pr_broken', { metric: 'jump', value: Number(jumpVal) });
      }
      if (prevRunKm > 0 && Number(runKmVal) > prevRunKm) {
        window.Game.emit('pr_broken', { metric: 'runKm', value: Number(runKmVal) });
      }
    }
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
    const workoutId = 'wk_' + Date.now();
    state.health.workouts.unshift({
      id: workoutId,
      sport,
      mins,
      note,
      date: getDateKey()
    });
    saveState();
    if (window.Game) window.Game.emit('workout_log', { workoutId, sport, mins });
    e.target.reset();
    renderHealthTab();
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

  // Compact Today Calendar toggle
  const calToggleBtn = document.getElementById('btn-toggle-today-cal');
  if (calToggleBtn) {
    calToggleBtn.addEventListener('click', () => {
      const body = document.getElementById('today-cal-body');
      const chev = document.getElementById('today-cal-chevron');
      const hidden = body.classList.toggle('hidden');
      if (chev) chev.textContent = hidden ? '▸' : '▾';
    });
  }

  // Floating Coach AI Corner Widget open / toggle / close
  const coachModal = document.getElementById('coach-drawer-modal');
  const openCoachModal = () => {
    if (coachModal) coachModal.classList.remove('hidden');
    renderCoachTab();
  };
  const closeCoachModal = () => {
    if (coachModal) coachModal.classList.add('hidden');
  };
  const coachFab = document.getElementById('btn-coach-fab');
  if (coachFab) {
    coachFab.addEventListener('click', () => {
      if (!coachModal) return;
      if (coachModal.classList.contains('hidden')) openCoachModal();
      else closeCoachModal();
    });
  }
  const closeCoachBtn = document.getElementById('btn-close-coach');
  if (closeCoachBtn) closeCoachBtn.addEventListener('click', closeCoachModal);

  document.getElementById('btn-gcal-ask-coach').addEventListener('click', () => {
    openCoachModal();
    sendChatMessage('Dựa vào lịch Google Calendar hôm nay và các thói quen mình chưa làm, hãy sắp xếp giúp mình khung giờ tự học, chơi bóng chuyền/tập luyện và đi ngủ trước 23:00 thật hợp lý nhé!');
  });

  // Core Rules Handbook Events
  const rulesSearch = document.getElementById('rules-search');
  if (rulesSearch) rulesSearch.addEventListener('input', renderRulesTab);
  const ruleForm = document.getElementById('rule-add-form');
  if (ruleForm) {
    ruleForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cat = document.getElementById('rule-cat').value;
      const title = document.getElementById('rule-title').value.trim();
      const desc = document.getElementById('rule-desc').value.trim();
      if (!title || !desc) return;
      if (!Array.isArray(state.rules)) state.rules = [...DEFAULT_RULES];
      state.rules.push({ id: 'r_' + Date.now(), cat, title, desc, createdAt: Date.now() });
      saveState();
      ruleForm.reset();
      renderRulesTab();
      showToast(`🧭 Đã lưu quy tắc "${title}"!`);
    });
  }

  // AI Journal Events
  const auditBtn = document.getElementById('btn-weekly-audit');
  if (auditBtn) {
    auditBtn.addEventListener('click', () => {
      const box = document.getElementById('journal-raw-input');
      if (!box) return;
      box.value = `🧭 KIỂM TOÁN CUỐI TUẦN:\n1. Tuần rồi việc gì làm đầu óc mình sáng suốt và vui hơn?\n- \n\n2. Việc gì hút cạn năng lượng của mình (cần cắt bớt)?\n- `;
      box.focus();
      showToast('🧭 Đã điền sẵn mẫu Kiểm toán cuối tuần (5–10 phút)!');
    });
  }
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

/* ============================================================
   DAILY GREETING (First visit = Wish Modal, Later = Soft Toast)
   + Midnight 00:00 Auto-Reset Watcher
   ============================================================ */
const DAILY_WISHES = [
  'Chúc bạn một ngày đầu óc nhẹ nhàng, tập trung trọn vẹn và bình yên.',
  'Hôm nay chỉ cần làm tốt từng việc nhỏ trước mắt — mọi thứ lớn đều bắt đầu từ đó.',
  'Chúc bạn học tập thật vào guồng, chơi hết mình và ngủ thật ngon tối nay.',
  'Mỗi ngày mới là một trang trắng. Chúc bạn viết thêm một ngày đáng tự hào!',
  'Giữ nhịp thở chậm, bỏ qua ồn ào và tin vào phiên bản kỷ luật của chính mình nhé.',
  'Chúc bạn tràn đầy năng lượng tích cực, sáng suốt trong từng quyết định hôm nay.',
  'Không cần hoàn hảo ngay lập tức — chỉ cần tốt hơn bản thân hôm qua 1% là đủ.',
  'Chúc bạn có những giờ học sâu chất lượng và những khoảnh khắc thư giãn thật trọn vẹn.',
  'Hãy chăm sóc bản thân thật tử tế hôm nay: uống đủ nước, vận động và ngủ sớm nhé!',
  'Chúc bạn một ngày nhiều niềm vui nhỏ, ít xao nhãng và thật nhiều tự tin.',
  'Kỷ luật không phải áp lực — kỷ luật là cách bạn tự tặng sự tự do cho chính mình.',
  'Chúc bạn hôm nay nhẹ đầu, vững tâm và hoàn thành gọn gàng những việc đã hẹn!'
];

let activeSystemDate = getDateKey();

function showDailyGreeting() {
  const today = getDateKey();
  const p = state.profile || DEFAULT_PROFILE;
  const name = p.name && p.name !== DEFAULT_PROFILE.name ? p.name : 'bạn';
  const hour = new Date().getHours();

  let greeting = 'Chào ngày mới';
  let emoji = '☀️';
  if (hour >= 5 && hour < 11) { greeting = 'Chào buổi sáng'; emoji = '☀️'; }
  else if (hour >= 11 && hour < 14) { greeting = 'Chào buổi trưa'; emoji = '🌤️'; }
  else if (hour >= 14 && hour < 18) { greeting = 'Chào buổi chiều'; emoji = '⛅'; }
  else { greeting = 'Chào buổi tối'; emoji = '🌙'; }

  const greetedDate = localStorage.getItem('rebuild_greeted_date_v1');
  if (greetedDate !== today) {
    // Lần vào đầu tiên trong ngày -> hiện hộp thoại lời chúc
    localStorage.setItem('rebuild_greeted_date_v1', today);
    const daySeed = Number(today.replace(/-/g, '')) % DAILY_WISHES.length;
    const wish = DAILY_WISHES[daySeed];
    const plannedCount = (state.game?.quests?.customByDate?.[today] || []).length;

    const modal = document.getElementById('daily-wish-modal');
    const emojiEl = document.getElementById('wish-emoji');
    const titleEl = document.getElementById('wish-title');
    const msgEl = document.getElementById('wish-message');
    const hintEl = document.getElementById('wish-plan-hint');
    const closeBtn = document.getElementById('btn-close-wish');

    if (modal && titleEl && msgEl) {
      if (emojiEl) emojiEl.textContent = emoji;
      titleEl.textContent = `${greeting}, ${name}!`;
      msgEl.textContent = wish;
      if (hintEl) {
        if (plannedCount > 0) {
          hintEl.textContent = `📌 Hôm nay có ${plannedCount} việc bạn đã hẹn sẵn`;
          hintEl.classList.remove('hidden');
        } else {
          hintEl.classList.add('hidden');
        }
      }
      modal.classList.remove('hidden');
      const close = () => modal.classList.add('hidden');
      if (closeBtn && !closeBtn.dataset.bound) {
        closeBtn.dataset.bound = '1';
        closeBtn.addEventListener('click', close);
        modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
      }
    }
  } else {
    // Những lần vào sau trong ngày -> chỉ hiện lời chào nhẹ qua Toast
    setTimeout(() => {
      showToast(`${emoji} ${greeting}, ${name}!`);
    }, 350);
  }
}

// Theo dõi qua 00:00 để tự động reset ngày mới ngay cả khi đang mở tab
setInterval(() => {
  const nowKey = getDateKey();
  if (nowKey !== activeSystemDate) {
    activeSystemDate = nowKey;
    if (window.Game) window.Game.migrate(state);
    renderAll();
    showDailyGreeting();
  }
}, 30000);

initEvents();
if (window.Game) window.Game.init();
renderAll();
showDailyGreeting();
syncSmart(true);
if (getGCalToken()) fetchGCalEvents(true);

// Register PWA Service Worker & notify smoothly on updates
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          showToast('✨ Đã có bản mới — tải lại trang để cập nhật!');
        }
      });
    });
  }).catch(() => {});
}
