/**
 * FishingEngine.js — Variant A (Ultra-Chill Cozy) 5-step fishing state machine
 * + active Auto-Fish controller + Dusk/Night cycle timer.
 *
 * States:
 *   IDLE -> CHARGING -> CAST_FLIGHT -> WAITING -> NIBBLE -> BITE -> REELING -> CATCH_CARD
 */

import { getUpgradeTier, rollFishCatch } from './Economy.js';

export const PHASE = {
  IDLE: 'IDLE',
  CHARGING: 'CHARGING',
  CAST_FLIGHT: 'CAST_FLIGHT',
  WAITING: 'WAITING',
  NIBBLE: 'NIBBLE',
  BITE: 'BITE',
  REELING: 'REELING',
  CATCH_CARD: 'CATCH_CARD',
};

export class FishingEngine {
  constructor({ fishList, balance, state, onEvent = () => {}, rng = Math.random }) {
    this.fishList = fishList;
    this.balance = balance;
    this.state = state;
    this.onEvent = onEvent;
    this.rng = rng;

    this.phase = PHASE.IDLE;
    this.phaseTime = 0;

    // Casting power oscillation (0..1)
    this.castPower = 0;
    this.castDirection = 1;
    this.castTargetRatio = 0.55;
    this.lastSweetCast = false;

    // Bobber & wait tracking
    this.waitDuration = 0;
    this.nibblesRemaining = 0;
    this.nibbleTimer = 0;
    this.biteWindowDuration = 1.2;

    // Current hooked catch
    this.activeCatch = null;
    this.reelProgress = 0;
    this.reelTarget = 100;
    this.reelTension = 0;
    this.isHoldingInput = false;
    this.reelTickAccum = 0;
    this.isAutoCastRun = false;

    // Auto-fish cooldown timer in IDLE
    this.autoIdleDelay = 1.6;

    // Dusk -> Twilight -> Night smooth cycle (0..1)
    this.cyclePhase = balance.atmosphere.initialCyclePhase ?? 0.12;
  }

  setStateReference(newState) {
    this.state = newState;
    this.resetToIdle();
  }

