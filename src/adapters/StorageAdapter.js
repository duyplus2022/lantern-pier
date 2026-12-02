/**
 * StorageAdapter — Abstraction layer for save persistence.
 * Web v0.1 uses localStorage + Base64 portable save codes.
 * Designed for drop-in Capacitor Preferences / SQLite replacement later.
 */

export const SAVE_STORAGE_KEY = 'lantern-pier-save-v1';
export const SAVE_SCHEMA_VERSION = 1;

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
    upgrades: {
      rod: 1,
      line: 1,
      bait: 1,
    },
    autoFishEnabled: false,
    collection: {},
    lanternOrder: [],
    stats: {
      totalCasts: 0,
      sweetCasts: 0,
      totalCaught: 0,
      totalSold: 0,
      totalCoinsEarned: 0,
      offlineSessions: 0,
      offlineFishCaught: 0,
    },
    settings: {
      lang: 'en',
      soundAmbience: true,
      soundMusic: true,
      soundSfx: true,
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

  if (raw.upgrades && typeof raw.upgrades === 'object') {
    base.upgrades.rod = clampInt(raw.upgrades.rod, 1, 5, 1);
    base.upgrades.line = clampInt(raw.upgrades.line, 1, 5, 1);
    base.upgrades.bait = clampInt(raw.upgrades.bait, 1, 5, 1);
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
  // Ensure any kept species not in lanternOrder is appended cleanly
  for (const [id, entry] of Object.entries(base.collection)) {
    if (entry.kept && !base.lanternOrder.includes(id)) {
      base.lanternOrder.push(id);
    }
  }

  if (raw.stats && typeof raw.stats === 'object') {
    base.stats.totalCasts = clampInt(raw.stats.totalCasts, 0, 999999999, 0);
    base.stats.sweetCasts = clampInt(raw.stats.sweetCasts, 0, 999999999, 0);
    base.stats.totalCaught = clampInt(raw.stats.totalCaught, 0, 999999999, 0);
    base.stats.totalSold = clampInt(raw.stats.totalSold, 0, 999999999, 0);
    base.stats.totalCoinsEarned = clampInt(raw.stats.totalCoinsEarned, 0, 999999999, 0);
    base.stats.offlineSessions = clampInt(raw.stats.offlineSessions, 0, 999999999, 0);
    base.stats.offlineFishCaught = clampInt(raw.stats.offlineFishCaught, 0, 999999999, 0);
  }

  if (raw.settings && typeof raw.settings === 'object') {
    base.settings.lang = raw.settings.lang === 'vi' ? 'vi' : 'en';
    base.settings.soundAmbience = raw.settings.soundAmbience !== false;
    base.settings.soundMusic = raw.settings.soundMusic !== false;
    base.settings.soundSfx = raw.settings.soundSfx !== false;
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
      const rawB64 = (trimmed.startsWith('LP1:') ? trimmed.slice(4) : trimmed).replace(/\s+/g, '');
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
      // Fallback: raw JSON encoded directly in Base64
      if (envelope && typeof envelope === 'object' && 'coins' in envelope) {
        return { ok: true, state: sanitizeSave(envelope, nowMs) };
      }
      return { ok: false, error: 'INVALID_FORMAT' };
    } catch {
      return { ok: false, error: 'DECODE_ERROR' };
    }
  }
}
