/**
 * AnonymousRetentionAdapter.js — V3 Anonymous Day-2 Return Counter (Client-First).
 *
 * Privacy Commitment (Approved by Anh Duy 07:32 03/12/2026):
 *   - ZERO personal data (no name, email, IP storage, cookies, or device fingerprint).
 *   - ZERO user ID / UUID / session ID / persistent identifier transmitted.
 *   - Local browser stores ONLY firstVisitDay ("YYYY-MM-DD") + 2 boolean flags (d0Recorded, d2ReturnRecorded).
 *   - Exact payload when endpointUrl is configured:
 *       Day 0:        { schema: "lp_anon_v3_1", event: "cohort_day0", cohortDay: "YYYY-MM-DD", appVersion }
 *       Day-2 Return: { schema: "lp_anon_v3_1", event: "return_day2", cohortDay: "YYYY-MM-DD", returnDay: "YYYY-MM-DD", appVersion }
 *   - When endpointUrl is empty (default until a $0 collector endpoint is deployed):
 *     makes ZERO network requests and keeps a local-only transparent preview of the exact payload.
 *   - Player can opt out anytime in Settings.
 */

import { getLocalDayKey } from '../core/DailySystem.js';

export const ANON_RETENTION_STORAGE_KEY = 'lantern-pier-anon-v3-cohort';
export const ANON_RETENTION_SCHEMA = 'lp_anon_v3_1';

const DAY_KEY_RX = /^\d{4}-\d{2}-\d{2}$/;

