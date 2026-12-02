# Lantern Pier — Cozy Idle Fishing (MVP v0.1.1 · EN / VI)

> **Status:** Playtest QA Complete (`v0.1.1`, 8 real bugs caught & fixed on 02/12/2026) · **Variant A (Ultra-Chill Cozy)** · **Zero Ads** · **100% Copyright-Clean** · **Offline PWA**

[English](#english) · [Tiếng Việt](#tiếng-việt)

---

<a id="english"></a>
## English

### Overview
**Lantern Pier** is a lightweight, zero-dependency, offline-ready HTML5 Canvas 2D cozy idle fishing game by **Quinto Studio**. Cast your line into calm dusk waters, reel in 15 unique fish across 4 rarity tiers without harsh line-snaps, light up glowing paper lanterns along your wooden pier, unlock gentle Auto-Fish & 8-hour offline earnings, and export a clean UI-free PNG postcard of your illuminated dock.

### Quick Playtest (Local HTTP — 0 Dependencies)
ES Modules require HTTP(S). From `MANG_KHAC\Game\LanternPier`, run:
```powershell
python -m http.server 8080
```
Open `http://localhost:8080` in Edge, Chrome, or mobile Safari/Chrome (via PC LAN IP on the same Wi-Fi).

### Core Features (v0.1.1 — Variant A Ultra-Chill Cozy)
- **5-Step Manual Fishing Loop (~15–20s/cast):** Hold-to-Cast emerald sweet zone (`0.62–0.86`) → Bobber wait & soft nibbles → Generous `1.2s+` bite window → Calm glide-in for Common/Uncommon & gentle hold/release tension bar for Rare/Legendary (never snaps angrily) → Catch Card (*Keep & Hang Lantern* vs *Sell*).
- **15 Fish Species & 15 Pier Lanterns (`data/fish.json`):** `6` Common · `4` Uncommon · `3` Rare · `2` Legendary. First kept catch hangs a swaying lantern reflected on the water; the pier cat hops excitedly whenever a Rare or Legendary fish bites.
- **Auto-Fish & 8-Hour Offline Earnings:** Unlocks after 5 catches. Offline return clamps strictly to `0..8 hours` (`28,800s`), blocks backward device-clock tampering, and protects unclaimed rewards from background auto-save overwrites.
- **3 Gear Upgrade Tracks (`data/balance.json`):** Rod, Line, and Bait (`Lv.1–5`).
- **Snapshot Pier (Clean PNG Export):** Generates a UI-free postcard (`1080×1920` portrait or `1600×900` landscape) with localized EN/VI watermark via Web Share API or direct download.
- **Bilingual Live Toggle (`src/i18n/i18n.js`):** English default (`en`) + Vietnamese (`vi`), syncing `<html lang>`, `<title>`, HUD, modals, and PNG watermark.
- **Portable Save (`localStorage` + `LP1:...`):** Checksummed Base64 save code export/import (tolerant of chat line-wraps) + PWA offline service worker (`sw.js`, cache `lantern-pier-v0.1.1`).

### Capacitor / Google Play Architecture (Post-Gate B)
Clean adapter boundaries in `src/adapters/`:
- `StorageAdapter.js` (`localStorage` → Capacitor Preferences / SQLite)
- `AdsAdapter.js` (`NoopAdsAdapter` — **0 ads, 0 SDKs, 0 network calls in v0.1.1**)
- `BillingAdapter.js` (`NoopBillingAdapter`)
- `ShareAdapter.js` (`WebShareAdapter` → `@capacitor/share`)

### 100% Copyright-Clean Provenance (Gate A)
- **Audio (`src/audio/SoundEngine.js`):** 100% real-time Web Audio API synthesis (3 independent mute layers: Water/Breeze Ambience, Pentatonic Music Box, SFX). **`0 bytes` external audio files.**
- **Visuals (`src/render/PierRenderer.js`, `FishArt.js`, `assets/icons/*.png`):** 100% procedural Canvas 2D vector art + custom geometric PNG icons. **Zero external fonts, CDNs, or third-party assets.**

### Verification
```powershell
node tests/verify_lantern_pier.mjs
# Expected: ALL_VERIFICATION_CHECKS_PASSED: 17/17 | 15m_sim: avgLanterns=5.63
```

---

<a id="tiếng-việt"></a>
## Tiếng Việt

### Giới thiệu
**Lantern Pier** là game web câu cá thư giãn (Cozy Idle Fishing) 100% tĩnh bằng HTML5 Canvas 2D + Vanilla ES Modules + Web Audio + PWA của **Quinto Studio**, dựng theo Thiết kế V2 (`[L1201-211717]`) — **Biến thể A (Ultra-Chill Cozy), 0 quảng cáo, chơi mượt cả offline**. Người chơi quăng cần giữa hoàng hôn, thu thập 15 loài cá thuộc 4 bậc hiếm để thắp sáng 15 chiếc đèn lồng dọc cầu gỗ, mở khóa Tự câu & thu nhập khi vắng tối đa 8 giờ, và chụp ảnh bưu thiếp PNG sạch giao diện.

### Chạy chơi thử cục bộ (0 cài đặt thêm)
Vì dùng ES Modules nên cần chạy qua HTTP. Mở PowerShell tại thư mục `MANG_KHAC\Game\LanternPier`:
```powershell
python -m http.server 8080
```
Sau đó truy cập `http://localhost:8080` trên Chrome, Edge hoặc điện thoại cùng Wi-Fi.

### Tính năng chính (v0.1.1 — đã sửa 8 lỗi sau tự kiểm 02/12)
- **Vòng lặp câu 5 bước (~15–20 giây/lượt):** Giữ-thả vùng xanh ngọc → Chờ phao & nhấp nhá → Cửa sổ giật rộng `1.2s+` → Kéo êm không đứt dây cho Thường/Ít gặp & thanh căng dịu cho Hiếm/Huyền thoại → Thẻ Giữ treo đèn / Bán.
- **15 loài cá & 15 đèn lồng (`data/fish.json`):** `6` Thường · `4` Ít gặp · `3` Hiếm · `2` Huyền thoại. Mèo cầu tàu nhảy vui khi cá Hiếm/Huyền thoại cắn câu.
- **Tự câu & Thu nhập vắng (trần 8 giờ):** Mở sau 5 con cá; chặn đồng hồ lùi âm; chặn tự lưu đè mốc thời gian khi người chơi chưa bấm Nhận thưởng vắng; Tự câu cá Hiếm/Huyền thoại kéo mượt trong `~3.7–4.6s`.
- **3 tuyến nâng cấp (`data/balance.json`):** Cần, Dây, Mồi (Cấp 1–5).
- **Chụp cầu tàu PNG (Snapshot Pier):** Xuất ảnh sạch HUD/nút bấm (`1080×1920` dọc / `1600×900` ngang) kèm chữ ký theo đúng ngôn ngữ đang chọn.
- **Song ngữ EN ↔ VI trực tiếp:** Mặc định tiếng Anh, đổi live sang tiếng Việt đồng bộ cả tiêu đề trang, giao diện và ảnh chụp.
- **Lưu dữ liệu & mã di động (`LP1:...`):** Tự lưu `localStorage` + xuất/nhập mã Base64 có checksum (chịu được ngắt dòng khi dán từ chat).

### Nguồn gốc bản quyền sạch 100% (cho Cổng A)
- **Âm thanh:** 100% tự tổng hợp thời gian thực qua Web Audio API (`0 byte` file nhạc/âm thanh ngoài), tách 3 công tắc tắt/bật riêng (Nước & gió / Nhạc hộp đêm / Hiệu ứng).
- **Hình ảnh:** 100% tự vẽ bằng Canvas 2D + 3 icon PNG tự sinh bằng Pillow; `0` ảnh/font/CDN bên thứ ba; `0` mã quảng cáo hay theo dõi.

### Gói mở rộng (chưa tích hợp)
Bản nháp dữ liệu **15 loài cá mới + điểm câu thứ 2 (*Misty Lotus Cove / Bến Sen Sương Sớm*)** nằm riêng tại `MANG_KHAC\Game\LanternPier_ExpansionPack_Draft\`, chờ CEO Tí & Bon chốt sau playtest v0.1.1.
