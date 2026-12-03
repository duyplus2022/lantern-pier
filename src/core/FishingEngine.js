/**
 * FishingEngine.js — Variant A (Ultra-Chill Cozy) 5-step fishing state machine
 * + Optional Variant B Lure Cast & Retrieve mode (zero line snap!)
 * + Active Auto-Fish controller + 3-Spot support + Weather/Festival/Shop integration.
 *
 * States:
 *   Float mode: IDLE -> CHARGING -> CAST_FLIGHT -> WAITING -> NIBBLE -> BITE -> REELING -> CATCH_CARD
 *   Lure mode:  IDLE -> CHARGING -> CAST_FLIGHT -> LURE_RETRIEVE -> BITE -> REELING -> CATCH_CARD
 */

import { DEFAULT_SPOT_ID, inferSpotForSpecies } from '../adapters/StorageAdapter.js';
import { getEquippedRod, getUpgradeTier, isSpotUnlocked, rollFishCatch, syncUnlockedSpots } from './Economy.js';

export const PHASE = {
  IDLE: 'IDLE',
  CHARGING: 'CHARGING',
  CAST_FLIGHT: 'CAST_FLIGHT',
  WAITING: 'WAITING',
  NIBBLE: 'NIBBLE',
  LURE_RETRIEVE: 'LURE_RETRIEVE',
  BITE: 'BITE',
  REELING: 'REELING',
  CATCH_CARD: 'CATCH_CARD',
};

export class FishingEngine {
  constructor({
    fishList,
    balance,
    spots = [],
    shop = null,
    state,
    getWeather = () => ({ id: 'clear', preferredWeightMultiplier: 1 }),
    isFestivalActiveFn = () => false,
    onEvent = () => {},
    rng = Math.random,
  }) {
    this.fishList = fishList;
    this.balance = balance;
    this.spots = Array.isArray(spots) ? spots : [];
    this.spotsMap = new Map(this.spots.map((s) => [s.id, s]));
    this.shop = shop;
    this.state = state;
    this.getWeather = getWeather;
    this.isFestivalActiveFn = isFestivalActiveFn;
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

    // Lure technique tracking (Variant B optional, cozy no-snap)
    this.lureTwitches = 0;
    this.lureRequiredTwitches = balance.lure?.twitchesRequired || 3;
    this.lurePulsePhase = 0;
    this.lureSweetHits = 0;
    this.lurePosRatio = 0.7;
    this.lastUsedLure = false;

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
    const activeSpot = this.getActiveSpot();
    this.cyclePhase =
      activeSpot?.atmosphere?.initialCyclePhase ?? balance.atmosphere.initialCyclePhase ?? 0.12;
  }

  getActiveSpot() {
    const id = this.state?.activeSpotId || DEFAULT_SPOT_ID;
    return this.spotsMap.get(id) || this.spots[0] || null;
  }

  setFishingMode(mode) {
    const clean = mode === 'lure' ? 'lure' : 'float';
    if (this.state.fishingMode === clean) return clean;
    this.state.fishingMode = clean;
    if (this.phase === PHASE.WAITING || this.phase === PHASE.NIBBLE || this.phase === PHASE.LURE_RETRIEVE) {
      this.resetToIdle();
    }
    this.onEvent('modeChanged', { mode: clean });
    this.onEvent('saveNeeded');
    return clean;
  }

  setActiveSpot(spotId) {
    const spot = this.spotsMap.get(spotId);
    if (!spot) return false;
    if (!isSpotUnlocked(spot, this.state)) return false;
    if (!Array.isArray(this.state.unlockedSpots)) {
      this.state.unlockedSpots = [DEFAULT_SPOT_ID];
    }
    if (!this.state.unlockedSpots.includes(spotId)) {
      this.state.unlockedSpots.push(spotId);
    }
    this.state.activeSpotId = spotId;
    if (typeof spot.atmosphere?.initialCyclePhase === 'number') {
      this.cyclePhase = spot.atmosphere.initialCyclePhase;
    }
    this.resetToIdle();
    this.onEvent('spotChanged', { spotId, spot });
    this.onEvent('saveNeeded');
    return true;
  }

