/**
 * DailySystem.js — Cozy Daily Quests + Fish of the Day + Offline Daily Challenge Seed.
 * Variant A rules:
 *   - 3 light quests per local day, 0 streak penalty, 0 punishment for skipping days.
 *   - Anti-clock-rollback guard prevents resetting quests by setting device clock backward.
 *   - Friends entering the same short Challenge Seed get the exact same Fish of the Day offline.
 */

export function getLocalDayKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedNum) {
  let s = seedNum >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function defaultDailySeedCode(dayKey) {
  const compact = String(dayKey || '2026-01-01').replace(/-/g, '');
  return `LP-${compact.slice(2)}`;
}

const QUEST_TEMPLATES = [
  { id: 'q_catch_5', type: 'catch_any', target: 5, rewardCoins: 45, rewardOil: 2 },
  { id: 'q_light_1', type: 'light_lantern', target: 1, rewardCoins: 55, rewardOil: 3 },
  { id: 'q_sweet_2', type: 'sweet_cast', target: 2, rewardCoins: 35, rewardOil: 2 },
  { id: 'q_uncommon_2', type: 'catch_uncommon_plus', target: 2, rewardCoins: 50, rewardOil: 2 },
  { id: 'q_rare_1', type: 'catch_rare_plus', target: 1, rewardCoins: 75, rewardOil: 3 },
  { id: 'q_weather_2', type: 'catch_weather', target: 2, rewardCoins: 50, rewardOil: 2 },
  { id: 'q_fotd_1', type: 'catch_fotd', target: 1, rewardCoins: 65, rewardOil: 3 },
  { id: 'q_lure_2', type: 'catch_lure', target: 2, rewardCoins: 50, rewardOil: 2 },
];

export function pickFishOfTheDay(fishList, dayKey, challengeSeed = '', unlockedSpots = ['harbor_pier'], baitLevel = 1) {
  const effectiveSeed = (challengeSeed && challengeSeed.trim()) || defaultDailySeedCode(dayKey);
  const unlockedSet = new Set(Array.isArray(unlockedSpots) && unlockedSpots.length ? unlockedSpots : ['harbor_pier']);
  // Keep Fish of the Day reachable in unlocked spots and at current bait level (or bait+1 soft cap)
  let pool = fishList.filter(
    (f) =>
      unlockedSet.has(f.spotId || 'harbor_pier') &&
      (f.minBaitLevel || 1) <= Math.max(1, baitLevel) &&
      !f.requiredWeather,
  );
  if (pool.length === 0) {
    pool = fishList.filter((f) => unlockedSet.has(f.spotId || 'harbor_pier'));
  }
  if (pool.length === 0) pool = fishList;

  const rng = makeRng(hashSeed(`FOTD:${effectiveSeed}`));
  const idx = Math.floor(rng() * pool.length);
  return pool[idx] || pool[0];
}

export function generateDailyQuests(dayKey, challengeSeed = '') {
  const effectiveSeed = (challengeSeed && challengeSeed.trim()) || defaultDailySeedCode(dayKey);
  const rng = makeRng(hashSeed(`QUESTS:${dayKey}:${effectiveSeed}`));
  const bag = [...QUEST_TEMPLATES];
  const chosen = [];
  // Always ensure first quest is gentle & universally doable on Day 1
  const firstPool = bag.filter((q) => q.type === 'catch_any' || q.type === 'sweet_cast');
  const first = firstPool[Math.floor(rng() * firstPool.length)] || bag[0];
  chosen.push(first);
  const rest = bag.filter((q) => q.id !== first.id);

  while (chosen.length < 3 && rest.length > 0) {
    const idx = Math.floor(rng() * rest.length);
    chosen.push(rest.splice(idx, 1)[0]);
  }

  return chosen.map((tpl) => ({
    id: tpl.id,
    type: tpl.type,
    target: tpl.target,
    progress: 0,
    rewardCoins: tpl.rewardCoins,
    rewardOil: tpl.rewardOil,
    claimed: false,
  }));
}

/**
 * Ensures daily quests & Fish of the Day are initialized for today.
 * Blocks clock rollback cheats: if nowMs < highestDayTs - 60s OR dayKey < lastDayKey,
 * does NOT reset existing quests!
 */
export function syncDailyState(state, fishList, nowMs = Date.now()) {
  if (!state.daily) {
    state.daily = {
      lastDayKey: '',
      highestDayTs: nowMs,
      challengeSeed: '',
      fotdSpeciesId: '',
      fotdCaughtToday: false,
      quests: [],
    };
  }
  if (!state.stats) state.stats = {};
  if (!Array.isArray(state.stats.playDays)) state.stats.playDays = [];

  const todayKey = getLocalDayKey(nowMs);
  const lastKey = state.daily.lastDayKey || '';
  const highestTs = Number(state.daily.highestDayTs || 0);

  // Anti-clock-rollback check (mirrors offline earnings anti-cheat)
  const isRollback =
    (lastKey && todayKey < lastKey) ||
    (Number.isFinite(highestTs) && highestTs > 0 && nowMs < highestTs - 60000);

  if (isRollback && Array.isArray(state.daily.quests) && state.daily.quests.length > 0) {
    return { reset: false, clockRollbackBlocked: true, dayKey: lastKey || todayKey };
  }

  if (nowMs > highestTs) {
    state.daily.highestDayTs = nowMs;
  }

  if (!state.stats.playDays.includes(todayKey)) {
    state.stats.playDays.push(todayKey);
    if (state.stats.playDays.length > 365) {
      state.stats.playDays = state.stats.playDays.slice(-365);
    }
  }
  ensureCheckInShape(state);
  if (state.daily.checkIn.totalVisitDays < state.stats.playDays.length) {
    state.daily.checkIn.totalVisitDays = state.stats.playDays.length;
  }
  syncReturnMilestones(state);

  const needsInit =
    !lastKey ||
    todayKey > lastKey ||
    !Array.isArray(state.daily.quests) ||
    state.daily.quests.length === 0;

  if (needsInit) {
    state.daily.lastDayKey = todayKey;
    if (!state.daily.challengeSeed) {
      state.daily.challengeSeed = defaultDailySeedCode(todayKey);
    }
    state.daily.quests = generateDailyQuests(todayKey, state.daily.challengeSeed);
    const fotd = pickFishOfTheDay(
      fishList,
      todayKey,
      state.daily.challengeSeed,
      state.unlockedSpots,
      state.upgrades?.bait || 1,
    );
    state.daily.fotdSpeciesId = fotd ? fotd.id : '';
    state.daily.fotdCaughtToday = false;
    return { reset: true, clockRollbackBlocked: false, dayKey: todayKey };
  }

  // Ensure fotdSpeciesId is populated if missing
  if (!state.daily.fotdSpeciesId) {
    const fotd = pickFishOfTheDay(
      fishList,
      todayKey,
      state.daily.challengeSeed,
      state.unlockedSpots,
      state.upgrades?.bait || 1,
    );
    state.daily.fotdSpeciesId = fotd ? fotd.id : '';
  }

  return { reset: false, clockRollbackBlocked: false, dayKey: todayKey };
}

/**
 * Apply a custom offline Daily Challenge Seed so friends share the same Fish of the Day.
 * Note: does NOT reset already-claimed quests (prevents reward farming by switching seeds).
 */
export function applyChallengeSeed(state, fishList, rawSeed, nowMs = Date.now()) {
  const clean = String(rawSeed || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .toUpperCase()
    .slice(0, 20);
  const dayKey = state.daily?.lastDayKey || getLocalDayKey(nowMs);
  const finalSeed = clean || defaultDailySeedCode(dayKey);
  state.daily.challengeSeed = finalSeed;
  const fotd = pickFishOfTheDay(
    fishList,
    dayKey,
    finalSeed,
    state.unlockedSpots,
    state.upgrades?.bait || 1,
  );
  state.daily.fotdSpeciesId = fotd ? fotd.id : '';
  return { seed: finalSeed, fotd };
}

/**
 * Update quest progress after a catch or cast event.
 * Returns array of newly ready (completed but unclaimed) quest IDs.
 */
export function recordDailyProgress(state, event) {
  const quests = state.daily?.quests;
  if (!Array.isArray(quests) || quests.length === 0) return [];

  const newlyReady = [];
  for (const q of quests) {
    if (q.claimed || q.progress >= q.target) continue;
    let inc = 0;
    if (q.type === 'catch_any' && event.kind === 'catch') inc = 1;
    else if (q.type === 'light_lantern' && event.kind === 'catch' && event.hungNewLantern) inc = 1;
    else if (q.type === 'sweet_cast' && event.kind === 'cast' && event.isSweet) inc = 1;
    else if (
      q.type === 'catch_uncommon_plus' &&
      event.kind === 'catch' &&
      ['uncommon', 'rare', 'legendary'].includes(event.rarity)
    ) {
      inc = 1;
    } else if (
      q.type === 'catch_rare_plus' &&
      event.kind === 'catch' &&
      ['rare', 'legendary'].includes(event.rarity)
    ) {
      inc = 1;
    } else if (
      q.type === 'catch_weather' &&
      event.kind === 'catch' &&
      ['rain', 'mist', 'breeze'].includes(event.weatherId)
    ) {
      inc = 1;
    } else if (q.type === 'catch_fotd' && event.kind === 'catch' && event.isFotd) {
      inc = 1;
    } else if (q.type === 'catch_lure' && event.kind === 'catch' && event.fishingMode === 'lure') {
      inc = 1;
    }

    if (inc > 0) {
      q.progress = Math.min(q.target, q.progress + inc);
      if (q.progress >= q.target) {
        newlyReady.push(q.id);
      }
    }
  }
  return newlyReady;
}

export const RETURN_MILESTONES = [
  { days: 3, category: 'strings', id: 'dawn_peach', icon: '🌅' },
  { days: 7, category: 'props', id: 'wind_chime', icon: '🎐' },
  { days: 14, category: 'strings', id: 'starlight_indigo', icon: '🌌' },
  { days: 30, category: 'props', id: 'shrine_lantern', icon: '🏯' },
];

export function ensureCheckInShape(state) {
  if (!state.daily || typeof state.daily !== 'object') {
    state.daily = {
      lastDayKey: '',
      highestDayTs: Date.now(),
      challengeSeed: '',
      fotdSpeciesId: '',
      fotdCaughtToday: false,
      quests: [],
      checkIn: { lastCheckInDayKey: '', totalVisitDays: 0, claimedMilestones: [] },
    };
  }
  if (!state.daily.checkIn || typeof state.daily.checkIn !== 'object') {
    state.daily.checkIn = {
      lastCheckInDayKey: '',
      totalVisitDays: 0,
      claimedMilestones: [],
    };
  }
  if (!Array.isArray(state.daily.checkIn.claimedMilestones)) {
    state.daily.checkIn.claimedMilestones = [];
  }
  if (!state.decor || typeof state.decor !== 'object') {
    state.decor = {
      ownedProps: [],
      activeProps: [],
      ownedStrings: ['warm_amber'],
      activeString: 'warm_amber',
      ownedCats: ['spot_default'],
      activeCat: 'spot_default',
    };
  }
  return state.daily.checkIn;
}

export function getVisitDaysCount(state) {
  const ci = state?.daily?.checkIn;
  const fromCheckIn = Number(ci?.totalVisitDays || 0);
  const fromPlayDays = Array.isArray(state?.stats?.playDays) ? state.stats.playDays.length : 0;
  return Math.max(fromCheckIn, fromPlayDays);
}

export function isCheckedInToday(state, nowMs = Date.now()) {
  const todayKey = getLocalDayKey(nowMs);
  const last = state?.daily?.checkIn?.lastCheckInDayKey || '';
  return last !== '' && last >= todayKey;
}

/**
 * Unlocks any reached 3/7/14/30-day cosmetic milestone rewards idempotently.
 * Cumulative visit days NEVER reset when the player skips days.
 */
export function syncReturnMilestones(state) {
  const ci = ensureCheckInShape(state);
  const visits = getVisitDaysCount(state);
  if (ci.totalVisitDays < visits) ci.totalVisitDays = visits;

  const newlyUnlocked = [];
  for (const m of RETURN_MILESTONES) {
    if (visits < m.days) continue;
    const alreadyClaimed = ci.claimedMilestones.includes(m.days);
    if (m.category === 'props') {
      if (!state.decor.ownedProps.includes(m.id)) state.decor.ownedProps.push(m.id);
      if (!alreadyClaimed && !state.decor.activeProps.includes(m.id)) {
        state.decor.activeProps.push(m.id);
      }
    } else if (m.category === 'strings') {
      if (!state.decor.ownedStrings.includes(m.id)) state.decor.ownedStrings.push(m.id);
    }
    if (!alreadyClaimed) {
      ci.claimedMilestones.push(m.days);
      newlyUnlocked.push(m);
    }
  }
  ci.claimedMilestones.sort((a, b) => a - b);
  return newlyUnlocked;
}

/**
 * "Light First Lantern of the Day" (Thap den dau ngay) — warm daily ritual.
 * Accumulates totalVisitDays without resetting on missed days, blocks rollback/double-claim,
 * awards gentle Coins + Lantern Oil, and unlocks any 3/7/14/30-day cosmetic decor rewards.
 */
export function performDailyCheckIn(state, balance = null, nowMs = Date.now()) {
  const ci = ensureCheckInShape(state);
  if (!state.stats) state.stats = {};
  if (!Array.isArray(state.stats.playDays)) state.stats.playDays = [];

  const todayKey = getLocalDayKey(nowMs);
  const highestTs = Number(state.daily.highestDayTs || 0);
  const lastCi = ci.lastCheckInDayKey || '';

  // Block clock rollback cheat
  const isRollback =
    (lastCi && todayKey < lastCi) ||
    (Number.isFinite(highestTs) && highestTs > 0 && nowMs < highestTs - 60000);
  if (isRollback) {
    return { ok: false, reason: 'CLOCK_ROLLBACK', totalVisitDays: getVisitDaysCount(state), unlockedMilestones: [] };
  }
  if (lastCi === todayKey) {
    return { ok: false, reason: 'ALREADY_LIT_TODAY', totalVisitDays: getVisitDaysCount(state), unlockedMilestones: [] };
  }

  if (nowMs > highestTs) state.daily.highestDayTs = nowMs;

  const hadTodayInPlayDays = state.stats.playDays.includes(todayKey);
  if (!hadTodayInPlayDays) {
    state.stats.playDays.push(todayKey);
    if (state.stats.playDays.length > 365) {
      state.stats.playDays = state.stats.playDays.slice(-365);
    }
  }

  // Increment cumulative visit days cleanly (if today was already auto-pushed by syncDailyState, keep monotonic without double counting)
  const prevVisits = Number(ci.totalVisitDays || 0);
  const nextVisits = hadTodayInPlayDays ? Math.max(prevVisits, state.stats.playDays.length) : Math.max(prevVisits + 1, state.stats.playDays.length);
  ci.totalVisitDays = Math.max(1, nextVisits);
  ci.lastCheckInDayKey = todayKey;

  const rewardCoins = balance?.daily?.checkInRewardCoins ?? 35;
  const rewardOil = balance?.daily?.checkInRewardOil ?? 2;
  state.coins = (state.coins || 0) + rewardCoins;
  state.lanternOil = (state.lanternOil || 0) + rewardOil;
  state.stats.totalCoinsEarned = (state.stats.totalCoinsEarned || 0) + rewardCoins;

  const unlockedMilestones = syncReturnMilestones(state);
  return {
    ok: true,
    dayKey: todayKey,
    totalVisitDays: ci.totalVisitDays,
    rewardCoins,
    rewardOil,
    unlockedMilestones,
  };
}

export function claimDailyQuest(state, questId) {
  const quests = state.daily?.quests;
  if (!Array.isArray(quests)) return null;
  const q = quests.find((item) => item.id === questId);
  if (!q || q.claimed || q.progress < q.target) return null;

  q.claimed = true;
  state.coins = (state.coins || 0) + q.rewardCoins;
  state.lanternOil = (state.lanternOil || 0) + q.rewardOil;
  state.stats.totalCoinsEarned = (state.stats.totalCoinsEarned || 0) + q.rewardCoins;
  state.stats.questsCompleted = (state.stats.questsCompleted || 0) + 1;
  return { coins: q.rewardCoins, oil: q.rewardOil, quest: q };
}
