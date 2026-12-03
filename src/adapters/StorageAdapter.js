/**
 * StorageAdapter — Abstraction layer for save persistence (v0.3-dev).
 * Uses localStorage + Base64 portable save codes with 100% backward compatibility
 * for v1 (v0.1.1) and v2 (v0.2-dev) saves -> lossless migration to schemaVersion 3.
 * Designed for drop-in Capacitor Preferences / SQLite replacement later.
 */

export const SAVE_STORAGE_KEY = 'lantern-pier-save-v1';
export const SAVE_SCHEMA_VERSION = 3;
export const DEFAULT_SPOT_ID = 'harbor_pier';
export const KNOWN_SPOT_IDS = ['harbor_pier', 'misty_lotus_cove', 'rainy_night_harbor'];

const SPOT2_FISH_IDS = new Set([
  'lotus_dace',
  'cove_bitterling',
  'dew_rasbora',
  'bamboo_chub',
  'paper_bleak',
  'rain_gudgeon',
  'celadon_gourami',
  'silkfin_barbel',
  'mossback_eel',
  'copper_darter',
  'petal_betta',
  'indigo_knifefish',
  'cloud_koi',
  'crimson_lotus_dragonfish',
  'moonveil_oarfish',
]);

const SPOT3_FISH_IDS = new Set([
  'harbor_anchovy',
  'drizzle_smelt',
  'pier_sculpin',
  'quay_mullet',
  'salt_herring',
  'fog_sprat',
  'squall_mackerel',
  'brass_rockfish',
  'buoy_flounder',
  'tidal_seabass',
  'beacon_snapper',
  'tempest_dragonet',
  'harbor_lantern_squid',
  'lighthouse_emperor',
  'eclipse_marlin',
]);

const KNOWN_RODS = new Set(['classic_bamboo', 'lotus_drift_rod', 'harbor_tide_rod', 'firefly_lure_rod']);
const KNOWN_BAITS = new Set(['glow_herb_standard', 'dew_worm_bait', 'lotus_petal_bait', 'starlight_spinner']);
const KNOWN_PROPS = new Set([
  'wooden_bench',
  'tea_table',
  'flower_pot',
  'fairy_string_lights',
  'festival_banner',
  'wind_chime',
  'shrine_lantern',
]);
const KNOWN_STRINGS = new Set([
  'warm_amber',
  'lotus_blossom',
  'harbor_teal',
  'jade_moon',
  'dawn_peach',
  'starlight_indigo',
]);
const KNOWN_CATS = new Set(['spot_default', 'tuxedo', 'calico', 'ginger', 'moon_white']);

export function inferSpotForSpecies(speciesId) {
  if (SPOT2_FISH_IDS.has(speciesId)) return 'misty_lotus_cove';
  if (SPOT3_FISH_IDS.has(speciesId)) return 'rainy_night_harbor';
  return DEFAULT_SPOT_ID;
}

export function getSpotLanterns(state, spotId = null) {
  const id = spotId || state?.activeSpotId || DEFAULT_SPOT_ID;
  const bySpot = state?.lanternOrderBySpot;
  if (bySpot && Array.isArray(bySpot[id])) {
    return bySpot[id];
  }
  if (id === DEFAULT_SPOT_ID && Array.isArray(state?.lanternOrder)) {
    return state.lanternOrder.filter((spId) => inferSpotForSpecies(spId) === DEFAULT_SPOT_ID);
  }
  return [];
}

function utf8ToBase64(str) {
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64');
  }
  throw new Error('Base64 encoding unavailable in this environment');
}

