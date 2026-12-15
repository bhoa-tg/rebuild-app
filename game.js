/* ============================================================
   REBUILD — Game Engine Core (game.js) — Giai đoạn 1
   Modular Vanilla JS, không dùng framework, lưu trong state.game
   ============================================================ */

(function (global) {
  'use strict';

  // Bảng cấu hình dễ chỉnh cho toàn bộ quy tắc game
  const GAME_RULES = {
    version: 1,
    maxEventLog: 500,
    maxShields: 3,
    maxHp: 100,
    exhaustedMultiplier: 0.5, // Khi HP = 0, giảm 50% XP trong ngày
    titles: [
      { minLevel: 30, name: 'Huyền thoại' },
      { minLevel: 20, name: 'Đại kiếm sĩ' },
      { minLevel: 15, name: 'Hiệp sĩ' },
      { minLevel: 10, name: 'Chiến binh' },
      { minLevel: 5,  name: 'Học đồ' },
      { minLevel: 1,  name: 'Tân binh' }
    ],
    statsMeta: {
      wil: { code: 'WIL', name: 'Ý chí',    icon: '🔥', source: 'Tick thói quen, giữ streak' },
      int: { code: 'INT', name: 'Trí tuệ',  icon: '🧠', source: 'Hoàn thành phiên Pomodoro' },
      str: { code: 'STR', name: 'Thể lực',  icon: '💪', source: 'Ghi buổi tập, phá kỷ lục' },
      wis: { code: 'WIS', name: 'Trí khôn', icon: '🦉', source: 'Trả nợ, thắng FOMO, quản lý tiền' },
      spi: { code: 'SPI', name: 'Tâm',      icon: '🌿', source: 'Viết nhật ký AI, ghi chú cuối ngày' }
    },
    events: {
      habit_tick:        { xp: 10,  coins: 1,  stat: 'wil', statPts: 1, cap: 10, label: 'Thói quen' },
      habit_perfect:     { xp: 30,  coins: 3,  stat: 'wil', statPts: 2, cap: 1,  label: 'Ngày hoàn hảo' },
      pomodoro_done:     { xp: 20,  coins: 2,  stat: 'int', statPts: 2, cap: 8,  label: 'Pomodoro' },
      workout_log:       { xp: 30,  coins: 3,  stat: 'str', statPts: 2, cap: 2,  bonus30Min: 1.5, label: 'Tập luyện' },
      pr_broken:         { xp: 60,  coins: 5,  stat: 'str', statPts: 4, cap: 10, label: 'Phá kỷ lục' },
      debt_paid_partial: { xp: 20,  coins: 2,  stat: 'wis', statPts: 2, cap: 10, label: 'Trả bớt nợ' },
      debt_paid_full:    { xp: 100, coins: 10, stat: 'wis', statPts: 5, cap: 10, label: 'Trả dứt điểm nợ' },
      fomo_resisted:     { xp: 25,  coins: 3,  stat: 'wis', statPts: 2, cap: 10, label: 'Thắng FOMO' },
      fomo_bought:       { xp: 0,   coins: 0,  stat: null,  statPts: 0, cap: 99, label: 'Mua sau cách ly' },
      journal_done:      { xp: 15,  coins: 2,  stat: 'spi', statPts: 2, cap: 1,  label: 'Nhật ký AI' },
      daily_note_done:   { xp: 10,  coins: 1,  stat: 'spi', statPts: 1, cap: 1,  label: 'Ghi chú ngày' },
      custom_task_done:  { xp: 15,  coins: 2,  stat: 'wil', statPts: 1, cap: 5,  label: 'Việc tự đặt' },
      daily_all_quests:  { xp: 50,  coins: 5,  stat: 'wil', statPts: 3, cap: 1,  label: 'Hoàn thành 3 nhiệm vụ' }
    },
    questRerollCost: 5
  };

  // Trả về YYYY-MM-DD lệch theo số ngày (offset = 0 là hôm nay, 1 là ngày mai)
  function dateKeyOffset(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return todayKey(d);
  }

  // Trả về YYYY-MM-DD theo giờ địa phương (UTC+7), đổi ngày lúc 00:00
  function todayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function currentSeasonId(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  // Công thức XP lên level: round(100 * lv^1.5)
  function xpForLevel(lv) {
    return Math.round(100 * Math.pow(Math.max(1, lv), 1.5));
  }

  function getTitleForLevel(lv) {
    const found = GAME_RULES.titles.find(t => lv >= t.minLevel);
    return found ? found.name : 'Tân binh';
  }

  function getLevelInfo(totalXp) {
    let xpLeft = Math.max(0, Math.floor(totalXp || 0));
    let level = 1;
    let needed = xpForLevel(level);
    while (xpLeft >= needed && level < 999) {
      xpLeft -= needed;
      level++;
      needed = xpForLevel(level);
    }
    const percent = needed > 0 ? Math.min(100, Math.round((xpLeft / needed) * 100)) : 0;
    return {
      level,
      xpIntoLevel: xpLeft,
      xpNeeded: needed,
      percent,
      title: getTitleForLevel(level)
    };
  }

  // Cấp chỉ số = floor(sqrt(điểmChỉSố)) + 1
  function getStatInfo(points) {
    const pts = Math.max(0, Number(points || 0));
    const level = Math.floor(Math.sqrt(pts)) + 1;
    const basePts = (level - 1) * (level - 1);
    const nextPts = level * level;
    const span = Math.max(1, nextPts - basePts);
    const percent = Math.min(100, Math.round(((pts - basePts) / span) * 100));
    return { points: pts, level, nextPts, percent };
  }

  // Tạo cấu trúc state.game mặc định
  function createDefaultGameState() {
    const today = todayKey();
    return {
      version: GAME_RULES.version,
      xp: 0,
      level: 1,
      coins: 0,
      stats: { wil: 0, int: 0, str: 0, wis: 0, spi: 0 },
      hp: GAME_RULES.maxHp,
      hpDate: today,
      shields: 0,
      eventLog: {},
      dailyCounters: {},
      quests: {
        daily: { date: '', list: [], rerolledDate: '' },
        weekly: { weekKey: '', boss: null },
        story: [],
        customByDate: {} // { 'YYYY-MM-DD': [{ id, title, done }] }
      },
      badges: {},
      shop: {
        customRewards: [
          { id: 'rw_music',   name: '🎧 30 phút nghe trọn album yêu thích',       cost: 10 },
          { id: 'rw_game',    name: '🎮 1 giờ chơi game hết mình',                cost: 15 },
          { id: 'rw_drink',   name: '☕ 1 ly cà phê / đồ uống thích (ban ngày)',   cost: 20 },
          { id: 'rw_movie',   name: '🎬 Xem trọn 1 bộ phim / trận bóng chuyền',   cost: 35 },
          { id: 'rw_meal',    name: '🍜 1 bữa ăn ngon tự thưởng (trong ngân sách)', cost: 50 },
          { id: 'rw_rest',    name: '🌿 Nửa ngày Chủ Nhật nghỉ hoàn toàn',        cost: 60 },
          { id: 'rw_groom',   name: '💈 Cắt tóc / chăm sóc ngoại hình xịn hơn',   cost: 100 },
          { id: 'rw_sport',   name: '🏐 Phụ kiện bóng chuyền / thể thao cần thiết', cost: 120 },
          { id: 'rw_style',   name: '👕 1 món đồ nâng cấp phong cách cá nhân',    cost: 200 }
        ],
        inventory: [],
        equippedFrame: '',
        history: []
      },
      season: { id: currentSeasonId(), stats: { xp: 0, bosses: 0, badges: 0, perfectDays: 0 } },
      seasonHistory: [],
      settings: { fx: true, sound: true, radarOpen: true }
    };
  }

  // Di trú an toàn cho người dùng cũ chưa có state.game
  function migrate(appState) {
    if (!appState || typeof appState !== 'object') return createDefaultGameState();
    const def = createDefaultGameState();
    const g = appState.game && typeof appState.game === 'object' ? appState.game : {};

    appState.game = {
      ...def,
      ...g,
      version: GAME_RULES.version,
      xp: Math.max(0, Number(g.xp || 0)),
      coins: Math.max(0, Number(g.coins || 0)),
      hp: typeof g.hp === 'number' ? Math.max(0, Math.min(GAME_RULES.maxHp, g.hp)) : GAME_RULES.maxHp,
      hpDate: g.hpDate || def.hpDate,
      shields: Math.max(0, Math.min(GAME_RULES.maxShields, Number(g.shields || 0))),
      stats: {
        wil: Math.max(0, Number(g.stats?.wil || 0)),
        int: Math.max(0, Number(g.stats?.int || 0)),
        str: Math.max(0, Number(g.stats?.str || 0)),
        wis: Math.max(0, Number(g.stats?.wis || 0)),
        spi: Math.max(0, Number(g.stats?.spi || 0))
      },
      eventLog: g.eventLog && typeof g.eventLog === 'object' ? g.eventLog : {},
      dailyCounters: g.dailyCounters && typeof g.dailyCounters === 'object' ? g.dailyCounters : {},
      quests: {
        daily: { ...def.quests.daily, ...(g.quests?.daily || {}), list: Array.isArray(g.quests?.daily?.list) ? g.quests.daily.list : [] },
        weekly: { ...def.quests.weekly, ...(g.quests?.weekly || {}) },
        story: Array.isArray(g.quests?.story) ? g.quests.story : [],
        customByDate: g.quests?.customByDate && typeof g.quests.customByDate === 'object' ? g.quests.customByDate : {}
      },
      badges: g.badges && typeof g.badges === 'object' ? g.badges : {},
      shop: {
        customRewards: Array.isArray(g.shop?.customRewards) && g.shop.customRewards.length ? g.shop.customRewards : def.shop.customRewards,
        inventory: Array.isArray(g.shop?.inventory) ? g.shop.inventory : [],
        equippedFrame: g.shop?.equippedFrame || '',
        history: Array.isArray(g.shop?.history) ? g.shop.history : []
      },
      season: {
        id: g.season?.id || def.season.id,
        stats: { ...def.season.stats, ...(g.season?.stats || {}) }
      },
      seasonHistory: Array.isArray(g.seasonHistory) ? g.seasonHistory : [],
      settings: { ...def.settings, ...(g.settings || {}) }
    };

    // Bật mặc định âm thanh thưởng cho bản nâng cấp v40 (vẫn có thể tắt trong cài đặt)
    if (!localStorage.getItem('rebuild_sfx_enabled_v40')) {
      appState.game.settings.sound = true;
      localStorage.setItem('rebuild_sfx_enabled_v40', '1');
    }

    // Nếu đang ở bộ 3 phần thưởng mẫu cũ -> tự nâng cấp lên bộ 9 phần thưởng chuẩn
    const curRw = appState.game.shop.customRewards;
    if (curRw.length === 3 && curRw.every(r => ['rw_game', 'rw_drink', 'rw_movie'].includes(r.id))) {
      appState.game.shop.customRewards = def.shop.customRewards;
    }

    // Tính lại level chuẩn từ tổng XP
    appState.game.level = getLevelInfo(appState.game.xp).level;

    // Đổi ngày mới -> hồi đầy HP
    const today = todayKey();
    if (appState.game.hpDate !== today) {
      appState.game.hp = GAME_RULES.maxHp;
      appState.game.hpDate = today;
    }

    return appState.game;
  }

  // Gộp dữ liệu khi đồng bộ Cloud: không để XP, xu hay chỉ số bị lùi
  function mergeCloud(localGame, cloudGame) {
    if (!cloudGame) return localGame;
    if (!localGame) return cloudGame;
    const mergedLog = { ...(localGame.eventLog || {}), ...(cloudGame.eventLog || {}) };
    const mergedBadges = { ...(localGame.badges || {}), ...(cloudGame.badges || {}) };
    const mergedXp = Math.max(Number(localGame.xp || 0), Number(cloudGame.xp || 0));
    return {
      ...cloudGame,
      xp: mergedXp,
      level: getLevelInfo(mergedXp).level,
      coins: Math.max(Number(localGame.coins || 0), Number(cloudGame.coins || 0)),
      stats: {
        wil: Math.max(Number(localGame.stats?.wil || 0), Number(cloudGame.stats?.wil || 0)),
        int: Math.max(Number(localGame.stats?.int || 0), Number(cloudGame.stats?.int || 0)),
        str: Math.max(Number(localGame.stats?.str || 0), Number(cloudGame.stats?.str || 0)),
        wis: Math.max(Number(localGame.stats?.wis || 0), Number(cloudGame.stats?.wis || 0)),
        spi: Math.max(Number(localGame.stats?.spi || 0), Number(cloudGame.stats?.spi || 0))
      },
      eventLog: pruneEventLog(mergedLog),
      badges: mergedBadges
    };
  }

  // Giữ tối đa ~500 khoá sự kiện gần nhất để nhẹ Firebase
  function pruneEventLog(logObj) {
    const entries = Object.entries(logObj || {});
    if (entries.length <= GAME_RULES.maxEventLog) return logObj;
    entries.sort((a, b) => (a[1]?.ts || 0) - (b[1]?.ts || 0));
    const trimmed = entries.slice(-GAME_RULES.maxEventLog);
    const out = {};
    trimmed.forEach(([k, v]) => { out[k] = v; });
    return out;
  }

  // Dọn bộ đếm ngày cũ (chỉ giữ 7 ngày gần nhất)
  function pruneDailyCounters(counters) {
    const keys = Object.keys(counters || {}).sort();
    if (keys.length <= 7) return counters;
    keys.slice(0, keys.length - 7).forEach(k => delete counters[k]);
    return counters;
  }

  // Theo dõi vị trí chạm/bấm gần nhất để bung tia sáng ngay tại nút vừa bấm
  let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
  document.addEventListener('pointerdown', (e) => {
    lastPointer = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  // Hàng đợi ăn mừng lên cấp (tránh chồng chéo khi lên nhiều cấp)
  const levelUpQueue = [];
  let showingLevelUp = false;

  function enqueueLevelUp(newLevel) {
    levelUpQueue.push(newLevel);
    if (!showingLevelUp) processLevelUpQueue();
  }

  function showLevelUpBanner(lv, title) {
    const g = getGameState();
    if (!g?.settings?.fx || reducedMotion()) return;
    const old = document.querySelector('.game-levelup-banner');
    if (old) old.remove();
    const banner = document.createElement('div');
    banner.className = 'game-levelup-banner';
    banner.innerHTML = `
      <div class="lu-tag">LEVEL UP!</div>
      <div class="lu-lv">LV.${lv}</div>
      <div class="lu-title">${title}</div>
    `;
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 2200);
  }

  function processLevelUpQueue() {
    if (!levelUpQueue.length) {
      showingLevelUp = false;
      return;
    }
    showingLevelUp = true;
    const lv = levelUpQueue.shift();
    const title = getTitleForLevel(lv);
    playGameSfx('levelup');
    showLevelUpBanner(lv, title);
    if (typeof global.showToast === 'function') {
      global.showToast(`👑 Lên cấp LV.${lv} — ${title}!`);
    }
    spawnConfettiBurst(38);
    setTimeout(processLevelUpQueue, 2400);
  }

  // Bộ âm thanh Game kích thích (Web Audio API dùng chung 1 AudioContext)
  let gameAudioCtx = null;
  function getGameAudioCtx() {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!gameAudioCtx) gameAudioCtx = new Ctx();
    if (gameAudioCtx.state === 'suspended') gameAudioCtx.resume();
    return gameAudioCtx;
  }

  function playTone(ctx, freq, startOffset, duration, type = 'triangle', vol = 0.14) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playGameSfx(kind = 'coin') {
    const g = getGameState();
    if (!g?.settings?.sound) return;
    try {
      const ctx = getGameAudioCtx();
      if (!ctx) return;

      if (kind === 'coin') {
        // Tiếng ăn xu sáng & nảy kiểu Duolingo / Mario Coin (E5 -> B5)
        playTone(ctx, 659.25, 0,    0.11, 'triangle', 0.15);
        playTone(ctx, 987.77, 0.07, 0.24, 'triangle', 0.18);
        playTone(ctx, 1975.5, 0.07, 0.18, 'sine',     0.07);
      } else if (kind === 'quest') {
        // Arpeggio 4 nốt chiến thắng (C5 -> E5 -> G5 -> C6)
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          playTone(ctx, f, i * 0.065, 0.28, 'triangle', 0.16);
          playTone(ctx, f * 2, i * 0.065, 0.18, 'sine', 0.05);
        });
      } else if (kind === 'levelup') {
        // RPG Fanfare 5 nốt rực rỡ (C5 -> E5 -> G5 -> B5 -> C6 + hợp âm ngân)
        const seq = [
          [523.25, 0.00, 0.16],
          [659.25, 0.09, 0.16],
          [783.99, 0.18, 0.16],
          [987.77, 0.27, 0.18],
          [1046.5, 0.36, 0.55]
        ];
        seq.forEach(([f, t, d]) => {
          playTone(ctx, f, t, d, 'triangle', 0.18);
          playTone(ctx, f * 1.5, t, d * 0.8, 'sine', 0.05);
        });
        playTone(ctx, 523.25, 0.36, 0.55, 'sine', 0.12);
        playTone(ctx, 659.25, 0.36, 0.55, 'sine', 0.10);
      } else if (kind === 'revoke') {
        playTone(ctx, 330, 0,    0.09, 'sine', 0.09);
        playTone(ctx, 240, 0.07, 0.14, 'sine', 0.08);
      }
    } catch (e) {}
  }

  function playTing(freq = 660, duration = 0.12) {
    playGameSfx(freq >= 700 ? 'quest' : 'coin');
  }

  function reducedMotion() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Hiệu ứng tia sáng bung ra tại điểm vừa bấm + chớp sáng thanh XP
  function spawnSparkleAtPointer() {
    const g = getGameState();
    if (!g?.settings?.fx || reducedMotion()) return;
    const colors = ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899'];
    const wrap = document.createElement('div');
    wrap.className = 'game-sparkle-burst';
    wrap.style.left = `${lastPointer.x}px`;
    wrap.style.top = `${lastPointer.y}px`;
    for (let i = 0; i < 12; i++) {
      const sp = document.createElement('span');
      sp.className = 'game-sparkle-ray';
      const angle = (i * 30 + (Math.random() - 0.5) * 14) * (Math.PI / 180);
      const dist = 34 + Math.random() * 28;
      sp.style.background = colors[i % colors.length];
      sp.style.setProperty('--sx', `${Math.cos(angle) * dist}px`);
      sp.style.setProperty('--sy', `${Math.sin(angle) * dist}px`);
      wrap.appendChild(sp);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 650);

    // Chớp sáng thanh XP
    const xpBar = document.getElementById('xp-bar-fill');
    if (xpBar) {
      xpBar.classList.remove('xp-pulse');
      void xpBar.offsetWidth;
      xpBar.classList.add('xp-pulse');
    }
  }

  // Số "+XP" bay lên tại gần điểm bấm hoặc góc trên
  function showFloatingXP(xp, coins, statCode, isRevoke = false) {
    const g = getGameState();
    if (!g?.settings?.fx || reducedMotion()) return;
    const el = document.createElement('div');
    el.className = `game-xp-float ${isRevoke ? 'revoke' : ''}`;
    const sign = isRevoke ? '-' : '+';
    const parts = [`${sign}${Math.abs(xp)} XP`];
    if (coins) parts.push(`${sign}${Math.abs(coins)} 🪙`);
    if (statCode) parts.push(statCode);
    el.textContent = parts.join(' • ');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1400);
    if (!isRevoke) spawnSparkleAtPointer();
  }

  // Confetti CSS rực rỡ (nhiều mảnh, nhiều hình dạng, không lag iPhone)
  function spawnConfettiBurst(count = 26) {
    const g = getGameState();
    if (!g?.settings?.fx || reducedMotion()) return;
    const colors = ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#fbbf24'];
    const wrap = document.createElement('div');
    wrap.className = 'game-confetti-wrap';
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.className = 'game-confetti-dot';
      dot.style.left = `${15 + Math.random() * 70}%`;
      dot.style.top = `${35 + Math.random() * 20}%`;
      dot.style.width = `${6 + Math.random() * 5}px`;
      dot.style.height = `${6 + Math.random() * 7}px`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', `${(Math.random() - 0.5) * 280}px`);
      dot.style.setProperty('--dy', `${-90 - Math.random() * 170}px`);
      dot.style.animationDelay = `${Math.random() * 0.14}s`;
      wrap.appendChild(dot);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1250);
  }

  // Lấy state hiện tại từ app.js
  function getAppState() {
    return typeof global.state !== 'undefined' ? global.state : null;
  }

  function getGameState() {
    const appState = getAppState();
    if (!appState) return null;
    if (!appState.game) migrate(appState);
    return appState.game;
  }

  function persist(skipCloud = false) {
    if (typeof global.saveState === 'function') {
      global.saveState(skipCloud);
    }
  }

  // Sinh khoá sự kiện duy nhất để đảm bảo idempotent (chống farm)
  function buildEventKey(event, payload, today) {
    const p = payload || {};
    if (p.eventKey) return String(p.eventKey);
    switch (event) {
      case 'habit_tick':
      case 'habit_untick':
        return `habit_tick:${p.habitId || 'unknown'}:${p.date || today}`;
      case 'habit_perfect':
        return `habit_perfect:${p.date || today}`;
      case 'journal_done':
        return `journal_done:${p.date || today}`;
      case 'daily_note_done':
        return `daily_note_done:${p.date || today}`;
      case 'fomo_resisted':
        return `fomo_resisted:${p.itemId || Date.now()}`;
      case 'debt_paid_full':
        return `debt_paid_full:${p.debtId || Date.now()}`;
      case 'debt_paid_partial':
        return `debt_paid_partial:${p.debtId || 'd'}:${p.txId || Date.now()}`;
      case 'pomodoro_done':
        return `pomodoro_done:${p.sessionId || Date.now()}`;
      case 'workout_log':
        return `workout_log:${p.workoutId || Date.now()}`;
      case 'pr_broken':
        return `pr_broken:${p.metric || 'pr'}:${p.value || ''}:${today}`;
      case 'custom_task_done':
      case 'custom_task_untick':
        return `custom_task:${p.taskId || 't'}:${p.date || today}`;
      case 'daily_all_quests':
        return `daily_all_quests:${today}`;
      default:
        return `${event}:${today}:${Date.now()}`;
    }
  }

  // Thu hồi thưởng khi bỏ tick thói quen (chống tick/bỏ tick farm XP)
  function revokeEvent(eventKey, eventName, today) {
    const g = getGameState();
    if (!g) return false;
    const rec = g.eventLog[eventKey];
    if (!rec) return false;

    g.xp = Math.max(0, g.xp - (rec.xp || 0));
    g.coins = Math.max(0, g.coins - (rec.coins || 0));
    if (rec.stat && g.stats[rec.stat] !== undefined) {
      g.stats[rec.stat] = Math.max(0, g.stats[rec.stat] - (rec.statPts || 0));
    }
    if (g.season?.stats) {
      g.season.stats.xp = Math.max(0, (g.season.stats.xp || 0) - (rec.xp || 0));
    }
    g.level = getLevelInfo(g.xp).level;

    // Giảm bộ đếm cap ngày tương ứng
    const dayKey = rec.date || today;
    if (g.dailyCounters[dayKey] && g.dailyCounters[dayKey][eventName] > 0) {
      g.dailyCounters[dayKey][eventName]--;
    }

    delete g.eventLog[eventKey];
    const statCode = rec.stat ? GAME_RULES.statsMeta[rec.stat]?.code : '';
    showFloatingXP(rec.xp || 0, rec.coins || 0, statCode, true);
    playGameSfx('revoke');
    return true;
  }

  // Ghi nhận 1 sự kiện game
  function emit(event, payload = {}) {
    const g = getGameState();
    if (!g) return null;
    const today = todayKey();

    // Đổi ngày mới -> hồi HP
    if (g.hpDate !== today) {
      g.hp = GAME_RULES.maxHp;
      g.hpDate = today;
    }

    // Xử lý bỏ tick thói quen: thu hồi XP của thói quen đó + bonus hoàn hảo (nếu có)
    if (event === 'habit_untick') {
      const key = buildEventKey('habit_tick', payload, today);
      const revoked = revokeEvent(key, 'habit_tick', today);
      const perfKey = buildEventKey('habit_perfect', payload, today);
      if (g.eventLog[perfKey]) {
        revokeEvent(perfKey, 'habit_perfect', today);
      }
      if (revoked) {
        persist();
        renderAll();
      }
      return { revoked };
    }

    // Xử lý bỏ tick việc tự đặt: thu hồi XP tương ứng
    if (event === 'custom_task_untick') {
      const key = buildEventKey('custom_task_done', payload, today);
      const revoked = revokeEvent(key, 'custom_task_done', today);
      if (revoked) {
        persist();
        renderAll();
      }
      return { revoked };
    }

    // Xử lý chi bốc đồng (mất HP)
    if (event === 'impulse_spend') {
      g.hp = Math.max(0, g.hp - 10);
      persist();
      renderAll();
      if (typeof global.showToast === 'function') {
        global.showToast(`⚠️ Chi tiêu bốc đồng: -10 HP (còn ${g.hp}/${GAME_RULES.maxHp} HP)`);
      }
      return { hp: g.hp };
    }

    const rule = GAME_RULES.events[event];
    if (!rule) return null;

    const eventKey = buildEventKey(event, payload, today);
    // Chống tính trùng (Idempotent)
    if (g.eventLog[eventKey]) {
      return { skipped: 'duplicate' };
    }

    // Kiểm tra giới hạn trong ngày (Daily cap)
    if (!g.dailyCounters[today]) g.dailyCounters[today] = {};
    const usedToday = Number(g.dailyCounters[today][event] || 0);
    if (rule.cap && usedToday >= rule.cap) {
      return { skipped: 'daily_cap' };
    }

    // Tính XP & xu thực nhận
    let xpGain = rule.xp;
    let coinGain = rule.coins;
    let statPts = rule.statPts || 0;

    // Buổi tập >= 30 phút được x1.5
    if (event === 'workout_log' && Number(payload.mins || 0) >= 30 && rule.bonus30Min) {
      xpGain = Math.round(xpGain * rule.bonus30Min);
      coinGain = Math.round(coinGain * rule.bonus30Min);
      statPts = Math.round(statPts * rule.bonus30Min);
    }

    // Kiệt sức (HP = 0) -> giảm 50% XP
    if (g.hp <= 0 && xpGain > 0) {
      xpGain = Math.max(1, Math.round(xpGain * GAME_RULES.exhaustedMultiplier));
    }

    const oldLevel = getLevelInfo(g.xp).level;
    g.xp += xpGain;
    g.coins += coinGain;
    if (rule.stat && g.stats[rule.stat] !== undefined) {
      g.stats[rule.stat] += statPts;
    }

    // Cập nhật thống kê mùa
    const sId = currentSeasonId();
    if (!g.season || g.season.id !== sId) {
      g.season = { id: sId, stats: { xp: 0, bosses: 0, badges: 0, perfectDays: 0 } };
    }
    g.season.stats.xp = (g.season.stats.xp || 0) + xpGain;
    if (event === 'habit_perfect') {
      g.season.stats.perfectDays = (g.season.stats.perfectDays || 0) + 1;
    }

    // Lưu log chống farm & bộ đếm cap
    g.eventLog[eventKey] = {
      xp: xpGain,
      coins: coinGain,
      stat: rule.stat || null,
      statPts,
      date: today,
      ts: Date.now()
    };
    g.eventLog = pruneEventLog(g.eventLog);
    g.dailyCounters[today][event] = usedToday + 1;
    g.dailyCounters = pruneDailyCounters(g.dailyCounters);

    const newInfo = getLevelInfo(g.xp);
    g.level = newInfo.level;

    // Kiểm tra thưởng hoàn hảo 100% thói quen sau khi tick
    if (event === 'habit_tick' && payload.isAllDone) {
      emit('habit_perfect', { date: payload.date || today });
    }

    // Tự động cập nhật tiến độ nhiệm vụ ngày & kiểm tra huy hiệu
    if (event !== 'daily_all_quests') {
      checkQuests(event, payload);
    }
    checkBadges();

    // Hiệu ứng & âm thanh kích thích theo độ lớn phần thưởng
    if (xpGain > 0 || coinGain > 0) {
      const statCode = rule.stat ? GAME_RULES.statsMeta[rule.stat]?.code : '';
      showFloatingXP(xpGain, coinGain, statCode, false);
      const isBig = ['habit_perfect', 'pr_broken', 'debt_paid_full', 'daily_all_quests'].includes(event);
      playGameSfx(isBig ? 'quest' : 'coin');
      if (isBig) spawnConfettiBurst(26);
    }

    // Hàng đợi ăn mừng lên cấp
    if (newInfo.level > oldLevel) {
      for (let lv = oldLevel + 1; lv <= newInfo.level; lv++) {
        enqueueLevelUp(lv);
      }
    }

    persist();
    renderAll();
    return { xpGain, coinGain, level: newInfo.level };
  }

  // Tiêu xu (dùng cho Cửa hàng / Đổi nhiệm vụ ở các giai đoạn sau)
  function spendCoins(amount, reason = '') {
    const g = getGameState();
    const cost = Math.max(0, Math.floor(Number(amount || 0)));
    if (!g || cost <= 0) return false;
    if (g.coins < cost) {
      if (typeof global.showToast === 'function') {
        global.showToast(`Không đủ xu (cần ${cost} 🪙, hiện có ${g.coins} 🪙).`);
      }
      return false;
    }
    g.coins -= cost;
    g.shop.history.unshift({
      id: 'tx_' + Date.now(),
      reason,
      cost,
      date: todayKey(),
      used: false
    });
    persist();
    renderAll();
    return true;
  }

  // Tóm tắt trạng thái nhân vật
  function getSummary() {
    const g = getGameState();
    if (!g) return null;
    const lvInfo = getLevelInfo(g.xp);
    const statsDetail = {};
    Object.keys(GAME_RULES.statsMeta).forEach(k => {
      statsDetail[k] = { ...GAME_RULES.statsMeta[k], ...getStatInfo(g.stats[k]) };
    });
    return {
      ...lvInfo,
      totalXp: g.xp,
      coins: g.coins,
      hp: g.hp,
      maxHp: GAME_RULES.maxHp,
      shields: g.shields,
      stats: statsDetail
    };
  }

  // Chuỗi ngữ cảnh gửi cho Coach AI (Sư phụ)
  function getContextForAI() {
    const s = getSummary();
    if (!s) return '';
    const statList = Object.values(s.stats);
    const weakest = statList.reduce((min, cur) => (cur.points < min.points ? cur : min), statList[0]);
    const statsText = statList.map(st => `${st.name} Lv.${st.level} (${st.points}đ)`).join(', ');
    return `Nhân vật: LV.${s.level} (${s.title}) | XP: ${s.xpIntoLevel}/${s.xpNeeded} | Xu: ${s.coins} | HP: ${s.hp}/${s.maxHp} | Khiên: ${s.shields} | 5 chỉ số: ${statsText} | Chỉ số yếu nhất: ${weakest.name}`;
  }

  /* ============================================================
     GIAI ĐOẠN 2: NHIỆM VỤ NGÀY & KẾ HOẠCH TỰ ĐẶT (HÔM NAY / NGÀY MAI)
     ============================================================ */
  function getQuestPool() {
    const appState = getAppState();
    const hasDebts = (appState?.debts || []).some(d => Number(d.total || 0) - Number(d.paid || 0) > 0);
    const habitTarget = Math.min(3, Math.max(2, (appState?.habits?.length || 3)));

    const pool = [
      { id: 'q_habits',   title: `Hoàn thành ${habitTarget} thói quen`, event: 'habit_tick', target: habitTarget, xp: 25, coins: 3, stat: 'wil' },
      { id: 'q_pomo2',    title: 'Hoàn thành 2 phiên Pomodoro',         event: 'pomodoro_done', target: 2, xp: 30, coins: 3, stat: 'int' },
      { id: 'q_workout',  title: 'Ghi 1 buổi tập luyện',                event: 'workout_log', target: 1, xp: 30, coins: 3, stat: 'str' },
      { id: 'q_journal',  title: 'Viết 1 trang Nhật ký',                event: 'journal_done', target: 1, xp: 20, coins: 2, stat: 'spi' },
      { id: 'q_note',     title: 'Ghi chú cuối ngày',                   event: 'daily_note_done', target: 1, xp: 15, coins: 2, stat: 'spi' },
      { id: 'q_fomo',     title: 'Kháng 1 lần FOMO',                    event: 'fomo_resisted', target: 1, xp: 25, coins: 3, stat: 'wis' }
    ];
    if (hasDebts) {
      pool.push({ id: 'q_debt', title: 'Trả bớt 1 khoản nợ', event: 'debt_paid_partial', altEvent: 'debt_paid_full', target: 1, xp: 35, coins: 4, stat: 'wis' });
    }
    return pool;
  }

  function ensureDailyQuests() {
    const g = getGameState();
    if (!g) return [];
    const today = todayKey();
    if (g.quests.daily.date === today && g.quests.daily.list.length === 3) {
      return g.quests.daily.list;
    }

    const pool = getQuestPool();
    // Ưu tiên chọn dựa trên dữ liệu hôm qua (VD hôm qua ít Pomodoro thì ưu tiên Pomodoro)
    const appState = getAppState();
    const yesterday = dateKeyOffset(-1);
    const yLog = appState?.logs?.[yesterday];
    const picked = [];

    const pushIfFound = (id) => {
      const idx = pool.findIndex(q => q.id === id);
      if (idx >= 0 && picked.length < 3) {
        picked.push(pool.splice(idx, 1)[0]);
      }
    };

    pushIfFound('q_habits');
    if (!yLog || (yLog.focusSessions || 0) < 2) pushIfFound('q_pomo2');

    // Chọn ngẫu nhiên cho đủ 3 nhiệm vụ
    while (picked.length < 3 && pool.length) {
      const r = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(r, 1)[0]);
    }

    g.quests.daily = {
      date: today,
      rerolledDate: g.quests.daily.rerolledDate || '',
      list: picked.map(q => ({
        ...q,
        progress: 0,
        done: false,
        claimed: false
      }))
    };
    // Không tăng updatedAt khi chỉ tự sinh nhiệm vụ lúc mở trang (tránh ghi đè Cloud)
    persist(true);
    return g.quests.daily.list;
  }

  function checkQuests(event) {
    const g = getGameState();
    if (!g) return;
    const list = ensureDailyQuests();
    let changed = false;

    list.forEach(q => {
      if (q.done) return;
      if (q.event === event || (q.altEvent && q.altEvent === event)) {
        q.progress = Math.min(q.target, (q.progress || 0) + 1);
        changed = true;
        if (q.progress >= q.target) {
          q.done = true;
          if (typeof global.showToast === 'function') {
            global.showToast(`✅ Hoàn thành nhiệm vụ: ${q.title} — Bấm Nhận thưởng!`);
          }
        }
      }
    });

    if (changed) {
      persist();
    }
  }

  function claimQuestReward(questId) {
    const g = getGameState();
    if (!g) return;
    const list = ensureDailyQuests();
    const q = list.find(item => item.id === questId);
    if (!q || !q.done || q.claimed) return;

    q.claimed = true;
    const oldLv = getLevelInfo(g.xp).level;
    g.xp += q.xp;
    g.coins += q.coins;
    if (q.stat && g.stats[q.stat] !== undefined) g.stats[q.stat] += 1;
    if (g.season?.stats) g.season.stats.xp = (g.season.stats.xp || 0) + q.xp;

    const newInfo = getLevelInfo(g.xp);
    g.level = newInfo.level;
    showFloatingXP(q.xp, q.coins, q.stat ? GAME_RULES.statsMeta[q.stat]?.code : '', false);
    playTing(700, 0.12);

    if (newInfo.level > oldLv) {
      for (let lv = oldLv + 1; lv <= newInfo.level; lv++) enqueueLevelUp(lv);
    }

    // Hoàn thành & nhận đủ cả 3 nhiệm vụ ngày -> thưởng bonus +50 XP, +5 xu
    if (list.every(item => item.claimed)) {
      emit('daily_all_quests', {});
      if (typeof global.showToast === 'function') {
        global.showToast('🏆 Xong cả 3 nhiệm vụ ngày! Thưởng thêm +50 XP • +5 🪙');
      }
    }

    persist();
    renderAll();
  }

  async function rerollDailyQuest(questId) {
    const g = getGameState();
    if (!g) return;
    const today = todayKey();
    if (g.quests.daily.rerolledDate === today) {
      if (typeof global.showToast === 'function') global.showToast('Hôm nay bạn đã đổi nhiệm vụ 1 lần rồi.');
      return;
    }
    const cost = GAME_RULES.questRerollCost;
    const ok = typeof global.uiConfirm === 'function'
      ? await global.uiConfirm({
          icon: '🔄',
          title: 'Đổi nhiệm vụ ngày',
          message: `Tốn ${cost} 🪙 để đổi nhiệm vụ này (tối đa 1 lần/ngày)?`,
          okText: `Đổi (${cost} 🪙)`
        })
      : true;
    if (!ok) return;
    if (!spendCoins(cost, 'Đổi nhiệm vụ ngày')) return;

    const list = g.quests.daily.list;
    const currentIds = new Set(list.map(q => q.id));
    const candidates = getQuestPool().filter(q => !currentIds.has(q.id));
    if (!candidates.length) {
      if (typeof global.showToast === 'function') global.showToast('Không còn nhiệm vụ khác để đổi.');
      return;
    }
    const idx = list.findIndex(q => q.id === questId);
    if (idx < 0) return;
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    list[idx] = { ...next, progress: 0, done: false, claimed: false };
    g.quests.daily.rerolledDate = today;
    persist();
    renderAll();
    if (typeof global.showToast === 'function') global.showToast(`🔄 Đã đổi sang: ${next.title}`);
  }

  // Nhiệm vụ tự đặt theo ngày (ghi tối hôm trước cho ngày mai -> sáng mai tự hiện ở Hôm nay)
  let activePlanMode = 'today'; // 'today' | 'tomorrow'

  function getCustomTasks(dateKey) {
    const g = getGameState();
    if (!g) return [];
    if (!g.quests.customByDate) g.quests.customByDate = {};
    if (!Array.isArray(g.quests.customByDate[dateKey])) {
      g.quests.customByDate[dateKey] = [];
    }
    return g.quests.customByDate[dateKey];
  }

  function addCustomTask(dateKey, title) {
    const clean = String(title || '').trim();
    if (!clean) return;
    const tasks = getCustomTasks(dateKey);
    tasks.push({ id: 'ct_' + Date.now(), title: clean, done: false });
    persist();
    renderAll();
  }

  function toggleCustomTask(dateKey, taskId) {
    const tasks = getCustomTasks(dateKey);
    const t = tasks.find(item => item.id === taskId);
    if (!t) return;
    t.done = !t.done;
    persist();
    if (dateKey === todayKey()) {
      emit(t.done ? 'custom_task_done' : 'custom_task_untick', { taskId: t.id, date: dateKey });
    } else {
      renderAll();
    }
  }

  function deleteCustomTask(dateKey, taskId) {
    const g = getGameState();
    if (!g?.quests?.customByDate?.[dateKey]) return;
    const t = g.quests.customByDate[dateKey].find(item => item.id === taskId);
    if (t && t.done && dateKey === todayKey()) {
      emit('custom_task_untick', { taskId: t.id, date: dateKey });
    }
    g.quests.customByDate[dateKey] = g.quests.customByDate[dateKey].filter(item => item.id !== taskId);
    persist();
    renderAll();
  }

  function renderQuestsUI() {
    const g = getGameState();
    if (!g) return;
    const today = todayKey();
    const tomorrow = dateKeyOffset(1);
    const list = ensureDailyQuests();
    const canReroll = g.quests.daily.rerolledDate !== today;

    // Cập nhật dòng tóm tắt 1 dòng trên tab Hôm nay
    const summaryEl = document.getElementById('today-quest-summary');
    if (summaryEl) {
      const doneCnt = list.filter(q => q.done).length;
      const unclaimedCnt = list.filter(q => q.done && !q.claimed).length;
      if (unclaimedCnt > 0) {
        summaryEl.textContent = `${doneCnt}/${list.length} nhiệm vụ • 🎁 Có thưởng chờ nhận`;
      } else if (doneCnt === list.length) {
        summaryEl.textContent = `✅ Hoàn thành ${doneCnt}/${list.length} nhiệm vụ hôm nay`;
      } else {
        summaryEl.textContent = `${doneCnt}/${list.length} nhiệm vụ hệ thống`;
      }
    }

    // Ẩn danh sách thói quen khi đang chuyển sang lập kế hoạch cho Ngày mai
    const habitsSection = document.getElementById('today-habits-section');
    if (habitsSection) {
      habitsSection.classList.toggle('hidden', activePlanMode === 'tomorrow');
    }

    // Render 3 nhiệm vụ hệ thống vào cả 2 nơi (Tab Hôm nay & Tab Game)
    ['today-quests-list', 'game-quests-list'].forEach(containerId => {
      const wrap = document.getElementById(containerId);
      if (!wrap) return;
      wrap.innerHTML = '';
      list.forEach(q => {
        const pct = Math.min(100, Math.round(((q.progress || 0) / q.target) * 100));
        const row = document.createElement('div');
        row.className = `quest-item ${q.claimed ? 'claimed' : (q.done ? 'ready' : '')}`;
        row.innerHTML = `
          <div class="quest-top">
            <div>
              <strong class="quest-title">${q.claimed ? '✅ ' : ''}${q.title}</strong>
              <span class="quest-reward">+${q.xp} XP • +${q.coins} 🪙</span>
            </div>
            <div class="btn-group">
              ${q.done && !q.claimed ? '<button type="button" class="btn btn-primary btn-sm btn-claim-q">Nhận</button>' : ''}
              ${!q.done && canReroll ? `<button type="button" class="btn btn-ghost btn-sm btn-reroll-q" title="Đổi nhiệm vụ (${GAME_RULES.questRerollCost} xu)">🔄</button>` : ''}
            </div>
          </div>
          <div class="quest-bar-row">
            <div class="xp-bar-wrap" style="max-width:100%; flex:1;"><div class="xp-bar-fill" style="width:${pct}%"></div></div>
            <span class="game-xp-label">${q.progress || 0}/${q.target}</span>
          </div>
        `;
        const claimBtn = row.querySelector('.btn-claim-q');
        if (claimBtn) claimBtn.addEventListener('click', () => claimQuestReward(q.id));
        const rerollBtn = row.querySelector('.btn-reroll-q');
        if (rerollBtn) rerollBtn.addEventListener('click', () => rerollDailyQuest(q.id));
        wrap.appendChild(row);
      });
    });

    // Render Nhiệm vụ tự đặt (Hôm nay / Lên lịch cho ngày mai)
    const targetDate = activePlanMode === 'tomorrow' ? tomorrow : today;
    const tasks = getCustomTasks(targetDate);
    document.querySelectorAll('.plan-mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === activePlanMode);
    });
    const planHint = document.getElementById('custom-plan-date-label');
    if (planHint) {
      planHint.textContent = activePlanMode === 'tomorrow' ? `Ngày mai (${tomorrow})` : `Hôm nay (${today})`;
    }

    const customWrap = document.getElementById('custom-plan-list');
    if (customWrap) {
      customWrap.innerHTML = '';
      if (!tasks.length) {
        customWrap.innerHTML = `<div class="empty-state" style="padding:14px 8px;">${
          activePlanMode === 'tomorrow'
            ? 'Ghi trước việc cần làm cho ngày mai — sáng mai tự hiện ở Hôm nay!'
            : 'Chưa có việc tự đặt nào cho hôm nay.'
        }</div>`;
      } else {
        tasks.forEach(t => {
          const item = document.createElement('div');
          item.className = `habit-item ${t.done ? 'done' : ''}`;
          item.innerHTML = `
            <div class="habit-left">
              <div class="habit-check">${t.done ? '✓' : ''}</div>
              <div class="habit-info"><strong>${t.title.replace(/</g, '&lt;')}</strong></div>
            </div>
            <div class="habit-right">
              ${activePlanMode === 'today' ? '<span class="habit-streak-tag">+15 XP</span>' : ''}
              <button type="button" class="btn-delete-habit" title="Xoá">×</button>
            </div>
          `;
          item.addEventListener('click', (e) => {
            if (e.target.closest('.btn-delete-habit')) {
              e.stopPropagation();
              deleteCustomTask(targetDate, t.id);
              return;
            }
            toggleCustomTask(targetDate, t.id);
          });
          customWrap.appendChild(item);
        });
      }
    }
  }

  function renderGameHubCharacter() {
    const s = getSummary();
    const g = getGameState();
    if (!s || !g) return;
    const statsEl = document.getElementById('game-hub-stats-list');
    if (statsEl) {
      statsEl.innerHTML = Object.values(s.stats).map(st => `
        <div class="game-stat-detail-row">
          <div class="game-stat-detail-top">
            <span><strong>${st.icon} ${st.name}</strong> <span class="muted small">(${st.code})</span></span>
            <span class="level-badge">Lv.${st.level} • ${st.points}/${st.nextPts}đ</span>
          </div>
          <div class="xp-bar-wrap" style="max-width:100%; margin:6px 0 0;">
            <div class="xp-bar-fill" style="width:${st.percent}%"></div>
          </div>
        </div>
      `).join('');
    }
    const fxToggle = document.getElementById('game-opt-fx');
    const sndToggle = document.getElementById('game-opt-sound');
    if (fxToggle) fxToggle.checked = g.settings.fx !== false;
    if (sndToggle) sndToggle.checked = !!g.settings.sound;
  }

  /* ============================================================
     GIAI ĐOẠN 3: CỬA HÀNG XU & TỦ 20 HUY HIỆU (ACHIEVEMENTS)
     ============================================================ */
  const APP_SHOP_ITEMS = [
    { id: 'item_shield',    icon: '🛡️', name: 'Khiên Streak',       desc: 'Bảo vệ chuỗi khi lỡ 1 ngày (tối đa 3)', cost: 20, consumable: true },
    { id: 'frame_gold',     icon: '👑', name: 'Khung Avatar Vàng',  desc: 'Viền ánh kim sang trọng cho Avatar',    cost: 40, frame: 'frame-gold' },
    { id: 'frame_crystal',  icon: '💎', name: 'Khung Avatar Pha Lê', desc: 'Viền gradient xanh-tím nổi bật',       cost: 60, frame: 'frame-crystal' },
    { id: 'item_soundpack', icon: '🔔', name: 'Âm thanh Chiến thắng', desc: 'Mở & bật âm ting khi nhận thưởng',    cost: 30, consumable: false }
  ];

  const BADGE_DEFS = [
    { id: 'b_first_habit', icon: '🌅', name: 'Khởi hành',         rarity: 'common', hint: 'Tick 1 thói quen đầu tiên',       check: (ctx) => ctx.totalHabits >= 1 },
    { id: 'b_perfect_day', icon: '✨', name: 'Ngày hoàn hảo',     rarity: 'common', hint: 'Hoàn thành 100% thói quen 1 ngày', check: (ctx) => ctx.perfectDays >= 1 },
    { id: 'b_streak_7',    icon: '🔥', name: 'Tuần lễ thép',      rarity: 'rare',   hint: 'Chuỗi kỷ luật ≥ 7 ngày',          check: (ctx) => ctx.streak >= 7 },
    { id: 'b_streak_30',   icon: '🌋', name: 'Bất bại 30 ngày',   rarity: 'epic',   hint: 'Chuỗi kỷ luật ≥ 30 ngày',         check: (ctx) => ctx.streak >= 30 },
    { id: 'b_streak_100',  icon: '👑', name: 'Huyền thoại 100d',  rarity: 'epic',   hint: 'Chuỗi kỷ luật ≥ 100 ngày',        check: (ctx) => ctx.streak >= 100 },
    { id: 'b_pomo_1',      icon: '⏱️', name: 'Bước chân học giả', rarity: 'common', hint: 'Hoàn thành 1 phiên Pomodoro',     check: (ctx) => ctx.totalPomos >= 1 },
    { id: 'b_pomo_20',     icon: '🧠', name: 'Tập trung sâu',     rarity: 'rare',   hint: 'Hoàn thành 20 phiên Pomodoro',    check: (ctx) => ctx.totalPomos >= 20 },
    { id: 'b_pomo_100',    icon: '🎓', name: 'Đại học giả',       rarity: 'epic',   hint: 'Hoàn thành 100 phiên Pomodoro',   check: (ctx) => ctx.totalPomos >= 100 },
    { id: 'b_wk_1',        icon: '🏐', name: 'Lên sân',           rarity: 'common', hint: 'Ghi 1 buổi tập luyện',            check: (ctx) => ctx.workouts >= 1 },
    { id: 'b_wk_15',       icon: '💪', name: 'Chiến binh thể lực', rarity: 'rare',  hint: 'Ghi 15 buổi tập luyện',           check: (ctx) => ctx.workouts >= 15 },
    { id: 'b_run_5k',      icon: '🏃', name: 'Chinh phục 5km',    rarity: 'rare',   hint: 'Chạy xa nhất ≥ 5 km',             check: (ctx) => ctx.runKm >= 5 },
    { id: 'b_jump_300',    icon: '🚀', name: 'Chạm mốc 300cm',    rarity: 'epic',   hint: 'Đạt sức bật ≥ 300 cm',            check: (ctx) => ctx.jump >= 300 },
    { id: 'b_fomo_1',      icon: '🛡️', name: 'Kháng cám dỗ',      rarity: 'common', hint: 'Thắng FOMO lần đầu',              check: (ctx) => ctx.fomoWins >= 1 },
    { id: 'b_fomo_1m',     icon: '💎', name: 'Cứu 1 triệu',       rarity: 'epic',   hint: 'Cứu ≥ 1.000.000đ khỏi FOMO',      check: (ctx) => ctx.fomoSaved >= 1000000 },
    { id: 'b_debt_1',      icon: '⚔️', name: 'Diệt Boss Nợ',      rarity: 'rare',   hint: 'Trả hết 1 khoản nợ',              check: (ctx) => ctx.debtsPaid >= 1 },
    { id: 'b_journal_1',   icon: '📖', name: 'Trang sử đầu',      rarity: 'common', hint: 'Viết 1 trang nhật ký',            check: (ctx) => ctx.journals >= 1 },
    { id: 'b_journal_30',  icon: '📜', name: 'Nhà biên niên',     rarity: 'epic',   hint: 'Viết 30 trang nhật ký',           check: (ctx) => ctx.journals >= 30 },
    { id: 'b_lv_5',        icon: '⭐', name: 'Học đồ thực thụ',   rarity: 'common', hint: 'Đạt Level 5',                     check: (ctx) => ctx.level >= 5 },
    { id: 'b_lv_10',       icon: '🗡️', name: 'Chiến binh',        rarity: 'rare',   hint: 'Đạt Level 10',                    check: (ctx) => ctx.level >= 10 },
    { id: 'b_lv_20',       icon: '🐉', name: 'Đại kiếm sĩ',       rarity: 'epic',   hint: 'Đạt Level 20',                    check: (ctx) => ctx.level >= 20 }
  ];

  function collectBadgeContext() {
    const appState = getAppState() || {};
    const g = getGameState();
    let totalHabits = 0;
    let totalPomos = 0;
    const habitCount = (appState.habits || []).length;
    let perfectDays = 0;
    Object.values(appState.logs || {}).forEach(l => {
      const done = Array.isArray(l.completed) ? l.completed.length : 0;
      totalHabits += done;
      totalPomos += (l.focusSessions || 0);
      if (habitCount > 0 && done >= habitCount) perfectDays++;
    });
    const fomoSkipped = (appState.fomo || []).filter(i => i.status === 'skipped');
    const fomoSaved = fomoSkipped.reduce((s, i) => s + Number(i.price || 0), 0);
    const debtsPaid = (appState.debts || []).filter(d => Number(d.total || 0) > 0 && Number(d.paid || 0) >= Number(d.total || 0)).length;
    const streak = typeof global.calcOverallStreak === 'function' ? global.calcOverallStreak() : 0;
    return {
      totalHabits,
      perfectDays,
      totalPomos,
      streak,
      workouts: appState.health?.workouts?.length || 0,
      runKm: Number(appState.health?.runKm || 0),
      jump: Number(appState.health?.jump || 0),
      fomoWins: fomoSkipped.length,
      fomoSaved,
      debtsPaid,
      journals: (appState.journals || []).length,
      level: g ? getLevelInfo(g.xp).level : 1
    };
  }

  function checkBadges(silent = false) {
    const g = getGameState();
    if (!g) return;
    if (!g.badges || typeof g.badges !== 'object') g.badges = {};
    const ctx = collectBadgeContext();
    const today = todayKey();
    let unlockedNew = [];

    BADGE_DEFS.forEach(b => {
      if (g.badges[b.id]) return;
      if (b.check(ctx)) {
        g.badges[b.id] = today;
        if (g.season?.stats) g.season.stats.badges = (g.season.stats.badges || 0) + 1;
        unlockedNew.push(b);
      }
    });

    if (unlockedNew.length) {
      persist(silent);
      if (!silent) {
        const first = unlockedNew[0];
        if (typeof global.showToast === 'function') {
          global.showToast(`🏆 Mở khoá huy hiệu: ${first.icon} ${first.name}!`);
        }
        playGameSfx('levelup');
        spawnConfettiBurst(34);
      }
    }
  }

  async function buyCustomReward(rewardId) {
    const g = getGameState();
    if (!g) return;
    const rw = (g.shop.customRewards || []).find(r => r.id === rewardId);
    if (!rw) return;
    const ok = typeof global.uiConfirm === 'function'
      ? await global.uiConfirm({
          icon: '🎁',
          title: 'Đổi phần thưởng',
          message: `Dùng ${rw.cost} 🪙 để đổi "${rw.name}"?`,
          okText: `Đổi (${rw.cost} 🪙)`
        })
      : true;
    if (!ok) return;
    if (spendCoins(rw.cost, rw.name)) {
      if (typeof global.showToast === 'function') {
        global.showToast(`🎉 Đã đổi "${rw.name}"! Tận hưởng nhé!`);
      }
    }
  }

  async function buyAppItem(itemId) {
    const g = getGameState();
    if (!g) return;
    const item = APP_SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (item.id === 'item_shield') {
      if (g.shields >= GAME_RULES.maxShields) {
        if (typeof global.showToast === 'function') global.showToast(`Bạn đã giữ tối đa ${GAME_RULES.maxShields} Khiên Streak.`);
        return;
      }
    } else if (g.shop.inventory.includes(item.id)) {
      // Nếu là khung avatar đã sở hữu -> bật/tắt trang bị
      if (item.frame) {
        g.shop.equippedFrame = g.shop.equippedFrame === item.frame ? '' : item.frame;
        persist();
        renderAll();
        if (typeof global.showToast === 'function') {
          global.showToast(g.shop.equippedFrame ? `✨ Đã trang bị ${item.name}!` : 'Đã tháo khung Avatar.');
        }
      }
      return;
    }

    const ok = typeof global.uiConfirm === 'function'
      ? await global.uiConfirm({
          icon: item.icon,
          title: `Mua ${item.name}`,
          message: `Dùng ${item.cost} 🪙 để mua "${item.name}"?`,
          okText: `Mua (${item.cost} 🪙)`
        })
      : true;
    if (!ok) return;
    if (!spendCoins(item.cost, item.name)) return;

    if (item.id === 'item_shield') {
      g.shields = Math.min(GAME_RULES.maxShields, (g.shields || 0) + 1);
    } else {
      if (!g.shop.inventory.includes(item.id)) g.shop.inventory.push(item.id);
      if (item.frame) g.shop.equippedFrame = item.frame;
      if (item.id === 'item_soundpack') g.settings.sound = true;
    }
    persist();
    renderAll();
    if (typeof global.showToast === 'function') global.showToast(`✨ Đã sở hữu ${item.name}!`);
  }

  function renderShopUI() {
    const g = getGameState();
    if (!g) return;
    const balEl = document.getElementById('shop-coins-balance');
    if (balEl) balEl.textContent = `${g.coins} 🪙`;

    // 1. Phần thưởng đời thực
    const customWrap = document.getElementById('shop-custom-list');
    if (customWrap) {
      customWrap.innerHTML = '';
      const list = g.shop.customRewards || [];
      if (!list.length) {
        customWrap.innerHTML = '<div class="empty-state">Chưa có phần thưởng nào.</div>';
      } else {
        list.forEach(rw => {
          const row = document.createElement('div');
          row.className = 'shop-row';
          row.innerHTML = `
            <div>
              <strong>${rw.name.replace(/</g, '&lt;')}</strong>
              <div class="muted small">${rw.cost} 🪙</div>
            </div>
            <div class="btn-group">
              <button type="button" class="btn btn-primary btn-sm btn-buy-rw" ${g.coins < rw.cost ? 'disabled' : ''}>Đổi (${rw.cost} 🪙)</button>
              <button type="button" class="btn-delete-habit btn-del-rw" title="Xoá">×</button>
            </div>
          `;
          row.querySelector('.btn-buy-rw').addEventListener('click', () => buyCustomReward(rw.id));
          row.querySelector('.btn-del-rw').addEventListener('click', async () => {
            const ok = typeof global.uiConfirm === 'function'
              ? await global.uiConfirm({ icon: '🗑️', title: 'Xoá phần thưởng', message: `Xoá "${rw.name}"?`, okText: 'Xoá', danger: true })
              : true;
            if (!ok) return;
            g.shop.customRewards = g.shop.customRewards.filter(x => x.id !== rw.id);
            persist();
            renderShopUI();
          });
          customWrap.appendChild(row);
        });
      }
    }

    // 2. Vật phẩm trong app
    const appWrap = document.getElementById('shop-app-items');
    if (appWrap) {
      appWrap.innerHTML = '';
      APP_SHOP_ITEMS.forEach(item => {
        const owned = !item.consumable && g.shop.inventory.includes(item.id);
        const equipped = item.frame && g.shop.equippedFrame === item.frame;
        let btnText = `Mua (${item.cost} 🪙)`;
        if (item.id === 'item_shield') btnText = `Mua (${g.shields}/${GAME_RULES.maxShields})`;
        else if (owned && item.frame) btnText = equipped ? 'Đang dùng' : 'Trang bị';
        else if (owned) btnText = 'Đã sở hữu';

        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div>
            <strong>${item.icon} ${item.name}</strong>
            <div class="muted small">${item.desc}</div>
          </div>
          <button type="button" class="btn ${owned ? 'btn-accent' : 'btn-primary'} btn-sm btn-buy-app" ${(!owned && g.coins < item.cost) || (owned && !item.frame) ? 'disabled' : ''}>${btnText}</button>
        `;
        row.querySelector('.btn-buy-app').addEventListener('click', () => buyAppItem(item.id));
        appWrap.appendChild(row);
      });
    }

    // 3. Lịch sử đã đổi (có đánh dấu "Đã dùng")
    const histWrap = document.getElementById('shop-history-list');
    if (histWrap) {
      histWrap.innerHTML = '';
      const hist = (g.shop.history || []).slice(0, 20);
      if (!hist.length) {
        histWrap.innerHTML = '<div class="empty-state">Chưa đổi phần thưởng nào.</div>';
      } else {
        hist.forEach(tx => {
          const row = document.createElement('div');
          row.className = `shop-row ${tx.used ? 'used-tx' : ''}`;
          row.innerHTML = `
            <div>
              <strong>${tx.reason.replace(/</g, '&lt;')}</strong>
              <div class="muted small">${tx.date} • -${tx.cost} 🪙</div>
            </div>
            <button type="button" class="btn ${tx.used ? 'btn-ghost' : 'btn-accent'} btn-sm btn-toggle-used">${tx.used ? '✓ Đã dùng' : 'Đánh dấu dùng'}</button>
          `;
          row.querySelector('.btn-toggle-used').addEventListener('click', () => {
            tx.used = !tx.used;
            persist();
            renderShopUI();
          });
          histWrap.appendChild(row);
        });
      }
    }
  }

  function renderBadgesUI() {
    const g = getGameState();
    const grid = document.getElementById('badges-grid');
    const countEl = document.getElementById('badges-count-label');
    if (!g || !grid) return;

    const unlockedMap = g.badges || {};
    const unlockedCount = BADGE_DEFS.filter(b => unlockedMap[b.id]).length;
    if (countEl) countEl.textContent = `${unlockedCount}/${BADGE_DEFS.length}`;

    const rarityLabel = { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi' };
    grid.innerHTML = '';
    BADGE_DEFS.forEach(b => {
      const dateUnlocked = unlockedMap[b.id];
      const card = document.createElement('div');
      card.className = `badge-card rarity-${b.rarity} ${dateUnlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="badge-icon">${b.icon}</div>
        <div class="badge-info">
          <div class="badge-head">
            <strong>${b.name}</strong>
            <span class="rarity-tag rarity-${b.rarity}">${rarityLabel[b.rarity]}</span>
          </div>
          <small class="muted">${dateUnlocked ? `Mở ngày ${dateUnlocked}` : b.hint}</small>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  // Vẽ biểu đồ Radar 5 cạnh bằng SVG thuần
  function renderRadarSVG() {
    const container = document.getElementById('game-radar-svg-wrap');
    if (!container) return;
    const s = getSummary();
    if (!s) return;

    const keys = ['wil', 'int', 'str', 'wis', 'spi'];
    const cx = 110;
    const cy = 104;
    const maxR = 68;
    const levels = keys.map(k => s.stats[k].level);
    const maxLv = Math.max(5, ...levels);

    const pointAt = (index, ratio) => {
      const angle = (-90 + index * 72) * (Math.PI / 180);
      return [
        (cx + Math.cos(angle) * maxR * ratio).toFixed(1),
        (cy + Math.sin(angle) * maxR * ratio).toFixed(1)
      ];
    };

    // Lưới 4 vòng đồng tâm
    const rings = [0.25, 0.5, 0.75, 1].map(r => {
      const pts = keys.map((_, i) => pointAt(i, r).join(',')).join(' ');
      return `<polygon class="radar-grid" points="${pts}" />`;
    }).join('');

    // Trục nối tâm tới 5 đỉnh
    const axes = keys.map((_, i) => {
      const [x, y] = pointAt(i, 1);
      return `<line class="radar-axis" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" />`;
    }).join('');

    // Đa giác giá trị nhân vật
    const dataPts = keys.map((k, i) => {
      const ratio = Math.max(0.18, Math.min(1, s.stats[k].level / maxLv));
      return pointAt(i, ratio).join(',');
    }).join(' ');

    // Chấm tròn ở 5 đỉnh dữ liệu
    const dots = keys.map((k, i) => {
      const ratio = Math.max(0.18, Math.min(1, s.stats[k].level / maxLv));
      const [x, y] = pointAt(i, ratio);
      return `<circle class="radar-dot" cx="${x}" cy="${y}" r="3.8" />`;
    }).join('');

    // Nhãn 5 chỉ số xung quanh
    const labels = keys.map((k, i) => {
      const [x, y] = pointAt(i, 1.28);
      const st = s.stats[k];
      return `<text class="radar-label" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${st.name} ${st.level}</text>`;
    }).join('');

    container.innerHTML = `
      <svg class="game-radar-svg" viewBox="0 0 220 208" aria-label="Biểu đồ 5 chỉ số nhân vật">
        ${rings}
        ${axes}
        <polygon class="radar-area" points="${dataPts}" />
        ${dots}
        ${labels}
      </svg>
    `;
  }

  // Mở modal chi tiết 5 chỉ số (dùng chung phong cách Modal của app)
  function openStatsModal() {
    const modal = document.getElementById('game-stats-modal');
    const body = document.getElementById('game-stats-modal-body');
    if (!modal || !body) return;
    const s = getSummary();
    if (!s) return;

    body.innerHTML = Object.values(s.stats).map(st => `
      <div class="game-stat-detail-row">
        <div class="game-stat-detail-top">
          <span><strong>${st.icon} ${st.name}</strong> <span class="muted small">(${st.code})</span></span>
          <span class="level-badge">Lv.${st.level} • ${st.points}/${st.nextPts}đ</span>
        </div>
        <div class="xp-bar-wrap" style="max-width: 100%; margin: 6px 0 4px;">
          <div class="xp-bar-fill" style="width: ${st.percent}%"></div>
        </div>
        <small class="muted">${st.source}</small>
      </div>
    `).join('');

    modal.classList.remove('hidden');
  }

  function closeStatsModal() {
    const modal = document.getElementById('game-stats-modal');
    if (modal) modal.classList.add('hidden');
  }

  // Cập nhật toàn bộ giao diện Game ở Profile Hero & Header
  function renderAll() {
    const s = getSummary();
    if (!s) return;
    const g = getGameState();

    const headerLv = document.getElementById('header-level-badge');
    if (headerLv) headerLv.textContent = `LV.${s.level}`;

    const heroLvPill = document.getElementById('profile-level-pill');
    if (heroLvPill) heroLvPill.textContent = `LV.${s.level} • ${s.title}`;

    const xpFill = document.getElementById('xp-bar-fill');
    if (xpFill) xpFill.style.width = `${s.percent}%`;

    const xpText = document.getElementById('game-xp-text');
    if (xpText) xpText.textContent = `${s.xpIntoLevel}/${s.xpNeeded} XP`;

    const coinsEl = document.getElementById('game-coins-val');
    if (coinsEl) coinsEl.textContent = `${s.coins}`;

    const hpEl = document.getElementById('game-hp-val');
    if (hpEl) {
      hpEl.textContent = `${s.hp}/${s.maxHp}`;
      hpEl.parentElement?.classList.toggle('low-hp', s.hp <= 30);
    }

    const radarPanel = document.getElementById('game-radar-collapsible');
    const toggleBtn = document.getElementById('btn-toggle-radar');
    if (radarPanel && g?.settings) {
      const isOpen = g.settings.radarOpen !== false;
      radarPanel.classList.toggle('hidden', !isOpen);
      if (toggleBtn) toggleBtn.textContent = isOpen ? '▾ 5 chỉ số' : '▸ 5 chỉ số';
    }

    // Áp dụng khung Avatar đã trang bị (nếu có)
    const avatarWrap = document.getElementById('btn-change-avatar');
    if (avatarWrap) {
      avatarWrap.classList.remove('frame-gold', 'frame-crystal');
      if (g?.shop?.equippedFrame) avatarWrap.classList.add(g.shop.equippedFrame);
    }

    renderRadarSVG();
    renderQuestsUI();
    renderGameHubCharacter();
    renderShopUI();
    renderBadgesUI();
  }

  // Khởi tạo sự kiện UI cho Game Engine
  function init() {
    const appState = getAppState();
    if (appState) migrate(appState);
    checkBadges(true);

    // Form thêm phần thưởng đời thực trong Cửa hàng
    const rwForm = document.getElementById('shop-add-reward-form');
    if (rwForm && !rwForm.dataset.bound) {
      rwForm.dataset.bound = '1';
      rwForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const g = getGameState();
        if (!g) return;
        const name = document.getElementById('shop-rw-name').value.trim();
        const cost = Math.max(1, Math.floor(Number(document.getElementById('shop-rw-cost').value)));
        if (!name || !cost) return;
        g.shop.customRewards.push({ id: 'rw_' + Date.now(), name, cost });
        persist();
        rwForm.reset();
        renderShopUI();
        if (typeof global.showToast === 'function') global.showToast(`🎁 Đã thêm phần thưởng "${name}"!`);
      });
    }

    // Chuyển chế độ Nhiệm vụ tự đặt (Hôm nay / Ngày mai)
    document.querySelectorAll('.plan-mode-btn').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        activePlanMode = btn.dataset.mode;
        renderQuestsUI();
      });
    });

    const planForm = document.getElementById('custom-plan-form');
    if (planForm && !planForm.dataset.bound) {
      planForm.dataset.bound = '1';
      planForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('custom-plan-input');
        const targetDate = activePlanMode === 'tomorrow' ? dateKeyOffset(1) : todayKey();
        addCustomTask(targetDate, input.value);
        input.value = '';
      });
    }

    // Bấm thanh tóm tắt nhiệm vụ ở tab Hôm nay -> mở Nhân vật -> Nhiệm vụ
    const questStrip = document.getElementById('today-quest-strip');
    if (questStrip && !questStrip.dataset.bound) {
      questStrip.dataset.bound = '1';
      questStrip.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        const gameTab = document.querySelector('.nav-tab[data-tab="game"]');
        if (gameTab) gameTab.classList.add('active');
        const gamePanel = document.getElementById('tab-game');
        if (gamePanel) gamePanel.classList.add('active');

        document.querySelectorAll('#game-subtabs .sub-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('#tab-game .sub-panel').forEach(p => p.classList.remove('active'));
        const qSub = document.querySelector('#game-subtabs .sub-tab[data-gamesub="quests"]');
        if (qSub) qSub.classList.add('active');
        const qPanel = document.getElementById('gamesub-quests');
        if (qPanel) qPanel.classList.add('active');
      });
    }

    // Sub-tabs bên trong mục 🎮 Game
    document.querySelectorAll('#game-subtabs .sub-tab').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        document.querySelectorAll('#game-subtabs .sub-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('#tab-game .sub-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(`gamesub-${btn.dataset.gamesub}`);
        if (target) target.classList.add('active');
      });
    });

    // Công tắc hiệu ứng & âm thanh game
    const fxToggle = document.getElementById('game-opt-fx');
    if (fxToggle && !fxToggle.dataset.bound) {
      fxToggle.dataset.bound = '1';
      fxToggle.addEventListener('change', (e) => {
        const g = getGameState();
        if (!g) return;
        g.settings.fx = e.target.checked;
        persist();
      });
    }
    const sndToggle = document.getElementById('game-opt-sound');
    if (sndToggle && !sndToggle.dataset.bound) {
      sndToggle.dataset.bound = '1';
      sndToggle.addEventListener('change', (e) => {
        const g = getGameState();
        if (!g) return;
        g.settings.sound = e.target.checked;
        persist();
      });
    }

    const toggleBtn = document.getElementById('btn-toggle-radar');
    if (toggleBtn && !toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = '1';
      toggleBtn.addEventListener('click', () => {
        const g = getGameState();
        if (!g) return;
        g.settings.radarOpen = !(g.settings.radarOpen !== false);
        persist();
        renderAll();
      });
    }

    const radarWrap = document.getElementById('game-radar-svg-wrap');
    if (radarWrap && !radarWrap.dataset.bound) {
      radarWrap.dataset.bound = '1';
      radarWrap.addEventListener('click', openStatsModal);
    }

    const closeBtn = document.getElementById('btn-close-game-stats');
    const modal = document.getElementById('game-stats-modal');
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = '1';
      closeBtn.addEventListener('click', closeStatsModal);
    }
    if (modal && !modal.dataset.bound) {
      modal.dataset.bound = '1';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeStatsModal();
      });
    }

    renderAll();
  }

  global.GAME_RULES = GAME_RULES;
  global.Game = {
    init,
    emit,
    getSummary,
    renderAll,
    spendCoins,
    getContextForAI,
    migrate,
    mergeCloud,
    todayKey,
    xpForLevel,
    openStatsModal
  };
})(window);