export function diffCalendarDays(dayA, dayB) {
  if (!DAY_KEY_RX.test(String(dayA || '')) || !DAY_KEY_RX.test(String(dayB || ''))) {
    return null;
  }
  const [y1, m1, d1] = dayA.split('-').map(Number);
  const [y2, m2, d2] = dayB.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function isValidPayloadAnonymous(payload) {
  if (!payload || typeof payload !== 'object') return false;
  const allowedKeys = new Set(['schema', 'event', 'cohortDay', 'returnDay', 'appVersion']);
  for (const k of Object.keys(payload)) {
    if (!allowedKeys.has(k)) return false;
  }
  if (payload.schema !== ANON_RETENTION_SCHEMA) return false;
  if (payload.event !== 'cohort_day0' && payload.event !== 'return_day2') return false;
  if (!DAY_KEY_RX.test(String(payload.cohortDay || ''))) return false;
  if (payload.event === 'return_day2' && !DAY_KEY_RX.test(String(payload.returnDay || ''))) return false;
  return true;
}

export class AnonymousRetentionAdapter {
  constructor({
    storageKey = ANON_RETENTION_STORAGE_KEY,
    endpointUrl = '',
    appVersion = '0.3.1-dev',
    storageImpl = null,
    fetchImpl = null,
  } = {}) {
    this.storageKey = storageKey;
    this.endpointUrl = typeof endpointUrl === 'string' ? endpointUrl.trim() : '';
    this.appVersion = String(appVersion || '0.3.1-dev');
    this.storageImpl = storageImpl;
    this.fetchImpl = fetchImpl;
    this._memory = null;
    this._lastStatus = {
      mode: this.endpointUrl ? 'endpoint_configured' : 'client_only_no_endpoint',
      enabled: true,
      lastEvent: null,
      lastPayload: null,
      networkSent: false,
    };
  }

  _getStore() {
    if (this.storageImpl) return this.storageImpl;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  loadCohort() {
    const store = this._getStore();
    try {
      const raw = store ? store.getItem(this.storageKey) : this._memory;
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !DAY_KEY_RX.test(String(parsed.firstVisitDay || ''))) {
        return null;
      }
      return {
        firstVisitDay: parsed.firstVisitDay,
        d0Recorded: Boolean(parsed.d0Recorded),
        d2ReturnRecorded: Boolean(parsed.d2ReturnRecorded),
        lastPayload: parsed.lastPayload && isValidPayloadAnonymous(parsed.lastPayload) ? parsed.lastPayload : null,
      };
    } catch {
      return null;
    }
  }

  saveCohort(record) {
    const serialized = JSON.stringify(record);
    this._memory = serialized;
    const store = this._getStore();
    if (store) {
      try {
        store.setItem(this.storageKey, serialized);
      } catch {
        // ignore quota errors
      }
    }
  }

  clearLocalCohort() {
    this._memory = null;
    const store = this._getStore();
    if (store) {
      try {
        store.removeItem(this.storageKey);
      } catch {
        // ignore
      }
    }
    this._lastStatus = {
      ...this._lastStatus,
      lastEvent: 'cleared',
      lastPayload: null,
      networkSent: false,
    };
  }

  getDiagnostics() {
    const cohort = this.loadCohort();
    return {
      ...this._lastStatus,
      endpointConfigured: Boolean(this.endpointUrl),
      cohort,
    };
  }

  /**
   * Evaluates Day-0 or Day-2 return purely from local calendar date difference.
   * Never sends any network request if disabled or if endpointUrl is not configured.
   */
  async evaluateAndReport({ enabled = true, nowMs = Date.now() } = {}) {
    if (!enabled) {
      this._lastStatus = {
        mode: this.endpointUrl ? 'endpoint_configured' : 'client_only_no_endpoint',
        enabled: false,
        lastEvent: 'opted_out',
        lastPayload: null,
        networkSent: false,
      };
      return { ok: true, action: 'opted_out', payload: null, networkSent: false };
    }

    const todayKey = getLocalDayKey(nowMs);
    let cohort = this.loadCohort();
    if (!cohort) {
      cohort = {
        firstVisitDay: todayKey,
        d0Recorded: false,
        d2ReturnRecorded: false,
        lastPayload: null,
      };
    }

    const deltaDays = diffCalendarDays(cohort.firstVisitDay, todayKey);
    let payload = null;
    let action = 'noop';

    if (deltaDays === 0 && !cohort.d0Recorded) {
      payload = {
        schema: ANON_RETENTION_SCHEMA,
        event: 'cohort_day0',
        cohortDay: cohort.firstVisitDay,
        appVersion: this.appVersion,
      };
      cohort.d0Recorded = true;
      action = 'cohort_day0';
    } else if (deltaDays === 1 && !cohort.d2ReturnRecorded) {
      payload = {
        schema: ANON_RETENTION_SCHEMA,
        event: 'return_day2',
        cohortDay: cohort.firstVisitDay,
        returnDay: todayKey,
        appVersion: this.appVersion,
      };
      cohort.d2ReturnRecorded = true;
      action = 'return_day2';
    } else {
      action = deltaDays === null || deltaDays < 0 ? 'clock_skipped' : 'already_recorded_or_past_window';
    }

    let networkSent = false;
    if (payload) {
      if (!isValidPayloadAnonymous(payload)) {
        return { ok: false, action: 'invalid_payload_blocked', payload: null, networkSent: false };
      }
      cohort.lastPayload = payload;
      this.saveCohort(cohort);

      if (this.endpointUrl && /^https:\/\//i.test(this.endpointUrl)) {
        const fetcher = this.fetchImpl || (typeof fetch === 'function' ? fetch : null);
        if (fetcher) {
          try {
            const resp = await fetcher(this.endpointUrl, {
              method: 'POST',
              mode: 'cors',
              credentials: 'omit',
              keepalive: true,
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(payload),
            });
            networkSent = Boolean(resp && resp.ok);
          } catch {
            networkSent = false;
          }
        }
      }
    } else {
      this.saveCohort(cohort);
    }

    this._lastStatus = {
      mode: this.endpointUrl ? 'endpoint_configured' : 'client_only_no_endpoint',
      enabled: true,
      lastEvent: action,
      lastPayload: cohort.lastPayload,
      networkSent,
    };

    return { ok: true, action, payload, networkSent, cohort };
  }
}