  checkSpotUnlocks() {
    const newly = syncUnlockedSpots(this.spots, this.state);
    for (const spotId of newly) {
      this.onEvent('spotUnlocked', { spotId, spot: this.spotsMap.get(spotId) });
    }
    return newly;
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
    this.lureTwitches = 0;
    this.lureSweetHits = 0;
    this.lurePulsePhase = 0;
    this.lastUsedLure = false;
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

    if (this.phase === PHASE.LURE_RETRIEVE) {
      this._twitchLure();
      return;
    }

    if (this.phase === PHASE.BITE) {
      this.isAutoCastRun = false;
      this._hookFish(false);
      return;
    }

    if (this.phase === PHASE.WAITING || this.phase === PHASE.NIBBLE) {
      return;
    }
  }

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
    this.lastUsedLure = !isAuto && this.state.fishingMode === 'lure';
    this.castTargetRatio = 0.34 + power * 0.52;
    this.lurePosRatio = this.castTargetRatio;
    this.state.stats.totalCasts += 1;
    if (isSweet) {
      this.state.stats.sweetCasts += 1;
    }

    this.phase = PHASE.CAST_FLIGHT;
    this.phaseTime = 0;
    this.onEvent('cast', { power, isSweet, isAuto, mode: this.lastUsedLure ? 'lure' : 'float' });
    this.onEvent('phaseChanged', { phase: this.phase });
    this.onEvent('saveNeeded');
  }

  _rollActiveCatch(lureMode = false) {
    const activeSpot = this.getActiveSpot();
    const weather = this.getWeather ? this.getWeather() : { id: 'clear', preferredWeightMultiplier: 1 };
    const festivalActive = Boolean(this.isFestivalActiveFn && this.isFestivalActiveFn());
    return rollFishCatch(this.fishList, this.balance, this.state, {
      sweetCast: this.lastSweetCast || this.lureSweetHits >= 2,
      spot: activeSpot,
      weather,
      shop: this.shop,
      lureMode,
      festivalActive,
      fotdSpeciesId: this.state?.daily?.fotdSpeciesId || '',
      rng: this.rng,
    });
  }

  _enterWaiting() {
    if (this.lastUsedLure && !this.isAutoCastRun) {
      // Enter Variant B cozy Lure Cast & Retrieve phase
      this.lureTwitches = 0;
      this.lureSweetHits = 0;
      this.lureRequiredTwitches = this.balance.lure?.twitchesRequired || 3;
      this.lurePulsePhase = 0;
      this.lurePosRatio = this.castTargetRatio;
      this.phase = PHASE.LURE_RETRIEVE;
      this.phaseTime = 0;
      this.onEvent('bobberLanded', { targetRatio: this.castTargetRatio, mode: 'lure' });
      this.onEvent('phaseChanged', { phase: this.phase });
      return;
    }

    const w = this.balance.waiting;
    const rodTier = getUpgradeTier(this.balance, 'rod', this.state.upgrades.rod);
    const eqRod = getEquippedRod(this.shop, this.state);
    const activeSpot = this.getActiveSpot();
    const spotWaitMult = activeSpot?.gameplayModifiers?.waitMultiplier || 1;

    let waitMs = w.baseWaitMinMs + this.rng() * (w.baseWaitMaxMs - w.baseWaitMinMs);
    waitMs *= rodTier.waitMultiplier * (eqRod.waitMultiplier || 1) * spotWaitMult;
    if (this.lastSweetCast) {
      waitMs *= this.balance.casting.sweetZoneWaitMultiplier;
    }
    if (this.isAutoCastRun) {
      waitMs *= 1.85 / rodTier.autoMultiplier;
    }

    this.waitDuration = Math.max(1.2, waitMs / 1000);
    this.nibblesRemaining =
      w.nibbleCountMin + Math.floor(this.rng() * (w.nibbleCountMax - w.nibbleCountMin + 1));

    this.activeCatch = this._rollActiveCatch(false);

    this.phase = PHASE.WAITING;
    this.phaseTime = 0;
    this.onEvent('bobberLanded', { targetRatio: this.castTargetRatio, mode: 'float' });
    this.onEvent('phaseChanged', { phase: this.phase });
  }

  _twitchLure() {
    const cfg = this.balance.lure || {};
    const min = cfg.sweetPulseMin ?? 0.42;
    const max = cfg.sweetPulseMax ?? 0.86;
    const isSweet = this.lurePulsePhase >= min && this.lurePulsePhase <= max;

    this.lureTwitches += 1;
    if (isSweet) this.lureSweetHits += 1;
    this.lurePosRatio = Math.max(0.2, this.lurePosRatio - 0.14);
    this.castTargetRatio = this.lurePosRatio;
    this.onEvent('lureTwitch', {
      targetRatio: this.lurePosRatio,
      twitches: this.lureTwitches,
      required: this.lureRequiredTwitches,
      isSweet,
    });

    if (this.lureTwitches >= this.lureRequiredTwitches) {
      this.activeCatch = this._rollActiveCatch(true);
      this._triggerBite();
    }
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
    const eqRod = getEquippedRod(this.shop, this.state);
    this.biteWindowDuration = (w.biteWindowBaseMs + rodTier.biteBonusMs + (eqRod.biteWindowBonusMs || 0)) / 1000;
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
    if (caught.weatherId === 'rain') this.state.stats.rainCatches = (this.state.stats.rainCatches || 0) + 1;
    if (caught.weatherId === 'mist') this.state.stats.mistCatches = (this.state.stats.mistCatches || 0) + 1;
    if (caught.lureMode) this.state.stats.lureCatches = (this.state.stats.lureCatches || 0) + 1;
    if (caught.festivalActive) this.state.stats.festivalCatches = (this.state.stats.festivalCatches || 0) + 1;
    if (caught.isFotd) {
      this.state.stats.fotdCatches = (this.state.stats.fotdCatches || 0) + 1;
      if (this.state.daily) this.state.daily.fotdCaughtToday = true;
    }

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

    const unlockReq = this.balance.autoFish.unlockCatchesRequired;
    if (prevCaught < unlockReq && this.state.stats.totalCaught >= unlockReq) {
      this.onEvent('autoUnlocked');
    }

    if (this.isAutoCastRun) {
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
    let oilDelta = caught.oilBonus || 0;

    if (action === 'keep') {
      if (entry && !entry.kept) {
        entry.kept = true;
        if (!this.state.lanternOrder.includes(caught.species.id)) {
          this.state.lanternOrder.push(caught.species.id);
        }
        const spotId = caught.species.spotId || caught.spotId || inferSpotForSpecies(caught.species.id);
        if (!this.state.lanternOrderBySpot) {
          this.state.lanternOrderBySpot = { harbor_pier: [], misty_lotus_cove: [], rainy_night_harbor: [] };
        }
        if (!Array.isArray(this.state.lanternOrderBySpot[spotId])) {
          this.state.lanternOrderBySpot[spotId] = [];
        }
        if (!this.state.lanternOrderBySpot[spotId].includes(caught.species.id)) {
          this.state.lanternOrderBySpot[spotId].push(caught.species.id);
        }
        hungNewLantern = true;
        coinsDelta = caught.discoveryBonus;
        oilDelta += caught.discoveryOil || 0;
      }
    } else {
      this.state.stats.totalSold += 1;
      coinsDelta = caught.sellCoins;
    }

    if (coinsDelta > 0) {
      this.state.coins += coinsDelta;
      this.state.stats.totalCoinsEarned += coinsDelta;
    }
    if (oilDelta > 0) {
      this.state.lanternOil = (this.state.lanternOil || 0) + oilDelta;
    }

    this.checkSpotUnlocks();

    this.onEvent('catchResolved', {
      action,
      caught,
      hungNewLantern,
      coinsDelta,
      oilDelta,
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

    const activeSpot = this.getActiveSpot();
    const cycleSec =
      activeSpot?.atmosphere?.dayCycleDurationSec || this.balance.atmosphere.dayCycleDurationSec || 420;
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

      case PHASE.LURE_RETRIEVE: {
        const cfg = this.balance.lure || {};
        const cycle = cfg.pulseCycleSec || 1.45;
        this.lurePulsePhase = (this.lurePulsePhase + clampedDt / cycle) % 1;
        // Cozy no-penalty wind-in if player stops tapping
        if (this.phaseTime >= (cfg.maxRetrieveSec || 9.5)) {
          this.activeCatch = null;
          this.phase = PHASE.IDLE;
          this.phaseTime = 0;
          this.onEvent('lureReturned');
          this.onEvent('phaseChanged', { phase: this.phase });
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
          const speedBoost = this.isHoldingInput && !this.isAutoCastRun ? 1.35 : 1.0;
          const autoSlow = this.isAutoCastRun ? 0.65 : 1.0;
          this.reelProgress += clampedDt * speedBoost * lineTier.reelSpeedMultiplier * autoSlow;
          if (this.reelProgress >= this.reelTarget) {
            this._completeCatch();
          }
        } else {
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
