/**
 * VillageStats.js — Personal Fishing Village Stats, Personal Pier Rank & Record Book.
 * 100% offline, personal progression — ZERO global leaderboards, ZERO fake online counters.
 */

import { KNOWN_SPOT_IDS, getSpotLanterns } from '../adapters/StorageAdapter.js';
import { getVisitDaysCount } from './DailySystem.js';

export const PIER_RANKS = [
  { id: 'driftwood_dock', icon: '🪵', minScore: 0 },
  { id: 'amber_pier', icon: '🏮', minScore: 15 },
  { id: 'twilight_harbor', icon: '🌙', minScore: 45 },
  { id: 'lotus_warden', icon: '🪷', minScore: 95 },
  { id: 'lighthouse_master', icon: '⚓', minScore: 170 },
  { id: 'starlight_sovereign', icon: '👑', minScore: 280 },
];

const RARITY_ORDER = {
  common: 1,
  uncommon: 2,
  rare: 3,
  legendary: 4,
};

/**
 * Computes offline personal pier progression score and rank tier.
 * Score blends lanterns lit, visit days, badges unlocked, and steady catches.
 */
export function computePierRank(state, fishList = [], badgesList = []) {
  const lanternsLit = Array.isArray(state?.lanternOrder) ? state.lanternOrder.length : 0;
  const visitDays = getVisitDaysCount(state);
  const unlockedBadges = Object.keys(state?.badges?.unlocked || {}).length;
  const totalCaught = Number(state?.stats?.totalCaught || 0);

  const score =
    lanternsLit * 4 +
    visitDays * 3 +
    unlockedBadges * 5 +
    Math.min(120, Math.floor(totalCaught / 2));

  let currentIdx = 0;
  for (let i = 0; i < PIER_RANKS.length; i += 1) {
    if (score >= PIER_RANKS[i].minScore) {
      currentIdx = i;
    }
  }

  const current = PIER_RANKS[currentIdx];
  const next = PIER_RANKS[currentIdx + 1] || null;
  const progressPct = next
    ? Math.min(100, Math.max(0, Math.round(((score - current.minScore) / (next.minScore - current.minScore)) * 100)))
    : 100;

  return {
    id: current.id,
    icon: current.icon,
    tier: currentIdx + 1,
    totalTiers: PIER_RANKS.length,
    score,
    nextRankId: next ? next.id : null,
    nextMinScore: next ? next.minScore : null,
    progressPct,
    totalSpecies: Array.isArray(fishList) ? fishList.length : 45,
    totalBadges: Array.isArray(badgesList) ? badgesList.length : 15,
  };
}

/**
 * Computes personal village statistics & personal record book strictly from local save state.
 */
export function computeVillageStats(state, fishList = [], spots = [], badgesList = []) {
  const fishMap = new Map((fishList || []).map((f) => [f.id, f]));
  const collection = state?.collection || {};

  let biggestFish = null;
  let rarestFish = null;
  let mostCaughtFish = null;
  let discoveredSpecies = 0;

  for (const [id, entry] of Object.entries(collection)) {
    if (!entry || entry.caughtCount <= 0) continue;
    const sp = fishMap.get(id);
    if (!sp) continue;
    discoveredSpecies += 1;

    const cm = Number(entry.bestCm || 0);
    if (!biggestFish || cm > biggestFish.cm) {
      biggestFish = { species: sp, speciesId: sp.id, cm, spotId: sp.spotId || 'harbor_pier' };
    }

    const rRank = RARITY_ORDER[sp.rarity] || 0;
    const bestRRank = rarestFish ? RARITY_ORDER[rarestFish.species.rarity] || 0 : 0;
    if (!rarestFish || rRank > bestRRank || (rRank === bestRRank && cm > rarestFish.cm)) {
      rarestFish = { species: sp, speciesId: sp.id, cm, rarity: sp.rarity };
    }

    if (!mostCaughtFish || entry.caughtCount > mostCaughtFish.count) {
      mostCaughtFish = { species: sp, speciesId: sp.id, count: entry.caughtCount };
    }
  }

  let bestSpot = { spotId: 'harbor_pier', lit: 0, total: 15 };
  for (const spotId of KNOWN_SPOT_IDS) {
    const lit = getSpotLanterns(state, spotId).length;
    const spotObj = (spots || []).find((s) => s.id === spotId);
    const total = spotObj?.gameplayModifiers?.maxLanternSlots || 15;
    if (lit > bestSpot.lit) {
      bestSpot = { spotId, lit, total };
    }
  }

  const totalPlaySec = Math.max(0, Math.floor(Number(state?.stats?.totalPlaySec || 0)));
  const totalVisitDays = getVisitDaysCount(state);
  const totalCaught = Math.max(0, Math.floor(Number(state?.stats?.totalCaught || 0)));
  const totalLanterns = Array.isArray(state?.lanternOrder) ? state.lanternOrder.length : 0;
  const totalSpecies = Array.isArray(fishList) ? fishList.length : 45;
  const unlockedBadges = Object.keys(state?.badges?.unlocked || {}).length;
  const totalBadges = Array.isArray(badgesList) ? badgesList.length : 15;
  const rank = computePierRank(state, fishList, badgesList);

  return {
    totalCaught,
    totalPlaySec,
    totalVisitDays,
    biggestFish,
    rarestFish,
    mostCaughtFish,
    bestSpot,
    discoveredSpecies,
    totalLanterns,
    totalSpecies,
    unlockedBadges,
    totalBadges,
    totalCoinsEarned: Math.max(0, Math.floor(Number(state?.stats?.totalCoinsEarned || 0))),
    totalCasts: Math.max(0, Math.floor(Number(state?.stats?.totalCasts || 0))),
    focusSessionsCompleted: Math.max(0, Math.floor(Number(state?.stats?.focusSessionsCompleted || 0))),
    questsCompleted: Math.max(0, Math.floor(Number(state?.stats?.questsCompleted || 0))),
    rank,
  };
}

export function formatPlayHours(totalSec, lang = 'en') {
  const sec = Math.max(0, Math.floor(Number(totalSec || 0)));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (lang === 'vi') {
    if (hours > 0 && mins > 0) return `${hours}g ${mins}p`;
    if (hours > 0) return `${hours} giờ`;
    if (mins > 0) return `${mins} phút`;
    return '< 1 phút';
  }
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  if (mins > 0) return `${mins}m`;
  return '< 1m';
}