function base64ToUtf8(b64) {
  if (typeof TextDecoder !== 'undefined' && typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  throw new Error('Base64 decoding unavailable in this environment');
}

function simpleChecksum(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function createDefaultSave(nowMs = Date.now()) {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    createdAt: nowMs,
    lastActiveTs: nowMs,
    coins: 0,
    lanternOil: 0,
    activeSpotId: DEFAULT_SPOT_ID,
    unlockedSpots: [DEFAULT_SPOT_ID],
    fishingMode: 'float', // 'float' (Variant A default) | 'lure' (Variant B optional)
    upgrades: {
      rod: 1,
      line: 1,
      bait: 1,
    },
    equippedRod: 'classic_bamboo',
    ownedRods: ['classic_bamboo'],
    equippedBait: 'glow_herb_standard',
    ownedBaits: ['glow_herb_standard'],
    decor: {
      ownedProps: [],
      activeProps: [],
      ownedStrings: ['warm_amber'],
      activeString: 'warm_amber',
      ownedCats: ['spot_default'],
      activeCat: 'spot_default',
    },
    daily: {
      lastDayKey: '',
      highestDayTs: nowMs,
      challengeSeed: '',
      fotdSpeciesId: '',
      fotdCaughtToday: false,
      quests: [],
      checkIn: {
        lastCheckInDayKey: '',
        totalVisitDays: 0,
        claimedMilestones: [],
      },
    },
    badges: {
      unlocked: {},
    },
    festival: {
      previewEnabled: false,
    },
    autoFishEnabled: false,
    collection: {},
    lanternOrder: [],
    lanternOrderBySpot: {
      harbor_pier: [],
      misty_lotus_cove: [],
      rainy_night_harbor: [],
    },
    stats: {
      totalCasts: 0,
      sweetCasts: 0,
      totalCaught: 0,
      totalSold: 0,
      totalCoinsEarned: 0,
      offlineSessions: 0,
      offlineFishCaught: 0,
      playDays: [],
      questsCompleted: 0,
      fotdCatches: 0,
      rainCatches: 0,
      mistCatches: 0,
      lureCatches: 0,
      focusSessionsCompleted: 0,
      festivalCatches: 0,
      totalPlaySec: 0,
    },
    settings: {
      lang: 'en',
      soundAmbience: true,
      soundMusic: true,
      soundSfx: true,
      reduceEffects: false,
      keepScreenAwake: true,
      showAmbientVillagers: true,
      allowAnonymousDay2Counter: true,
    },
  };
}

export function sanitizeSave(raw, nowMs = Date.now()) {
  const base = createDefaultSave(nowMs);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const clampInt = (v, min, max, fallback) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(n)));
  };

  base.createdAt = clampInt(raw.createdAt, 0, nowMs + 86400000, nowMs);
  base.lastActiveTs = clampInt(raw.lastActiveTs, 0, nowMs + 86400000, nowMs);
  base.coins = clampInt(raw.coins, 0, 999999999, 0);
  base.lanternOil = clampInt(raw.lanternOil, 0, 999999, 0);
  base.fishingMode = raw.fishingMode === 'lure' ? 'lure' : 'float';

  if (raw.upgrades && typeof raw.upgrades === 'object') {
    base.upgrades.rod = clampInt(raw.upgrades.rod, 1, 5, 1);
    base.upgrades.line = clampInt(raw.upgrades.line, 1, 5, 1);
    base.upgrades.bait = clampInt(raw.upgrades.bait, 1, 5, 1);
  }

  // Owned & equipped rods/baits (v3)
  const ownedRods = new Set(['classic_bamboo']);
  if (Array.isArray(raw.ownedRods)) {
    for (const r of raw.ownedRods) {
      if (KNOWN_RODS.has(r)) ownedRods.add(r);
    }
  }
  base.ownedRods = [...ownedRods];
  base.equippedRod = KNOWN_RODS.has(raw.equippedRod) && ownedRods.has(raw.equippedRod) ? raw.equippedRod : 'classic_bamboo';

  const ownedBaits = new Set(['glow_herb_standard']);
  if (Array.isArray(raw.ownedBaits)) {
    for (const b of raw.ownedBaits) {
      if (KNOWN_BAITS.has(b)) ownedBaits.add(b);
    }
  }
  base.ownedBaits = [...ownedBaits];
  base.equippedBait = KNOWN_BAITS.has(raw.equippedBait) && ownedBaits.has(raw.equippedBait) ? raw.equippedBait : 'glow_herb_standard';

  // Cosmetic pier decor (v3)
  if (raw.decor && typeof raw.decor === 'object') {
    const ownedProps = new Set();
    if (Array.isArray(raw.decor.ownedProps)) {
      for (const p of raw.decor.ownedProps) {
        if (KNOWN_PROPS.has(p)) ownedProps.add(p);
      }
    }
    const activeProps = new Set();
    if (Array.isArray(raw.decor.activeProps)) {
      for (const p of raw.decor.activeProps) {
        if (ownedProps.has(p)) activeProps.add(p);
      }
    }
    const ownedStrings = new Set(['warm_amber']);
    if (Array.isArray(raw.decor.ownedStrings)) {
      for (const s of raw.decor.ownedStrings) {
        if (KNOWN_STRINGS.has(s)) ownedStrings.add(s);
      }
    }
    const ownedCats = new Set(['spot_default']);
    if (Array.isArray(raw.decor.ownedCats)) {
      for (const c of raw.decor.ownedCats) {
        if (KNOWN_CATS.has(c)) ownedCats.add(c);
      }
    }
    base.decor = {
      ownedProps: [...ownedProps],
      activeProps: [...activeProps],
      ownedStrings: [...ownedStrings],
      activeString: KNOWN_STRINGS.has(raw.decor.activeString) && ownedStrings.has(raw.decor.activeString)
        ? raw.decor.activeString
        : 'warm_amber',
      ownedCats: [...ownedCats],
      activeCat: KNOWN_CATS.has(raw.decor.activeCat) && ownedCats.has(raw.decor.activeCat)
        ? raw.decor.activeCat
        : 'spot_default',
    };
  }

  // Daily quests & Fish of the Day (v3)
  if (raw.daily && typeof raw.daily === 'object') {
    base.daily.lastDayKey = typeof raw.daily.lastDayKey === 'string' ? raw.daily.lastDayKey.slice(0, 16) : '';
    base.daily.highestDayTs = clampInt(raw.daily.highestDayTs, 0, nowMs + 86400000, nowMs);
    base.daily.challengeSeed =
      typeof raw.daily.challengeSeed === 'string'
        ? raw.daily.challengeSeed.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20)
        : '';
    base.daily.fotdSpeciesId = typeof raw.daily.fotdSpeciesId === 'string' ? raw.daily.fotdSpeciesId.slice(0, 64) : '';
    base.daily.fotdCaughtToday = Boolean(raw.daily.fotdCaughtToday);
    if (Array.isArray(raw.daily.quests)) {
      base.daily.quests = raw.daily.quests
        .filter((q) => q && typeof q === 'object' && typeof q.id === 'string' && typeof q.type === 'string')
        .slice(0, 5)
        .map((q) => ({
          id: q.id.slice(0, 48),
          type: q.type.slice(0, 32),
          target: clampInt(q.target, 1, 999, 1),
          progress: clampInt(q.progress, 0, 999, 0),
          rewardCoins: clampInt(q.rewardCoins, 0, 9999, 25),
          rewardOil: clampInt(q.rewardOil, 0, 99, 1),
          claimed: Boolean(q.claimed),
        }));
    }
    if (raw.daily.checkIn && typeof raw.daily.checkIn === 'object') {
      const ci = raw.daily.checkIn;
      base.daily.checkIn.lastCheckInDayKey =
        typeof ci.lastCheckInDayKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ci.lastCheckInDayKey)
          ? ci.lastCheckInDayKey
          : '';
      base.daily.checkIn.totalVisitDays = clampInt(ci.totalVisitDays, 0, 99999, 0);
      if (Array.isArray(ci.claimedMilestones)) {
        const valid = new Set([3, 7, 14, 30]);
        const seen = new Set();
        for (const m of ci.claimedMilestones) {
          const n = Number(m);
          if (valid.has(n)) seen.add(n);
        }
        base.daily.checkIn.claimedMilestones = [...seen].sort((a, b) => a - b);
      }
    }
  }

  // Badges (v3)
  if (raw.badges && typeof raw.badges === 'object' && raw.badges.unlocked && typeof raw.badges.unlocked === 'object') {
    const cleanUnlocked = {};
    for (const [k, ts] of Object.entries(raw.badges.unlocked)) {
      if (typeof k === 'string' && k.length <= 48) {
        cleanUnlocked[k] = clampInt(ts, 0, nowMs + 86400000, nowMs);
      }
    }
    base.badges.unlocked = cleanUnlocked;
  }

  // Festival preview (v3)
  if (raw.festival && typeof raw.festival === 'object') {
    base.festival.previewEnabled = Boolean(raw.festival.previewEnabled);
  }

  base.autoFishEnabled = Boolean(raw.autoFishEnabled);

  if (raw.collection && typeof raw.collection === 'object') {
    const cleanCollection = {};
    for (const [id, entry] of Object.entries(raw.collection)) {
      if (!entry || typeof entry !== 'object') continue;
      if (typeof id !== 'string' || id.length > 64) continue;
      cleanCollection[id] = {
        caughtCount: clampInt(entry.caughtCount, 0, 999999, 0),
        kept: Boolean(entry.kept),
        bestCm: Number.isFinite(Number(entry.bestCm)) ? Math.max(0, Math.round(Number(entry.bestCm) * 10) / 10) : 0,
        firstCaughtAt: clampInt(entry.firstCaughtAt, 0, nowMs + 86400000, nowMs),
      };
    }
    base.collection = cleanCollection;
  }

  if (Array.isArray(raw.lanternOrder)) {
    const seen = new Set();
    base.lanternOrder = raw.lanternOrder.filter((id) => {
      if (typeof id !== 'string' || seen.has(id)) return false;
      if (!base.collection[id] || !base.collection[id].kept) return false;
      seen.add(id);
      return true;
    });
  }
  for (const [id, entry] of Object.entries(base.collection)) {
    if (entry.kept && !base.lanternOrder.includes(id)) {
      base.lanternOrder.push(id);
    }
  }

  // Per-spot lantern order (v3), seamlessly migrated from v1 & v2
  const bySpot = {
    harbor_pier: [],
    misty_lotus_cove: [],
    rainy_night_harbor: [],
  };
  if (raw.lanternOrderBySpot && typeof raw.lanternOrderBySpot === 'object') {
    for (const spotId of KNOWN_SPOT_IDS) {
      const list = raw.lanternOrderBySpot[spotId];
      if (!Array.isArray(list)) continue;
      const seen = new Set();
      for (const id of list) {
        if (typeof id !== 'string' || seen.has(id)) continue;
        if (!base.collection[id] || !base.collection[id].kept) continue;
        if (inferSpotForSpecies(id) !== spotId) continue;
        seen.add(id);
        bySpot[spotId].push(id);
      }
    }
  }
  for (const id of base.lanternOrder) {
    const targetSpot = inferSpotForSpecies(id);
    if (bySpot[targetSpot] && !bySpot[targetSpot].includes(id)) {
      bySpot[targetSpot].push(id);
    }
  }
  base.lanternOrderBySpot = bySpot;

  // Unlocked & active spots (v3, backward-compatible with v1 & v2)
  const unlocked = new Set([DEFAULT_SPOT_ID]);
  if (Array.isArray(raw.unlockedSpots)) {
    for (const s of raw.unlockedSpots) {
      if (KNOWN_SPOT_IDS.includes(s)) unlocked.add(s);
    }
  }
  if (bySpot.misty_lotus_cove.length > 0 || bySpot.harbor_pier.length >= 8 || base.upgrades.bait >= 3) {
    unlocked.add('misty_lotus_cove');
  }
  if (
    bySpot.rainy_night_harbor.length > 0 ||
    bySpot.misty_lotus_cove.length >= 8 ||
    base.lanternOrder.length >= 16 ||
    base.upgrades.bait >= 4
  ) {
    unlocked.add('rainy_night_harbor');
  }
  base.unlockedSpots = KNOWN_SPOT_IDS.filter((s) => unlocked.has(s));

  if (typeof raw.activeSpotId === 'string' && unlocked.has(raw.activeSpotId)) {
    base.activeSpotId = raw.activeSpotId;
  } else {
    base.activeSpotId = DEFAULT_SPOT_ID;
  }

  if (raw.stats && typeof raw.stats === 'object') {
    base.stats.totalCasts = clampInt(raw.stats.totalCasts, 0, 999999999, 0);
    base.stats.sweetCasts = clampInt(raw.stats.sweetCasts, 0, 999999999, 0);
    base.stats.totalCaught = clampInt(raw.stats.totalCaught, 0, 999999999, 0);
    base.stats.totalSold = clampInt(raw.stats.totalSold, 0, 999999999, 0);
    base.stats.totalCoinsEarned = clampInt(raw.stats.totalCoinsEarned, 0, 999999999, 0);
    base.stats.offlineSessions = clampInt(raw.stats.offlineSessions, 0, 999999999, 0);
    base.stats.offlineFishCaught = clampInt(raw.stats.offlineFishCaught, 0, 999999999, 0);
    base.stats.questsCompleted = clampInt(raw.stats.questsCompleted, 0, 999999999, 0);
    base.stats.fotdCatches = clampInt(raw.stats.fotdCatches, 0, 999999999, 0);
    base.stats.rainCatches = clampInt(raw.stats.rainCatches, 0, 999999999, 0);
    base.stats.mistCatches = clampInt(raw.stats.mistCatches, 0, 999999999, 0);
    base.stats.lureCatches = clampInt(raw.stats.lureCatches, 0, 999999999, 0);
    base.stats.focusSessionsCompleted = clampInt(raw.stats.focusSessionsCompleted, 0, 999999999, 0);
    base.stats.festivalCatches = clampInt(raw.stats.festivalCatches, 0, 999999999, 0);
    base.stats.totalPlaySec = clampInt(raw.stats.totalPlaySec, 0, 999999999, 0);
    if (Array.isArray(raw.stats.playDays)) {
      const dayRx = /^\d{4}-\d{2}-\d{2}$/;
      const days = new Set();
      for (const d of raw.stats.playDays) {
        if (typeof d === 'string' && dayRx.test(d)) days.add(d);
      }
      base.stats.playDays = [...days].sort().slice(-365);
    }
  }

  // Ensure cumulative visit days never drops below unique recorded play days on migration
  if (base.daily.checkIn.totalVisitDays < base.stats.playDays.length) {
    base.daily.checkIn.totalVisitDays = base.stats.playDays.length;
  }

  if (raw.settings && typeof raw.settings === 'object') {
    base.settings.lang = raw.settings.lang === 'vi' ? 'vi' : 'en';
    base.settings.soundAmbience = raw.settings.soundAmbience !== false;
    base.settings.soundMusic = raw.settings.soundMusic !== false;
    base.settings.soundSfx = raw.settings.soundSfx !== false;
    base.settings.reduceEffects = Boolean(raw.settings.reduceEffects);
    base.settings.keepScreenAwake = raw.settings.keepScreenAwake !== false;
    base.settings.showAmbientVillagers = raw.settings.showAmbientVillagers !== false;
    base.settings.allowAnonymousDay2Counter = raw.settings.allowAnonymousDay2Counter !== false;
  }

  return base;
}

