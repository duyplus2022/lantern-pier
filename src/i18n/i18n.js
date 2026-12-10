/**
 * i18n.js — All player-facing strings separated cleanly (v0.3-dev: 3 spots, 45 species + lantern stories,
 * Daily Quests + Fish of the Day, Weather, Pier Decor, Badges, Rod/Bait Shop, Focus Timer, Lantern Festival, Lure).
 * Default language: English (en). Full Vietnamese (vi) toggle included with 100% key parity.
 */

export const STRINGS = {
  en: {
    appTitle: 'Lantern Pier',
    appSubtitle: 'Cozy Idle Fishing',
    coins: 'Coins',
    oil: 'Lantern Oil',
    lanterns: 'Lanterns',
    phaseDusk: 'Dusk',
    phaseTwilight: 'Twilight',
    phaseNight: 'Starlight',
    phaseDawn: 'First Light',

    weatherClear: 'Clear',
    weatherBreeze: 'Breeze',
    weatherMist: 'Mist',
    weatherRain: 'Light Rain',
    weatherNextHint: 'Next: {weather}',

    modeFloat: 'Float',
    modeLure: 'Lure',
    btnHoldCast: 'Hold to Cast',
    btnReleaseCast: 'Release in Green!',
    btnCasting: 'Casting...',
    btnWaiting: 'Waiting...',
    btnLureTap: 'Tap to Twitch ({done}/{total})',
    btnBite: 'BITE! TAP NOW!',
    btnReelingCalm: 'Reeling In...',
    btnReelingHold: 'Hold to Pull',
    btnReelingEase: 'Ease Up!',
    btnAutoOn: 'Auto: ON',
    btnAutoOff: 'Auto: OFF',
    btnAutoLocked: 'Auto ({current}/{need})',
    btnSpots: 'Spots',
    btnCamp: 'Shop',
    btnJournal: 'Journal',
    btnSnapshot: 'Cards',
    btnSettings: 'Settings',
    btnFocusShort: 'Focus',

    hintIdle: 'Hold the button or water to cast your line',
    hintIdleLure: 'Lure Mode: cast out, then tap gently on the amber pulse to attract rare fish',
    hintCharge: 'Release inside the emerald sweet zone for a gentle luck boost',
    hintWait: 'Watch the bobber... wait for the clear plunge',
    hintNibble: 'A soft nibble... hold steady',
    hintLureRetrieve: 'Tap gently as the golden ring shines — stopping simply reels back calmly',
    hintBite: 'Tap anywhere right now!',
    hintReelCalm: 'Calm waters — your catch is gliding in',
    hintReelTension: 'Hold to reel, release before the amber glow peaks',
    hintAutoActive: 'Auto-Fish is gently tending your line. Tap Cast anytime to fish manually.',
    hintFocusActive: 'Focus Timer {time} • Fishing quietly into your Focus Basket.',

    toastSweetCast: 'Sweet Cast! Extra luck on this line.',
    toastMissedBite: 'The fish slipped back into the dusk.',
    toastLureReturned: 'Lure glided calmly back to the pier.',
    toastSlippedBit: 'Easy does it — let the line breathe.',
    toastLanternHung: 'New lantern lit on your pier! (+1 Lantern Oil)',
    toastAutoUnlocked: 'Auto-Fish unlocked! You can now fish hands-free.',
    toastAutoToggleOn: 'Auto-Fish enabled — relaxing pace.',
    toastAutoToggleOff: 'Auto-Fish paused — manual control.',
    toastModeFloat: 'Switched to Float fishing (Ultra-Chill).',
    toastModeLure: 'Switched to Lure fishing (rhythmic retrieve, zero line snap).',
    toastSpotTraveled: 'Arrived at {spot}. Calm waters await.',
    toastWeatherChanged: 'Weather shifted to {weather}.',
    toastSnapshotSaved: 'Pier postcard saved as PNG!',
    toastPierCardSaved: 'Pier Card PNG saved!',
    toastSnapshotCancelled: 'Image share cancelled.',
    toastUpgradeBought: 'Upgraded {name} to Lv.{level}!',
    toastItemBought: 'Unlocked {name}!',
    toastItemEquipped: 'Equipped {name}.',
    toastDecorToggled: 'Updated pier decor: {name}.',
    toastQuestReady: 'Daily quest ready to claim!',
    toastQuestClaimed: 'Claimed +{coins} coins & +{oil} Lantern Oil!',
    toastBadgeUnlocked: 'Badge unlocked: {name} (+{oil} Oil)!',
    toastSeedApplied: 'Daily seed set to {seed} • Fish of the Day: {fish}',
    toastFocusStarted: 'Focus Timer started ({min} min). Quiet catches go to your basket.',
    toastFocusComplete: 'Focus session complete! Your cozy basket is ready.',
    toastFestivalOn: 'Lantern Festival preview ON — sky lanterns rise tonight!',
    toastFestivalOff: 'Lantern Festival preview OFF.',
    toastNotEnoughCoins: 'Need {cost} coins.',
    toastNotEnoughOil: 'Need {cost} Lantern Oil.',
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
    modalCatchFotd: 'FISH OF THE DAY',
    modalCatchSize: '{cm} cm',
    modalCatchValue: '+{coins} coins',
    modalCatchOilBonus: '+{oil} Oil',
    modalCatchKeepLantern: 'Keep & Hang Lantern (+{bonus} coins, +{oil} Oil)',
    modalCatchKeepTrophy: 'Keep Trophy',
    modalCatchSell: 'Sell (+{coins} coins)',

    modalSpotsTitle: 'Fishing Spots',
    modalSpotsSub: 'Switch docks anytime — each spot keeps its own 15 lanterns.',
    spotActiveBadge: 'Here Now',
    spotTravelBtn: 'Travel Here',
    spotLockedBadge: 'Locked',
    spotLanternsProgress: '{lit}/{total} lanterns',
    spotBonusSummary: '+{coins}% coins • +{rare}% rare',

    modalCampTitle: 'Pier Shop & Decor',
    modalCampSub: 'Gear upgrades, specialty rods & baits, and cosmetic pier decor.',
    tabUpgrades: 'Upgrades',
    tabGearShop: 'Rods & Baits',
    tabDecor: 'Pier Decor',
    upgradeRodName: 'Bamboo & Cedar Rod',
    upgradeRodDesc: 'Shorter wait, wider hook window, faster Auto-Fish.',
    upgradeLineName: 'Silk-Weave Line',
    upgradeLineDesc: 'Softer tension on Rare/Legendary fish & larger catches.',
    upgradeBaitName: 'Glow-Herb Bait',
    upgradeBaitDesc: 'Higher chance of Uncommon, Rare & Legendary fish + coin value.',
    upgradeLevel: 'Lv.{level}/5',
    upgradeMaxed: 'MAX',
    upgradeBuy: 'Upgrade ({cost})',
    shopRodsHeading: 'Fishing Rods (Visual + Light Perks)',
    shopBaitsHeading: 'Specialty Baits & Lures (Buy Once, Switch Anytime)',
    shopBuyCoins: '{cost} Coins',
    shopBuyOil: '{cost} Oil',
    shopEquip: 'Equip',
    shopEquipped: 'Equipped',
    decorCosmeticNote: 'Cosmetic only — zero power boost, visible on your pier & in Snapshots.',
    decorPropsHeading: 'Pier Furnishings',
    decorStringsHeading: 'Lantern String Palette',
    decorCatsHeading: 'Companion Pier Cat Coat',
    decorShow: 'Place',
    decorHide: 'Placed',

    modalJournalTitle: 'Lantern Journal',
    modalJournalSub: '{lit}/{total} lanterns lit at {spot} • All spots: {allLit}/{allTotal}',
    tabLanterns: 'Fish Log',
    tabDaily: 'Daily & Seed',
    tabVillage: 'Village',
    tabBadges: 'Badges',
    tabFestival: 'Festival',
    checkInTitle: 'Light First Lantern of the Day',
    checkInVisitPill: 'Visit Days: {days}',
    checkInDesc: 'Warm daily greeting (+{coins} coins & +{oil} Oil). Your Visit Days only grow — never reset when you skip a day.',
    checkInBtnReady: 'Light Today’s Lantern (+{coins} 🪙, +{oil} 🕯️)',
    checkInBtnDone: 'Today’s Lantern Lit ✓',
    toastCheckInDone: 'First lantern of Day {days} lit! (+{coins} coins, +{oil} Oil)',
    toastMilestoneUnlocked: 'Day {days} Return Gift unlocked: {item}!',
    toastCheckInReadyHint: 'Light Today’s Lantern is ready in Daily!',
    milestonesHeading: 'Return Visit Milestones (3 / 7 / 14 / 30 Days)',
    milestoneDayLabel: 'Day {days}',
    milestoneUnlockedTag: 'Unlocked',
    milestoneLockedTag: '{have}/{need}d',
    decorMilestoneLocked: 'Day {days} Visit Gift',

    villageRankHeading: 'Personal Pier Rank (Offline)',
    villageRankTier: 'Tier {tier}/{total} • Score {score}',
    rankTierShort: 'Tier {tier}/{total}',
    villageRankNext: 'Next: {next} ({score}/{target})',
    villageRankMax: 'Highest Pier Rank Reached!',
    villageStatsHeading: 'Personal Fishing Village Stats',
    statTotalFish: 'Total Fish Caught',
    statPlayTime: 'Total Playtime',
    statVisitDays: 'Visit Days (No Reset)',
    statBiggestCatch: 'Biggest Catch Record',
    villageRecordsHeading: 'Personal Record Book',
    recBiggest: 'Largest Catch',
    recRarest: 'Rarest Species',
    recMostCaught: 'Most-Caught Species',
    recBestSpot: 'Brightest Spot',
    recLanterns: 'Lanterns Lit',
    recFocus: 'Focus Sessions Completed',
    recCoins: 'Lifetime Coins Earned',
    recSpeciesCount: '{count} caught',
    villageSimNote: 'Simulated Atmosphere: Villagers strolling on the pier & the distant rowboat are 100% offline local animations — zero fake "online player" numbers.',
    villageOpenCardsBtn: 'Export Upgraded Pier Card (PNG + Link)',

    settingsShowVillagers: 'Ambient Pier Villagers (Simulated Offline)',
    settingsPrivacyTitle: 'Anonymous Day-2 Return Counter (V3)',
    settingsAnonCounter: 'Allow Anonymous Day-2 Return Count (Opt-out anytime)',
    settingsPrivacyDesc: 'Zero personal data, zero user/device ID, zero cookies. Stores only your first local calendar date to measure Day-2 return rate once a free aggregate counter endpoint is configured.',
    settingsPrivacyStatusClient: 'Status: Client ready — no endpoint configured yet (0 network calls sent).',
    settingsPrivacyStatusLive: 'Status: Endpoint active (aggregate anonymous day counter only).',
    settingsPrivacyStatusOff: 'Status: Opted out (0 events recorded or sent).',
    settingsPrivacyPayloadLabel: 'Exact anonymous payload preview:',
    toastAnonOn: 'Anonymous Day-2 counter enabled (0 personal data).',
    toastAnonOff: 'Anonymous Day-2 counter turned OFF.',
    toastVillagersOn: 'Simulated pier villagers shown.',
    toastVillagersOff: 'Simulated pier villagers hidden (quiet solo pier).',
    collectionUndiscovered: 'Uncharted silhouette',
    collectionNeedsBait: 'Needs Bait Lv.{level}',
    collectionWeatherHint: 'Bites in {weather}',
    collectionCaughtCount: 'Caught: {count}',
    collectionBestSize: 'Best: {cm} cm',
    collectionFirstCaught: 'First: {date}',
    collectionLitBadge: 'Lantern Lit',
    collectionUnlitBadge: 'Not Hung Yet',

    dailyHeading: 'Today’s Gentle Tasks (No Streaks, No Penalties)',
    dailyFotdHeading: 'Fish of the Day (+40% Coins & +2 Lantern Oil)',
    dailyFotdSpot: 'Found at: {spot}',
    dailyFotdCaught: 'Caught today!',
    dailyClaim: 'Claim',
    dailyClaimed: 'Claimed',
    dailySeedHeading: 'Offline Daily Challenge Seed',
    dailySeedDesc: 'Share this short code with friends so you both roll the exact same Fish of the Day offline.',
    dailySeedPlaceholder: 'e.g. LP-261202 or COZY7',
    dailySeedApply: 'Apply Seed',
    dailySeedReset: 'Today’s Default',

    badgesHeading: 'Cozy Achievements ({unlocked}/{total})',
    badgesSub: 'Each milestone unlocks at your own pace and rewards Lantern Oil.',
    badgeUnlocked: 'Unlocked',
    badgeLocked: 'In Progress',

    festivalHeading: 'Lantern Festival Night',
    festivalDesc: 'Seasonal sky lanterns float over the water with warm golden glow (+16% rare fish & +1 Oil on Fish of the Day). Runs offline automatically in festival seasons, or preview anytime below.',
    festivalStatusActive: 'Active Now (Sky Lanterns Rising)',
    festivalStatusOff: 'Off-Season (Preview Available Offline)',
    festivalToggleBtnOn: 'Turn Off Preview',
    festivalToggleBtnOff: 'Preview Festival Night',

    modalFocusTitle: 'Focus Timer (Pomodoro)',
    modalFocusSub: 'Work or study peacefully while your rod fishes quietly into a Focus Basket. Zero penalty if you stop early.',
    focusStart25: 'Start 25 min Focus',
    focusStart50: 'Start 50 min Focus',
    focusPause: 'Pause',
    focusResume: 'Resume',
    focusStop: 'Finish & Open Basket',
    focusBasketTitle: 'Focus Basket Ready',
    focusBasketSub: 'Quietly fished for {duration} ({count} fish)',
    focusBasketBonus: 'Full-session bonus: +{coins} coins & +{oil} Lantern Oil!',
    focusBasketClaim: 'Collect Basket & Return',

    modalCardsTitle: 'Postcard & Pier Card (Offline PNG)',
    modalCardsSub: 'Export clean PNGs with zero HUD — no server or account needed.',
    cardBtnSnapshot: 'Save Clean Pier Postcard (PNG)',
    cardBtnPierCard: 'Save Shareable Pier Card (PNG)',
    cardSnapshotDesc: 'Pure view of your lit lanterns, weather, decor, and cat.',
    cardPierCardDesc: 'Postcard + Personal Pier Rank, Visit Days, Playtime, Total Fish, Biggest Record & shareable game link.',
    snapshotWatermark: '{spot}  •  {lit}/{total} LANTERNS',
    snapshotShareText: 'My {spot} ({lit}/{total} lanterns lit!) — https://lanternpier.eu.cc',
    pierCardTitle: 'LANTERN PIER CARD',
    pierCardRank: 'Personal Pier Rank',
    pierCardLanterns: 'Lanterns Lit',
    pierCardVisits: 'Visit Days & Time',
    pierCardTotalFish: 'Total Fish Caught',
    pierCardBiggest: 'Biggest Catch',
    pierCardRarest: 'Rarest Catch',
    pierCardBadges: 'Badges',
    pierCardSeed: 'Daily Seed & Badges',
    pierCardVisitsFmt: '{days}d • {time}',
    pierCardShareLine: 'Play free offline: https://lanternpier.eu.cc',
    pierCardShareMsg: '{title} ({rank}) — {lanterns} lanterns • {days} visit days! Play free: https://lanternpier.eu.cc',
    pierCardNoneYet: 'Awaiting First Catch',
    cardQuickShareTitle: 'Quick Share Game Link',
    cardQuickShareDesc: 'Copy link or share your pier progress on Facebook / X.',
    cardBtnCopyLink: 'Copy Share Link',
    cardBtnShareFb: 'Share on Facebook',
    cardBtnShareX: 'Share on X',
    toastLinkCopied: 'Share link copied!',
    toastLinkCopyFail: 'Could not copy link automatically.',

    modalAwayTitle: 'While You Were Away',
    modalAwaySub: 'Away for {duration} (8h cozy cap)',
    modalAwaySummary: 'Your quiet line brought in {count} fish and +{coins} coins.',
    modalAwayNewLanterns: '+{count} new lantern(s) hung on the pier!',
    modalAwayClaim: 'Collect & Return to Pier',

    modalSettingsTitle: 'Settings & Save',
    settingsAudioTitle: 'Sound Layers (100% Synthesized Web Audio)',
    settingsAmbience: 'Water, Rain & Breeze Ambience',
    settingsMusic: 'Cozy Night Music Box',
    settingsSfx: 'Fishing & Lantern SFX',
    settingsPerfTitle: 'Visual & Mobile',
    settingsReduceEffects: 'Reduce Weather Particles (Battery / Low-End Phone)',
    settingsKeepAwake: 'Keep Screen Awake While Fishing (Wake Lock)',
    settingsKeepAwakeUnsupported: 'Keep Screen Awake (not supported on this browser)',
    toastWakeLockOn: 'Screen will stay awake while fishing.',
    toastWakeLockOff: 'Screen sleep now follows device setting.',
    settingsLangTitle: 'Language',
    settingsSaveTitle: 'Portable Save Code (Base64)',
    settingsSaveHint: 'Saves automatically on this device. Compatible with v0.1 & v0.2 save codes.',
    settingsExportBtn: 'Generate & Copy Code',
    settingsImportBtn: 'Import Save Code',
    settingsImportPlaceholder: 'Paste your LP1:... save code here',
    settingsResetBtn: 'Reset Save Data',
    settingsResetConfirm: 'Tap again to confirm full reset',
    settingsClose: 'Close',
    settingsAbout: 'Lantern Pier v0.3-dev • Preview Branch • Ultra-Chill Cozy • Offline-Ready • Zero Ads',

    companionExcited: 'Rare bite!',

    quests: {
      catch_any: 'Catch {target} fish at any spot',
      light_lantern: 'Light {target} new lantern on a pier',
      sweet_cast: 'Land {target} Sweet Casts in the emerald zone',
      catch_uncommon_plus: 'Catch {target} Uncommon (or rarer) fish',
      catch_rare_plus: 'Catch {target} Rare or Legendary fish',
      catch_weather: 'Catch {target} fish during Breeze, Mist, or Rain',
      catch_fotd: 'Catch today’s Fish of the Day',
      catch_lure: 'Catch {target} fish using Lure mode',
    },

    rods: {
      classic_bamboo: { name: 'Classic Bamboo Rod', desc: 'Balanced starter timber rod.' },
      lotus_drift_rod: { name: 'Lotus Drift Rod', desc: '-5% wait time, +4% rare chance, +60ms bite window.' },
      harbor_tide_rod: { name: 'Harbor Tide Rod', desc: '+12% rare chance in Rain/Mist, +90ms bite window.' },
      firefly_lure_rod: { name: 'Firefly Lure Rod', desc: '+16% Lure attraction, +6% rare chance, +120ms bite window.' },
    },

    baits: {
      glow_herb_standard: { name: 'Glow-Herb Standard', desc: 'Reliable soft-glow starter bait.' },
      dew_worm_bait: { name: 'Dew Worm Bait', desc: '+10% coins on Common/Uncommon catches.' },
      lotus_petal_bait: { name: 'Lotus Petal Bait', desc: '+25% Fish of the Day attraction & +8% rare chance.' },
      starlight_spinner: { name: 'Starlight Spinner', desc: '+12% rare chance, +20% Fish of the Day, +9% fish size.' },
    },

    decor: {
      props: {
        wooden_bench: { name: 'Cozy Cedar Bench', desc: 'A weathered wooden seat along the dock rail.' },
        tea_table: { name: 'Warm Tea Table', desc: 'A tiny lantern-lit table with a steaming teapot.' },
        flower_pot: { name: 'Moonflower Pot', desc: 'Pale blossoms glowing softly beside the post.' },
        fairy_string_lights: { name: 'Starlight Fairy Twinkle', desc: 'Delicate pinpoint lights draped above your pier.' },
        festival_banner: { name: 'Festival Paper Pennants', desc: 'Festive hand-painted slips fluttering in the breeze.' },
        wind_chime: { name: 'Bamboo Wind Chime', desc: 'Day 7 Return Gift — gentle bamboo chime swaying from the pier post.' },
        shrine_lantern: { name: 'Grand Stone Pier Lantern', desc: 'Day 30 Return Gift — carved warm stone lantern honoring loyal visits.' },
      },
      strings: {
        warm_amber: { name: 'Warm Amber Cord' },
        lotus_blossom: { name: 'Lotus Rose Glow' },
        harbor_teal: { name: 'Harbor Seafoam Glow' },
        jade_moon: { name: 'Jade Moon Glow' },
        dawn_peach: { name: 'Dawn Peach Glow (Day 3 Gift)' },
        starlight_indigo: { name: 'Starlight Indigo Glow (Day 14 Gift)' },
      },
      cats: {
        spot_default: { name: 'Local Pier Cat (Default)' },
        tuxedo: { name: 'Midnight Tuxedo Cat' },
        calico: { name: 'Autumn Calico Cat' },
        ginger: { name: 'Marmalade Ginger Cat' },
        moon_white: { name: 'Moonlight White Cat' },
      },
    },

    ranks: {
      driftwood_dock: 'Driftwood Starter',
      amber_pier: 'Amber Glow Keeper',
      twilight_harbor: 'Twilight Harbor Host',
      lotus_warden: 'Moonlit Cove Warden',
      lighthouse_master: 'Lighthouse Master',
      starlight_sovereign: 'Starlight Pier Legend',
    },

    badges: {
      first_lantern: { name: 'First Spark', desc: 'Hang your first lantern on any pier.' },
      spot_half_lit: { name: 'Warm Horizon', desc: 'Light 8 lanterns at a single fishing spot.' },
      spot_full_lit: { name: 'Pier of Fifteen', desc: 'Light all 15 lanterns at a single fishing spot.' },
      first_legendary: { name: 'River Legend', desc: 'Catch a Legendary species.' },
      seven_cozy_days: { name: 'Seven Quiet Evenings', desc: 'Visit the pier on 7 different days (no streak needed).' },
      daily_helper: { name: 'Gentle Routine', desc: 'Claim 3 Daily Quests.' },
      fotd_hunter: { name: 'Catch of the Day', desc: 'Reel in a Fish of the Day.' },
      rain_listener: { name: 'Rain Listener', desc: 'Catch 3 fish during Light Rain.' },
      mist_wanderer: { name: 'Mist Wanderer', desc: 'Catch 3 fish in silver Mist.' },
      cove_traveler: { name: 'Lotus Pilgrim', desc: 'Unlock Misty Lotus Cove.' },
      harbor_voyager: { name: 'Harbor Voyager', desc: 'Unlock Rainy Night Harbor.' },
      pier_decorator: { name: 'Pier Artisan', desc: 'Unlock your first cosmetic Pier Decor item.' },
      lure_artist: { name: 'Rhythmic Lure', desc: 'Catch 3 fish using Lure mode.' },
      deep_focus: { name: 'Calm Focus', desc: 'Complete a Focus Timer session.' },
      festival_guest: { name: 'Lantern Guest', desc: 'Catch a fish during a Lantern Festival night.' },
    },

    spots: {
      harbor_pier: {
        name: 'Lantern Pier',
        subtitle: 'Old Timber Harbor',
        desc: 'Your first quiet wooden dock where twilight settles softly across the harbor.',
        unlockHint: 'Starting dock — always open.',
        toastUnlocked: 'Lantern Pier is ready.',
      },
      misty_lotus_cove: {
        name: 'Misty Lotus Cove',
        subtitle: 'Moonlit Lotus Sanctuary',
        desc: 'A sheltered lily pond wrapped in silver mist, floating lotus pads, and drifting paper lanterns.',
        unlockHint: 'Light 8 lanterns at Lantern Pier or reach Bait Lv.3 to unlock this cove.',
        toastUnlocked: 'Misty Lotus Cove is now open! Travel anytime from Spots.',
      },
      rainy_night_harbor: {
        name: 'Rainy Night Harbor',
        subtitle: 'Lighthouse Stone Quay',
        desc: 'An old stone breakwater under soft sea rain, sweeping lighthouse beam, and moored boats.',
        unlockHint: 'Light 8 lanterns at Misty Lotus Cove, 16 total lanterns, or reach Bait Lv.4.',
        toastUnlocked: 'Rainy Night Harbor is now open! Travel anytime from Spots.',
      },
    },

    fish: {
      silver_minnow: { name: 'Silver Minnow', note: 'Shimmers like a dropped needle under pier light.', story: 'Its pale round lantern is often the very first spark hung by young pier keepers.' },
      harbor_perch: { name: 'Harbor Perch', note: 'A steady neighbor around old timber pilings.', story: 'Dock carpenters used its warm amber lantern to count high tides before clocks arrived.' },
      dusk_goby: { name: 'Dusk Goby', note: 'Prefers warm shallows when the sun dips low.', story: 'Its cozy clay-tinted lantern glows brightest just as the last gulls head home.' },
      pebble_bream: { name: 'Pebble Bream', note: 'Round, calm, and fond of quiet evenings.', story: 'Hung near the water steps, its teardrop glow softens the sound of lapping wakes.' },
      reed_loach: { name: 'Reed Loach', note: 'Slips gently through swaying lake grass.', story: 'When evening breezes bend the reeds, this slender lantern sways in exact rhythm.' },
      mist_sardine: { name: 'Mist Sardine', note: 'Travels in silver ribbons right after sunset.', story: 'Sailors say its silver-white lantern keeps damp harbor fog from hiding the dock.' },
      jade_carp: { name: 'Jade Carp', note: 'Carries the soft green tint of deep still water.', story: 'A lotus-shaped green lamp crafted to wish long, unhurried evenings upon the pier.' },
      amber_trout: { name: 'Amber Trout', note: 'Catches the last copper streak of dusk.', story: 'Its honey-green lantern holds the warmth of sunset long past midnight.' },
      willow_catfish: { name: 'Willow Catfish', note: 'Patient whiskers drifting beneath the dock.', story: 'Old fishers hang its tall seafoam lamp low so passing boats know the timber is safe.' },
      moss_sunfish: { name: 'Moss Sunfish', note: 'Bright as a tiny painted medallion.', story: 'Painted with leaf-green ink, its glow draws sleepy fireflies to the wooden rail.' },
      twilight_koi: { name: 'Twilight Koi', note: 'Said to appear where lanterns reflect clearest.', story: 'Violet silk stretched over cedar ribs turns dusk ripples into painted ribbons.' },
      violet_ribbonfish: { name: 'Violet Ribbonfish', note: 'Glides like silk through violet starlight.', story: 'Its tall lilac lantern stretches long shimmering reflections across calm midnight water.' },
      moonfin_tetra: { name: 'Moonfin Tetra', note: 'Its pale fins glow softly in misty ripples.', story: 'Only lit when mist or rain visits the harbor; its indigo shimmer calms restless nights.' },
      lantern_arowana: { name: 'Lantern Arowana', note: 'Legend says its golden scales lit the first pier.', story: 'An eight-pointed amber star lamp — the cherished centerpiece of the Old Timber Harbor.' },
      starlight_sturgeon: { name: 'Starlight Sturgeon', note: 'An ancient river sovereign crowned in gold.', story: 'Carved to honor the oldest resident of the bay; its golden star never flickers in wind.' },

      lotus_dace: { name: 'Lotus Dace', note: 'Darts beneath broad pink petals whenever a breeze ripples the pond.', story: 'Folded from blush rice paper, this small lamp smells faintly of dried tea leaves.' },
      cove_bitterling: { name: 'Cove Bitterling', note: 'A blush-finned neighbor that favors calm, lantern-warmed corners.', story: 'Its peach-cream teardrop lantern welcomes travelers stepping onto the curved arch dock.' },
      dew_rasbora: { name: 'Dew Rasbora', note: 'Glides in tiny jade schools as evening mist settles over the lilies.', story: 'Hung in clusters, its soft cream glow looks like morning dew caught in twilight.' },
      bamboo_chub: { name: 'Bamboo Chub', note: 'Rests peacefully beside submerged bamboo stakes near the arched dock.', story: 'Woven from thin bamboo strips, this tall lantern hums softly whenever wind passes.' },
      paper_bleak: { name: 'Paper Bleak', note: 'Translucent and pale, like a folded slip of lantern paper on water.', story: 'Children float wishes beside the cove whenever this bright ivory lamp is lit.' },
      rain_gudgeon: { name: 'Rain Gudgeon', note: 'Wakes gently whenever cool evening drizzle taps the lotus leaves.', story: 'Waxed paper protects its warm wick so gentle pond showers only make it brighter.' },
      celadon_gourami: { name: 'Celadon Gourami', note: 'Shines with the smooth glaze of antique tea pottery under dusk light.', story: 'Shaped like an opening lotus bud, casting a tranquil jade halo over the lily pads.' },
      silkfin_barbel: { name: 'Silkfin Barbel', note: 'Trails soft amber whiskers through the quiet shadows of the cove.', story: 'Trimmed with silk tassels that sway slowly above the still reflections of the pond.' },
      mossback_eel: { name: 'Mossback Eel', note: 'Weaves silently among lantern reflections and tangled lotus stems.', story: 'A slender cyan cylinder prized by night painters for its cool moonlit hue.' },
      copper_darter: { name: 'Copper Darter', note: 'Flashes like a warm penny skipping across deep teal ripples.', story: 'Its crisp mint-and-copper trim catches every gentle ripple around the bamboo posts.' },
      petal_betta: { name: 'Petal Betta', note: 'Unfurls flowing rose-violet fins that rival blooming night lotuses.', story: 'Layered with orchid petals pressed into paper — a jewel of the moonlit sanctuary.' },
      indigo_knifefish: { name: 'Indigo Knifefish', note: 'Slices through midnight mist without leaving a single sound behind.', story: 'Tall and silent, its deep violet beam illuminates drifting flower boats far offshore.' },
      cloud_koi: { name: 'Cloud Koi', note: 'Wears soft lilac and coral markings reminiscent of twilight clouds.', story: 'Appears only in mist or rain; its lavender lotus lamp feels like holding a piece of sky.' },
      crimson_lotus_dragonfish: { name: 'Crimson Lotus Dragonfish', note: 'A revered cove guardian whose lantern glow warms the whole lily pond.', story: 'A radiant crimson star lamp said to keep the lotus cove blooming through every season.' },
      moonveil_oarfish: { name: 'Moonveil Oarfish', note: 'A luminous ribbon of starlight seen only when the cove mist turns silver.', story: 'Its pale gold star lantern turns silver water into a mirror of the midnight constellations.' },

      harbor_anchovy: { name: 'Harbor Anchovy', note: 'Travels in silver arcs beneath the stone quay lamps.', story: 'A crisp frosted-glass lamp borrowed from old harbor rowboats.' },
      drizzle_smelt: { name: 'Drizzle Smelt', note: 'Rises to meet the first cool raindrops on the harbor swell.', story: 'Its droplet-shaped lantern gleams clearest when sea rain polishes the wet stones.' },
      pier_sculpin: { name: 'Pier Sculpin', note: 'Rests snugly beside mossy harbor bollards.', story: 'A sturdy brass-ringed round lamp that never minds salty ocean air.' },
      quay_mullet: { name: 'Quay Mullet', note: 'Patrols the quiet edge where harbor lanterns meet dark tide.', story: 'Tall and warm, hung by ferrymen to guide late evening passengers ashore.' },
      salt_herring: { name: 'Salt Herring', note: 'Flashes bright steel-blue whenever ocean breezes pick up.', story: 'Its cool blue-white lamp chimes softly against harbor ropes in salty wind.' },
      fog_sprat: { name: 'Fog Sprat', note: 'Glides in hushed ribbons whenever sea mist rolls past the breakwater.', story: 'A misty pearl lantern prized for cutting gently through coastal fog.' },
      squall_mackerel: { name: 'Squall Mackerel', note: 'Darts eagerly beneath rhythmic coastal showers.', story: 'Sea-glass cyan panes turn every raindrop on the harbor into tiny sparks.' },
      brass_rockfish: { name: 'Brass Rockfish', note: 'Shelters among warm-lit breakwater boulders.', story: 'Framed in aged harbor brass, casting a cozy cabin-like warmth on the dock.' },
      buoy_flounder: { name: 'Buoy Flounder', note: 'Listens to the distant harbor bell from the sandy shelf.', story: 'Its steady emerald teardrop lamp bobs in harmony with distant mooring buoys.' },
      tidal_seabass: { name: 'Tidal Seabass', note: 'Follows the slow evening tide past moored wooden sailboats.', story: 'A seafoam lotus lamp symbolizing safe return from calm coastal voyages.' },
      beacon_snapper: { name: 'Beacon Snapper', note: 'Glows coral-rose whenever the lighthouse beam sweeps overhead.', story: 'Its rose-violet lotus frame echoes the rotating lighthouse lantern across the bay.' },
      tempest_dragonet: { name: 'Tempest Dragonet', note: 'Dances in rain-dimpled water with electric sapphire fins.', story: 'Bites only during Light Rain; its sapphire lantern hums with peaceful storm-night magic.' },
      harbor_lantern_squid: { name: 'Harbor Lantern Squid', note: 'Pulses softly like a drifting underwater paper lamp.', story: 'Its luminous orchid cylinder mirrors the gentle bioluminescence of deep harbor water.' },
      lighthouse_emperor: { name: 'Lighthouse Emperor', note: 'A golden harbor sovereign drawn to warm coastal beacons.', story: 'An amber star lantern modeled after the historic brass lens of the breakwater lighthouse.' },
      eclipse_marlin: { name: 'Eclipse Marlin', note: 'A midnight voyager traced in gold across deep ocean swell.', story: 'The rarest harbor star lamp — its deep blue and gold shimmer crowns the stone quay.' },
    },
  },

  vi: {
    appTitle: 'Lantern Pier',
    appSubtitle: 'Câu Cá Đèn Lồng Thư Giãn',
    coins: 'Xu',
    oil: 'Dầu đèn',
    lanterns: 'Đèn lồng',
    phaseDusk: 'Hoàng hôn',
    phaseTwilight: 'Chạng vạng',
    phaseNight: 'Đêm sao',
    phaseDawn: 'Hừng sáng',

    weatherClear: 'Trời quang',
    weatherBreeze: 'Gió nhẹ',
    weatherMist: 'Sương mù',
    weatherRain: 'Mưa nhẹ',
    weatherNextHint: 'Sắp tới: {weather}',

    modeFloat: 'Phao',
    modeLure: 'Lure',
    btnHoldCast: 'Giữ để Quăng',
    btnReleaseCast: 'Thả ở vùng xanh!',
    btnCasting: 'Đang quăng...',
    btnWaiting: 'Đang chờ phao...',
    btnLureTap: 'Chạm giật Lure ({done}/{total})',
    btnBite: 'CÁ CẮN! CHẠM NGAY!',
    btnReelingCalm: 'Đang kéo cá...',
    btnReelingHold: 'Giữ để kéo',
    btnReelingEase: 'Nhả nhẹ tay!',
    btnAutoOn: 'Tự câu: BẬT',
    btnAutoOff: 'Tự câu: TẮT',
    btnAutoLocked: 'Tự câu ({current}/{need})',
    btnSpots: 'Điểm câu',
    btnCamp: 'Cửa hàng',
    btnJournal: 'Nhật ký',
    btnSnapshot: 'Thẻ & Ảnh',
    btnSettings: 'Cài đặt',
    btnFocusShort: 'Tập trung',

    hintIdle: 'Nhấn giữ nút hoặc mặt nước để quăng cần',
    hintIdleLure: 'Chế độ Lure: quăng xong chạm nhịp theo vòng sáng vàng để hút cá hiếm',
    hintCharge: 'Thả tay trong vùng xanh ngọc để tăng nhẹ vận may',
    hintWait: 'Ngắm phao nổi... chờ phao chìm rõ nhé',
    hintNibble: 'Cá nhấp nhẹ... chờ thêm chút nữa',
    hintLureRetrieve: 'Chạm nhẹ khi vòng vàng sáng — ngừng chạm dây sẽ tự thu êm không phạt',
    hintBite: 'Chạm ngay bất kỳ đâu để giật cá!',
    hintReelCalm: 'Mặt nước êm ả — cá đang nhẹ nhàng lên bờ',
    hintReelTension: 'Giữ để kéo, nhả nhẹ trước khi thanh căng chuyển cam đỏ',
    hintAutoActive: 'Chế độ Tự câu đang chạy êm. Chạm nút quăng bất cứ lúc nào để tự tay câu.',
    hintFocusActive: 'Hẹn giờ Tập trung {time} • Đang câu êm vào Giỏ Tập Trung.',

    toastSweetCast: 'Quăng đẹp! Tăng nhẹ cơ hội gặp cá hiếm.',
    toastMissedBite: 'Cá vừa lặn mất vào làn nước chiều.',
    toastLureReturned: 'Mồi Lure đã thu êm về cầu tàu.',
    toastSlippedBit: 'Nhả nhẹ tay chút để dây câu thở nhé.',
    toastLanternHung: 'Đã treo thêm 1 đèn lồng mới! (+1 Dầu đèn)',
    toastAutoUnlocked: 'Đã mở khóa Tự câu! Bạn có thể rảnh tay ngắm cầu tàu.',
    toastAutoToggleOn: 'Đã bật Tự câu — nhịp thư giãn.',
    toastAutoToggleOff: 'Đã tắt Tự câu — trở về câu tay.',
    toastModeFloat: 'Đã chuyển sang Câu Phao (êm ái mặc định).',
    toastModeLure: 'Đã chuyển sang Câu Lure (nhịp chạm nhẹ, không đứt dây).',
    toastSpotTraveled: 'Đã tới {spot}. Mặt nước êm ả đang chờ bạn.',
    toastWeatherChanged: 'Thời tiết chuyển sang {weather}.',
    toastSnapshotSaved: 'Đã lưu ảnh bưu thiếp cầu tàu (PNG)!',
    toastPierCardSaved: 'Đã lưu Thẻ Cầu Tàu (Pier Card PNG)!',
    toastSnapshotCancelled: 'Đã hủy chia sẻ ảnh.',
    toastUpgradeBought: 'Đã nâng {name} lên cấp {level}!',
    toastItemBought: 'Đã mở khóa {name}!',
    toastItemEquipped: 'Đã trang bị {name}.',
    toastDecorToggled: 'Đã cập nhật trang trí: {name}.',
    toastQuestReady: 'Có nhiệm vụ ngày đã xong — vào nhận thưởng nhé!',
    toastQuestClaimed: 'Đã nhận +{coins} xu & +{oil} Dầu đèn!',
    toastBadgeUnlocked: 'Mở huy hiệu: {name} (+{oil} Dầu đèn)!',
    toastSeedApplied: 'Đã đặt mã ngày {seed} • Cá của ngày: {fish}',
    toastFocusStarted: 'Đã bật Hẹn giờ Tập trung ({min} phút). Cá câu được sẽ gom vào giỏ.',
    toastFocusComplete: 'Hết giờ Tập trung! Giỏ cá thư giãn đã sẵn sàng.',
    toastFestivalOn: 'Đã bật trải nghiệm Lễ hội đèn lồng — hoa đăng bay sáng đêm nay!',
    toastFestivalOff: 'Đã tắt chế độ trải nghiệm Lễ hội đèn lồng.',
    toastNotEnoughCoins: 'Cần {cost} xu.',
    toastNotEnoughOil: 'Cần {cost} Dầu đèn.',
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
    modalCatchFotd: 'CÁ CỦA NGÀY',
    modalCatchSize: '{cm} cm',
    modalCatchValue: '+{coins} xu',
    modalCatchOilBonus: '+{oil} Dầu đèn',
    modalCatchKeepLantern: 'Giữ & Treo Đèn (+{bonus} xu, +{oil} Dầu)',
    modalCatchKeepTrophy: 'Giữ Kỷ Niệm',
    modalCatchSell: 'Bán (+{coins} xu)',

    modalSpotsTitle: 'Chọn Điểm Câu',
    modalSpotsSub: 'Chuyển bến bất cứ lúc nào — mỗi điểm có bộ 15 đèn lồng riêng.',
    spotActiveBadge: 'Đang ở đây',
    spotTravelBtn: 'Đến bến này',
    spotLockedBadge: 'Chưa mở',
    spotLanternsProgress: '{lit}/{total} đèn lồng',
    spotBonusSummary: '+{coins}% xu • +{rare}% cá hiếm',

    modalCampTitle: 'Cửa Hàng & Trang Trí',
    modalCampSub: 'Nâng cấp đồ câu, cần/mồi chuyên dụng và trang trí cầu tàu thẩm mỹ.',
    tabUpgrades: 'Nâng cấp',
    tabGearShop: 'Cần & Mồi',
    tabDecor: 'Trang trí',
    upgradeRodName: 'Cần Trúc & Tuyết Tùng',
    upgradeRodDesc: 'Chờ cá nhanh hơn, cửa sổ giật rộng hơn, Tự câu nhanh hơn.',
    upgradeLineName: 'Dây Lụa Mềm',
    upgradeLineDesc: 'Dịu độ căng khi gặp cá Hiếm/Huyền thoại & tăng kích cỡ cá.',
    upgradeBaitName: 'Mồi Thảo Dược Sáng',
    upgradeBaitDesc: 'Tăng tỉ lệ cá Ít gặp, Hiếm, Huyền thoại và giá bán xu.',
    upgradeLevel: 'Cấp {level}/5',
    upgradeMaxed: 'TỐI ĐA',
    upgradeBuy: 'Nâng ({cost} xu)',
    shopRodsHeading: 'Cần Câu Nhiều Loại (Dáng riêng + Buff nhẹ)',
    shopBaitsHeading: 'Mồi & Lure Chuyên Dụng (Mua 1 lần, đổi tự do)',
    shopBuyCoins: '{cost} Xu',
    shopBuyOil: '{cost} Dầu',
    shopEquip: 'Dùng',
    shopEquipped: 'Đang dùng',
    decorCosmeticNote: 'Thuần thẩm mỹ — không tăng sức mạnh, hiển thị trên cầu tàu & ảnh chụp.',
    decorPropsHeading: 'Vật Phẩm Cầu Tàu',
    decorStringsHeading: 'Màu Dây Đèn Lồng',
    decorCatsHeading: 'Bộ Lông Mèo Cầu Tàu',
    decorShow: 'Đặt lên',
    decorHide: 'Đang đặt',

    modalJournalTitle: 'Nhật Ký & Hoạt Động',
    modalJournalSub: 'Đã thắp {lit}/{total} đèn tại {spot} • Toàn bộ: {allLit}/{allTotal}',
    tabLanterns: 'Nhật ký cá',
    tabDaily: 'Ngày & Mã',
    tabVillage: 'Làng chài',
    tabBadges: 'Huy hiệu',
    tabFestival: 'Lễ hội',
    checkInTitle: 'Thắp Đèn Đầu Ngày',
    checkInVisitPill: 'Ngày ghé bến: {days}',
    checkInDesc: 'Lời chào ấm áp mỗi ngày (+{coins} xu & +{oil} Dầu đèn). Số Ngày ghé bến chỉ cộng dồn — KHÔNG reset khi bỏ ngày.',
    checkInBtnReady: 'Thắp Đèn Hôm Nay (+{coins} 🪙, +{oil} 🕯️)',
    checkInBtnDone: 'Đã Thắp Đèn Hôm Nay ✓',
    toastCheckInDone: 'Đã thắp đèn ngày ghé bến thứ {days}! (+{coins} xu, +{oil} Dầu đèn)',
    toastMilestoneUnlocked: 'Mở quà mốc {days} ngày ghé bến: {item}!',
    toastCheckInReadyHint: 'Bạn có thể Thắp Đèn Đầu Ngày trong mục Ngày & Mã!',
    milestonesHeading: 'Mốc Quay Lại (3 / 7 / 14 / 30 Ngày)',
    milestoneDayLabel: 'Mốc {days} ngày',
    milestoneUnlockedTag: 'Đã mở',
    milestoneLockedTag: '{have}/{need} ngày',
    decorMilestoneLocked: 'Quà mốc {days} ngày',

    villageRankHeading: 'Hạng Bến Cá Nhân (Offline)',
    villageRankTier: 'Bậc {tier}/{total} • Điểm {score}',
    rankTierShort: 'Bậc {tier}/{total}',
    villageRankNext: 'Kế tiếp: {next} ({score}/{target})',
    villageRankMax: 'Đã đạt Hạng Bến cao nhất!',
    villageStatsHeading: 'Thống Kê Làng Chài Cá Nhân',
    statTotalFish: 'Tổng Cá Câu Được',
    statPlayTime: 'Tổng Giờ Chơi',
    statVisitDays: 'Ngày Ghé Bến (Không reset)',
    statBiggestCatch: 'Kỷ Lục Cá Lớn Nhất',
    villageRecordsHeading: 'Sổ Kỷ Lục Cá Nhân',
    recBiggest: 'Cá lớn nhất từng câu',
    recRarest: 'Loài hiếm nhất',
    recMostCaught: 'Loài câu nhiều nhất',
    recBestSpot: 'Bến sáng đèn nhất',
    recLanterns: 'Tổng đèn đã thắp',
    recFocus: 'Phiên Tập trung hoàn thành',
    recCoins: 'Tổng xu đã kiếm',
    recSpeciesCount: '{count} con',
    villageSimNote: 'Không khí mô phỏng: Dân làng dạo bến & thuyền nan xa xa là hoạt ảnh giả lập 100% offline — không hiển thị số "người online" giả.',
    villageOpenCardsBtn: 'Xuất Thẻ Pier Card Nâng Cấp (PNG + Link)',

    settingsShowVillagers: 'Dân làng dạo bến sống động (Giả lập offline)',
    settingsPrivacyTitle: 'Đếm Quay Lại Ngày 2 Ẩn Danh (V3)',
    settingsAnonCounter: 'Cho phép đếm quay lại ngày 2 ẩn danh (Tắt bất cứ lúc nào)',
    settingsPrivacyDesc: 'Không dữ liệu cá nhân, không mã định danh người dùng/thiết bị, không cookie. Chỉ lưu ngày lịch đầu tiên trên máy để đo tỉ lệ quay lại ngày 2 khi gắn endpoint đếm tổng miễn phí.',
    settingsPrivacyStatusClient: 'Trạng thái: Bản client sẵn sàng — chưa gắn endpoint máy chủ (0 gói tin gửi ra ngoài).',
    settingsPrivacyStatusLive: 'Trạng thái: Endpoint đang bật (chỉ đếm tổng ẩn danh theo ngày).',
    settingsPrivacyStatusOff: 'Trạng thái: Đã tắt theo lựa chọn của bạn (0 sự kiện ghi/gửi).',
    settingsPrivacyPayloadLabel: 'Xem trước đúng gói dữ liệu ẩn danh:',
    toastAnonOn: 'Đã bật đếm quay lại ngày 2 ẩn danh (0 dữ liệu cá nhân).',
    toastAnonOff: 'Đã tắt đếm quay lại ngày 2 ẩn danh.',
    toastVillagersOn: 'Đã bật dân làng dạo bến (giả lập offline).',
    toastVillagersOff: 'Đã ẩn dân làng dạo bến (không gian yên tĩnh một mình).',
    collectionUndiscovered: 'Bóng cá chưa khám phá',
    collectionNeedsBait: 'Cần Mồi cấp {level}',
    collectionWeatherHint: 'Cắn khi {weather}',
    collectionCaughtCount: 'Đã câu: {count}',
    collectionBestSize: 'Kỷ lục: {cm} cm',
    collectionFirstCaught: 'Gặp đầu: {date}',
    collectionLitBadge: 'Đã treo đèn',
    collectionUnlitBadge: 'Chưa treo đèn',

    dailyHeading: 'Nhiệm Vụ Nhẹ Hôm Nay (Không chuỗi ngày, không phạt)',
    dailyFotdHeading: 'Cá Của Ngày (+40% Xu & +2 Dầu đèn)',
    dailyFotdSpot: 'Xuất hiện tại: {spot}',
    dailyFotdCaught: 'Đã câu hôm nay!',
    dailyClaim: 'Nhận',
    dailyClaimed: 'Đã nhận',
    dailySeedHeading: 'Thử Thách Hạt Giống Ngày (Offline)',
    dailySeedDesc: 'Gửi mã ngắn này cho bạn bè để cả hai cùng ra chung 1 Cá Của Ngày không cần máy chủ.',
    dailySeedPlaceholder: 'VD: LP-261202 hoặc CHILL7',
    dailySeedApply: 'Áp mã',
    dailySeedReset: 'Mặc định hôm nay',

    badgesHeading: 'Huy Hiệu Thành Tựu ({unlocked}/{total})',
    badgesSub: 'Mở nhẹ nhàng theo nhịp chơi riêng — mỗi huy hiệu tặng thêm Dầu đèn.',
    badgeUnlocked: 'Đã mở',
    badgeLocked: 'Đang tiến tới',

    festivalHeading: 'Đêm Lễ Hội Đèn Lồng',
    festivalDesc: 'Hoa đăng bay sáng trời đêm cùng ánh vàng ấm (+16% cá hiếm & +1 Dầu đèn khi câu Cá Của Ngày). Tự bật theo mùa lễ hội offline, hoặc bật trải nghiệm bất cứ lúc nào.',
    festivalStatusActive: 'Đang diễn ra (Hoa đăng bay đêm)',
    festivalStatusOff: 'Ngoài mùa lễ hội (Có thể bật trải nghiệm offline)',
    festivalToggleBtnOn: 'Tắt chế độ trải nghiệm',
    festivalToggleBtnOff: 'Bật trải nghiệm Đêm Lễ Hội',

    modalFocusTitle: 'Hẹn Giờ Tập Trung (Pomodoro)',
    modalFocusSub: 'Làm việc hoặc học êm ả trong lúc cần câu tự gom cá vào Giỏ Tập Trung. Dừng sớm hoàn toàn không phạt.',
    focusStart25: 'Bắt đầu 25 phút',
    focusStart50: 'Bắt đầu 50 phút',
    focusPause: 'Tạm dừng',
    focusResume: 'Tiếp tục',
    focusStop: 'Kết thúc & Mở giỏ',
    focusBasketTitle: 'Giỏ Tập Trung Đã Sẵn Sàng',
    focusBasketSub: 'Câu êm trong {duration} ({count} con cá)',
    focusBasketBonus: 'Thưởng trọn phiên: +{coins} xu & +{oil} Dầu đèn!',
    focusBasketClaim: 'Nhận Giỏ & Về Cầu Tàu',

    modalCardsTitle: 'Ảnh Bưu Thiếp & Pier Card (PNG Offline)',
    modalCardsSub: 'Xuất ảnh PNG sạch không nút bấm — chạy hoàn toàn offline, không cần máy chủ.',
    cardBtnSnapshot: 'Lưu Bưu Thiếp Cầu Tàu (PNG)',
    cardBtnPierCard: 'Lưu Thẻ Pier Card Tổng Kết (PNG)',
    cardSnapshotDesc: 'Khung cảnh thuần túy đèn lồng, thời tiết, đồ trang trí và mèo.',
    cardPierCardDesc: 'Bưu thiếp + Hạng bến cá nhân, Ngày ghé bến, Giờ chơi, Tổng cá, Kỷ lục lớn nhất & link game chia sẻ.',
    snapshotWatermark: '{spot}  •  {lit}/{total} ĐÈN LỒNG',
    snapshotShareText: '{spot} của tôi ({lit}/{total} đèn lồng đã thắp!) — https://lanternpier.eu.cc',
    pierCardTitle: 'THẺ CẦU ĐÈN LỒNG',
    pierCardRank: 'Hạng bến cá nhân',
    pierCardLanterns: 'Đèn đã thắp',
    pierCardVisits: 'Ngày ghé & Giờ chơi',
    pierCardTotalFish: 'Tổng cá đã câu',
    pierCardBiggest: 'Kỷ lục cá lớn nhất',
    pierCardRarest: 'Cá hiếm nhất',
    pierCardBadges: 'Huy hiệu',
    pierCardSeed: 'Mã ngày & Huy hiệu',
    pierCardVisitsFmt: '{days} ngày • {time}',
    pierCardShareLine: 'Chơi miễn phí offline: https://lanternpier.eu.cc',
    pierCardShareMsg: '{title} ({rank}) — {lanterns} đèn lồng • {days} ngày ghé bến! Chơi miễn phí: https://lanternpier.eu.cc',
    pierCardNoneYet: 'Chờ con cá đầu tiên',
    cardQuickShareTitle: 'Chia Sẻ Nhanh Link Game',
    cardQuickShareDesc: 'Sao chép đường dẫn hoặc chia sẻ nhanh lên Facebook / X.',
    cardBtnCopyLink: 'Sao chép link',
    cardBtnShareFb: 'Chia sẻ Facebook',
    cardBtnShareX: 'Chia sẻ lên X',
    toastLinkCopied: 'Đã sao chép link chia sẻ!',
    toastLinkCopyFail: 'Không tự sao chép được link trên trình duyệt này.',

    modalAwayTitle: 'Khi Bạn Vắng Mặt',
    modalAwaySub: 'Vắng {duration} (trần 8 giờ thư giãn)',
    modalAwaySummary: 'Cần câu êm ả đã mang về {count} con cá và +{coins} xu.',
    modalAwayNewLanterns: '+{count} chiếc đèn lồng mới đã được treo lên cầu!',
    modalAwayClaim: 'Nhận & Về Cầu Tàu',

    modalSettingsTitle: 'Cài Đặt & Lưu Dữ Liệu',
    settingsAudioTitle: 'Âm Thanh Từng Lớp (100% Web Audio Tự Tổng Hợp)',
    settingsAmbience: 'Tiếng nước, mưa & gió chiều',
    settingsMusic: 'Nhạc hộp đêm thư giãn',
    settingsSfx: 'Hiệu ứng câu & chuông đèn',
    settingsPerfTitle: 'Hiệu Năng & Điện Thoại',
    settingsReduceEffects: 'Giảm hiệu ứng mưa/sương (tiết kiệm pin / máy yếu)',
    settingsKeepAwake: 'Giữ sáng màn hình khi câu cá (Wake Lock)',
    settingsKeepAwakeUnsupported: 'Giữ sáng màn hình (trình duyệt chưa hỗ trợ)',
    toastWakeLockOn: 'Màn hình sẽ giữ sáng trong lúc bạn câu cá.',
    toastWakeLockOff: 'Màn hình tắt theo cài đặt mặc định của máy.',
    settingsLangTitle: 'Ngôn ngữ',
    settingsSaveTitle: 'Mã Lưu Di Động (Base64)',
    settingsSaveHint: 'Tự lưu trên máy. Tương thích ngược 100% mã lưu v0.1 & v0.2.',
    settingsExportBtn: 'Tạo & Sao Chép Mã Lưu',
    settingsImportBtn: 'Nhập Mã Lưu',
    settingsImportPlaceholder: 'Dán mã LP1:... vào đây',
    settingsResetBtn: 'Xóa Dữ Liệu Chơi Lại',
    settingsResetConfirm: 'Chạm lần nữa để xác nhận xóa',
    settingsClose: 'Đóng',
    settingsAbout: 'Lantern Pier v0.3-dev • Nhánh Thử Nghiệm • Ultra-Chill Cozy • Offline • Không Quảng Cáo',

    companionExcited: 'Cá hiếm!',

    quests: {
      catch_any: 'Câu {target} con cá ở bất kỳ điểm nào',
      light_lantern: 'Thắp {target} đèn lồng mới trên cầu tàu',
      sweet_cast: 'Quăng trúng vùng xanh {target} lần',
      catch_uncommon_plus: 'Câu {target} cá Ít gặp (trở lên)',
      catch_rare_plus: 'Câu {target} cá Hiếm hoặc Huyền thoại',
      catch_weather: 'Câu {target} con cá khi có Gió, Sương hoặc Mưa nhẹ',
      catch_fotd: 'Câu được Cá Của Ngày hôm nay',
      catch_lure: 'Câu {target} con cá bằng kỹ thuật Lure',
    },

    rods: {
      classic_bamboo: { name: 'Cần Trúc Cổ Điển', desc: 'Cần gỗ cân bằng, êm tay ngay từ đầu.' },
      lotus_drift_rod: { name: 'Cần Trúc Cánh Sen', desc: 'Giảm 5% thời gian chờ, +4% cá hiếm, +60ms cửa sổ giật.' },
      harbor_tide_rod: { name: 'Cần Thủy Triều Bến Cảng', desc: '+12% cá hiếm khi Mưa/Sương, +90ms cửa sổ giật.' },
      firefly_lure_rod: { name: 'Cần Lure Đom Đóm', desc: '+16% hút cá chế độ Lure, +6% cá hiếm, +120ms cửa sổ giật.' },
    },

    baits: {
      glow_herb_standard: { name: 'Mồi Thảo Dược Chuẩn', desc: 'Mồi phát sáng dịu đáng tin cậy.' },
      dew_worm_bait: { name: 'Mồi Trùng Sương', desc: '+10% xu cho cá Thường & Ít gặp.' },
      lotus_petal_bait: { name: 'Mồi Cánh Sen Đêm', desc: '+25% tỉ lệ gặp Cá Của Ngày & +8% cá hiếm.' },
      starlight_spinner: { name: 'Mồi Xoay Ánh Sao', desc: '+12% cá hiếm, +20% Cá Của Ngày, +9% kích cỡ cá.' },
    },

    decor: {
      props: {
        wooden_bench: { name: 'Ghế Gỗ Tuyết Tùng', desc: 'Chiếc ghế gỗ ấm đặt dọc thành cầu tàu.' },
        tea_table: { name: 'Bàn Trà Nhỏ', desc: 'Bàn thấp kèm ấm trà bốc khói dưới ánh đèn.' },
        flower_pot: { name: 'Chậu Hoa Trăng', desc: 'Chậu hoa nở đêm dịu mắt cạnh cột gỗ.' },
        fairy_string_lights: { name: 'Dây Đèn Sao Lấp Lánh', desc: 'Dải đèn chấm sao nhỏ giăng ngang cầu.' },
        festival_banner: { name: 'Dây Cờ Giấy Lễ Hội', desc: 'Những dải giấy vẽ tay bay nhẹ trong gió.' },
        wind_chime: { name: 'Chuông Gió Tre Cầu Tàu', desc: 'Quà mốc 7 ngày ghé bến — chuông tre đung đưa dưới xà cột gỗ.' },
        shrine_lantern: { name: 'Đèn Đá Cổ Đầu Bến', desc: 'Quà mốc 30 ngày ghé bến — đèn đá tỏa ánh vàng ấm bên lan can.' },
      },
      strings: {
        warm_amber: { name: 'Dây Hổ Phách Ấm' },
        lotus_blossom: { name: 'Ánh Hồng Cánh Sen' },
        harbor_teal: { name: 'Ánh Xanh Bến Cảng' },
        jade_moon: { name: 'Ánh Ngọc Trăng Khuya' },
        dawn_peach: { name: 'Ánh Đèn Đào Bình Minh (Quà 3 ngày)' },
        starlight_indigo: { name: 'Ánh Đèn Chàm Đêm Sao (Quà 14 ngày)' },
      },
      cats: {
        spot_default: { name: 'Mèo Bản Địa (Mặc định)' },
        tuxedo: { name: 'Mèo Đen Trắng Tuxedo' },
        calico: { name: 'Mèo Tam Thể Thu' },
        ginger: { name: 'Mèo Vàng Cam Ấm' },
        moon_white: { name: 'Mèo Trắng Ánh Trăng' },
      },
    },

    ranks: {
      driftwood_dock: 'Bến Gỗ Mới Lập',
      amber_pier: 'Người Giữ Đèn Chiều',
      twilight_harbor: 'Chủ Bến Chạng Vạng',
      lotus_warden: 'Người Gác Bến Sen',
      lighthouse_master: 'Thuyền Trưởng Hải Đăng',
      starlight_sovereign: 'Huyền Thoại Bến Đèn Sao',
    },

    badges: {
      first_lantern: { name: 'Tia Sáng Đầu Tiên', desc: 'Treo chiếc đèn lồng đầu tiên lên cầu tàu.' },
      spot_half_lit: { name: 'Chân Trời Ấm Áp', desc: 'Thắp 8 đèn lồng tại một điểm câu.' },
      spot_full_lit: { name: 'Cầu Mười Lăm Đèn', desc: 'Thắp trọn 15 đèn lồng tại một điểm câu.' },
      first_legendary: { name: 'Huyền Thoại Sông Nước', desc: 'Câu được 1 loài cá Huyền thoại.' },
      seven_cozy_days: { name: 'Bảy Buổi Chiều Êm', desc: 'Ghé cầu tàu đủ 7 ngày khác nhau (không cần liên tiếp).' },
      daily_helper: { name: 'Nhịp Sống Nhẹ Nhàng', desc: 'Hoàn thành và nhận 3 Nhiệm vụ ngày.' },
      fotd_hunter: { name: 'Gặp Đúng Duyên Ngày', desc: 'Câu được Cá Của Ngày.' },
      rain_listener: { name: 'Người Nghe Mưa Rơi', desc: 'Câu 3 con cá trong lúc Mưa nhẹ.' },
      mist_wanderer: { name: 'Khách Trong Sương Bạc', desc: 'Câu 3 con cá giữa làn Sương mù.' },
      cove_traveler: { name: 'Hành Trình Bến Sen', desc: 'Mở khóa điểm câu Bến Sen Sương Sớm.' },
      harbor_voyager: { name: 'Khách Hải Cảng Đêm', desc: 'Mở khóa điểm câu Hải Cảng Mưa Đêm.' },
      pier_decorator: { name: 'Người Chăm Cầu Tàu', desc: 'Mở khóa món trang trí cầu tàu đầu tiên.' },
      lure_artist: { name: 'Nhịp Lure Dịu Êm', desc: 'Câu 3 con cá bằng kỹ thuật Lure.' },
      deep_focus: { name: 'Tập Trung Bình Yên', desc: 'Hoàn thành trọn 1 phiên Hẹn giờ Tập trung.' },
      festival_guest: { name: 'Khách Đêm Hoa Đăng', desc: 'Câu cá trong Đêm Lễ Hội Đèn Lồng.' },
    },

    spots: {
      harbor_pier: {
        name: 'Cầu Đèn Lồng',
        subtitle: 'Bến Gỗ Hoàng Hôn',
        desc: 'Cây cầu gỗ yên tĩnh đầu tiên nơi ánh chiều buông chậm trên mặt vịnh.',
        unlockHint: 'Bến khởi đầu — luôn mở sẵn.',
        toastUnlocked: 'Cầu Đèn Lồng đã sẵn sàng.',
      },
      misty_lotus_cove: {
        name: 'Bến Sen Sương Sớm',
        subtitle: 'Đầm Sen Ánh Trăng',
        desc: 'Vịnh sen kín gió phủ sương bạc, lá sen nổi êm và hoa đăng trôi nhẹ giữa đêm.',
        unlockHint: 'Thắp đủ 8 đèn ở Cầu Đèn Lồng hoặc nâng Mồi cấp 3 để mở điểm câu này.',
        toastUnlocked: 'Đã mở Bến Sen Sương Sớm! Bạn có thể đổi điểm câu bất cứ lúc nào.',
      },
      rainy_night_harbor: {
        name: 'Hải Cảng Mưa Đêm',
        subtitle: 'Bến Đá Hải Đăng',
        desc: 'Bờ kè đá cổ dưới màn mưa biển nhẹ, tia hải đăng quét chậm và những con thuyền neo êm.',
        unlockHint: 'Thắp 8 đèn ở Bến Sen, đủ 16 đèn tổng, hoặc nâng Mồi cấp 4 để mở.',
        toastUnlocked: 'Đã mở Hải Cảng Mưa Đêm! Bạn có thể đến bến mới ngay từ Điểm câu.',
      },
    },

    fish: {
      silver_minnow: { name: 'Cá Tuế Bạc', note: 'Lấp lánh như tia sáng nhỏ dưới ánh đèn cầu.', story: 'Chiếc đèn tròn ánh bạc thường là đốm sáng đầu tiên mọi người giữ cầu tàu thắp lên.' },
      harbor_perch: { name: 'Cá Rô Bến Cảng', note: 'Người bạn quen quanh những cột gỗ cũ.', story: 'Thợ đóng cầu xưa hay treo chiếc đèn màu hổ phách này để nhìn mực nước thủy triều.' },
      dusk_goby: { name: 'Cá Bống Hoàng Hôn', note: 'Thích vùng nước nông ấm khi nắng vừa dịu.', story: 'Ánh đèn màu đất nung ấm dịu sáng rõ nhất khi đàn chim biển bay về tổ.' },
      pebble_bream: { name: 'Cá Tráp Đá Cuội', note: 'Tròn trịa, hiền hòa trong buổi tối yên tĩnh.', story: 'Treo gần bậc cầu gỗ, chiếc đèn giọt nước làm tiếng sóng vỗ như êm hơn.' },
      reed_loach: { name: 'Cá Chạch Sậy', note: 'Uốn lượn nhẹ qua khóm cỏ ven hồ.', story: 'Mỗi khi gió chiều lùa qua bờ sậy, chiếc đèn dáng thon lại đung đưa cùng nhịp.' },
      mist_sardine: { name: 'Cá Mòi Sương', note: 'Bơi thành dải bạc ngay sau hoàng hôn.', story: 'Người đi thuyền kể rằng ánh đèn trắng bạc này giúp bến gỗ luôn rõ giữa sương đêm.' },
      jade_carp: { name: 'Cá Chép Ngọc', note: 'Mang sắc xanh ngọc dịu của làn nước sâu.', story: 'Chiếc đèn hoa sen xanh ngọc gửi lời chúc cho những buổi tối dài thật yên ả.' },
      amber_trout: { name: 'Cá Hồi Hổ Phách', note: 'Giữ lại vệt nắng đồng cuối cùng của chiều tà.', story: 'Ánh đèn mật ong phảng phất hơi ấm hoàng hôn ngay cả khi trời đã quá nửa đêm.' },
      willow_catfish: { name: 'Cá Trê Liễu Rủ', note: 'Kiên nhẫn lướt râu dưới gầm cầu gỗ.', story: 'Các cụ câu xưa treo chiếc đèn cao ánh xanh biển thấp xuống để báo hiệu cọc cầu an toàn.' },
      moss_sunfish: { name: 'Cá Thái Dương Rêu', note: 'Rực rỡ như một chiếc huy chương nhỏ.', story: 'Tô bằng mực xanh lá rêu, ánh đèn dịu của nó hay kéo đom đóm về đậu bên lan can.' },
      twilight_koi: { name: 'Cá Koi Chạng Vạng', note: 'Thường ghé nơi bóng đèn lồng soi rõ nhất.', story: 'Lớp lụa tím căng trên khung tuyết tùng biến từng gợn sóng chiều thành dải lụa màu.' },
      violet_ribbonfish: { name: 'Cá Đai Tím', note: 'Mềm như dải lụa dưới bầu trời sao tím.', story: 'Chiếc đèn tím nhạt dáng cao trải vệt sáng dài mềm mại suốt mặt vịnh nửa đêm.' },
      moonfin_tetra: { name: 'Cá Vây Trăng', note: 'Đôi vây phát ánh sáng dịu theo sóng sương đêm.', story: 'Chỉ cắn khi có sương hoặc mưa; ánh chàm dịu của đèn giúp đêm muộn thêm tĩnh lặng.' },
      lantern_arowana: { name: 'Cá Rồng Đèn Lồng', note: 'Truyền thuyết kể vảy vàng nó thắp sáng cây cầu đầu tiên.', story: 'Chiếc đèn sao tám cánh màu hổ phách — báu vật trung tâm của Bến Gỗ Hoàng Hôn.' },
      starlight_sturgeon: { name: 'Cá Tầm Ánh Sao', note: 'Bậc cổ vương sông hồ khoác ánh sao vàng.', story: 'Chạm khắc để tưởng nhớ vị khách cổ xưa nhất vịnh; ánh sao vàng chẳng tắt trước gió.' },

      lotus_dace: { name: 'Cá Tuế Cánh Sen', note: 'Lẩn nhẹ dưới tán hoa hồng mỗi khi gió chiều khẽ lay mặt đầm.', story: 'Gấp từ giấy gió phớt hồng, chiếc đèn nhỏ thoảng mùi trà sen khô dịu nhẹ.' },
      cove_bitterling: { name: 'Cá Bươm Bướm Vịnh Sen', note: 'Chú cá vây phớt đào chuộng những góc nước ấm ánh đèn.', story: 'Chiếc đèn giọt nước màu đào đón bước chân đầu tiên lên cây cầu gỗ cong.' },
      dew_rasbora: { name: 'Cá Lòng Tong Sương', note: 'Bơi thành đàn xanh ngọc nhỏ khi sương tối bắt đầu chạm mặt lá.', story: 'Treo cạnh nhau, ánh kem dịu của nó giống hệt giọt sương đêm đọng trên lá sen.' },
      bamboo_chub: { name: 'Cá Chày Cọc Trúc', note: 'Thường nghỉ êm quanh những hàng cọc trúc dưới chân cầu cong.', story: 'Đan bằng nan trúc mảnh, chiếc đèn cao khe khẽ ngân nhẹ mỗi khi gió lướt qua.' },
      paper_bleak: { name: 'Cá Mương Giấy Gió', note: 'Mảnh mai và trong sáng như mảnh giấy đèn lồng khẽ trôi trên nước.', story: 'Mỗi khi chiếc đèn trắng ngà này sáng lên, người ta hay thả điều ước nhỏ xuống đầm.' },
      rain_gudgeon: { name: 'Cá Bống Mưa Chiều', note: 'Thức giấc nhẹ nhàng mỗi khi hạt mưa bụi rơi trên lá sen.', story: 'Phủ lớp sáp mỏng giữ bấc lửa ấm, mưa rơi càng đều ánh đèn lại càng trong trẻo.' },
      celadon_gourami: { name: 'Cá Sặc Men Ngọc', note: 'Ánh sắc xanh ngọc dịu như lớp men gốm trà cổ dưới đèn hoàng hôn.', story: 'Dáng búp sen chớm nở, tỏa quầng sáng xanh ngọc êm đềm trên mặt lá nổi.' },
      silkfin_barbel: { name: 'Cá Ngựa Vây Lụa', note: 'Khẽ lướt bộ râu hổ phách qua những khoảng bóng nước tĩnh lặng.', story: 'Viền tua lụa mềm đung đưa chậm rãi trên tấm gương phẳng lặng của vịnh sen.' },
      mossback_eel: { name: 'Lươn Lưng Rêu', note: 'Uốn mình lặng lẽ giữa bóng đèn lồng và những cuống sen dài.', story: 'Ống đèn xanh lam mảnh mai được người vẽ tranh đêm đặc biệt yêu thích.' },
      copper_darter: { name: 'Cá Phi Tiêu Đồng', note: 'Lóe lên như đồng xu ấm khẽ lướt ngang làn sóng xanh thẫm.', story: 'Viền đồng pha xanh bạc hà bắt sáng theo từng vòng sóng quanh hàng cọc trúc.' },
      petal_betta: { name: 'Cá Xiêm Cánh Hoa', note: 'Xòe đôi vây tím hồng mềm mại chẳng kém đóa sen nở đêm.', story: 'Ép cánh hoa lan vào giấy gió — viên ngọc dịu dàng của đầm sen ánh trăng.' },
      indigo_knifefish: { name: 'Cá Thác Lác Chàm', note: 'Lướt xuyên màn sương nửa đêm mà không để lại một tiếng động.', story: 'Dáng cao trầm mặc, vệt sáng tím chàm soi rõ những chiếc hoa đăng trôi xa bờ.' },
      cloud_koi: { name: 'Cá Koi Mây Tím', note: 'Khoác vảy tím nhạt pha san hô như dải mây cuối chân trời.', story: 'Chỉ ghé khi sương hoặc mưa buông xuống; chiếc đèn sen tím như giữ trọn mảnh mây chiều.' },
      crimson_lotus_dragonfish: { name: 'Cá Rồng Liên Hoa', note: 'Thần hộ đầm với ánh đèn đỏ ấm soi sáng cả mặt nước sen.', story: 'Ngọn đèn sao đỏ thắm được tin là giữ cho đầm sen nở dịu suốt bốn mùa.' },
      moonveil_oarfish: { name: 'Cá Mái Chèo Màn Trăng', note: 'Dải lụa ánh sao chỉ xuất hiện khi sương trên vịnh hóa bạc.', story: 'Chiếc đèn sao vàng nhạt biến mặt nước phủ sương thành bầu trời sao thứ hai.' },

      harbor_anchovy: { name: 'Cá Cơm Hải Cảng', note: 'Bơi thành vòng cung bạc dưới ánh đèn bến đá.', story: 'Chiếc đèn kính mờ mộc mạc mượn dáng từ đèn mũi thuyền chèo xưa.' },
      drizzle_smelt: { name: 'Cá Mòi Mưa Phùn', note: 'Ngước lên đón những giọt mưa biển đầu tiên trên mặt cảng.', story: 'Chiếc đèn giọt nước ánh lên rực rỡ nhất khi mưa làm bóng mượt bậc đá cảng.' },
      pier_sculpin: { name: 'Cá Bống Đá Cảng', note: 'Nằm êm cạnh những trụ buộc dây rêu phong.', story: 'Khung đồng tròn chắc chắn chẳng hề ngại hơi gió mặn ngoài khơi.' },
      quay_mullet: { name: 'Cá Đối Bờ Kè', note: 'Tuần tra dọc mép nước nơi ánh đèn gặp con sóng đêm.', story: 'Người lái đò treo chiếc đèn cao ấm này để đón chuyến khách muộn cập bến.' },
      salt_herring: { name: 'Cá Trích Gió Biển', note: 'Lóe ánh xanh thép mỗi khi gió biển thổi về bến.', story: 'Ánh đèn xanh trắng khẽ chạm dây neo vang lên nhịp gió biển dịu êm.' },
      fog_sprat: { name: 'Cá Nhâm Sương Biển', note: 'Lướt thành dải êm mỗi khi sương muối tràn qua đê chắn sóng.', story: 'Chiếc đèn trắng ngọc trai giúp ánh sáng xuyên dịu qua màn sương cảng.' },
      squall_mackerel: { name: 'Cá Thu Mưa Rào', note: 'Phóng nhẹ dưới nhịp mưa rơi đều trên mặt biển đêm.', story: 'Tấm kính xanh biển biến từng hạt mưa rơi trên cầu đá thành đốm sáng nhỏ.' },
      brass_rockfish: { name: 'Cá Mú Đồng Cổ', note: 'Trú mình bên những tảng đá chắn sóng hắt ánh đèn ấm.', story: 'Đóng khung đồng cũ của bến cảng, tỏa hơi ấm như ô cửa cabin thuyền gỗ.' },
      buoy_flounder: { name: 'Cá Bơn Phao Chuông', note: 'Lắng nghe tiếng chuông phao xa từ thềm cát tĩnh.', story: 'Chiếc đèn giọt ngọc bích khẽ nhịp nhàng cùng ánh phao neo ngoài vịnh.' },
      tidal_seabass: { name: 'Cá Chẽm Thủy Triều', note: 'Theo con nước tối lướt qua hàng thuyền buồm đang nghỉ.', story: 'Đèn sen xanh bọt biển mang lời chúc bình an cho mọi chuyến ra khơi.' },
      beacon_snapper: { name: 'Cá Hồng Hải Đăng', note: 'Ánh sắc san hô mỗi lần tia hải đăng quét ngang mặt vịnh.', story: 'Khung đèn sen tím hồng hòa nhịp cùng vòng quay chậm của ngọn hải đăng xa.' },
      tempest_dragonet: { name: 'Cá Rồng Nhỏ Mưa Đêm', note: 'Khiêu vũ giữa mặt nước lấm tấm mưa với đôi vây lam biếc.', story: 'Chỉ cắn khi Mưa nhẹ; ánh đèn lam sâu ngân lên nét phép màu êm đềm của đêm mưa.' },
      harbor_lantern_squid: { name: 'Mực Đèn Lồng Cảng', note: 'Nhấp nháy dịu dàng như chiếc hoa đăng trôi dưới làn nước sâu.', story: 'Ống đèn tím lan phản chiếu ánh phát quang tự nhiên của vùng nước cảng đêm.' },
      lighthouse_emperor: { name: 'Cá Hoàng Đế Hải Đăng', note: 'Vị vua biển ánh vàng tìm về phía ngọn đèn bờ kè.', story: 'Chiếc đèn sao hổ phách mô phỏng thấu kính đồng cổ của tháp hải đăng đá.' },
      eclipse_marlin: { name: 'Cá Cờ Nhật Thực', note: 'Lữ khách nửa đêm viền chỉ vàng lướt qua con sóng sẫm.', story: 'Chiếc đèn sao hiếm nhất hải cảng — ánh xanh đêm pha vàng đội vương miện cho bến đá.' },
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

  weatherLabel(weatherId) {
    const map = {
      clear: 'weatherClear',
      breeze: 'weatherBreeze',
      mist: 'weatherMist',
      rain: 'weatherRain',
    };
    return this.t(map[weatherId] || 'weatherClear');
  }

  questText(type, target) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    const tpl = dict.quests?.[type] ?? STRINGS.en.quests?.[type] ?? type;
    return tpl.replaceAll('{target}', String(target));
  }

  rodField(id, field) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.rods?.[id]?.[field] ?? STRINGS.en.rods?.[id]?.[field] ?? id;
  }

  baitField(id, field) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.baits?.[id]?.[field] ?? STRINGS.en.baits?.[id]?.[field] ?? id;
  }

  decorField(category, id, field = 'name') {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.decor?.[category]?.[id]?.[field] ?? STRINGS.en.decor?.[category]?.[id]?.[field] ?? id;
  }

  badgeField(id, field) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.badges?.[id]?.[field] ?? STRINGS.en.badges?.[id]?.[field] ?? id;
  }

  rankName(rankId) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.ranks?.[rankId] ?? STRINGS.en.ranks?.[rankId] ?? rankId;
  }

  spotField(spotId, field) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.spots?.[spotId]?.[field] ?? STRINGS.en.spots?.[spotId]?.[field] ?? spotId;
  }

  spotName(spotId) {
    return this.spotField(spotId, 'name');
  }

  fishName(id) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.fish?.[id]?.name ?? STRINGS.en.fish?.[id]?.name ?? id;
  }

  fishNote(id) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.fish?.[id]?.note ?? STRINGS.en.fish?.[id]?.note ?? '';
  }

  fishStory(id) {
    const dict = STRINGS[this.lang] || STRINGS.en;
    return dict.fish?.[id]?.story ?? STRINGS.en.fish?.[id]?.story ?? '';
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

  formatDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
