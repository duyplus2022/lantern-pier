/**
 * Economy.js — Pure game math for fish rolls, 3-spot pools & unlock checks,
 * weather filtering/affinity (strict zero pool leak), equipped rod/bait perks,
 * lure & festival bonuses, Fish of the Day rewards, upgrades, and 8h offline earnings.
 */

import { DEFAULT_SPOT_ID, getSpotLanterns } from '../adapters/StorageAdapter.js';

export function getUpgradeTier(balance, track, level) {
  const list = balance.upgrades?.[track] || [];
  const idx = Math.min(list.length - 1, Math.max(0, (level || 1) - 1));
  return list[idx];
}

export function getNextUpgrade(balance, track, currentLevel) {
  const list = balance.upgrades?.[track] || [];
  if (currentLevel >= list.length) return null;
  return list[currentLevel];
}

export function getEquippedRod(shop, state) {
  const list = shop?.rods || [];
  const id = state?.equippedRod || 'classic_bamboo';
  return list.find((r) => r.id === id) || list[0] || {
    id: 'classic_bamboo',
    waitMultiplier: 1.0,
    rareBoost: 1.0,
    rainMistRareBoost: 1.0,
    lureBonus: 1.0,
    biteWindowBonusMs: 0,
  };
}

export function getEquippedBait(shop, state) {
  const list = shop?.baits || [];
  const id = state?.equippedBait || 'glow_herb_standard';
  return list.find((b) => b.id === id) || list[0] || {
    id: 'glow_herb_standard',
    commonCoinMultiplier: 1.0,
    rareBoost: 1.0,
    fotdBoost: 1.0,
    sizeBonus: 0.0,
  };
}

export function isSpotUnlocked(spot, state) {
  if (!spot) return false;
  if (spot.order === 1 || spot.id === DEFAULT_SPOT_ID) return true;
  if (Array.isArray(state?.unlockedSpots) && state.unlockedSpots.includes(spot.id)) return true;

  const rule = spot.unlockRule || {};
  const sourceSpot = rule.sourceSpotId || DEFAULT_SPOT_ID;
  const sourceLanterns = getSpotLanterns(state, sourceSpot).length;
  const totalLanterns = state?.lanternOrder?.length || 0;
  const baitLevel = state?.upgrades?.bait || 1;

  if (typeof rule.minLitLanterns === 'number' && sourceLanterns >= rule.minLitLanterns) {
    return true;
  }
  if (typeof rule.orTotalLanterns === 'number' && totalLanterns >= rule.orTotalLanterns) {
    return true;
  }
  if (typeof rule.orMinBaitLevel === 'number' && baitLevel >= rule.orMinBaitLevel) {
    return true;
  }
  return false;
}

export function syncUnlockedSpots(spots, state) {
  if (!Array.isArray(spots) || !state) return [];
  if (!Array.isArray(state.unlockedSpots)) {
    state.unlockedSpots = [DEFAULT_SPOT_ID];
  }
  const newlyUnlocked = [];
  for (const spot of spots) {
    if (!state.unlockedSpots.includes(spot.id) && isSpotUnlocked(spot, state)) {
      state.unlockedSpots.push(spot.id);
      newlyUnlocked.push(spot.id);
    }
  }
  return newlyUnlocked;
}

export function getFishForSpot(fishList, spotId = DEFAULT_SPOT_ID) {
  const scoped = fishList.filter((f) => (f.spotId || DEFAULT_SPOT_ID) === spotId);
  return scoped.length > 0 ? scoped : fishList;
}

export function isFishEligibleInWeather(species, weatherId = 'clear') {
  if (!Array.isArray(species?.requiredWeather) || species.requiredWeather.length === 0) {
    return true;
  }
  return species.requiredWeather.includes(weatherId);
}

export function computeRarityWeights(
  balance,
  baitLevel = 1,
  sweetCast = false,
  spot = null,
  { weatherId = 'clear', shop = null, state = null, lureMode = false, festivalActive = false } = {},
) {
  const bait = getUpgradeTier(balance, 'bait', baitLevel);
  const base = balance.rarityWeights;
  const sweetBoost = sweetCast ? 1 + (balance.casting.sweetZoneRareBonus || 0.12) : 1;
  const mods = spot?.gameplayModifiers || {};
  const rareSpotMult = mods.rareWeightMultiplier || 1;
  const legSpotMult = mods.legendaryWeightMultiplier || 1;

  const eqRod = getEquippedRod(shop, state);
  const eqBait = getEquippedBait(shop, state);
  const isRainOrMist = weatherId === 'rain' || weatherId === 'mist';
  const weatherRodBoost = isRainOrMist ? (eqRod.rainMistRareBoost || 1) : 1;
  const lureRare = lureMode ? (balance.lure?.rareWeightBonus || 1.18) * (eqRod.lureBonus || 1) : 1;
  const festRare = festivalActive ? (balance.festival?.rareWeightMultiplier || 1.16) : 1;
  const festLeg = festivalActive ? (balance.festival?.legendaryWeightMultiplier || 1.15) : 1;

  return {
    common: base.common,
    uncommon: base.uncommon * bait.uncommonBoost * (sweetCast ? 1.06 : 1),
    rare:
      base.rare *
      bait.rareBoost *
      sweetBoost *
      rareSpotMult *
      (eqRod.rareBoost || 1) *
      (eqBait.rareBoost || 1) *
      weatherRodBoost *
      lureRare *
      festRare,
    legendary:
      base.legendary *
      bait.legendaryBoost *
      sweetBoost *
      legSpotMult *
      (eqRod.rareBoost || 1) *
      (eqBait.rareBoost || 1) *
      weatherRodBoost *
      festLeg,
  };
}

