/**
 * FocusTimer.js — Cozy 25/50 min Focus Timer (Variant C).
 * Quietly fishes into a Focus Basket while you study or work.
 * Opens a cozy summary basket when complete — stopping early has ZERO penalty.
 */

export class FocusTimer {
  constructor({ balance, onTick = () => {}, onCatch = () => {}, onComplete = () => {} } = {}) {
    this.balance = balance;
    this.onTick = onTick;
    this.onCatch = onCatch;
    this.onComplete = onComplete;

    this.active = false;
    this.paused = false;
    this.durationSec = 0;
    this.remainingSec = 0;
    this.elapsedSec = 0;
    this.catchAccumSec = 0;
    this.basket = this._emptyBasket();
  }

  _emptyBasket() {
    return {
      minutesPlanned: 0,
      elapsedSec: 0,
      completedFull: false,
      catches: [],
      totalCoins: 0,
      bonusCoins: 0,
      bonusOil: 0,
      newLanternSpecies: [],
      byRarity: { common: 0, uncommon: 0, rare: 0, legendary: 0 },
    };
  }

  start(minutes = 25) {
    const mins = Math.max(1, Math.min(120, Math.round(Number(minutes) || 25)));
    this.active = true;
    this.paused = false;
    this.durationSec = mins * 60;
    this.remainingSec = this.durationSec;
    this.elapsedSec = 0;
    this.catchAccumSec = 0;
    this.basket = this._emptyBasket();
    this.basket.minutesPlanned = mins;
    this.onTick(this.getStatus());
  }

  togglePause() {
    if (!this.active) return false;
    this.paused = !this.paused;
    this.onTick(this.getStatus());
    return this.paused;
  }

  stopEarly() {
    if (!this.active) return null;
    const summary = {
      ...this.basket,
      elapsedSec: Math.floor(this.elapsedSec),
      completedFull: false,
    };
    this.active = false;
    this.paused = false;
    this.remainingSec = 0;
    this.onTick(this.getStatus());
    return summary;
  }

  getStatus() {
    return {
      active: this.active,
      paused: this.paused,
      remainingSec: Math.max(0, Math.ceil(this.remainingSec)),
      durationSec: this.durationSec,
      catchCount: this.basket.catches.length,
      totalCoins: this.basket.totalCoins,
    };
  }

  formatRemaining() {
    const sec = Math.max(0, Math.ceil(this.remainingSec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  update(dt, rollCatchFn) {
    if (!this.active || this.paused) return;
    const clampedDt = Math.min(0.25, Math.max(0, dt));
    this.elapsedSec += clampedDt;
    this.remainingSec = Math.max(0, this.remainingSec - clampedDt);
    this.catchAccumSec += clampedDt;

    const interval = this.balance?.focusTimer?.catchIntervalSec || 24;
    if (this.catchAccumSec >= interval && typeof rollCatchFn === 'function') {
      this.catchAccumSec -= interval;
      const caught = rollCatchFn();
      if (caught) {
        this.basket.catches.push(caught);
        this.basket.totalCoins += caught.coinsGained;
        this.basket.byRarity[caught.species.rarity] =
          (this.basket.byRarity[caught.species.rarity] || 0) + 1;
        if (caught.hungLantern && !this.basket.newLanternSpecies.includes(caught.species.id)) {
          this.basket.newLanternSpecies.push(caught.species.id);
        }
        this.onCatch(caught);
      }
    }

    if (this.remainingSec <= 0) {
      const cfg = this.balance?.focusTimer || {};
      const bonusOil = cfg.completionBonusOil || 3;
      const bonusCoins = Math.round(this.basket.minutesPlanned * (cfg.completionBonusCoinsPerMin || 3));
      const summary = {
        ...this.basket,
        elapsedSec: Math.round(this.elapsedSec),
        completedFull: true,
        bonusOil,
        bonusCoins,
      };
      this.active = false;
      this.paused = false;
      this.onComplete(summary);
    }
  }
}
