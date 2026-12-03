# Lantern Pier (`v0.3-dev` — Unreleased Feature Preview Branch)

> **Status:** Unreleased development preview (`v0.3-dev`) implementing **Priority 1 + Priority 2** approved in `[L1202-163700]`. Production Gate A remains on `v0.1.1` untouched.

## English Overview

**Lantern Pier** is a 100% offline, zero-ad, zero-CDN, Ultra-Chill Cozy HTML5 Canvas idle fishing game.

### What's New in `v0.3-dev` (Priority 1 + Priority 2)
- **Daily Quests + Fish of the Day + Offline Daily Challenge Seed:** 3 gentle tasks/day with Coins & Lantern Oil rewards, zero streak penalties, anti-clock-rollback guard, and deterministic offline seed codes friends can share to roll the exact same Fish of the Day.
- **Dynamic Weather System:** Clear, Breeze, Mist, and Light Rain cycling smoothly with water/lantern visual effects, Web Audio rain modulation, weather-favored/weather-specific fish (strictly pool-isolated), and a **Reduce Effects** toggle for low-end phones.
- **Cosmetic Pier Decor:** Spend Coins or Lantern Oil on Cedar Bench, Tea Table, Moonflower Pot, Fairy String Lights, Festival Pennants, 4 Lantern String Palettes, and 5 Companion Cat Coats — 100% aesthetic (zero power boost), visible live and in Snapshots.
- **Fish Journal (45 Species):** Record size, catch count, first caught date, and a bilingual EN/VI lantern story for every species.
- **15 Cozy Badges:** Non-pressuring achievements rewarding Lantern Oil at your own pace.
- **Rod & Bait Shop:** 4 distinct fishing rods + 4 specialty baits/lures (buy once, switch anytime, balanced lightly).
- **Spot 3 — Rainy Night Harbor (`Hải Cảng Mưa Đêm`):** New lighthouse stone quay scene + 15 new marine/harbor species (45 total across 3 spots).
- **Focus Timer (25 / 50 min Pomodoro):** Quiet background fishing into a Focus Basket with completion bonus and zero early-stop penalty.
- **Lantern Festival Night:** Seasonal offline sky-lantern event (plus offline preview toggle).
- **Lure Technique (Optional Mode):** Switch 1-tap between Classic Float and rhythmic Lure Cast & Retrieve — still zero line snap.
- **Offline Pier Card PNG (1080×1350):** Replaces global server leaderboards with a shareable summary card + Clean Pier Postcard PNG.
- **M1–M4 Strictly OFF:** Zero ads (`NoopAdsAdapter`), zero IAP (`NoopBillingAdapter`), zero server calls, zero multiplayer/chat.
- **Save Migration:** Lossless backward compatibility with `v0.1.1` (`v1`) and `v0.2-dev` (`v2`) Base64 `LP1:...` save codes.

## Tổng quan Tiếng Việt

- Bản dựng nhánh thử nghiệm **`v0.3-dev`** tích hợp đầy đủ **10 tính năng Ưu tiên 1 + Ưu tiên 2** đã được Anh Duy duyệt (`[L1202-163700]`) theo thiết kế của Bon (`[L1202-163013]`), giữ nguyên chất Biến thể A (êm ái, không đứt dây, không chuỗi ngày gây áp lực, 0 quảng cáo, 0 CDN, 0 máy chủ).
- **Chạy thử cục bộ:** `python -m http.server 8080` trong thư mục `LanternPier_v0.3-dev` rồi mở `http://127.0.0.1:8080`.
- **Kiểm chứng tự động:** `node tests/verify_lantern_pier.mjs`.