export function rollFishCatch(
  fishList,
  balance,
  state,
  {
    sweetCast = false,
    spot = null,
    weather = null,
    shop = null,
    lureMode = false,
    festivalActive = false,
    fotdSpeciesId = '',
    rng = Math.random,
  } = {},
) {
  const baitLevel = state.upgrades.bait || 1;
  const activeSpotId = spot?.id || state.activeSpotId || DEFAULT_SPOT_ID;
  const weatherId = weather?.id || 'clear';
  const weatherPrefMult = weather?.preferredWeightMultiplier || 1.0;

  // Strict spot pool isolation — NEVER leaks fish from another spot
  const spotPool = getFishForSpot(fishList, activeSpotId);
  const baitEligible = spotPool.filter((f) => (f.minBaitLevel || 1) <= baitLevel);
  const weatherFiltered = baitEligible.filter((f) => isFishEligibleInWeather(f, weatherId));
  // Fallback strictly stays within active spotPool & weather-free fish if needed
  const eligible =
    weatherFiltered.length > 0
      ? weatherFiltered
      : baitEligible.length > 0
        ? baitEligible.filter((f) => !f.requiredWeather)
        : spotPool.filter((f) => !f.requiredWeather);
  const safeEligible = eligible.length > 0 ? eligible : spotPool;

  const weights = computeRarityWeights(balance, baitLevel, sweetCast, spot, {
    weatherId,
    shop,
    state,
    lureMode,
    festivalActive,
  });

  const rarities = ['common', 'uncommon', 'rare', 'legendary'];
  const activeWeights = {};
  let totalWeight = 0;
  for (const r of rarities) {
    const hasAny = safeEligible.some((f) => f.rarity === r);
    activeWeights[r] = hasAny ? weights[r] : 0;
    totalWeight += activeWeights[r];
  }

  let roll = rng() * totalWeight;
  let chosenRarity = 'common';
  for (const rarity of rarities) {
    roll -= activeWeights[rarity];
    if (roll <= 0) {
      chosenRarity = rarity;
      break;
    }
  }

  const eqBait = getEquippedBait(shop, state);
  const activeFotd = fotdSpeciesId || state?.daily?.fotdSpeciesId || '';
  const pool = safeEligible.filter((f) => f.rarity === chosenRarity);

  const effectiveWeight = (f) => {
    let w = f.weight || 1;
    if (f.preferredWeather && f.preferredWeather === weatherId) {
      w *= weatherPrefMult;
    }
    if (festivalActive && f.festivalBoost) {
      w *= 1.35;
    }
    if (activeFotd && f.id === activeFotd) {
      w *= (balance.daily?.fotdWeightBoost || 1.6) * (eqBait.fotdBoost || 1);
      if (lureMode) w *= balance.lure?.fotdWeightBonus || 1.35;
    }
    return w;
  };

  const poolWeight = pool.reduce((acc, f) => acc + effectiveWeight(f), 0);
  let spRoll = rng() * poolWeight;
  let species = pool[0] || safeEligible[0];
  for (const f of pool) {
    spRoll -= effectiveWeight(f);
    if (spRoll <= 0) {
      species = f;
      break;
    }
  }

  const lineTier = getUpgradeTier(balance, 'line', state.upgrades.line);
  const baitTier = getUpgradeTier(balance, 'bait', state.upgrades.bait);
  const spotCoinMult = spot?.gameplayModifiers?.coinMultiplier || 1;
  const lureSizeBonus = lureMode ? (balance.lure?.sizeBonus || 0.08) : 0;
  const baitSizeBonus = eqBait.sizeBonus || 0;

  // Bell-ish distribution biased gently upward by Line upgrade + Lure/Bait
  const t = Math.min(
    1,
    Math.max(0, (rng() + rng()) / 2 + (lineTier.sizeBonus + lureSizeBonus + baitSizeBonus) * 0.45),
  );
  const rawCm = species.minCm + (species.maxCm - species.minCm) * t;
  const cm = Math.round(rawCm * 10) / 10;

  const sizeScale =
    balance.economy.sizeCoinScaleMin +
    (balance.economy.sizeCoinScaleMax - balance.economy.sizeCoinScaleMin) * t;

  const existing = state.collection[species.id];
  const isFirstEver = !existing || !existing.kept;
  const isNewRecord = !existing || cm > existing.bestCm;
  const isFotd = Boolean(activeFotd && species.id === activeFotd);

  const commonBaitMult =
    species.rarity === 'common' || species.rarity === 'uncommon' ? (eqBait.commonCoinMultiplier || 1) : 1;
  const fotdCoinMult = isFotd ? (balance.economy.fotdCoinMultiplier || 1.4) : 1;

  let sellCoins = Math.max(
    1,
    Math.round(species.baseCoins * sizeScale * baitTier.coinMultiplier * spotCoinMult * commonBaitMult * fotdCoinMult),
  );
  if (isNewRecord && existing) {
    sellCoins = Math.round(sellCoins * (1 + balance.economy.recordSizeBonusMultiplier));
  }
  const discoveryBonus = isFirstEver
    ? Math.max(3, Math.round(sellCoins * balance.economy.discoveryBonusMultiplier))
    : 0;

  let oilBonus = 0;
  if (isFotd) {
    oilBonus += balance.economy.fotdLanternOilBonus || 2;
    if (festivalActive) {
      oilBonus += balance.festival?.bonusOilOnFotd || 1;
    }
  }
  const discoveryOil = isFirstEver ? (balance.economy.lanternDiscoveryOilBonus || 1) : 0;

  return {
    species,
    cm,
    sellCoins,
    discoveryBonus,
    oilBonus,
    discoveryOil,
    isFirstEver,
    isNewRecord,
    isFotd,
    sweetCast,
    lureMode,
    weatherId,
    festivalActive,
    spotId: activeSpotId,
  };
}

