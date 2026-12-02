/**
 * Economy.js — Pure game math for fish rolls, coin values, upgrades,
 * and anti-cheat offline earnings (clamped at 0..8 hours).
 */

export function getUpgradeTier(balance, track, level) {
  const list = balance.upgrades?.[track] || [];
  const idx = Math.min(list.length - 1, Math.max(0, (level || 1) - 1));
  return list[idx];
}

export function getNextUpgrade(balance, track, currentLevel) {
  const list = balance.upgrades?.[track] || [];
  if (currentLevel >= list.length) return null;
  return list[currentLevel]; // level is 1-based, so index = currentLevel is next tier
}

export function computeRarityWeights(balance, baitLevel = 1, sweetCast = false) {
  const bait = getUpgradeTier(balance, 'bait', baitLevel);
  const base = balance.rarityWeights;
  const sweetBoost = sweetCast ? 1 + (balance.casting.sweetZoneRareBonus || 0.12) : 1;

  return {
    common: base.common,
    uncommon: base.uncommon * bait.uncommonBoost * (sweetCast ? 1.06 : 1),
    rare: base.rare * bait.rareBoost * sweetBoost,
    legendary: base.legendary * bait.legendaryBoost * sweetBoost,
  };
}

export function rollFishCatch(fishList, balance, state, { sweetCast = false, rng = Math.random } = {}) {
  const baitLevel = state.upgrades.bait || 1;
  const availableFish = fishList.filter((f) => (f.minBaitLevel || 1) <= baitLevel);
  const eligible = availableFish.length > 0 ? availableFish : fishList;

  const weights = computeRarityWeights(balance, baitLevel, sweetCast);
  // Zero out rarities that have no eligible species at the current Bait level
  const rarities = ['common', 'uncommon', 'rare', 'legendary'];
  const activeWeights = {};
  let totalWeight = 0;
  for (const r of rarities) {
    const hasAny = eligible.some((f) => f.rarity === r);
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

  const pool = eligible.filter((f) => f.rarity === chosenRarity);
  const poolWeight = pool.reduce((acc, f) => acc + (f.weight || 1), 0);
  let spRoll = rng() * poolWeight;
  let species = pool[0] || eligible[0];
  for (const f of pool) {
    spRoll -= f.weight || 1;
    if (spRoll <= 0) {
      species = f;
      break;
    }
  }

  const lineTier = getUpgradeTier(balance, 'line', state.upgrades.line);
  const baitTier = getUpgradeTier(balance, 'bait', state.upgrades.bait);

  // Bell-ish distribution biased gently upward by Line upgrade
  const t = Math.min(1, Math.max(0, (rng() + rng()) / 2 + lineTier.sizeBonus * 0.45));
  const rawCm = species.minCm + (species.maxCm - species.minCm) * t;
  const cm = Math.round(rawCm * 10) / 10;

  const sizeScale =
    balance.economy.sizeCoinScaleMin +
    (balance.economy.sizeCoinScaleMax - balance.economy.sizeCoinScaleMin) * t;

  const existing = state.collection[species.id];
  const isFirstEver = !existing || !existing.kept;
  const isNewRecord = !existing || cm > existing.bestCm;

  let sellCoins = Math.max(1, Math.round(species.baseCoins * sizeScale * baitTier.coinMultiplier));
  if (isNewRecord && existing) {
    sellCoins = Math.round(sellCoins * (1 + balance.economy.recordSizeBonusMultiplier));
  }
  const discoveryBonus = isFirstEver
    ? Math.max(3, Math.round(sellCoins * balance.economy.discoveryBonusMultiplier))
    : 0;

  return {
    species,
    cm,
    sellCoins,
    discoveryBonus,
    isFirstEver,
    isNewRecord,
    sweetCast,
  };
}

export function calculateOfflineEarnings(fishList, balance, state, nowMs, rng = Math.random) {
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
  const effectiveCycleSec = balance.autoFish.baseCycleSec / (rodTier.autoMultiplier * balance.autoFish.offlineEfficiencyFactor);
  const catchCount = Math.max(1, Math.min(600, Math.floor(clampedSec / effectiveCycleSec)));

  let totalCoins = 0;
  const byRarity = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
  const speciesCounts = {};
  const newLanternSpecies = [];

  // Work against a shallow copy of kept status so we track newly lit lanterns accurately
  const keptSet = new Set(
    Object.entries(state.collection)
      .filter(([, e]) => e && e.kept)
      .map(([id]) => id),
  );

  const catches = [];
  for (let i = 0; i < catchCount; i += 1) {
    const c = rollFishCatch(fishList, balance, state, { sweetCast: false, rng });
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
    catches.push({ speciesId: c.species.id, cm: c.cm, coinsGained, hungLantern });
  }

  return {
    awaySec: clampedSec,
    rawAwaySec: rawDeltaSec,
    wasCapped,
    catchCount,
    totalCoins,
    byRarity,
    speciesCounts,
    newLanternSpecies,
    catches,
  };
}