  resetToIdle() {
    this.phase = PHASE.IDLE;
    this.phaseTime = 0;
    this.castPower = 0;
    this.activeCatch = null;
    this.reelProgress = 0;
    this.reelTension = 0;
    this.isHoldingInput = false;
    this.isAutoCastRun = false;
    this.autoIdleDelay = 1.8;
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  isAutoUnlocked() {
    return (this.state.stats.totalCaught || 0) >= this.balance.autoFish.unlockCatchesRequired;
  }

  toggleAutoFish() {
    if (!this.isAutoUnlocked()) return false;
    this.state.autoFishEnabled = !this.state.autoFishEnabled;
    if (this.state.autoFishEnabled && this.phase === PHASE.IDLE) {
      this.autoIdleDelay = 0.9;
    }
    this.onEvent('autoToggled', { enabled: this.state.autoFishEnabled });
    this.onEvent('saveNeeded');
    return this.state.autoFishEnabled;
  }

  // Player presses down on Cast/Water/Action button
  pointerDown() {
    this.isHoldingInput = true;

    if (this.phase === PHASE.IDLE) {
      this.isAutoCastRun = false;
      this.phase = PHASE.CHARGING;
      this.phaseTime = 0;
      this.castPower = 0.08;
      this.castDirection = 1;
      this.onEvent('phaseChanged', { phase: this.phase });
      return;
    }

    if (this.phase === PHASE.BITE) {
      this.isAutoCastRun = false;
      this._hookFish(false);
      return;
    }

    if (this.phase === PHASE.WAITING || this.phase === PHASE.NIBBLE) {
      // Gentle UX: tapping early during wait does not punish; if it was an auto-cast, just ignore
      return;
    }
  }

  // Player releases Cast/Action button
  pointerUp() {
    this.isHoldingInput = false;

    if (this.phase === PHASE.CHARGING) {
      this._releaseCast(false);
    }
  }

  _releaseCast(isAuto = false) {
    const cfg = this.balance.casting;
    const power = isAuto ? 0.55 + this.rng() * 0.2 : this.castPower;
    const isSweet = !isAuto && power >= cfg.sweetZoneMin && power <= cfg.sweetZoneMax;

    this.lastSweetCast = isSweet;
    this.isAutoCastRun = isAuto;
    this.castTargetRatio = 0.34 + power * 0.52;
    this.state.stats.totalCasts += 1;
    if (isSweet) {
      this.state.stats.sweetCasts += 1;
    }

    this.phase = PHASE.CAST_FLIGHT;
    this.phaseTime = 0;
    this.onEvent('cast', { power, isSweet, isAuto });
    this.onEvent('phaseChanged', { phase: this.phase });
    this.onEvent('saveNeeded');
  }

  _enterWaiting() {
    const w = this.balance.waiting;
    const rodTier = getUpgradeTier(this.balance, 'rod', this.state.upgrades.rod);

    let waitMs = w.baseWaitMinMs + this.rng() * (w.baseWaitMaxMs - w.baseWaitMinMs);
    waitMs *= rodTier.waitMultiplier;
    if (this.lastSweetCast) {
      waitMs *= this.balance.casting.sweetZoneWaitMultiplier;
    }
    if (this.isAutoCastRun) {
      // Active auto-fish intentionally runs ~45% slower than manual play
      waitMs *= 1.85 / rodTier.autoMultiplier;
    }

    this.waitDuration = Math.max(1.2, waitMs / 1000);
    this.nibblesRemaining =
      w.nibbleCountMin + Math.floor(this.rng() * (w.nibbleCountMax - w.nibbleCountMin + 1));

    // Pre-roll the fish so the pier companion cat can react excitedly when Rare/Legendary bites!
    this.activeCatch = rollFishCatch(this.fishList, this.balance, this.state, {
      sweetCast: this.lastSweetCast,
      rng: this.rng,
    });

    this.phase = PHASE.WAITING;
    this.phaseTime = 0;
    this.onEvent('bobberLanded', { targetRatio: this.castTargetRatio });
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  _triggerNibble() {
    const w = this.balance.waiting;
    this.phase = PHASE.NIBBLE;
    this.phaseTime = 0;
    this.nibbleTimer =
      (w.nibbleIntervalMinMs + this.rng() * (w.nibbleIntervalMaxMs - w.nibbleIntervalMinMs)) / 1000;
    this.nibblesRemaining -= 1;
    this.onEvent('nibble', { targetRatio: this.castTargetRatio });
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  _triggerBite() {
    const w = this.balance.waiting;
    const rodTier = getUpgradeTier(this.balance, 'rod', this.state.upgrades.rod);
    this.biteWindowDuration = (w.biteWindowBaseMs + rodTier.biteBonusMs) / 1000;
    this.phase = PHASE.BITE;
    this.phaseTime = 0;
    const rarity = this.activeCatch?.species?.rarity || 'common';
    const isRare = rarity === 'rare' || rarity === 'legendary';
    this.onEvent('bite', { rarity, isRare, targetRatio: this.castTargetRatio });
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  _hookFish(isAuto = false) {
    const r = this.balance.reeling;
    const rarity = this.activeCatch?.species?.rarity || 'common';
    this.phase = PHASE.REELING;
    this.phaseTime = 0;
    this.reelProgress = 0;
    this.reelTension = 12;
    this.reelTickAccum = 0;

    if (this.isAutoCastRun) {
      // Auto-Fish always uses smooth time-based reeling (seconds), even for Rare/Legendary
      if (rarity === 'common') {
        this.reelTarget = r.commonDurationMs / 1000;
      } else if (rarity === 'uncommon') {
        this.reelTarget = r.uncommonDurationMs / 1000;
      } else if (rarity === 'rare') {
        this.reelTarget = (r.uncommonDurationMs + 500) / 1000;
      } else {
        this.reelTarget = (r.uncommonDurationMs + 1100) / 1000;
      }
    } else if (rarity === 'common') {
      this.reelTarget = r.commonDurationMs / 1000;
    } else if (rarity === 'uncommon') {
      this.reelTarget = r.uncommonDurationMs / 1000;
    } else if (rarity === 'rare') {
      this.reelTarget = r.rareTargetProgress;
    } else {
      this.reelTarget = r.legendaryTargetProgress;
    }

    this.onEvent('hooked', { rarity, isAuto });
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  _completeCatch() {
    const caught = this.activeCatch;
    if (!caught) {
      this.resetToIdle();
      return;
    }

    const prevCaught = this.state.stats.totalCaught;
    this.state.stats.totalCaught += 1;

    const existing = this.state.collection[caught.species.id];
    if (!existing) {
      this.state.collection[caught.species.id] = {
        caughtCount: 1,
        kept: false,
        bestCm: caught.cm,
        firstCaughtAt: Date.now(),
      };
    } else {
      existing.caughtCount += 1;
      if (caught.cm > existing.bestCm) {
        existing.bestCm = caught.cm;
      }
    }

    // Check Auto-Fish unlock milestone
    const unlockReq = this.balance.autoFish.unlockCatchesRequired;
    if (prevCaught < unlockReq && this.state.stats.totalCaught >= unlockReq) {
      this.onEvent('autoUnlocked');
    }

    if (this.isAutoCastRun) {
      // Auto-Fish: automatically hang lantern for brand-new species, sell duplicates
      if (caught.isFirstEver) {
        this.resolveCatch('keep', true);
      } else {
        this.resolveCatch('sell', true);
      }
      return;
    }

    this.phase = PHASE.CATCH_CARD;
    this.phaseTime = 0;
    this.onEvent('caught', caught);
    this.onEvent('phaseChanged', { phase: this.phase });
    this.onEvent('saveNeeded');
  }

  resolveCatch(action, silentAuto = false) {
    const caught = this.activeCatch;
    if (!caught) {
      this.resetToIdle();
      return;
    }

    const entry = this.state.collection[caught.species.id];
    let hungNewLantern = false;
    let coinsDelta = 0;

    if (action === 'keep') {
      if (entry && !entry.kept) {
        entry.kept = true;
        if (!this.state.lanternOrder.includes(caught.species.id)) {
          this.state.lanternOrder.push(caught.species.id);
        }
        hungNewLantern = true;
        coinsDelta = caught.discoveryBonus;
      }
    } else {
      // sell
      this.state.stats.totalSold += 1;
      coinsDelta = caught.sellCoins;
    }

    if (coinsDelta > 0) {
      this.state.coins += coinsDelta;
      this.state.stats.totalCoinsEarned += coinsDelta;
    }

    this.onEvent('catchResolved', {
      action,
      caught,
      hungNewLantern,
      coinsDelta,
      silentAuto,
    });
    this.onEvent('saveNeeded');

    this.activeCatch = null;
    this.phase = PHASE.IDLE;
    this.phaseTime = 0;
    this.autoIdleDelay = this.state.autoFishEnabled ? 2.1 : 1.5;
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  needsTensionMinigame() {
    const rarity = this.activeCatch?.species?.rarity;
    return !this.isAutoCastRun && (rarity === 'rare' || rarity === 'legendary');
  }

  update(dt) {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.phaseTime += clampedDt;

    // Advance dusk -> twilight -> night atmosphere loop
    const cycleSec = this.balance.atmosphere.dayCycleDurationSec || 420;
    this.cyclePhase = (this.cyclePhase + clampedDt / cycleSec) % 1;

    switch (this.phase) {
      case PHASE.IDLE: {
        if (this.state.autoFishEnabled && this.isAutoUnlocked()) {
          this.autoIdleDelay -= clampedDt;
          if (this.autoIdleDelay <= 0) {
            this._releaseCast(true);
          }
        }
        break;
      }

      case PHASE.CHARGING: {
        const speed = 2 / (this.balance.casting.chargeCycleMs / 1000);
        this.castPower += this.castDirection * speed * clampedDt;
        if (this.castPower >= 1) {
          this.castPower = 1;
          this.castDirection = -1;
        } else if (this.castPower <= 0.05) {
          this.castPower = 0.05;
          this.castDirection = 1;
        }
        break;
      }

      case PHASE.CAST_FLIGHT: {
        const flightSec = this.balance.casting.flightDurationMs / 1000;
        if (this.phaseTime >= flightSec) {
          this._enterWaiting();
        }
        break;
      }

      case PHASE.WAITING: {
        if (this.phaseTime >= this.waitDuration) {
          if (this.nibblesRemaining > 0) {
            this._triggerNibble();
          } else {
            this._triggerBite();
          }
        }
        break;
      }

      case PHASE.NIBBLE: {
        if (this.phaseTime >= this.nibbleTimer) {
          if (this.nibblesRemaining > 0) {
            this._triggerNibble();
          } else {
            this._triggerBite();
          }
        }
        break;
      }

      case PHASE.BITE: {
        if (this.isAutoCastRun) {
          if (this.phaseTime >= 0.65) {
            this._hookFish(true);
          }
        } else if (this.phaseTime >= this.biteWindowDuration) {
          this.activeCatch = null;
          this.phase = PHASE.IDLE;
          this.phaseTime = 0;
          this.onEvent('missedBite');
          this.onEvent('phaseChanged', { phase: this.phase });
        }
        break;
      }

      case PHASE.REELING: {
        const r = this.balance.reeling;
        const lineTier = getUpgradeTier(this.balance, 'line', this.state.upgrades.line);
        const rarity = this.activeCatch?.species?.rarity || 'common';

        this.reelTickAccum += clampedDt;
        if (this.reelTickAccum >= 0.26) {
          this.reelTickAccum = 0;
          if (!this.isAutoCastRun) {
            this.onEvent('reelTick');
          }
        }

        if (this.isAutoCastRun || rarity === 'common' || rarity === 'uncommon') {
          // Variant A Ultra-Chill: Common & Uncommon smoothly glide in (no line snap!)
          const speedBoost = this.isHoldingInput && !this.isAutoCastRun ? 1.35 : 1.0;
          const autoSlow = this.isAutoCastRun ? 0.65 : 1.0;
          this.reelProgress += clampedDt * speedBoost * lineTier.reelSpeedMultiplier * autoSlow;
          if (this.reelProgress >= this.reelTarget) {
            this._completeCatch();
          }
        } else {
          // Variant A gentle tension bar for Rare & Legendary (4-6 seconds rhythm)
          const progressGain =
            rarity === 'legendary' ? r.legendaryProgressPerSecHold : r.rareProgressPerSecHold;
          const tensionGain =
            rarity === 'legendary' ? r.legendaryTensionGainPerSec : r.rareTensionGainPerSec;

          if (this.isHoldingInput) {
            this.reelProgress += progressGain * lineTier.reelSpeedMultiplier * clampedDt;
            this.reelTension += tensionGain * lineTier.tensionMultiplier * clampedDt;
          } else {
            this.reelProgress = Math.max(0, this.reelProgress - r.passiveProgressDecayPerSec * clampedDt);
            this.reelTension = Math.max(0, this.reelTension - r.tensionCoolPerSec * clampedDt);
          }

          // Variant A: never snaps angrily — over-tension just causes a gentle slip & cooldown
          if (this.reelTension >= r.tensionOverloadThreshold) {
            if (r.allowLineSnap) {
              this.activeCatch = null;
              this.phase = PHASE.IDLE;
              this.phaseTime = 0;
              this.onEvent('missedBite');
              this.onEvent('phaseChanged', { phase: this.phase });
              break;
            } else {
              this.reelTension = 58;
              this.reelProgress = Math.max(0, this.reelProgress - r.overloadSlipPenalty);
              this.onEvent('tensionSlip');
            }
          }

          if (this.reelProgress >= this.reelTarget) {
            this._completeCatch();
          }
        }
        break;
      }

      case PHASE.CATCH_CARD:
      default:
        break;
    }
  }
}