export class LocalStorageAdapter {
  constructor(storageKey = SAVE_STORAGE_KEY) {
    this.storageKey = storageKey;
    this.memoryFallback = null;
  }

  _getStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  load(nowMs = Date.now()) {
    const store = this._getStorage();
    try {
      const rawText = store ? store.getItem(this.storageKey) : this.memoryFallback;
      if (!rawText) return null;
      const parsed = JSON.parse(rawText);
      return sanitizeSave(parsed, nowMs);
    } catch {
      return null;
    }
  }

  save(state) {
    const serialized = JSON.stringify(state);
    this.memoryFallback = serialized;
    const store = this._getStorage();
    if (store) {
      try {
        store.setItem(this.storageKey, serialized);
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }

  clear() {
    this.memoryFallback = null;
    const store = this._getStorage();
    if (store) {
      try {
        store.removeItem(this.storageKey);
      } catch {
        // ignore
      }
    }
  }

  exportCode(state) {
    const payload = JSON.stringify(state);
    const sig = simpleChecksum(payload);
    const envelope = JSON.stringify({ v: SAVE_SCHEMA_VERSION, c: sig, d: payload });
    return `LP1:${utf8ToBase64(envelope)}`;
  }

  importCode(code, nowMs = Date.now()) {
    if (typeof code !== 'string') {
      return { ok: false, error: 'EMPTY' };
    }
    const trimmed = code.trim();
    if (!trimmed) {
      return { ok: false, error: 'EMPTY' };
    }
    try {
      const stripped =
        trimmed.startsWith('LP1:') || trimmed.startsWith('LP2:') || trimmed.startsWith('LP3:')
          ? trimmed.slice(4)
          : trimmed;
      const rawB64 = stripped.replace(/\s+/g, '');
      const decoded = base64ToUtf8(rawB64);
      const envelope = JSON.parse(decoded);
      if (envelope && typeof envelope === 'object' && typeof envelope.d === 'string' && typeof envelope.c === 'string') {
        const expected = simpleChecksum(envelope.d);
        if (expected !== envelope.c) {
          return { ok: false, error: 'CHECKSUM_MISMATCH' };
        }
        const parsed = JSON.parse(envelope.d);
        return { ok: true, state: sanitizeSave(parsed, nowMs) };
      }
      if (envelope && typeof envelope === 'object' && 'coins' in envelope) {
        return { ok: true, state: sanitizeSave(envelope, nowMs) };
      }
      return { ok: false, error: 'INVALID_FORMAT' };
    } catch {
      return { ok: false, error: 'DECODE_ERROR' };
    }
  }
}
