/**
 * FestivalSystem.js — Offline Seasonal Lantern Festival Event.
 * Automatically activates during seasonal lantern dates (Lunar New Year, Mid-Autumn, Winter Solstice)
 * AND can be previewed offline anytime via the Festival toggle so players can enjoy sky lanterns year-round.
 */

export function getSeasonalFestivalWindow(balance, nowMs = Date.now()) {
  const windows = balance?.festival?.seasonalWindows || [];
  const d = new Date(nowMs);
  const month = d.getMonth() + 1; // 1..12
  const day = d.getDate(); // 1..31
  const cur = month * 100 + day;

  for (const w of windows) {
    const start = w.startMonth * 100 + w.startDay;
    const end = w.endMonth * 100 + w.endDay;
    if (start <= end) {
      if (cur >= start && cur <= end) return w;
    } else if (cur >= start || cur <= end) {
      return w;
    }
  }
  return null;
}

export function isFestivalActive(balance, state, nowMs = Date.now()) {
  if (state?.festival?.previewEnabled) {
    return { active: true, reason: 'preview', windowName: 'festival_preview' };
  }
  const win = getSeasonalFestivalWindow(balance, nowMs);
  if (win) {
    return { active: true, reason: 'seasonal', windowName: win.name };
  }
  return { active: false, reason: 'off_season', windowName: null };
}
