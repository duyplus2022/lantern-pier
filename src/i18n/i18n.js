/**
 * i18n.js — All player-facing strings separated cleanly.
 * Default language: English (en). Ready-to-use Vietnamese (vi) toggle included.
 */

export const STRINGS = {
  en: {
    appTitle: 'Lantern Pier',
    appSubtitle: 'Cozy Idle Fishing',
    coins: 'Coins',
    lanterns: 'Lanterns',
    phaseDusk: 'Dusk',
    phaseTwilight: 'Twilight',
    phaseNight: 'Starlight',
    phaseDawn: 'First Light',

    btnHoldCast: 'Hold to Cast',
    btnReleaseCast: 'Release in Green!',
    btnCasting: 'Casting...',
    btnWaiting: 'Waiting...',
    btnBite: 'BITE! TAP NOW!',
    btnReelingCalm: 'Reeling In...',
    btnReelingHold: 'Hold to Pull',
    btnReelingEase: 'Ease Up!',
    btnAutoOn: 'Auto-Fish: ON',
    btnAutoOff: 'Auto-Fish: OFF',
    btnAutoLocked: 'Auto ({current}/{need})',
    btnUpgrades: 'Gear',
    btnCollection: 'Lanterns',
    btnSnapshot: 'Snapshot',
    btnSettings: 'Settings',

    hintIdle: 'Hold the button or water to cast your line',
    hintCharge: 'Release inside the emerald sweet zone for a gentle luck boost',
    hintWait: 'Watch the bobber... wait for the clear plunge',
    hintNibble: 'A soft nibble... hold steady',
    hintBite: 'Tap anywhere right now!',
    hintReelCalm: 'Calm waters — your catch is gliding in',
    hintReelTension: 'Hold to reel, release before the amber glow peaks',
    hintAutoActive: 'Auto-Fish is gently tending your line. Tap Cast anytime to fish manually.',

    toastSweetCast: 'Sweet Cast! Extra luck on this line.',
    toastMissedBite: 'The fish slipped back into the dusk.',
    toastSlippedBit: 'Easy does it — let the line breathe.',
    toastLanternHung: 'New lantern lit on your pier!',
    toastAutoUnlocked: 'Auto-Fish unlocked! You can now fish hands-free.',
    toastAutoToggleOn: 'Auto-Fish enabled — relaxing pace.',
    toastAutoToggleOff: 'Auto-Fish paused — manual control.',
    toastSnapshotSaved: 'Pier postcard saved as PNG!',
    toastSnapshotCancelled: 'Snapshot cancelled.',
    toastUpgradeBought: 'Upgraded {name} to Lv.{level}!',
    toastNotEnoughCoins: 'Need {cost} coins.',
    toastCodeCopied: 'Save code copied to clipboard.',
    toastCodeImported: 'Save restored! Welcome back to your pier.',
    toastCodeInvalid: 'Invalid save code. Please double-check and try again.',
    toastSaveReset: 'Pier reset to a quiet fresh dusk.',

    rarityCommon: 'Common',
    rarityUncommon: 'Uncommon',
    rarityRare: 'Rare',
    rarityLegendary: 'Legendary',

    modalCatchNewSpecies: 'NEW SPECIES',
    modalCatchNewRecord: 'NEW RECORD',
    modalCatchSize: '{cm} cm',
    modalCatchValue: '+{coins} coins',
    modalCatchKeepLantern: 'Keep & Hang Lantern (+{bonus} coins)',
    modalCatchKeepTrophy: 'Keep Trophy',
    modalCatchSell: 'Sell (+{coins} coins)',

    modalUpgradesTitle: 'Pier Gear',
    modalUpgradesSub: 'Steady upgrades for calmer nights and rarer lanterns.',
    upgradeRodName: 'Bamboo & Cedar Rod',
    upgradeRodDesc: 'Shorter wait, wider hook window, faster Auto-Fish.',
    upgradeLineName: 'Silk-Weave Line',
    upgradeLineDesc: 'Softer tension on Rare/Legendary fish & larger catches.',
    upgradeBaitName: 'Glow-Herb Bait',
    upgradeBaitDesc: 'Higher chance of Uncommon, Rare & Legendary fish + coin value.',
    upgradeLevel: 'Lv.{level}/5',
    upgradeMaxed: 'MAX',
    upgradeBuy: 'Upgrade ({cost})',

    modalCollectionTitle: 'Lantern Collection',
    modalCollectionSub: '{lit}/{total} lanterns lit on your pier',
    snapshotWatermark: 'LANTERN PIER  •  {lit}/{total} LANTERNS',
    snapshotShareText: 'My Lantern Pier ({lit}/{total} lanterns lit!)',
    collectionUndiscovered: 'Uncharted silhouette',
    collectionNeedsBait: 'Needs Bait Lv.{level}',
    collectionKeepHint: 'Keep your first catch of this species to hang its lantern.',
    collectionCaughtCount: 'Caught: {count}',
    collectionBestSize: 'Best: {cm} cm',
    collectionLitBadge: 'Lantern Lit',
    collectionUnlitBadge: 'Not Hung Yet',

    modalAwayTitle: 'While You Were Away',
    modalAwaySub: 'Away for {duration} (8h cozy cap)',
    modalAwaySummary: 'Your quiet line brought in {count} fish and +{coins} coins.',
    modalAwayNewLanterns: '+{count} new lantern(s) hung on the pier!',
    modalAwayClaim: 'Collect & Return to Pier',

    modalSettingsTitle: 'Settings & Save',
    settingsAudioTitle: 'Sound Layers (100% Synthesized Web Audio)',
    settingsAmbience: 'Water & Breeze Ambience',
    settingsMusic: 'Cozy Night Music Box',
    settingsSfx: 'Fishing & Lantern SFX',
    settingsLangTitle: 'Language',
    settingsSaveTitle: 'Portable Save Code (Base64)',
    settingsSaveHint: 'Saves automatically on this device. Export a code to move to another device.',
    settingsExportBtn: 'Generate & Copy Code',
    settingsImportBtn: 'Import Save Code',
    settingsImportPlaceholder: 'Paste your LP1:... save code here',
    settingsResetBtn: 'Reset Save Data',
    settingsResetConfirm: 'Tap again to confirm full reset',
    settingsClose: 'Close',
    settingsAbout: 'Lantern Pier v0.1 • Ultra-Chill Cozy • Offline-Ready • Zero Ads',

    companionExcited: 'Rare bite!',

    fish: {
      silver_minnow: { name: 'Silver Minnow', note: 'Shimmers like a dropped needle under pier light.' },
      harbor_perch: { name: 'Harbor Perch', note: 'A steady neighbor around old timber pilings.' },
      dusk_goby: { name: 'Dusk Goby', note: 'Prefers warm shallows when the sun dips low.' },
      pebble_bream: { name: 'Pebble Bream', note: 'Round, calm, and fond of quiet evenings.' },
      reed_loach: { name: 'Reed Loach', note: 'Slips gently through swaying lake grass.' },
      mist_sardine: { name: 'Mist Sardine', note: 'Travels in silver ribbons right after sunset.' },
      jade_carp: { name: 'Jade Carp', note: 'Carries the soft green tint of deep still water.' },
      amber_trout: { name: 'Amber Trout', note: 'Catches the last copper streak of dusk.' },
      willow_catfish: { name: 'Willow Catfish', note: 'Patient whiskers drifting beneath the dock.' },
      moss_sunfish: { name: 'Moss Sunfish', note: 'Bright as a tiny painted medallion.' },
      twilight_koi: { name: 'Twilight Koi', note: 'Said to appear where lanterns reflect clearest.' },
      violet_ribbonfish: { name: 'Violet Ribbonfish', note: 'Glides like silk through violet starlight.' },
      moonfin_tetra: { name: 'Moonfin Tetra', note: 'Its pale fins glow softly in moonlit ripples.' },
      lantern_arowana: { name: 'Lantern Arowana', note: 'Legend says its golden scales lit the first pier.' },
      starlight_sturgeon: { name: 'Starlight Sturgeon', note: 'An ancient river sovereign crowned in gold.' },
    },
  },

  vi: {
    appTitle: 'Lantern Pier',
    appSubtitle: 'Câu Cá Đèn Lồng Thư Giãn',
    coins: 'Xu',
    lanterns: 'Đèn lồng',
    phaseDusk: 'Hoàng hôn',
    phaseTwilight: 'Chạng vạng',
    phaseNight: 'Đêm sao',
    phaseDawn: 'Hừng sáng',

    btnHoldCast: 'Giữ để Quăng',
    btnReleaseCast: 'Thả ở vùng xanh!',
    btnCasting: 'Đang quăng...',
    btnWaiting: 'Đang chờ phao...',
    btnBite: 'CÁ CẮN! CHẠM NGAY!',
    btnReelingCalm: 'Đang kéo cá...',
    btnReelingHold: 'Giữ để kéo',
    btnReelingEase: 'Nhả nhẹ tay!',
    btnAutoOn: 'Tự câu: BẬT',
    btnAutoOff: 'Tự câu: TẮT',
    btnAutoLocked: 'Tự câu ({current}/{need})',
    btnUpgrades: 'Đồ câu',
    btnCollection: 'Đèn lồng',
    btnSnapshot: 'Chụp cầu',
    btnSettings: 'Cài đặt',

    hintIdle: 'Nhấn giữ nút hoặc mặt nước để quăng cần',
    hintCharge: 'Thả tay trong vùng xanh ngọc để tăng nhẹ vận may',
    hintWait: 'Ngắm phao nổi... chờ phao chìm rõ nhé',
    hintNibble: 'Cá nhấp nhẹ... chờ thêm chút nữa',
    hintBite: 'Chạm ngay bất kỳ đâu để giật cá!',
    hintReelCalm: 'Mặt nước êm ả — cá đang nhẹ nhàng lên bờ',
    hintReelTension: 'Giữ để kéo, nhả nhẹ trước khi thanh căng chuyển cam đỏ',
    hintAutoActive: 'Chế độ Tự câu đang chạy êm. Chạm nút quăng bất cứ lúc nào để tự tay câu.',

    toastSweetCast: 'Quăng đẹp! Tăng nhẹ cơ hội gặp cá hiếm.',
    toastMissedBite: 'Cá vừa lặn mất vào làn nước chiều.',
    toastSlippedBit: 'Nhả nhẹ tay chút để dây câu thở nhé.',
    toastLanternHung: 'Đã treo thêm 1 chiếc đèn lồng mới lên cầu tàu!',
    toastAutoUnlocked: 'Đã mở khóa Tự câu! Bạn có thể rảnh tay ngắm cầu tàu.',
    toastAutoToggleOn: 'Đã bật Tự câu — nhịp thư giãn.',
    toastAutoToggleOff: 'Đã tắt Tự câu — trở về câu tay.',
    toastSnapshotSaved: 'Đã lưu ảnh bưu thiếp cầu tàu (PNG)!',
    toastSnapshotCancelled: 'Đã hủy chia sẻ ảnh.',
    toastUpgradeBought: 'Đã nâng {name} lên cấp {level}!',
    toastNotEnoughCoins: 'Cần {cost} xu.',
    toastCodeCopied: 'Đã sao chép mã lưu vào bộ nhớ tạm.',
    toastCodeImported: 'Đã khôi phục dữ liệu! Chào mừng về cầu tàu.',
    toastCodeInvalid: 'Mã lưu không hợp lệ. Vui lòng kiểm tra lại.',
    toastSaveReset: 'Đã đặt lại cầu tàu về buổi hoàng hôn đầu tiên.',

    rarityCommon: 'Thường',
    rarityUncommon: 'Ít gặp',
    rarityRare: 'Hiếm',
    rarityLegendary: 'Huyền thoại',

    modalCatchNewSpecies: 'LOÀI MỚI',
    modalCatchNewRecord: 'KỶ LỤC MỚI',
    modalCatchSize: '{cm} cm',
    modalCatchValue: '+{coins} xu',
    modalCatchKeepLantern: 'Giữ & Treo Đèn (+{bonus} xu)',
    modalCatchKeepTrophy: 'Giữ Kỷ Niệm',
    modalCatchSell: 'Bán (+{coins} xu)',

    modalUpgradesTitle: 'Nâng Cấp Đồ Câu',
    modalUpgradesSub: 'Nâng cấp nhẹ nhàng cho những đêm êm và đèn lồng hiếm.',
    upgradeRodName: 'Cần Trúc & Tuyết Tùng',
    upgradeRodDesc: 'Chờ cá nhanh hơn, cửa sổ giật rộng hơn, Tự câu nhanh hơn.',
    upgradeLineName: 'Dây Lụa Mềm',
    upgradeLineDesc: 'Dịu độ căng khi gặp cá Hiếm/Huyền thoại & tăng kích cỡ cá.',
    upgradeBaitName: 'Mồi Thảo Dược Sáng',
    upgradeBaitDesc: 'Tăng tỉ lệ cá Ít gặp, Hiếm, Huyền thoại và giá bán xu.',
    upgradeLevel: 'Cấp {level}/5',
    upgradeMaxed: 'TỐI ĐA',
    upgradeBuy: 'Nâng ({cost} xu)',

    modalCollectionTitle: 'Bộ Sưu Tập Đèn Lồng',
    modalCollectionSub: 'Đã thắp {lit}/{total} chiếc đèn trên cầu tàu',
    snapshotWatermark: 'LANTERN PIER  •  {lit}/{total} ĐÈN LỒNG',
    snapshotShareText: 'Cầu tàu Lantern Pier của tôi ({lit}/{total} đèn lồng đã thắp!)',
    collectionUndiscovered: 'Bóng cá chưa khám phá',
    collectionNeedsBait: 'Cần Mồi cấp {level}',
    collectionKeepHint: 'Chọn Giữ ở lần câu đầu để treo đèn lồng của loài này.',
    collectionCaughtCount: 'Đã câu: {count}',
    collectionBestSize: 'Lớn nhất: {cm} cm',
    collectionLitBadge: 'Đã treo đèn',
    collectionUnlitBadge: 'Chưa treo đèn',

    modalAwayTitle: 'Khi Bạn Vắng Mặt',
    modalAwaySub: 'Vắng {duration} (trần 8 giờ thư giãn)',
    modalAwaySummary: 'Cần câu êm ả đã mang về {count} con cá và +{coins} xu.',
    modalAwayNewLanterns: '+{count} chiếc đèn lồng mới đã được treo lên cầu!',
    modalAwayClaim: 'Nhận & Về Cầu Tàu',

    modalSettingsTitle: 'Cài Đặt & Lưu Dữ Liệu',
    settingsAudioTitle: 'Âm Thanh Từng Lớp (100% Web Audio Tự Tổng Hợp)',
    settingsAmbience: 'Tiếng nước & gió chiều',
    settingsMusic: 'Nhạc hộp đêm thư giãn',
    settingsSfx: 'Hiệu ứng câu & chuông đèn',
    settingsLangTitle: 'Ngôn ngữ',
    settingsSaveTitle: 'Mã Lưu Di Động (Base64)',
    settingsSaveHint: 'Tự lưu trên thiết bị này. Xuất mã lưu khi muốn đổi máy.',
    settingsExportBtn: 'Tạo & Sao Chép Mã Lưu',
    settingsImportBtn: 'Nhập Mã Lưu',
    settingsImportPlaceholder: 'Dán mã LP1:... vào đây',
    settingsResetBtn: 'Xóa Dữ Liệu Chơi Lại',
    settingsResetConfirm: 'Chạm lần nữa để xác nhận xóa',
    settingsClose: 'Đóng',
    settingsAbout: 'Lantern Pier v0.1 • Ultra-Chill Cozy • Chơi Offline • Không Quảng Cáo',

    companionExcited: 'Cá hiếm!',

    fish: {
      silver_minnow: { name: 'Cá Tuế Bạc', note: 'Lấp lánh như tia sáng nhỏ dưới ánh đèn cầu.' },
      harbor_perch: { name: 'Cá Rô Bến Cảng', note: 'Người bạn quen quanh những cột gỗ cũ.' },
      dusk_goby: { name: 'Cá Bống Hoàng Hôn', note: 'Thích vùng nước nông ấm khi nắng vừa dịu.' },
      pebble_bream: { name: 'Cá Tráp Đá Cuội', note: 'Tròn trịa, hiền hòa trong buổi tối yên tĩnh.' },
      reed_loach: { name: 'Cá Chạch Sậy', note: 'Uốn lượn nhẹ qua khóm cỏ ven hồ.' },
      mist_sardine: { name: 'Cá Mòi Sương', note: 'Bơi thành dải bạc ngay sau hoàng hôn.' },
      jade_carp: { name: 'Cá Chép Ngọc', note: 'Mang sắc xanh ngọc dịu của làn nước sâu.' },
      amber_trout: { name: 'Cá Hồi Hổ Phách', note: 'Giữ lại vệt nắng đồng cuối cùng của chiều tà.' },
      willow_catfish: { name: 'Cá Trê Liễu Rủ', note: 'Kiên nhẫn lướt râu dưới gầm cầu gỗ.' },
      moss_sunfish: { name: 'Cá Thái Dương Rêu', note: 'Rực rỡ như một chiếc huy chương nhỏ.' },
      twilight_koi: { name: 'Cá Koi Chạng Vạng', note: 'Thường ghé nơi bóng đèn lồng soi rõ nhất.' },
      violet_ribbonfish: { name: 'Cá Đai Tím', note: 'Mềm như dải lụa dưới bầu trời sao tím.' },
      moonfin_tetra: { name: 'Cá Vây Trăng', note: 'Đôi vây phát ánh sáng dịu theo sóng nước.' },
      lantern_arowana: { name: 'Cá Rồng Đèn Lồng', note: 'Truyền thuyết kể vảy vàng nó thắp sáng cây cầu đầu tiên.' },
      starlight_sturgeon: { name: 'Cá Tầm Ánh Sao', note: 'Bậc cổ vương sông hồ khoác ánh sao vàng.' },
    },
  },
};

export class I18n {
  constructor(lang = 'en') {
    this.lang = STRINGS[lang] ? lang : 'en';
  }

  setLang(lang) {
    if (STRINGS[lang]) {
      this.lang = lang;
    }
  }

  t(key, params = null) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    let text = dict[key] ?? STRINGS.en[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{${k}}`, String(v));
      }
    }
    return text;
  }

  fishName(id) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.fish?.[id]?.name ?? STRINGS.en.fish?.[id]?.name ?? id;
  }

  fishNote(id) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.fish?.[id]?.note ?? STRINGS.en.fish?.[id]?.note ?? '';
  }

  rarityLabel(rarity) {
    const map = {
      common: 'rarityCommon',
      uncommon: 'rarityUncommon',
      rare: 'rarityRare',
      legendary: 'rarityLegendary',
    };
    return this.t(map[rarity] || 'rarityCommon');
  }

  formatDuration(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (this.lang === 'vi') {
      if (h > 0 && m > 0) return `${h} giờ ${m} phút`;
      if (h > 0) return `${h} giờ`;
      return `${Math.max(1, m)} phút`;
    }
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${Math.max(1, m)}m`;
  }
}