export function calculateOfflineEarnings(
  fishList,
  balance,
  state,
  nowMs,
  rng = Math.random,
  spot = null,
  shop = null,
) {
  const autoReq = balance.autoFish.unlockCatchesRequired;
  if ((state.stats.totalCaught || 0) < autoReq) {
    return null;
  }

  const lastTs = Number(state.lastActiveTs || 0);
  if (!Number.isFinite(lastTs) || lastTs <= 0) {
    return null;
  }

  // Anti-cheat: reject negative delta (device clock rolled backward)
  const rawDeltaSec = Math.floor((nowMs - lastTs) / 1000);
  if (rawDeltaSec < balance.autoFish.offlineMinAwaySec) {
    return null;
  }

  const capSec = balance.autoFish.offlineMaxCapSec; // 28800 = 8 hours
  const clampedSec = Math.min(capSec, Math.max(0, rawDeltaSec));
  const wasCapped = rawDeltaSec > capSec;

  const rodTier = getUpgradeTier(balance, 'rod', state.upgrades.rod);
  const waitMult = spot?.gameplayModifiers?.waitMultiplier || 1;
  const effectiveCycleSec =
    (balance.autoFish.baseCycleSec * waitMult) /
    (rodTier.autoMultiplier * balance.autoFish.offlineEfficiencyFactor);
  const catchCount = Math.max(1, Math.min(600, Math.floor(clampedSec / effectiveCycleSec)));

  let totalCoins = 0;
  const byRarity = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
  const speciesCounts = {};
  const newLanternSpecies = [];

  const keptSet = new Set(
    Object.entries(state.collection)
      .filter(([, e]) => e && e.kept)
      .map(([id]) => id),
  );

  const catches = [];
  for (let i = 0; i < catchCount; i += 1) {
    const c = rollFishCatch(fishList, balance, state, {
      sweetCast: false,
      spot,
      weather: { id: 'clear', preferredWeightMultiplier: 1 },
      shop,
      rng,
    });
    byRarity[c.species.rarity] += 1;
    speciesCounts[c.species.id] = (speciesCounts[c.species.id] || 0) + 1;

    let coinsGained = c.sellCoins;
    let hungLantern = false;
    if (!keptSet.has(c.species.id)) {
      keptSet.add(c.species.id);
      newLanternSpecies.push(c.species.id);
      coinsGained = c.discoveryBonus;
      hungLantern = true;
    }
    totalCoins += coinsGained;
    catches.push({ speciesId: c.species.id, spotId: c.spotId, cm: c.cm, coinsGained, hungLantern });
  }

  return {
    awaySec: clampedSec,
    rawAwaySec: rawDeltaSec,
    wasCapped,
    spotId: spot?.id || state.activeSpotId || DEFAULT_SPOT_ID,
    catchCount,
    totalCoins,
    byRarity,
    speciesCounts,
    newLanternSpecies,
    catches,
  };
}
