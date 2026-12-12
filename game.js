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
      daily_all_quests:  { xp: 50,  coins: 5,  stat: 'wil', statPts: 3, cap: 1,  label: 'Hoàn thành 3 nhiệm vụ' }
    }
  };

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
        story: []
      },
      badges: {},
      shop: { customRewards: [], inventory: [], history: [] },
      season: { id: currentSeasonId(), stats: { xp: 0, bosses: 0, badges: 0, perfectDays: 0 } },
      seasonHistory: [],
      settings: { fx: true, sound: false, radarOpen: true }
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
        story: Array.isArray(g.quests?.story) ? g.quests.story : []
      },
      badges: g.badges && typeof g.badges === 'object' ? g.badges : {},
      shop: {
        customRewards: Array.isArray(g.shop?.customRewards) ? g.shop.customRewards : [],
        inventory: Array.isArray(g.shop?.inventory) ? g.shop.inventory : [],
        history: Array.isArray(g.shop?.history) ? g.shop.history : []
      },
      season: {
        id: g.season?.id || def.season.id,
        stats: { ...def.season.stats, ...(g.season?.stats || {}) }
      },
      seasonHistory: Array.isArray(g.seasonHistory) ? g.seasonHistory : [],
      settings: { ...def.settings, ...(g.settings || {}) }
    };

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

  // Hàng đợi ăn mừng lên cấp (tránh chồng chéo khi lên nhiều cấp)
  const levelUpQueue = [];
  let showingLevelUp = false;

  function enqueueLevelUp(newLevel) {
    levelUpQueue.push(newLevel);
    if (!showingLevelUp) processLevelUpQueue();
  }

  function processLevelUpQueue() {
    if (!levelUpQueue.length) {
      showingLevelUp = false;
      return;
    }
    showingLevelUp = true;
    const lv = levelUpQueue.shift();
    const title = getTitleForLevel(lv);
    playTing(784, 0.16);
    if (typeof global.showToast === 'function') {
      global.showToast(`🎉 Lên cấp LV.${lv} — ${title}!`);
    }
    spawnConfettiBurst();
    setTimeout(processLevelUpQueue, 2400);
  }

  // Âm thanh "ting" nhẹ (mặc định tắt trong settings.sound)
  function playTing(freq = 660, duration = 0.12) {
    const g = getGameState();
    if (!g?.settings?.sound) return;
    try {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }

  function reducedMotion() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Số "+XP" bay lên nhẹ nhàng (dùng transform/opacity)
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
    setTimeout(() => el.remove(), 1300);
  }

  // Confetti CSS nhẹ không cần thư viện ngoài
  function spawnConfettiBurst() {
    const g = getGameState();
    if (!g?.settings?.fx || reducedMotion()) return;
    const colors = ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899'];
    const wrap = document.createElement('div');
    wrap.className = 'game-confetti-wrap';
    for (let i = 0; i < 18; i++) {
      const dot = document.createElement('span');
      dot.className = 'game-confetti-dot';
      dot.style.left = `${20 + Math.random() * 60}%`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', `${(Math.random() - 0.5) * 180}px`);
      dot.style.setProperty('--dy', `${-60 - Math.random() * 120}px`);
      dot.style.animationDelay = `${Math.random() * 0.12}s`;
      wrap.appendChild(dot);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1100);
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

  function persist() {
    if (typeof global.saveState === 'function') {
      global.saveState();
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

    // Hiệu ứng & âm thanh
    if (xpGain > 0 || coinGain > 0) {
      const statCode = rule.stat ? GAME_RULES.statsMeta[rule.stat]?.code : '';
      showFloatingXP(xpGain, coinGain, statCode, false);
      playTing(640, 0.1);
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

    renderRadarSVG();
  }

  // Khởi tạo sự kiện UI cho Game Engine
  function init() {
    const appState = getAppState();
    if (appState) migrate(appState);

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
