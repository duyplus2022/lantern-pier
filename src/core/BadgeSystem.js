/**
 * BadgeSystem.js — 15 cozy non-pressuring achievement badges.
 * Evaluates save state cleanly and rewards Lantern Oil once per unlocked badge.
 */

import { KNOWN_SPOT_IDS, getSpotLanterns } from '../adapters/StorageAdapter.js';

export function checkBadgeCondition(badge, state, fishList) {
  const r = badge?.rule;
  if (!r || !state) return false;

  switch (r.type) {
    case 'total_lanterns':
      return (state.lanternOrder?.length || 0) >= r.target;

    case 'max_spot_lanterns': {
      let best = 0;
      for (const spotId of KNOWN_SPOT_IDS) {
        best = Math.max(best, getSpotLanterns(state, spotId).length);
      }
      return best >= r.target;
    }

    case 'rarity_caught': {
      const fishMap = new Map(fishList.map((f) => [f.id, f]));
      let count = 0;
      for (const [id, entry] of Object.entries(state.collection || {})) {
        if (entry && entry.caughtCount > 0 && fishMap.get(id)?.rarity === r.rarity) {
          count += entry.caughtCount;
        }
      }
      return count >= r.target;
    }

    case 'play_days':
      return Math.max(state.stats?.playDays?.length || 0, state.daily?.checkIn?.totalVisitDays || 0) >= r.target;

    case 'quests_completed':
      return (state.stats?.questsCompleted || 0) >= r.target;

    case 'fotd_catches':
      return (state.stats?.fotdCatches || 0) >= r.target;

    case 'rain_catches':
      return (state.stats?.rainCatches || 0) >= r.target;

    case 'mist_catches':
      return (state.stats?.mistCatches || 0) >= r.target;

    case 'spot_unlocked':
      return Array.isArray(state.unlockedSpots) && state.unlockedSpots.includes(r.spotId);

    case 'owned_decor': {
      const ownedProps = state.decor?.ownedProps?.length || 0;
      const ownedExtraStrings = Math.max(0, (state.decor?.ownedStrings?.length || 1) - 1);
      const ownedExtraCats = Math.max(0, (state.decor?.ownedCats?.length || 1) - 1);
      return ownedProps + ownedExtraStrings + ownedExtraCats >= r.target;
    }

    case 'lure_catches':
      return (state.stats?.lureCatches || 0) >= r.target;

    case 'focus_sessions':
      return (state.stats?.focusSessionsCompleted || 0) >= r.target;

    case 'festival_catches':
      return (state.stats?.festivalCatches || 0) >= r.target;

    default:
      return false;
  }
}

export function evaluateBadges(state, badgesList, fishList, nowMs = Date.now()) {
  if (!state.badges || typeof state.badges !== 'object') {
    state.badges = { unlocked: {} };
  }
  if (!state.badges.unlocked || typeof state.badges.unlocked !== 'object') {
    state.badges.unlocked = {};
  }

  const newlyUnlocked = [];
  for (const badge of badgesList || []) {
    if (state.badges.unlocked[badge.id]) continue;
    if (checkBadgeCondition(badge, state, fishList)) {
      state.badges.unlocked[badge.id] = nowMs;
      const oil = badge.rewardOil || 0;
      if (oil > 0) {
        state.lanternOil = (state.lanternOil || 0) + oil;
      }
      newlyUnlocked.push(badge);
    }
  }
  return newlyUnlocked;
}
