/**
 * WakeLockAdapter — Screen Wake Lock API wrapper for mobile cozy sessions (v0.3-dev).
 * Keeps phone screens awake during active fishing / Auto-Fish / Focus Timer when enabled,
 * cleanly releases on background/pagehide, and re-acquires when returning to foreground.
 * Gracefully no-ops on unsupported browsers without errors.
 */

export class WakeLockAdapter {
  constructor({ enabled = true, onStatusChange = null } = {}) {
    this.enabled = Boolean(enabled);
    this.onStatusChange = typeof onStatusChange === 'function' ? onStatusChange : null;
    this._sentinel = null;
    this._acquiring = false;
    this._lifecycleBound = false;
    this._boundVis = null;
    this._boundHide = null;
    this._boundShow = null;
    this._boundGesture = null;
  }

  isSupported() {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.wakeLock) &&
      typeof navigator.wakeLock.request === 'function'
    );
  }

  isActive() {
    return Boolean(this._sentinel && !this._sentinel.released);
  }

  getState() {
    return {
      supported: this.isSupported(),
      enabled: this.enabled,
      active: this.isActive(),
    };
  }

  _notify() {
    if (this.onStatusChange) {
      try {
        this.onStatusChange(this.getState());
      } catch {
        // ignore callback errors
      }
    }
  }

  async acquire() {
    if (!this.enabled || !this.isSupported()) return false;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
    if (this.isActive() || this._acquiring) return this.isActive();

    this._acquiring = true;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (!this.enabled || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) {
        try {
          await sentinel.release();
        } catch {
          // ignore
        }
        return false;
      }
      this._sentinel = sentinel;
      if (typeof sentinel.addEventListener === 'function') {
        sentinel.addEventListener('release', () => {
          if (this._sentinel === sentinel) {
            this._sentinel = null;
          }
          this._notify();
        });
      }
      this._notify();
      return true;
    } catch {
      // Browser may reject if battery saver active or lacking user gesture; safe no-op
      this._sentinel = null;
      this._notify();
      return false;
    } finally {
      this._acquiring = false;
    }
  }

  async release() {
    const sentinel = this._sentinel;
    this._sentinel = null;
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // ignore
      }
    }
    this._notify();
  }

  async setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) {
      await this.acquire();
    } else {
      await this.release();
    }
    return this.getState();
  }

  bindLifecycle() {
    if (this._lifecycleBound || typeof document === 'undefined' || typeof window === 'undefined') return;
    this._lifecycleBound = true;

    this._boundVis = () => {
      if (document.visibilityState === 'hidden') {
        this.release();
      } else if (this.enabled) {
        this.acquire();
      }
    };
    this._boundHide = () => {
      this.release();
    };
    this._boundShow = () => {
      if (this.enabled && document.visibilityState === 'visible') {
        this.acquire();
      }
    };
    this._boundGesture = () => {
      if (this.enabled && !this.isActive() && document.visibilityState === 'visible') {
        this.acquire();
      }
    };

    document.addEventListener('visibilitychange', this._boundVis);
    window.addEventListener('pagehide', this._boundHide);
    window.addEventListener('pageshow', this._boundShow);
    window.addEventListener('pointerdown', this._boundGesture, { passive: true });
    window.addEventListener('touchstart', this._boundGesture, { passive: true });
  }
}
