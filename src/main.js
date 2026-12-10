/**
 * main.js — Lantern Pier v0.3-dev (Unreleased Preview Branch) entry point.
 * Wires Data JSON (balance + 45 fish + 3 spots + weather + shop + decor + badges) +
 * Adapters (Storage v3 / NoopAds / NoopBilling / Share) + SoundEngine + WeatherSystem +
 * DailySystem + BadgeSystem + FocusTimer + FestivalSystem + FishingEngine + PierRenderer + PWA.
 */

import {
  DEFAULT_SPOT_ID,
  LocalStorageAdapter,
  createDefaultSave,
  getSpotLanterns,
  inferSpotForSpecies,
} from './adapters/StorageAdapter.js';
import { NoopAdsAdapter } from './adapters/AdsAdapter.js';
import { NoopBillingAdapter } from './adapters/BillingAdapter.js';
import { WebShareAdapter } from './adapters/ShareAdapter.js';
import { WakeLockAdapter } from './adapters/WakeLockAdapter.js';
import { AnonymousRetentionAdapter } from './adapters/AnonymousRetentionAdapter.js';
import { resolvePortal, portalSafeText, portalBrandLine } from './platform/PortalConfig.js';
import { I18n } from './i18n/i18n.js';
import { SoundEngine } from './audio/SoundEngine.js';
import {
  calculateOfflineEarnings,
  getFishForSpot,
  getNextUpgrade,
  isSpotUnlocked,
  rollFishCatch,
  syncUnlockedSpots,
} from './core/Economy.js';
import { FishingEngine, PHASE } from './core/FishingEngine.js';
import {
  RETURN_MILESTONES,
  applyChallengeSeed,
  claimDailyQuest,
  getVisitDaysCount,
  isCheckedInToday,
  performDailyCheckIn,
  recordDailyProgress,
  syncDailyState,
  syncReturnMilestones,
} from './core/DailySystem.js';
import { computeVillageStats, formatPlayHours } from './core/VillageStats.js';
import { WeatherSystem } from './core/WeatherSystem.js';
import { evaluateBadges } from './core/BadgeSystem.js';
import { FocusTimer } from './core/FocusTimer.js';
import { isFestivalActive } from './core/FestivalSystem.js';
import { PierRenderer } from './render/PierRenderer.js';
import { RARITY_COLORS, drawFishIllustration } from './render/FishArt.js';

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
  }
  return res.json();
}

async function boot() {
  const [balance, fishList, spots, weatherList, shopData, decorData, badgesList] = await Promise.all([
    loadJson('./data/balance.json'),
    loadJson('./data/fish.json'),
    loadJson('./data/spots.json'),
    loadJson('./data/weather.json'),
    loadJson('./data/shop.json'),
    loadJson('./data/decor.json'),
    loadJson('./data/badges.json'),
  ]);
  const spotsMap = new Map(spots.map((s) => [s.id, s]));
  const fishMap = new Map(fishList.map((f) => [f.id, f]));

  // Platform adapters (M1-M4 strictly OFF via Noop adapters)
  const storage = new LocalStorageAdapter();
  const ads = new NoopAdsAdapter();
  const billing = new NoopBillingAdapter();
  const share = new WebShareAdapter();
  await Promise.all([ads.initialize(), billing.initialize()]);

  const nowMs = Date.now();
  let state = storage.load(nowMs) || createDefaultSave(nowMs);
  syncUnlockedSpots(spots, state);
  syncDailyState(state, fishList, nowMs);
  syncReturnMilestones(state);

  // V3 Anonymous Day-2 return counter (zero PII, zero IDs, zero network calls until endpoint configured)
  // Portal presets can switch the network part off entirely (e.g. CrazyGames until policy is confirmed).
  const portal = resolvePortal();
  const anonRetention = new AnonymousRetentionAdapter({
    endpointUrl: portal.anonRetention ? balance.anonymousRetention?.endpointUrl || '' : '',
    appVersion: balance.anonymousRetention?.appVersion || '0.3.1-dev',
  });
  anonRetention.evaluateAndReport({
    enabled: state.settings.allowAnonymousDay2Counter !== false,
    nowMs,
  }).catch(() => {});

  const i18n = new I18n(state.settings.lang);
  const sound = new SoundEngine(state.settings);
  sound.setSpotAudio(spotsMap.get(state.activeSpotId));
  sound.bindLifecycle();

  const wakeLock = new WakeLockAdapter({
    enabled: state.settings.keepScreenAwake !== false,
  });
  wakeLock.bindLifecycle();
  if (state.settings.keepScreenAwake !== false) {
    wakeLock.acquire();
  }

  // DOM elements
  const canvas = document.getElementById('game-canvas');
  const coinsEl = document.getElementById('coins-value');
  const oilEl = document.getElementById('oil-value');
  const lanternsEl = document.getElementById('lanterns-value');
  const phaseEl = document.getElementById('phase-label');
  const hudFocusEl = document.getElementById('hud-focus');
  const focusValueEl = document.getElementById('focus-value');
  const hintEl = document.getElementById('hint-line');
  const btnPrimary = document.getElementById('btn-primary');
  const btnModeToggle = document.getElementById('btn-mode-toggle');
  const lblMode = document.getElementById('lbl-mode');
  const btnAuto = document.getElementById('btn-auto');
  const lblAuto = document.getElementById('lbl-auto');
  const btnSpots = document.getElementById('btn-spots');
  const lblSpots = document.getElementById('lbl-spots');
  const btnCamp = document.getElementById('btn-camp');
  const lblCamp = document.getElementById('lbl-camp');
  const btnJournal = document.getElementById('btn-journal');
  const lblJournal = document.getElementById('lbl-journal');
  const btnSnapshot = document.getElementById('btn-snapshot');
  const lblSnapshot = document.getElementById('lbl-snapshot');
  const btnDailyQuick = document.getElementById('btn-daily-quick');
  const btnFocusQuick = document.getElementById('btn-focus-quick');
  const btnSettings = document.getElementById('btn-settings');
  const btnMuteQuick = document.getElementById('btn-mute-quick');
  const toastContainer = document.getElementById('toast-container');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalCard = document.getElementById('modal-card');

  let activeModal = null;
  let resetConfirmArmed = false;

  const renderer = new PierRenderer(canvas, fishList, balance, spots, shopData, decorData);
  renderer.brandLine = portalBrandLine(portal);
  const handleViewportResize = () => renderer.resize(Boolean(state.settings.reduceEffects));
  handleViewportResize();
  window.addEventListener('resize', handleViewportResize);
  window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleViewportResize);
  }

  function getActiveSpot() {
    return spotsMap.get(state.activeSpotId) || spots[0];
  }

  function getFestivalStatus() {
    return isFestivalActive(balance, state, Date.now());
  }

  const weatherSystem = new WeatherSystem(weatherList, {
    initialWeatherId: 'clear',
    onChange(nextWeather) {
      sound.setWeatherAudio(nextWeather);
      showToast(i18n.t('toastWeatherChanged', { weather: `${nextWeather.icon} ${i18n.weatherLabel(nextWeather.id)}` }));
      syncHud();
    },
  });
  sound.setWeatherAudio(weatherSystem.getCurrent());

  function persistState({ force = false } = {}) {
    if (!force && activeModal === 'away') return;
    state.lastActiveTs = Date.now();
    storage.save(state);
  }

  function syncDocumentLocale() {
    document.documentElement.lang = i18n.lang;
    document.title = `${i18n.t('appTitle')} — ${i18n.t('appSubtitle')}`;
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastContainer.appendChild(el);
    while (toastContainer.children.length > 3) {
      toastContainer.firstChild.remove();
    }
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function closeModal() {
    activeModal = null;
    resetConfirmArmed = false;
    modalBackdrop.classList.add('hidden');
    modalCard.className = 'modal-card';
    modalCard.innerHTML = '';
  }

  function openModal(type, extraClass = '') {
    activeModal = type;
    resetConfirmArmed = false;
    modalCard.className = `modal-card ${extraClass}`.trim();
    modalBackdrop.classList.remove('hidden');
  }

  function checkAndNotifyBadges() {
    const unlocked = evaluateBadges(state, badgesList, fishList, Date.now());
    for (const b of unlocked) {
      sound.playLanternHang();
      showToast(i18n.t('toastBadgeUnlocked', { name: i18n.badgeField(b.id, 'name'), oil: b.rewardOil || 0 }));
    }
    return unlocked;
  }

  /**
   * SINGLE SOURCE OF TRUTH for the personal Pier Rank shown anywhere in the UI
   * (Village tab rank card AND exported Pier Card). Badges are synced first so the
   * score never lags behind unlocked milestones, then the same rank object + the
   * same localized tier label are reused by every surface.
   */
  function getPierRankView() {
    checkAndNotifyBadges();
    const vs = computeVillageStats(state, fishList, spots, badgesList);
    const rk = vs.rank;
    const title = i18n.rankName(rk.id);
    const tierLabel = i18n.t('rankTierShort', { tier: rk.tier, total: rk.totalTiers });
    return {
      vs,
      rk,
      title,
      tierLabel,
      cardValue: `${title} \u2022 ${tierLabel}`,
    };
  }

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop && activeModal !== 'catch' && activeModal !== 'away' && activeModal !== 'focusBasket') {
      closeModal();
    }
  });

  // Focus Timer (Priority 2 — Variant C Pomodoro)
  const focusTimer = new FocusTimer({
    balance,
    onTick() {
      syncHud();
    },
    onCatch() {
      syncHud();
    },
    onComplete(summary) {
      sound.playFocusComplete();
      showToast(i18n.t('toastFocusComplete'));
      renderFocusBasketModal(summary);
      syncHud();
    },
  });

  function rollQuietFocusCatch() {
    const activeSpot = getActiveSpot();
    const c = rollFishCatch(fishList, balance, state, {
      sweetCast: false,
      spot: activeSpot,
      weather: weatherSystem.getCurrent(),
      shop: shopData,
      festivalActive: getFestivalStatus().active,
      fotdSpeciesId: state.daily?.fotdSpeciesId || '',
    });
    const ex = state.collection[c.species.id];
    const hungLantern = !ex || !ex.kept;
    const coinsGained = hungLantern ? c.discoveryBonus : c.sellCoins;
    return {
      species: c.species,
      speciesId: c.species.id,
      spotId: c.spotId,
      cm: c.cm,
      coinsGained,
      hungLantern,
      weatherId: c.weatherId,
      isFotd: c.isFotd,
      festivalActive: c.festivalActive,
    };
  }

  const engine = new FishingEngine({
    fishList,
    balance,
    spots,
    shop: shopData,
    state,
    getWeather: () => weatherSystem.getCurrent(),
    isFestivalActiveFn: () => getFestivalStatus().active,
    onEvent(type, payload) {
      switch (type) {
        case 'cast':
          sound.playCast(payload.isSweet);
          if (payload.isSweet) {
            showToast(i18n.t('toastSweetCast'));
            const ready = recordDailyProgress(state, { kind: 'cast', isSweet: true });
            if (ready.length > 0) showToast(i18n.t('toastQuestReady'));
          }
          break;
        case 'bobberLanded':
          sound.playPlop();
          renderer.spawnRipple(payload.targetRatio, 1.1);
          break;
        case 'lureTwitch':
          sound.playLureTwitch(payload.isSweet);
          renderer.spawnRipple(payload.targetRatio, payload.isSweet ? 1.3 : 0.85);
          syncHud();
          break;
        case 'lureReturned':
          sound.playSoftMiss();
          showToast(i18n.t('toastLureReturned'));
          break;
        case 'nibble':
          sound.playNibble();
          renderer.spawnRipple(payload.targetRatio, 0.7);
          break;
        case 'bite':
          sound.playBite(payload.isRare);
          renderer.spawnRipple(payload.targetRatio, payload.isRare ? 2.1 : 1.5);
          if (payload.isRare) {
            renderer.triggerCatExcitement();
          }
          break;
        case 'missedBite':
          sound.playSoftMiss();
          showToast(i18n.t('toastMissedBite'));
          break;
        case 'reelTick':
          sound.playReelTick();
          break;
        case 'tensionSlip':
          sound.playSoftMiss();
          showToast(i18n.t('toastSlippedBit'));
          break;
        case 'caught':
          sound.playCatch(payload.species.rarity);
          renderCatchModal(payload);
          break;
        case 'catchResolved': {
          const ready = recordDailyProgress(state, {
            kind: 'catch',
            hungNewLantern: payload.hungNewLantern,
            rarity: payload.caught.species.rarity,
            weatherId: payload.caught.weatherId,
            isFotd: payload.caught.isFotd,
            fishingMode: payload.caught.lureMode ? 'lure' : 'float',
          });
          if (payload.hungNewLantern) {
            sound.playLanternHang();
            renderer.triggerNewLanternFlash();
            showToast(i18n.t('toastLanternHung'));
          } else if (payload.coinsDelta > 0 && !payload.silentAuto) {
            sound.playCoin();
          }
          if (ready.length > 0) {
            showToast(i18n.t('toastQuestReady'));
          }
          checkAndNotifyBadges();
          syncHud();
          break;
        }
        case 'spotUnlocked':
          sound.playLanternHang();
          showToast(i18n.spotField(payload.spotId, 'toastUnlocked'));
          checkAndNotifyBadges();
          syncHud();
          break;
        case 'spotChanged':
          sound.setSpotAudio(payload.spot);
          weatherSystem.onSpotChanged(payload.spot);
          sound.playPlop();
          showToast(i18n.t('toastSpotTraveled', { spot: i18n.spotName(payload.spotId) }));
          syncHud();
          break;
        case 'modeChanged':
          showToast(i18n.t(payload.mode === 'lure' ? 'toastModeLure' : 'toastModeFloat'));
          syncHud();
          break;
        case 'autoUnlocked':
          showToast(i18n.t('toastAutoUnlocked'));
          syncHud();
          break;
        case 'autoToggled':
          showToast(i18n.t(payload.enabled ? 'toastAutoToggleOn' : 'toastAutoToggleOff'));
          syncHud();
          break;
        case 'phaseChanged':
          syncHud();
          break;
        case 'saveNeeded':
          persistState();
          break;
        default:
          break;
      }
    },
  });

  function anySoundEnabled() {
    return state.settings.soundAmbience || state.settings.soundMusic || state.settings.soundSfx;
  }

  function hasClaimableQuest() {
    const questReady = (state.daily?.quests || []).some((q) => !q.claimed && q.progress >= q.target);
    const checkInReady = !isCheckedInToday(state, Date.now());
    return questReady || checkInReady;
  }

  function formatPhaseWeatherPill() {
    const spotId = state.activeSpotId || DEFAULT_SPOT_ID;
    const w = weatherSystem.getCurrent();
    const fest = getFestivalStatus().active ? ' 🎏' : '';
    return `${i18n.spotName(spotId)} • ${i18n.t(renderer.getAtmospherePhaseKey(engine.cyclePhase))} • ${w.icon} ${i18n.weatherLabel(w.id)}${fest}`;
  }

  function syncHud() {
    const activeSpot = getActiveSpot();
    const spotId = activeSpot?.id || DEFAULT_SPOT_ID;
    const spotLanterns = getSpotLanterns(state, spotId);
    const spotTotal = activeSpot?.gameplayModifiers?.maxLanternSlots || getFishForSpot(fishList, spotId).length;

    coinsEl.textContent = state.coins.toLocaleString();
    oilEl.textContent = (state.lanternOil || 0).toLocaleString();
    lanternsEl.textContent = `${spotLanterns.length}/${spotTotal}`;
    phaseEl.textContent = formatPhaseWeatherPill();
    btnMuteQuick.textContent = anySoundEnabled() ? '🔊' : '🔇';
    btnDailyQuick.classList.toggle('has-alert', hasClaimableQuest());
    btnFocusQuick.classList.toggle('is-active', focusTimer.active);

    if (focusTimer.active) {
      hudFocusEl.classList.remove('hidden');
      focusValueEl.textContent = focusTimer.formatRemaining();
    } else {
      hudFocusEl.classList.add('hidden');
    }

    lblSpots.textContent = i18n.t('btnSpots');
    lblCamp.textContent = i18n.t('btnCamp');
    lblJournal.textContent = i18n.t('btnJournal');
    lblSnapshot.textContent = i18n.t('btnSnapshot');
    btnSpots.classList.toggle('is-active', spotId !== DEFAULT_SPOT_ID);

    const isLure = state.fishingMode === 'lure';
    btnModeToggle.classList.toggle('is-lure', isLure);
    lblMode.textContent = isLure ? `✦ ${i18n.t('modeLure')}` : `● ${i18n.t('modeFloat')}`;

    const autoUnlocked = engine.isAutoUnlocked();
    btnAuto.disabled = !autoUnlocked;
    btnAuto.classList.toggle('is-active', autoUnlocked && state.autoFishEnabled);
    if (!autoUnlocked) {
      lblAuto.textContent = i18n.t('btnAutoLocked', {
        current: state.stats.totalCaught,
        need: balance.autoFish.unlockCatchesRequired,
      });
    } else {
      lblAuto.textContent = i18n.t(state.autoFishEnabled ? 'btnAutoOn' : 'btnAutoOff');
    }

    btnPrimary.classList.remove('is-bite', 'is-waiting', 'is-ease', 'is-holding');
    if (engine.isHoldingInput) {
      btnPrimary.classList.add('is-holding');
    }

    switch (engine.phase) {
      case PHASE.IDLE:
        btnPrimary.textContent = i18n.t('btnHoldCast');
        if (focusTimer.active) {
          hintEl.textContent = i18n.t('hintFocusActive', { time: focusTimer.formatRemaining() });
        } else if (state.autoFishEnabled) {
          hintEl.textContent = i18n.t('hintAutoActive');
        } else {
          hintEl.textContent = isLure ? i18n.t('hintIdleLure') : i18n.t('hintIdle');
        }
        break;
      case PHASE.CHARGING:
        btnPrimary.textContent = i18n.t('btnReleaseCast');
        hintEl.textContent = i18n.t('hintCharge');
        break;
      case PHASE.CAST_FLIGHT:
        btnPrimary.textContent = i18n.t('btnCasting');
        btnPrimary.classList.add('is-waiting');
        hintEl.textContent = i18n.t('hintWait');
        break;
      case PHASE.WAITING:
        btnPrimary.textContent = i18n.t('btnWaiting');
        btnPrimary.classList.add('is-waiting');
        hintEl.textContent = i18n.t('hintWait');
        break;
      case PHASE.NIBBLE:
        btnPrimary.textContent = i18n.t('btnWaiting');
        btnPrimary.classList.add('is-waiting');
        hintEl.textContent = i18n.t('hintNibble');
        break;
      case PHASE.LURE_RETRIEVE:
        btnPrimary.textContent = i18n.t('btnLureTap', {
          done: engine.lureTwitches,
          total: engine.lureRequiredTwitches,
        });
        btnPrimary.classList.add('is-bite');
        hintEl.textContent = i18n.t('hintLureRetrieve');
        break;
      case PHASE.BITE:
        btnPrimary.textContent = i18n.t('btnBite');
        btnPrimary.classList.add('is-bite');
        hintEl.textContent = i18n.t('hintBite');
        break;
      case PHASE.REELING:
        if (engine.needsTensionMinigame()) {
          const warn = engine.reelTension >= balance.reeling.tensionWarningThreshold;
          btnPrimary.textContent = i18n.t(warn ? 'btnReelingEase' : 'btnReelingHold');
          if (warn) btnPrimary.classList.add('is-ease');
          hintEl.textContent = i18n.t('hintReelTension');
        } else {
          btnPrimary.textContent = i18n.t('btnReelingCalm');
          btnPrimary.classList.add('is-waiting');
          hintEl.textContent = i18n.t('hintReelCalm');
        }
        break;
      default:
        btnPrimary.textContent = i18n.t('btnHoldCast');
        break;
    }
  }

  function renderCatchModal(caught) {
    const sp = caught.species;
    const rc = RARITY_COLORS[sp.rarity] || RARITY_COLORS.common;
    const keepOil = (caught.discoveryOil || 0) + (caught.oilBonus || 0);
    openModal('catch', `rarity-${sp.rarity}`);

    modalCard.innerHTML = `
      <div class="catch-badges">
        <span class="badge" style="color:${rc.text};background:${rc.bg};border-color:${rc.border}">${i18n.rarityLabel(sp.rarity)}</span>
        ${caught.isFirstEver ? `<span class="badge badge-new">🏮 ${i18n.t('modalCatchNewSpecies')}</span>` : ''}
        ${caught.isNewRecord ? `<span class="badge badge-record">★ ${i18n.t('modalCatchNewRecord')}</span>` : ''}
        ${caught.isFotd ? `<span class="badge badge-fotd">🎯 ${i18n.t('modalCatchFotd')}</span>` : ''}
      </div>
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${i18n.fishName(sp.id)}</h3>
        </div>
      </div>
      <div class="catch-canvas-wrap">
        <canvas id="catch-fish-canvas" width="240" height="124"></canvas>
      </div>
      <p class="catch-note">${i18n.fishNote(sp.id)}</p>
      <div class="catch-meta">
        <span>📏 ${i18n.t('modalCatchSize', { cm: caught.cm })}</span>
        <span style="color:#FFB454">🪙 ${i18n.t('modalCatchValue', { coins: caught.sellCoins })}</span>
        ${caught.oilBonus > 0 ? `<span style="color:#67E8F9">🕯️ ${i18n.t('modalCatchOilBonus', { oil: caught.oilBonus })}</span>` : ''}
      </div>
      <div class="btn-stack">
        ${
          caught.isFirstEver
            ? `<button class="btn-solid" id="btn-keep-catch" type="button">🏮 ${i18n.t('modalCatchKeepLantern', { bonus: caught.discoveryBonus, oil: keepOil })}</button>
               <button class="btn-outline" id="btn-sell-catch" type="button">🪙 ${i18n.t('modalCatchSell', { coins: caught.sellCoins })}</button>`
            : `<button class="btn-solid" id="btn-sell-catch" type="button">🪙 ${i18n.t('modalCatchSell', { coins: caught.sellCoins })}</button>
               <button class="btn-outline" id="btn-keep-catch" type="button">✨ ${i18n.t('modalCatchKeepTrophy')}</button>`
        }
      </div>
    `;

    const fishCanvas = document.getElementById('catch-fish-canvas');
    drawFishIllustration(fishCanvas.getContext('2d'), sp, fishCanvas.width, fishCanvas.height);

    document.getElementById('btn-keep-catch').addEventListener('click', () => {
      closeModal();
      engine.resolveCatch('keep');
    });
    document.getElementById('btn-sell-catch').addEventListener('click', () => {
      closeModal();
      engine.resolveCatch('sell');
    });
  }

  function renderSpotsModal() {
    openModal('spots');
    syncUnlockedSpots(spots, state);

    const cardsHtml = spots
      .map((spot) => {
        const unlocked = isSpotUnlocked(spot, state);
        const isCurrent = state.activeSpotId === spot.id;
        const lit = getSpotLanterns(state, spot.id).length;
        const total = spot.gameplayModifiers?.maxLanternSlots || 15;
        const coinPct = Math.round(((spot.gameplayModifiers?.coinMultiplier || 1) - 1) * 100);
        const rarePct = Math.round(((spot.gameplayModifiers?.rareWeightMultiplier || 1) - 1) * 100);
        const bonusLine =
          coinPct > 0 || rarePct > 0
            ? ` • ${i18n.t('spotBonusSummary', { coins: coinPct, rare: rarePct })}`
            : '';

        return `
          <div class="spot-card ${isCurrent ? 'is-active' : ''} ${!unlocked ? 'is-locked' : ''}">
            <div class="spot-card-head">
              <div>
                <h4>${i18n.spotName(spot.id)}</h4>
                <p class="spot-card-sub">${i18n.spotField(spot.id, 'subtitle')}</p>
              </div>
              <span class="badge ${isCurrent ? 'badge-new' : ''}" style="color:${
                isCurrent ? '#FFB454' : unlocked ? '#4ADE80' : '#9AA6B8'
              }">${
                isCurrent
                  ? i18n.t('spotActiveBadge')
                  : unlocked
                    ? i18n.t('spotLanternsProgress', { lit, total })
                    : `🔒 ${i18n.t('spotLockedBadge')}`
              }</span>
            </div>
            <p class="spot-card-desc">${i18n.spotField(spot.id, 'desc')}</p>
            <div class="spot-card-foot">
              <span class="spot-meta">${
                unlocked
                  ? `🏮 ${i18n.t('spotLanternsProgress', { lit, total })}${bonusLine}`
                  : i18n.spotField(spot.id, 'unlockHint')
              }</span>
              ${
                unlocked && !isCurrent
                  ? `<button class="upgrade-action spot-travel-btn" data-spot="${spot.id}" type="button">${i18n.t('spotTravelBtn')}</button>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');

    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">🗺️ ${i18n.t('modalSpotsTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalSpotsSub')}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      ${cardsHtml}
    `;

    document.getElementById('modal-close').addEventListener('click', closeModal);
    modalCard.querySelectorAll('.spot-travel-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (engine.setActiveSpot(btn.dataset.spot)) {
          closeModal();
        }
      });
    });
  }

  // Shop Hub: Upgrades | Rods & Baits | Pier Decor
  function renderCampModal(tab = 'upgrades') {
    openModal('camp');
    let bodyHtml = '';

    if (tab === 'upgrades') {
      const tracks = [
        { key: 'rod', icon: '🎋', name: i18n.t('upgradeRodName'), desc: i18n.t('upgradeRodDesc') },
        { key: 'line', icon: '🧵', name: i18n.t('upgradeLineName'), desc: i18n.t('upgradeLineDesc') },
        { key: 'bait', icon: '✨', name: i18n.t('upgradeBaitName'), desc: i18n.t('upgradeBaitDesc') },
      ];
      bodyHtml = tracks
        .map((tr) => {
          const lvl = state.upgrades[tr.key];
          const next = getNextUpgrade(balance, tr.key, lvl);
          const canBuy = next && state.coins >= next.cost;
          const btnLabel = next ? i18n.t('upgradeBuy', { cost: next.cost }) : i18n.t('upgradeMaxed');
          return `
            <div class="upgrade-item">
              <div class="upgrade-info">
                <h4>${tr.icon} ${tr.name} <span style="color:#FFB454;font-size:0.8rem">${i18n.t('upgradeLevel', { level: lvl })}</span></h4>
                <p>${tr.desc}</p>
              </div>
              <button class="upgrade-action" data-track="${tr.key}" type="button" ${!canBuy ? 'disabled' : ''}>${btnLabel}</button>
            </div>
          `;
        })
        .join('');
    } else if (tab === 'gear') {
      const rodsHtml = shopData.rods
        .map((r) => {
          const owned = state.ownedRods.includes(r.id);
          const equipped = state.equippedRod === r.id;
          return `
            <div class="upgrade-item ${equipped ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${r.color};border:1px solid ${r.tipColor};margin-right:4px"></span>${i18n.rodField(r.id, 'name')}</h4>
                <p>${i18n.rodField(r.id, 'desc')}</p>
              </div>
              ${
                equipped
                  ? `<button class="upgrade-action is-equipped" type="button" disabled>${i18n.t('shopEquipped')}</button>`
                  : owned
                    ? `<button class="upgrade-action" data-equip-rod="${r.id}" type="button">${i18n.t('shopEquip')}</button>`
                    : `<button class="upgrade-action" data-buy-rod="${r.id}" type="button" ${state.coins < r.costCoins ? 'disabled' : ''}>${i18n.t('shopBuyCoins', { cost: r.costCoins })}</button>`
              }
            </div>
          `;
        })
        .join('');

      const baitsHtml = shopData.baits
        .map((b) => {
          const owned = state.ownedBaits.includes(b.id);
          const equipped = state.equippedBait === b.id;
          return `
            <div class="upgrade-item ${equipped ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${b.bobberColor};margin-right:5px"></span>${i18n.baitField(b.id, 'name')}</h4>
                <p>${i18n.baitField(b.id, 'desc')}</p>
              </div>
              ${
                equipped
                  ? `<button class="upgrade-action is-equipped" type="button" disabled>${i18n.t('shopEquipped')}</button>`
                  : owned
                    ? `<button class="upgrade-action" data-equip-bait="${b.id}" type="button">${i18n.t('shopEquip')}</button>`
                    : `<button class="upgrade-action" data-buy-bait="${b.id}" type="button" ${state.coins < b.costCoins ? 'disabled' : ''}>${i18n.t('shopBuyCoins', { cost: b.costCoins })}</button>`
              }
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <div class="section-label">${i18n.t('shopRodsHeading')}</div>
        ${rodsHtml}
        <div class="section-label">${i18n.t('shopBaitsHeading')}</div>
        ${baitsHtml}
      `;
    } else if (tab === 'decor') {
      const propsHtml = decorData.props
        .map((p) => {
          const owned = state.decor.ownedProps.includes(p.id);
          const active = state.decor.activeProps.includes(p.id);
          return `
            <div class="upgrade-item ${active ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4>${p.icon} ${i18n.decorField('props', p.id, 'name')}</h4>
                <p>${i18n.decorField('props', p.id, 'desc')}</p>
              </div>
              ${
                owned
                  ? `<button class="upgrade-action ${active ? 'is-equipped' : ''}" data-toggle-prop="${p.id}" type="button">${active ? i18n.t('decorHide') : i18n.t('decorShow')}</button>`
                  : p.milestoneDays
                    ? `<button class="upgrade-action" type="button" disabled>🎁 ${i18n.t('decorMilestoneLocked', { days: p.milestoneDays })}</button>`
                    : `<div class="action-pair">
                         <button class="upgrade-action" data-buy-prop="${p.id}" data-cur="coins" type="button" ${state.coins < p.costCoins ? 'disabled' : ''}>🪙 ${i18n.t('shopBuyCoins', { cost: p.costCoins })}</button>
                         <button class="upgrade-action is-secondary" data-buy-prop="${p.id}" data-cur="oil" type="button" ${(state.lanternOil || 0) < p.costOil ? 'disabled' : ''}>🕯️ ${i18n.t('shopBuyOil', { cost: p.costOil })}</button>
                       </div>`
              }
            </div>
          `;
        })
        .join('');

      const stringsHtml = decorData.strings
        .map((s) => {
          const owned = state.decor.ownedStrings.includes(s.id);
          const active = state.decor.activeString === s.id;
          return `
            <div class="upgrade-item ${active ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${s.sparkColor};margin-right:5px"></span>${i18n.decorField('strings', s.id, 'name')}</h4>
              </div>
              ${
                active
                  ? `<button class="upgrade-action is-equipped" type="button" disabled>${i18n.t('shopEquipped')}</button>`
                  : owned
                    ? `<button class="upgrade-action" data-equip-string="${s.id}" type="button">${i18n.t('shopEquip')}</button>`
                    : s.milestoneDays
                      ? `<button class="upgrade-action" type="button" disabled>🎁 ${i18n.t('decorMilestoneLocked', { days: s.milestoneDays })}</button>`
                      : `<div class="action-pair">
                           <button class="upgrade-action" data-buy-string="${s.id}" data-cur="coins" type="button" ${state.coins < s.costCoins ? 'disabled' : ''}>🪙 ${s.costCoins}</button>
                           <button class="upgrade-action is-secondary" data-buy-string="${s.id}" data-cur="oil" type="button" ${(state.lanternOil || 0) < s.costOil ? 'disabled' : ''}>🕯️ ${s.costOil}</button>
                         </div>`
              }
            </div>
          `;
        })
        .join('');

      const catsHtml = decorData.cats
        .map((c) => {
          const owned = state.decor.ownedCats.includes(c.id);
          const active = state.decor.activeCat === c.id;
          return `
            <div class="upgrade-item ${active ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4>🐾 ${i18n.decorField('cats', c.id, 'name')}</h4>
              </div>
              ${
                active
                  ? `<button class="upgrade-action is-equipped" type="button" disabled>${i18n.t('shopEquipped')}</button>`
                  : owned
                    ? `<button class="upgrade-action" data-equip-cat="${c.id}" type="button">${i18n.t('shopEquip')}</button>`
                    : `<div class="action-pair">
                         <button class="upgrade-action" data-buy-cat="${c.id}" data-cur="coins" type="button" ${state.coins < c.costCoins ? 'disabled' : ''}>🪙 ${c.costCoins}</button>
                         <button class="upgrade-action is-secondary" data-buy-cat="${c.id}" data-cur="oil" type="button" ${(state.lanternOil || 0) < c.costOil ? 'disabled' : ''}>🕯️ ${c.costOil}</button>
                       </div>`
              }
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <p class="modal-sub" style="margin-bottom:8px">${i18n.t('decorCosmeticNote')}</p>
        <div class="section-label">${i18n.t('decorPropsHeading')}</div>
        ${propsHtml}
        <div class="section-label">${i18n.t('decorStringsHeading')}</div>
        ${stringsHtml}
        <div class="section-label">${i18n.t('decorCatsHeading')}</div>
        ${catsHtml}
      `;
    }

    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">🎣 ${i18n.t('modalCampTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalCampSub')}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="collection-tabs">
        <button class="tab-btn ${tab === 'upgrades' ? 'is-selected' : ''}" data-camp-tab="upgrades" type="button">${i18n.t('tabUpgrades')}</button>
        <button class="tab-btn ${tab === 'gear' ? 'is-selected' : ''}" data-camp-tab="gear" type="button">${i18n.t('tabGearShop')}</button>
        <button class="tab-btn ${tab === 'decor' ? 'is-selected' : ''}" data-camp-tab="decor" type="button">${i18n.t('tabDecor')}</button>
      </div>
      ${bodyHtml}
    `;

    document.getElementById('modal-close').addEventListener('click', closeModal);
    modalCard.querySelectorAll('[data-camp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => renderCampModal(btn.dataset.campTab));
    });

    // Upgrades handlers
    modalCard.querySelectorAll('[data-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const track = btn.dataset.track;
        const next = getNextUpgrade(balance, track, state.upgrades[track]);
        if (!next || state.coins < next.cost) return;
        state.coins -= next.cost;
        state.upgrades[track] = next.level;
        sound.playCoin();
        engine.checkSpotUnlocks();
        checkAndNotifyBadges();
        persistState();
        syncHud();
        const nameKey = track === 'rod' ? 'upgradeRodName' : track === 'line' ? 'upgradeLineName' : 'upgradeBaitName';
        showToast(i18n.t('toastUpgradeBought', { name: i18n.t(nameKey), level: next.level }));
        renderCampModal('upgrades');
      });
    });

    // Rod & Bait Shop handlers
    modalCard.querySelectorAll('[data-buy-rod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rod = shopData.rods.find((r) => r.id === btn.dataset.buyRod);
        if (!rod || state.coins < rod.costCoins) return;
        state.coins -= rod.costCoins;
        if (!state.ownedRods.includes(rod.id)) state.ownedRods.push(rod.id);
        state.equippedRod = rod.id;
        sound.playCoin();
        persistState();
        syncHud();
        showToast(i18n.t('toastItemBought', { name: i18n.rodField(rod.id, 'name') }));
        renderCampModal('gear');
      });
    });
    modalCard.querySelectorAll('[data-equip-rod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.equippedRod = btn.dataset.equipRod;
        persistState();
        showToast(i18n.t('toastItemEquipped', { name: i18n.rodField(state.equippedRod, 'name') }));
        renderCampModal('gear');
      });
    });
    modalCard.querySelectorAll('[data-buy-bait]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bait = shopData.baits.find((b) => b.id === btn.dataset.buyBait);
        if (!bait || state.coins < bait.costCoins) return;
        state.coins -= bait.costCoins;
        if (!state.ownedBaits.includes(bait.id)) state.ownedBaits.push(bait.id);
        state.equippedBait = bait.id;
        sound.playCoin();
        persistState();
        syncHud();
        showToast(i18n.t('toastItemBought', { name: i18n.baitField(bait.id, 'name') }));
        renderCampModal('gear');
      });
    });
    modalCard.querySelectorAll('[data-equip-bait]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.equippedBait = btn.dataset.equipBait;
        persistState();
        showToast(i18n.t('toastItemEquipped', { name: i18n.baitField(state.equippedBait, 'name') }));
        renderCampModal('gear');
      });
    });

    // Decor handlers
    function spendForDecor(item, cur) {
      if (cur === 'oil') {
        if ((state.lanternOil || 0) < item.costOil) return false;
        state.lanternOil -= item.costOil;
        return true;
      }
      if (state.coins < item.costCoins) return false;
      state.coins -= item.costCoins;
      return true;
    }

    modalCard.querySelectorAll('[data-buy-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = decorData.props.find((p) => p.id === btn.dataset.buyProp);
        if (!item || !spendForDecor(item, btn.dataset.cur)) return;
        if (!state.decor.ownedProps.includes(item.id)) state.decor.ownedProps.push(item.id);
        if (!state.decor.activeProps.includes(item.id)) state.decor.activeProps.push(item.id);
        sound.playLanternHang();
        checkAndNotifyBadges();
        persistState();
        syncHud();
        showToast(i18n.t('toastItemBought', { name: i18n.decorField('props', item.id, 'name') }));
        renderCampModal('decor');
      });
    });
    modalCard.querySelectorAll('[data-toggle-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleProp;
        const idx = state.decor.activeProps.indexOf(id);
        if (idx >= 0) state.decor.activeProps.splice(idx, 1);
        else state.decor.activeProps.push(id);
        persistState();
        showToast(i18n.t('toastDecorToggled', { name: i18n.decorField('props', id, 'name') }));
        renderCampModal('decor');
      });
    });
    modalCard.querySelectorAll('[data-buy-string]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = decorData.strings.find((s) => s.id === btn.dataset.buyString);
        if (!item || !spendForDecor(item, btn.dataset.cur)) return;
        if (!state.decor.ownedStrings.includes(item.id)) state.decor.ownedStrings.push(item.id);
        state.decor.activeString = item.id;
        sound.playLanternHang();
        checkAndNotifyBadges();
        persistState();
        syncHud();
        showToast(i18n.t('toastItemBought', { name: i18n.decorField('strings', item.id, 'name') }));
        renderCampModal('decor');
      });
    });
    modalCard.querySelectorAll('[data-equip-string]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.decor.activeString = btn.dataset.equipString;
        persistState();
        renderCampModal('decor');
      });
    });
    modalCard.querySelectorAll('[data-buy-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = decorData.cats.find((c) => c.id === btn.dataset.buyCat);
        if (!item || !spendForDecor(item, btn.dataset.cur)) return;
        if (!state.decor.ownedCats.includes(item.id)) state.decor.ownedCats.push(item.id);
        state.decor.activeCat = item.id;
        sound.playLanternHang();
        checkAndNotifyBadges();
        persistState();
        syncHud();
        showToast(i18n.t('toastItemBought', { name: i18n.decorField('cats', item.id, 'name') }));
        renderCampModal('decor');
      });
    });
    modalCard.querySelectorAll('[data-equip-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.decor.activeCat = btn.dataset.equipCat;
        persistState();
        renderCampModal('decor');
      });
    });
  }

  // Journal Hub: Fish Log (45 species + lantern stories) | Daily & Seed | Badges | Festival
  function renderJournalModal(tab = 'lanterns', selectedSpotId = state.activeSpotId || DEFAULT_SPOT_ID) {
    openModal('journal');
    syncDailyState(state, fishList, Date.now());
    const spotLit = getSpotLanterns(state, selectedSpotId).length;
    const spotFish = getFishForSpot(fishList, selectedSpotId);
    let bodyHtml = '';

    if (tab === 'lanterns') {
      const spotTabsHtml = spots
        .map((s) => {
          const sLit = getSpotLanterns(state, s.id).length;
          const sTot = getFishForSpot(fishList, s.id).length;
          return `<button class="tab-btn ${selectedSpotId === s.id ? 'is-selected' : ''}" data-spot-tab="${s.id}" type="button">${i18n.spotName(s.id)} (${sLit}/${sTot})</button>`;
        })
        .join('');

      const tilesHtml = spotFish
        .map((sp) => {
          const entry = state.collection[sp.id];
          const discovered = Boolean(entry && entry.caughtCount > 0);
          const lit = Boolean(entry && entry.kept);
          const rc = RARITY_COLORS[sp.rarity] || RARITY_COLORS.common;
          const reqWeatherLabel = Array.isArray(sp.requiredWeather)
            ? sp.requiredWeather.map((w) => i18n.weatherLabel(w)).join('/')
            : '';

          return `
            <div class="fish-tile ${lit ? 'is-lit' : ''}" style="border-color:${discovered ? rc.border : 'rgba(245,239,230,0.12)'}">
              <canvas class="col-fish-canvas" data-id="${sp.id}" data-sil="${discovered ? '0' : '1'}" width="150" height="68"></canvas>
              <div class="fish-tile-name">${discovered ? i18n.fishName(sp.id) : '???'}</div>
              <div class="fish-tile-meta" style="color:${rc.text}">${i18n.rarityLabel(sp.rarity)} • ${
                lit ? `🏮 ${i18n.t('collectionLitBadge')}` : i18n.t('collectionUnlitBadge')
              }</div>
              <div class="fish-tile-meta">${
                discovered
                  ? `${i18n.t('collectionCaughtCount', { count: entry.caughtCount })} • ${i18n.t('collectionBestSize', { cm: entry.bestCm })}`
                  : (sp.minBaitLevel || 1) > state.upgrades.bait
                    ? i18n.t('collectionNeedsBait', { level: sp.minBaitLevel })
                    : reqWeatherLabel
                      ? i18n.t('collectionWeatherHint', { weather: reqWeatherLabel })
                      : i18n.t('collectionUndiscovered')
              }</div>
              ${
                discovered
                  ? `<div class="fish-tile-meta">${i18n.t('collectionFirstCaught', { date: i18n.formatDate(entry.firstCaughtAt) })}</div>
                     <div class="fish-tile-story">“${i18n.fishStory(sp.id)}”</div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <div class="collection-tabs">${spotTabsHtml}</div>
        <div class="collection-grid">${tilesHtml}</div>
      `;
    } else if (tab === 'daily') {
      const fotdSp = fishMap.get(state.daily.fotdSpeciesId);
      const visitDays = getVisitDaysCount(state);
      const checkedToday = isCheckedInToday(state, Date.now());
      const ciCoins = balance.daily?.checkInRewardCoins ?? 35;
      const ciOil = balance.daily?.checkInRewardOil ?? 2;
      const milestonesHtml = RETURN_MILESTONES.map((m) => {
        const unlocked = visitDays >= m.days || (state.daily?.checkIn?.claimedMilestones || []).includes(m.days);
        const itemName = i18n.decorField(m.category, m.id, 'name');
        return `
          <div class="milestone-tile ${unlocked ? 'is-unlocked' : ''}">
            <div class="milestone-tile-top">
              <span>${m.icon} ${i18n.t('milestoneDayLabel', { days: m.days })}</span>
              <span style="color:${unlocked ? '#4ADE80' : '#9AA6B8'}">${
                unlocked
                  ? i18n.t('milestoneUnlockedTag')
                  : i18n.t('milestoneLockedTag', { have: Math.min(visitDays, m.days), need: m.days })
              }</span>
            </div>
            <div class="milestone-tile-name">${itemName}</div>
          </div>
        `;
      }).join('');

      const questsHtml = (state.daily.quests || [])
        .map((q) => {
          const ready = !q.claimed && q.progress >= q.target;
          return `
            <div class="upgrade-item ${q.claimed ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4>${i18n.questText(q.type, q.target)}</h4>
                <p>${q.progress}/${q.target} • +${q.rewardCoins} 🪙 • +${q.rewardOil} 🕯️</p>
              </div>
              ${
                q.claimed
                  ? `<button class="upgrade-action is-equipped" type="button" disabled>${i18n.t('dailyClaimed')}</button>`
                  : `<button class="upgrade-action" data-claim-quest="${q.id}" type="button" ${!ready ? 'disabled' : ''}>${i18n.t('dailyClaim')}</button>`
              }
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <div class="checkin-card">
          <div class="checkin-head">
            <div style="font-weight:800;font-size:0.96rem;color:#FDE68A">🏮 ${i18n.t('checkInTitle')}</div>
            <span class="checkin-days-pill">${i18n.t('checkInVisitPill', { days: visitDays })}</span>
          </div>
          <p class="modal-sub" style="margin:0 0 10px">${i18n.t('checkInDesc', { coins: ciCoins, oil: ciOil })}</p>
          <button class="${checkedToday ? 'btn-outline' : 'btn-solid'}" id="btn-daily-checkin" type="button" ${checkedToday ? 'disabled' : ''}>${
            checkedToday ? i18n.t('checkInBtnDone') : i18n.t('checkInBtnReady', { coins: ciCoins, oil: ciOil })
          }</button>
          <div class="section-label" style="margin-top:12px">🎁 ${i18n.t('milestonesHeading')}</div>
          <div class="milestone-grid">${milestonesHtml}</div>
        </div>

        <div class="info-box">
          <div class="section-label" style="margin-top:0">🎯 ${i18n.t('dailyFotdHeading')}</div>
          <div style="font-weight:750;font-size:1rem">${fotdSp ? i18n.fishName(fotdSp.id) : '—'} ${
            state.daily.fotdCaughtToday ? `<span class="badge badge-record">${i18n.t('dailyFotdCaught')}</span>` : ''
          }</div>
          <p class="modal-sub">${fotdSp ? i18n.t('dailyFotdSpot', { spot: i18n.spotName(fotdSp.spotId || DEFAULT_SPOT_ID) }) : ''}</p>
        </div>

        <div class="section-label">📋 ${i18n.t('dailyHeading')}</div>
        ${questsHtml}

        <div class="section-label">🌱 ${i18n.t('dailySeedHeading')}</div>
        <p class="modal-sub" style="margin-bottom:8px">${i18n.t('dailySeedDesc')}</p>
        <input class="seed-input" id="daily-seed-input" type="text" maxlength="20" value="${state.daily.challengeSeed || ''}" placeholder="${i18n.t('dailySeedPlaceholder')}">
        <div class="btn-row">
          <button class="btn-solid" id="btn-apply-seed" type="button">${i18n.t('dailySeedApply')}</button>
          <button class="btn-outline" id="btn-reset-seed" type="button">${i18n.t('dailySeedReset')}</button>
        </div>
      `;
    } else if (tab === 'village') {
      const { vs, rk } = getPierRankView();
      const playStr = formatPlayHours(vs.totalPlaySec, i18n.lang);
      const biggestStr = vs.biggestFish
        ? `${i18n.fishName(vs.biggestFish.speciesId)} (${vs.biggestFish.cm} cm)`
        : i18n.t('pierCardNoneYet');
      const rarestStr = vs.rarestFish
        ? `${i18n.fishName(vs.rarestFish.speciesId)} (${i18n.rarityLabel(vs.rarestFish.rarity)})`
        : i18n.t('pierCardNoneYet');
      const mostCaughtStr = vs.mostCaughtFish
        ? `${i18n.fishName(vs.mostCaughtFish.speciesId)} (${i18n.t('recSpeciesCount', { count: vs.mostCaughtFish.count })})`
        : i18n.t('pierCardNoneYet');

      bodyHtml = `
        <div class="rank-card">
          <div class="rank-head">
            <div class="rank-title">${rk.icon} ${i18n.rankName(rk.id)}</div>
            <span class="checkin-days-pill">${i18n.t('villageRankTier', { tier: rk.tier, total: rk.totalTiers, score: rk.score })}</span>
          </div>
          <p class="modal-sub" style="margin-top:4px">${
            rk.nextRankId
              ? i18n.t('villageRankNext', { next: i18n.rankName(rk.nextRankId), score: rk.score, target: rk.nextMinScore })
              : i18n.t('villageRankMax')
          }</p>
          <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${rk.progressPct}%"></div></div>
        </div>

        <div class="section-label" style="margin-top:6px">🏘️ ${i18n.t('villageStatsHeading')}</div>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-card-label">🐟 ${i18n.t('statTotalFish')}</div>
            <div class="stat-card-value">${vs.totalCaught.toLocaleString()}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card-label">⏳ ${i18n.t('statPlayTime')}</div>
            <div class="stat-card-value">${playStr}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card-label">📅 ${i18n.t('statVisitDays')}</div>
            <div class="stat-card-value">${vs.totalVisitDays}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card-label">🏆 ${i18n.t('statBiggestCatch')}</div>
            <div class="stat-card-value" style="font-size:0.84rem">${biggestStr}</div>
          </div>
        </div>

        <div class="section-label">📘 ${i18n.t('villageRecordsHeading')}</div>
        <div class="record-row"><span>📏 ${i18n.t('recBiggest')}</span><strong>${biggestStr}</strong></div>
        <div class="record-row"><span>✨ ${i18n.t('recRarest')}</span><strong>${rarestStr}</strong></div>
        <div class="record-row"><span>🎣 ${i18n.t('recMostCaught')}</span><strong>${mostCaughtStr}</strong></div>
        <div class="record-row"><span>🗺️ ${i18n.t('recBestSpot')}</span><strong>${i18n.spotName(vs.bestSpot.spotId)} (${vs.bestSpot.lit}/${vs.bestSpot.total})</strong></div>
        <div class="record-row"><span>🏮 ${i18n.t('recLanterns')}</span><strong>${vs.totalLanterns}/${vs.totalSpecies}</strong></div>
        <div class="record-row"><span>⏱️ ${i18n.t('recFocus')}</span><strong>${vs.focusSessionsCompleted}</strong></div>
        <div class="record-row"><span>🪙 ${i18n.t('recCoins')}</span><strong>${vs.totalCoinsEarned.toLocaleString()}</strong></div>

        <div class="sim-note-box">🌿 ${i18n.t('villageSimNote')}</div>
        <div style="margin-top:10px">
          <button class="btn-solid" id="btn-village-open-cards" type="button">🃏 ${i18n.t('villageOpenCardsBtn')}</button>
        </div>
      `;
    } else if (tab === 'badges') {
      const unlockedCount = Object.keys(state.badges?.unlocked || {}).length;
      const listHtml = badgesList
        .map((b) => {
          const ts = state.badges?.unlocked?.[b.id];
          const isUnlocked = Boolean(ts);
          return `
            <div class="upgrade-item ${isUnlocked ? 'is-done' : ''}">
              <div class="upgrade-info">
                <h4>${b.icon} ${i18n.badgeField(b.id, 'name')}</h4>
                <p>${i18n.badgeField(b.id, 'desc')} (+${b.rewardOil} 🕯️)</p>
              </div>
              <span class="badge ${isUnlocked ? 'badge-record' : ''}" style="color:${isUnlocked ? '#4ADE80' : '#9AA6B8'}">${
                isUnlocked ? i18n.t('badgeUnlocked') : i18n.t('badgeLocked')
              }</span>
            </div>
          `;
        })
        .join('');
      bodyHtml = `
        <div class="section-label" style="margin-top:0">🏅 ${i18n.t('badgesHeading', { unlocked: unlockedCount, total: badgesList.length })}</div>
        <p class="modal-sub" style="margin-bottom:10px">${i18n.t('badgesSub')}</p>
        ${listHtml}
      `;
    } else if (tab === 'festival') {
      const fest = getFestivalStatus();
      const w = weatherSystem.getCurrent();
      const nw = weatherSystem.getNext();
      bodyHtml = `
        <div class="info-box">
          <div class="section-label" style="margin-top:0">🎏 ${i18n.t('festivalHeading')}</div>
          <p class="modal-sub" style="margin-bottom:10px">${i18n.t('festivalDesc')}</p>
          <p style="margin:0 0 12px;font-weight:700;color:${fest.active ? '#4ADE80' : '#FFB454'}">${
            fest.active ? i18n.t('festivalStatusActive') : i18n.t('festivalStatusOff')
          }</p>
          <button class="btn-solid" id="btn-toggle-festival" type="button">${
            state.festival.previewEnabled ? i18n.t('festivalToggleBtnOn') : i18n.t('festivalToggleBtnOff')
          }</button>
        </div>
        <div class="info-box" style="background:rgba(31,92,107,0.18);border-color:rgba(103,232,249,0.3)">
          <div class="section-label" style="margin-top:0">${w.icon} ${i18n.weatherLabel(w.id)}</div>
          <p class="modal-sub">${i18n.t('weatherNextHint', { weather: `${nw.icon} ${i18n.weatherLabel(nw.id)}` })}</p>
        </div>
      `;
    }

    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">📖 ${i18n.t('modalJournalTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalJournalSub', {
            lit: spotLit,
            total: spotFish.length,
            spot: i18n.spotName(selectedSpotId),
            allLit: state.lanternOrder.length,
            allTotal: fishList.length,
          })}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="collection-tabs">
        <button class="tab-btn ${tab === 'lanterns' ? 'is-selected' : ''}" data-j-tab="lanterns" type="button">${i18n.t('tabLanterns')}</button>
        <button class="tab-btn ${tab === 'daily' ? 'is-selected' : ''}" data-j-tab="daily" type="button">${i18n.t('tabDaily')}</button>
        <button class="tab-btn ${tab === 'village' ? 'is-selected' : ''}" data-j-tab="village" type="button">${i18n.t('tabVillage')}</button>
        <button class="tab-btn ${tab === 'badges' ? 'is-selected' : ''}" data-j-tab="badges" type="button">${i18n.t('tabBadges')}</button>
        <button class="tab-btn ${tab === 'festival' ? 'is-selected' : ''}" data-j-tab="festival" type="button">${i18n.t('tabFestival')}</button>
      </div>
      ${bodyHtml}
    `;

    document.getElementById('modal-close').addEventListener('click', closeModal);
    modalCard.querySelectorAll('[data-j-tab]').forEach((btn) => {
      btn.addEventListener('click', () => renderJournalModal(btn.dataset.jTab, selectedSpotId));
    });
    modalCard.querySelectorAll('[data-spot-tab]').forEach((btn) => {
      btn.addEventListener('click', () => renderJournalModal('lanterns', btn.dataset.spotTab));
    });

    if (tab === 'lanterns') {
      modalCard.querySelectorAll('.col-fish-canvas').forEach((cv) => {
        const sp = fishMap.get(cv.dataset.id);
        if (sp) {
          drawFishIllustration(cv.getContext('2d'), sp, cv.width, cv.height, {
            silhouette: cv.dataset.sil === '1',
          });
        }
      });
    } else if (tab === 'daily') {
      const btnCheckIn = document.getElementById('btn-daily-checkin');
      if (btnCheckIn) {
        btnCheckIn.addEventListener('click', () => {
          const res = performDailyCheckIn(state, balance, Date.now());
          if (!res.ok) return;
          sound.playLanternHang();
          renderer.triggerNewLanternFlash();
          showToast(
            i18n.t('toastCheckInDone', {
              days: res.totalVisitDays,
              coins: res.rewardCoins,
              oil: res.rewardOil,
            }),
          );
          for (const m of res.unlockedMilestones || []) {
            showToast(
              i18n.t('toastMilestoneUnlocked', {
                days: m.days,
                item: i18n.decorField(m.category, m.id, 'name'),
              }),
            );
          }
          checkAndNotifyBadges();
          persistState();
          syncHud();
          renderJournalModal('daily', selectedSpotId);
        });
      }
      modalCard.querySelectorAll('[data-claim-quest]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = claimDailyQuest(state, btn.dataset.claimQuest);
          if (!res) return;
          sound.playCoin();
          showToast(i18n.t('toastQuestClaimed', { coins: res.coins, oil: res.oil }));
          checkAndNotifyBadges();
          persistState();
          syncHud();
          renderJournalModal('daily', selectedSpotId);
        });
      });
      const seedInput = document.getElementById('daily-seed-input');
      document.getElementById('btn-apply-seed').addEventListener('click', () => {
        const res = applyChallengeSeed(state, fishList, seedInput.value, Date.now());
        persistState();
        showToast(
          i18n.t('toastSeedApplied', {
            seed: res.seed,
            fish: res.fotd ? i18n.fishName(res.fotd.id) : '—',
          }),
        );
        renderJournalModal('daily', selectedSpotId);
      });
      document.getElementById('btn-reset-seed').addEventListener('click', () => {
        const res = applyChallengeSeed(state, fishList, '', Date.now());
        persistState();
        showToast(
          i18n.t('toastSeedApplied', {
            seed: res.seed,
            fish: res.fotd ? i18n.fishName(res.fotd.id) : '—',
          }),
        );
        renderJournalModal('daily', selectedSpotId);
      });
    } else if (tab === 'village') {
      const btnOpenCards = document.getElementById('btn-village-open-cards');
      if (btnOpenCards) {
        btnOpenCards.addEventListener('click', () => {
          renderCardsModal();
        });
      }
    } else if (tab === 'festival') {
      document.getElementById('btn-toggle-festival').addEventListener('click', () => {
        state.festival.previewEnabled = !state.festival.previewEnabled;
        persistState();
        syncHud();
        showToast(i18n.t(state.festival.previewEnabled ? 'toastFestivalOn' : 'toastFestivalOff'));
        renderJournalModal('festival', selectedSpotId);
      });
    }
  }

  // Focus Timer Modal (25 / 50 min)
  function renderFocusModal() {
    openModal('focus');
    const st = focusTimer.getStatus();
    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">⏱️ ${i18n.t('modalFocusTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalFocusSub')}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      ${
        st.active
          ? `<div class="info-box" style="text-align:center">
               <div style="font-size:2.2rem;font-weight:800;color:#FFB454;font-variant-numeric:tabular-nums">${focusTimer.formatRemaining()}</div>
               <p class="modal-sub">${i18n.t('focusBasketSub', { duration: `${focusTimer.basket.minutesPlanned}m`, count: st.catchCount })}</p>
             </div>
             <div class="btn-stack">
               <button class="btn-outline" id="btn-focus-pause" type="button">${st.paused ? i18n.t('focusResume') : i18n.t('focusPause')}</button>
               <button class="btn-solid" id="btn-focus-stop" type="button">${i18n.t('focusStop')}</button>
             </div>`
          : `<div class="btn-stack">
               <button class="btn-solid" id="btn-focus-25" type="button">🕯️ ${i18n.t('focusStart25')}</button>
               <button class="btn-outline" id="btn-focus-50" type="button">🌙 ${i18n.t('focusStart50')}</button>
             </div>`
      }
    `;
    document.getElementById('modal-close').addEventListener('click', closeModal);
    if (st.active) {
      document.getElementById('btn-focus-pause').addEventListener('click', () => {
        focusTimer.togglePause();
        renderFocusModal();
      });
      document.getElementById('btn-focus-stop').addEventListener('click', () => {
        const summary = focusTimer.stopEarly();
        closeModal();
        if (summary && summary.catches.length > 0) {
          renderFocusBasketModal(summary);
        }
        syncHud();
      });
    } else {
      document.getElementById('btn-focus-25').addEventListener('click', () => {
        sound.unlock();
        focusTimer.start(25);
        showToast(i18n.t('toastFocusStarted', { min: 25 }));
        closeModal();
        syncHud();
      });
      document.getElementById('btn-focus-50').addEventListener('click', () => {
        sound.unlock();
        focusTimer.start(50);
        showToast(i18n.t('toastFocusStarted', { min: 50 }));
        closeModal();
        syncHud();
      });
    }
  }

  function renderFocusBasketModal(summary) {
    openModal('focusBasket', 'rarity-legendary');
    const totalCoins = (summary.totalCoins || 0) + (summary.bonusCoins || 0);
    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">🧺 ${i18n.t('focusBasketTitle')}</h3>
          <p class="modal-sub">${i18n.t('focusBasketSub', {
            duration: i18n.formatDuration(summary.elapsedSec),
            count: summary.catches.length,
          })}</p>
        </div>
      </div>
      <p style="margin:8px 0;line-height:1.5">${i18n.t('modalAwaySummary', {
        count: summary.catches.length,
        coins: totalCoins,
      })}</p>
      ${
        summary.completedFull
          ? `<p style="margin:0 0 10px;color:#4ADE80;font-weight:700">✨ ${i18n.t('focusBasketBonus', {
              coins: summary.bonusCoins,
              oil: summary.bonusOil,
            })}</p>`
          : ''
      }
      <button class="btn-solid" id="btn-focus-claim" type="button">${i18n.t('focusBasketClaim')}</button>
    `;

    document.getElementById('btn-focus-claim').addEventListener('click', () => {
      state.coins += totalCoins;
      state.stats.totalCoinsEarned += totalCoins;
      state.stats.totalCaught += summary.catches.length;
      if (summary.completedFull) {
        state.lanternOil = (state.lanternOil || 0) + (summary.bonusOil || 0);
        state.stats.focusSessionsCompleted = (state.stats.focusSessionsCompleted || 0) + 1;
      }
      for (const item of summary.catches) {
        const existing = state.collection[item.speciesId];
        if (!existing) {
          state.collection[item.speciesId] = {
            caughtCount: 1,
            kept: item.hungLantern,
            bestCm: item.cm,
            firstCaughtAt: Date.now(),
          };
        } else {
          existing.caughtCount += 1;
          if (item.cm > existing.bestCm) existing.bestCm = item.cm;
          if (item.hungLantern) existing.kept = true;
        }
        if (item.hungLantern) {
          if (!state.lanternOrder.includes(item.speciesId)) state.lanternOrder.push(item.speciesId);
          const spId = item.spotId || inferSpotForSpecies(item.speciesId);
          if (!state.lanternOrderBySpot[spId].includes(item.speciesId)) {
            state.lanternOrderBySpot[spId].push(item.speciesId);
          }
        } else {
          state.stats.totalSold += 1;
        }
      }
      engine.checkSpotUnlocks();
      checkAndNotifyBadges();
      sound.playLanternHang();
      persistState({ force: true });
      closeModal();
      syncHud();
    });
  }

  // Offline Postcard + Shareable Pier Card Modal
  function getRarestCaughtLabel() {
    const rank = { legendary: 4, rare: 3, uncommon: 2, common: 1 };
    let best = null;
    for (const [id, entry] of Object.entries(state.collection || {})) {
      if (!entry || entry.caughtCount <= 0) continue;
      const sp = fishMap.get(id);
      if (!sp) continue;
      if (!best || (rank[sp.rarity] || 0) > (rank[best.sp.rarity] || 0) || entry.bestCm > best.cm) {
        best = { sp, cm: entry.bestCm };
      }
    }
    return best ? `${i18n.fishName(best.sp.id)} (${best.cm}cm)` : i18n.t('pierCardNoneYet');
  }

  function renderCardsModal() {
    openModal('cards');
    const shareUrl = portal.externalLinks ? 'https://lanternpier.eu.cc' : '';
    const rankPreview = getPierRankView();
    const quickMsg = portalSafeText(
      i18n.t('pierCardShareMsg', {
        title: i18n.t('pierCardTitle'),
        rank: rankPreview.title,
        lanterns: `${rankPreview.vs.totalLanterns}/${rankPreview.vs.totalSpecies}`,
        days: rankPreview.vs.totalVisitDays,
      }),
      portal,
    );
    const socialUrls = shareUrl ? share.buildSocialShareUrls(quickMsg, shareUrl) : null;
    const quickShareHtml = socialUrls
      ? `
      <div class="info-box" id="quick-share-box" style="background:rgba(15,23,42,0.35);border-color:rgba(251,191,36,0.35)">
        <p class="modal-sub" style="margin:0 0 8px"><strong>${i18n.t('cardQuickShareTitle')}</strong> — ${i18n.t('cardQuickShareDesc')}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn-outline" id="btn-copy-share-link" type="button">🔗 ${i18n.t('cardBtnCopyLink')}</button>
          <a class="btn-outline" id="btn-share-facebook" href="${socialUrls.facebook}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">📘 ${i18n.t('cardBtnShareFb')}</a>
          <a class="btn-outline" id="btn-share-x" href="${socialUrls.x}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">𝕏 ${i18n.t('cardBtnShareX')}</a>
        </div>
      </div>`
      : '';
    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">📷 ${i18n.t('modalCardsTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalCardsSub')}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="info-box">
        <p class="modal-sub" style="margin:0 0 8px">${i18n.t('cardSnapshotDesc')}</p>
        <button class="btn-solid" id="btn-export-snapshot" type="button">🖼️ ${i18n.t('cardBtnSnapshot')}</button>
      </div>
      <div class="info-box" style="background:rgba(31,92,107,0.2);border-color:rgba(103,232,249,0.35)">
        <p class="modal-sub" style="margin:0 0 8px">${i18n.t('cardPierCardDesc')}</p>
        <button class="btn-outline" id="btn-export-pier-card" type="button">🃏 ${i18n.t('cardBtnPierCard')}</button>
      </div>
      ${quickShareHtml}
    `;
    document.getElementById('modal-close').addEventListener('click', closeModal);

    const copyLinkBtn = document.getElementById('btn-copy-share-link');
    if (copyLinkBtn && shareUrl) {
      copyLinkBtn.addEventListener('click', async () => {
        sound.unlock();
        const res = await share.copyShareLink(shareUrl, quickMsg);
        showToast(res.ok ? i18n.t('toastLinkCopied') : i18n.t('toastLinkCopyFail'));
      });
    }

    document.getElementById('btn-export-snapshot').addEventListener('click', async () => {
      sound.unlock();
      sound.playShutter();
      const activeSpot = getActiveSpot();
      const spotId = activeSpot?.id || DEFAULT_SPOT_ID;
      const spotLit = getSpotLanterns(state, spotId).length;
      const spotTotal = activeSpot?.gameplayModifiers?.maxLanternSlots || 15;
      const spotLabel = i18n.spotName(spotId);
      const watermark = i18n.t('snapshotWatermark', { spot: spotLabel.toUpperCase(), lit: spotLit, total: spotTotal });
      const snapCanvas = renderer.createSnapshotCanvas(engine, state, watermark, {
        weather: weatherSystem.getCurrent(),
        festivalActive: getFestivalStatus().active,
      });
      const stamp = new Date().toISOString().slice(0, 10);
      const res = await share.shareOrDownloadPng(
        snapCanvas,
        `lantern-pier-${spotId}-${spotLit}lanterns-${stamp}.png`,
        portalSafeText(i18n.t('snapshotShareText', { spot: spotLabel, lit: spotLit, total: spotTotal }), portal),
        shareUrl,
      );
      if (res.ok) showToast(i18n.t('toastSnapshotSaved'));
      else if (res.method === 'cancelled') showToast(i18n.t('toastSnapshotCancelled'));
      closeModal();
    });

    document.getElementById('btn-export-pier-card').addEventListener('click', async () => {
      sound.unlock();
      sound.playShutter();
      const activeSpot = getActiveSpot();
      const spotId = activeSpot?.id || DEFAULT_SPOT_ID;
      const w = weatherSystem.getCurrent();
      const rankView = getPierRankView();
      const vs = rankView.vs;
      const rankTitle = rankView.title;
      const playStr = formatPlayHours(vs.totalPlaySec, i18n.lang);
      const biggestVal = vs.biggestFish
        ? `${i18n.fishName(vs.biggestFish.speciesId)} (${vs.biggestFish.cm}cm)`
        : i18n.t('pierCardNoneYet');
      const cardMeta = {
        title: i18n.t('pierCardTitle'),
        subtitle: `${i18n.spotName(spotId)} • ${i18n.weatherLabel(w.id)}`,
        rankLabel: i18n.t('pierCardRank'),
        rankValue: rankView.cardValue,
        lanternsLabel: i18n.t('pierCardLanterns'),
        lanternsValue: `${vs.totalLanterns}/${vs.totalSpecies}`,
        visitsLabel: i18n.t('pierCardVisits'),
        visitsValue: i18n.t('pierCardVisitsFmt', { days: vs.totalVisitDays, time: playStr }),
        totalFishLabel: i18n.t('pierCardTotalFish'),
        totalFishValue: vs.totalCaught.toLocaleString(),
        biggestLabel: i18n.t('pierCardBiggest'),
        biggestValue: biggestVal,
        seedLabel: i18n.t('pierCardSeed'),
        seedValue: `${state.daily?.challengeSeed || '—'} • ${vs.unlockedBadges}/${vs.totalBadges}`,
        shareLinkLine: portalSafeText(i18n.t('pierCardShareLine'), portal),
      };
      const cardCanvas = renderer.createPierCardCanvas(engine, state, cardMeta, {
        weather: w,
        festivalActive: getFestivalStatus().active,
      });
      const stamp = new Date().toISOString().slice(0, 10);
      const res = await share.shareOrDownloadPng(
        cardCanvas,
        `lantern-pier-card-${stamp}.png`,
        portalSafeText(i18n.t('pierCardShareMsg', {
          title: cardMeta.title,
          rank: rankTitle,
          lanterns: cardMeta.lanternsValue,
          days: vs.totalVisitDays,
        }), portal),
        shareUrl,
      );
      if (res.ok) showToast(i18n.t('toastPierCardSaved'));
      else if (res.method === 'cancelled') showToast(i18n.t('toastSnapshotCancelled'));
      closeModal();
    });
  }

  function renderAwayModal(report) {
    openModal('away', 'rarity-legendary');
    const breakdown = ['common', 'uncommon', 'rare', 'legendary']
      .filter((r) => report.byRarity[r] > 0)
      .map((r) => `${i18n.rarityLabel(r)}: ${report.byRarity[r]}`)
      .join(' • ');

    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">🌙 ${i18n.t('modalAwayTitle')}</h3>
          <p class="modal-sub">${i18n.spotName(report.spotId || DEFAULT_SPOT_ID)} • ${i18n.t('modalAwaySub', { duration: i18n.formatDuration(report.awaySec) })}</p>
        </div>
      </div>
      <p style="margin:8px 0;line-height:1.5">${i18n.t('modalAwaySummary', {
        count: report.catchCount,
        coins: report.totalCoins,
      })}</p>
      <p style="margin:6px 0 12px;font-size:0.84rem;color:var(--text-muted)">${breakdown}</p>
      ${
        report.newLanternSpecies.length > 0
          ? `<p style="margin:0 0 14px;color:#FFB454;font-weight:700">🏮 ${i18n.t('modalAwayNewLanterns', {
              count: report.newLanternSpecies.length,
            })}</p>`
          : ''
      }
      <button class="btn-solid" id="btn-away-claim" type="button">${i18n.t('modalAwayClaim')}</button>
    `;

    document.getElementById('btn-away-claim').addEventListener('click', () => {
      sound.unlock();
      state.coins += report.totalCoins;
      state.stats.totalCoinsEarned += report.totalCoins;
      state.stats.totalCaught += report.catchCount;
      state.stats.totalSold += report.catches.filter((c) => !c.hungLantern).length;
      state.stats.offlineSessions += 1;
      state.stats.offlineFishCaught += report.catchCount;

      for (const item of report.catches) {
        const existing = state.collection[item.speciesId];
        if (!existing) {
          state.collection[item.speciesId] = {
            caughtCount: 1,
            kept: item.hungLantern,
            bestCm: item.cm,
            firstCaughtAt: Date.now(),
          };
        } else {
          existing.caughtCount += 1;
          if (item.cm > existing.bestCm) existing.bestCm = item.cm;
          if (item.hungLantern) existing.kept = true;
        }
        if (item.hungLantern) {
          if (!state.lanternOrder.includes(item.speciesId)) state.lanternOrder.push(item.speciesId);
          const spotId = item.spotId || inferSpotForSpecies(item.speciesId);
          if (!state.lanternOrderBySpot[spotId].includes(item.speciesId)) {
            state.lanternOrderBySpot[spotId].push(item.speciesId);
          }
        }
      }

      engine.checkSpotUnlocks();
      checkAndNotifyBadges();

      if (report.newLanternSpecies.length > 0) {
        sound.playLanternHang();
        renderer.triggerNewLanternFlash();
      } else {
        sound.playCoin();
      }

      persistState({ force: true });
      closeModal();
      syncHud();
    });
  }

  function renderSettingsModal() {
    openModal('settings');
    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${i18n.t('modalSettingsTitle')}</h3>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>

      <div class="settings-section">
        <h4>${i18n.t('settingsAudioTitle')}</h4>
        <label class="toggle-row">
          <span>${i18n.t('settingsAmbience')}</span>
          <input type="checkbox" id="chk-ambience" ${state.settings.soundAmbience ? 'checked' : ''}>
        </label>
        <label class="toggle-row">
          <span>${i18n.t('settingsMusic')}</span>
          <input type="checkbox" id="chk-music" ${state.settings.soundMusic ? 'checked' : ''}>
        </label>
        <label class="toggle-row">
          <span>${i18n.t('settingsSfx')}</span>
          <input type="checkbox" id="chk-sfx" ${state.settings.soundSfx ? 'checked' : ''}>
        </label>
      </div>

      <div class="settings-section">
        <h4>${i18n.t('settingsPerfTitle')}</h4>
        <label class="toggle-row">
          <span>${i18n.t('settingsReduceEffects')}</span>
          <input type="checkbox" id="chk-reduce-effects" ${state.settings.reduceEffects ? 'checked' : ''}>
        </label>
        <label class="toggle-row">
          <span>${i18n.t(wakeLock.isSupported() ? 'settingsKeepAwake' : 'settingsKeepAwakeUnsupported')}</span>
          <input type="checkbox" id="chk-keep-awake" ${state.settings.keepScreenAwake !== false ? 'checked' : ''} ${wakeLock.isSupported() ? '' : 'disabled'}>
        </label>
        <label class="toggle-row">
          <span>${i18n.t('settingsShowVillagers')}</span>
          <input type="checkbox" id="chk-show-villagers" ${state.settings.showAmbientVillagers !== false ? 'checked' : ''}>
        </label>
      </div>

      <div class="settings-section">
        <h4>${i18n.t('settingsPrivacyTitle')}</h4>
        <label class="toggle-row">
          <span>${i18n.t('settingsAnonCounter')}</span>
          <input type="checkbox" id="chk-anon-counter" ${state.settings.allowAnonymousDay2Counter !== false ? 'checked' : ''}>
        </label>
        <p class="modal-sub" style="margin-bottom:6px">${i18n.t('settingsPrivacyDesc')}</p>
        <p class="modal-sub" style="color:#67E8F9;margin-bottom:4px">${
          state.settings.allowAnonymousDay2Counter === false
            ? i18n.t('settingsPrivacyStatusOff')
            : anonRetention.getDiagnostics().endpointConfigured
              ? i18n.t('settingsPrivacyStatusLive')
              : i18n.t('settingsPrivacyStatusClient')
        }</p>
        <div class="modal-sub">${i18n.t('settingsPrivacyPayloadLabel')}</div>
        <div class="privacy-preview" id="anon-payload-preview">${JSON.stringify(
          anonRetention.getDiagnostics().cohort?.lastPayload || {
            schema: 'lp_anon_v3_1',
            event: 'cohort_day0',
            cohortDay: new Date().toISOString().slice(0, 10),
            appVersion: balance.anonymousRetention?.appVersion || '0.3.1-dev',
          },
        )}</div>
      </div>

      <div class="settings-section">
        <h4>${i18n.t('settingsLangTitle')}</h4>
        <div class="lang-row">
          <button class="lang-btn ${i18n.lang === 'en' ? 'is-selected' : ''}" data-lang="en" type="button">English</button>
          <button class="lang-btn ${i18n.lang === 'vi' ? 'is-selected' : ''}" data-lang="vi" type="button">Tiếng Việt</button>
        </div>
      </div>

      <div class="settings-section">
        <h4>${i18n.t('settingsSaveTitle')}</h4>
        <p class="modal-sub" style="margin-bottom:8px">${i18n.t('settingsSaveHint')}</p>
        <textarea class="save-textarea" id="save-code-box" placeholder="${i18n.t('settingsImportPlaceholder')}"></textarea>
        <div class="btn-stack">
          <button class="btn-solid" id="btn-export-code" type="button">${i18n.t('settingsExportBtn')}</button>
          <button class="btn-outline" id="btn-import-code" type="button">${i18n.t('settingsImportBtn')}</button>
          <button class="btn-danger" id="btn-reset-save" type="button">${i18n.t('settingsResetBtn')}</button>
        </div>
      </div>

      <p class="settings-about">${i18n.t('settingsAbout')}</p>
    `;

    document.getElementById('modal-close').addEventListener('click', closeModal);

    document.getElementById('chk-ambience').addEventListener('change', (e) => {
      sound.unlock();
      state.settings.soundAmbience = e.target.checked;
      sound.setLayer('ambience', e.target.checked);
      persistState();
      syncHud();
    });
    document.getElementById('chk-music').addEventListener('change', (e) => {
      sound.unlock();
      state.settings.soundMusic = e.target.checked;
      sound.setLayer('music', e.target.checked);
      persistState();
      syncHud();
    });
    document.getElementById('chk-sfx').addEventListener('change', (e) => {
      sound.unlock();
      state.settings.soundSfx = e.target.checked;
      sound.setLayer('sfx', e.target.checked);
      persistState();
      syncHud();
    });
    document.getElementById('chk-reduce-effects').addEventListener('change', (e) => {
      state.settings.reduceEffects = e.target.checked;
      handleViewportResize();
      persistState();
    });
    const chkKeepAwake = document.getElementById('chk-keep-awake');
    if (chkKeepAwake) {
      chkKeepAwake.addEventListener('change', async (e) => {
        state.settings.keepScreenAwake = e.target.checked;
        await wakeLock.setEnabled(e.target.checked);
        persistState();
        showToast(i18n.t(e.target.checked ? 'toastWakeLockOn' : 'toastWakeLockOff'));
      });
    }
    const chkVillagers = document.getElementById('chk-show-villagers');
    if (chkVillagers) {
      chkVillagers.addEventListener('change', (e) => {
        state.settings.showAmbientVillagers = e.target.checked;
        persistState();
        showToast(i18n.t(e.target.checked ? 'toastVillagersOn' : 'toastVillagersOff'));
      });
    }
    const chkAnon = document.getElementById('chk-anon-counter');
    if (chkAnon) {
      chkAnon.addEventListener('change', async (e) => {
        state.settings.allowAnonymousDay2Counter = e.target.checked;
        if (!e.target.checked) {
          anonRetention.clearLocalCohort();
        }
        await anonRetention.evaluateAndReport({ enabled: e.target.checked, nowMs: Date.now() });
        persistState();
        showToast(i18n.t(e.target.checked ? 'toastAnonOn' : 'toastAnonOff'));
        renderSettingsModal();
      });
    }

    modalCard.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.lang;
        state.settings.lang = lang;
        i18n.setLang(lang);
        syncDocumentLocale();
        persistState();
        syncHud();
        renderSettingsModal();
      });
    });

    const box = document.getElementById('save-code-box');
    document.getElementById('btn-export-code').addEventListener('click', async () => {
      persistState();
      const code = storage.exportCode(state);
      box.value = code;
      box.select();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
        }
      } catch {
        // fallback to textarea selection
      }
      showToast(i18n.t('toastCodeCopied'));
    });

    document.getElementById('btn-import-code').addEventListener('click', () => {
      const res = storage.importCode(box.value, Date.now());
      if (!res.ok) {
        showToast(i18n.t('toastCodeInvalid'));
        return;
      }
      state = res.state;
      syncUnlockedSpots(spots, state);
      syncDailyState(state, fishList, Date.now());
      i18n.setLang(state.settings.lang);
      syncDocumentLocale();
      sound.setLayer('ambience', state.settings.soundAmbience);
      sound.setLayer('music', state.settings.soundMusic);
      sound.setLayer('sfx', state.settings.soundSfx);
      sound.setSpotAudio(getActiveSpot());
      engine.setStateReference(state);
      persistState({ force: true });
      closeModal();
      syncHud();
      showToast(i18n.t('toastCodeImported'));
    });

    const btnReset = document.getElementById('btn-reset-save');
    btnReset.addEventListener('click', () => {
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        btnReset.textContent = i18n.t('settingsResetConfirm');
        return;
      }
      storage.clear();
      state = createDefaultSave(Date.now());
      state.settings.lang = i18n.lang;
      syncDailyState(state, fishList, Date.now());
      sound.setSpotAudio(getActiveSpot());
      engine.setStateReference(state);
      persistState({ force: true });
      closeModal();
      syncHud();
      showToast(i18n.t('toastSaveReset'));
    });
  }

  // Primary pointer handlers
  function onHoldStart(e) {
    if (activeModal) return;
    if (e && e.cancelable) e.preventDefault();
    sound.unlock();
    engine.pointerDown();
    syncHud();
  }

  function onHoldEnd() {
    if (!engine.isHoldingInput) return;
    engine.pointerUp();
    syncHud();
  }

  btnPrimary.addEventListener('pointerdown', onHoldStart);
  canvas.addEventListener('pointerdown', onHoldStart);
  btnPrimary.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerup', onHoldEnd);
  window.addEventListener('pointercancel', onHoldEnd);

  window.addEventListener('keydown', (e) => {
    if (e.repeat || activeModal) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      onHoldStart();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      onHoldEnd();
    }
  });

  // Buttons wiring
  btnModeToggle.addEventListener('click', () => {
    sound.unlock();
    engine.setFishingMode(state.fishingMode === 'lure' ? 'float' : 'lure');
  });
  btnAuto.addEventListener('click', () => {
    sound.unlock();
    engine.toggleAutoFish();
  });
  btnSpots.addEventListener('click', () => {
    sound.unlock();
    renderSpotsModal();
  });
  btnCamp.addEventListener('click', () => {
    sound.unlock();
    renderCampModal('upgrades');
  });
  btnJournal.addEventListener('click', () => {
    sound.unlock();
    renderJournalModal('lanterns', state.activeSpotId || DEFAULT_SPOT_ID);
  });
  btnSnapshot.addEventListener('click', () => {
    sound.unlock();
    renderCardsModal();
  });
  btnDailyQuick.addEventListener('click', () => {
    sound.unlock();
    renderJournalModal('daily', state.activeSpotId || DEFAULT_SPOT_ID);
  });
  btnFocusQuick.addEventListener('click', () => {
    sound.unlock();
    renderFocusModal();
  });
  btnSettings.addEventListener('click', () => {
    sound.unlock();
    renderSettingsModal();
  });
  btnMuteQuick.addEventListener('click', () => {
    sound.unlock();
    const turnOn = !anySoundEnabled();
    state.settings.soundAmbience = turnOn;
    state.settings.soundMusic = turnOn;
    state.settings.soundSfx = turnOn;
    sound.setLayer('ambience', turnOn);
    sound.setLayer('music', turnOn);
    sound.setLayer('sfx', turnOn);
    persistState();
    syncHud();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      persistState();
    } else {
      lastFrame = performance.now();
    }
  });
  window.addEventListener('pagehide', () => persistState());
  window.addEventListener('beforeunload', () => persistState());
  setInterval(() => {
    if (document.visibilityState !== 'hidden') persistState();
  }, 20000);

  // Check offline earnings on launch
  const offlineReport = calculateOfflineEarnings(
    fishList,
    balance,
    state,
    nowMs,
    Math.random,
    getActiveSpot(),
    shopData,
  );
  if (offlineReport) {
    renderAwayModal(offlineReport);
  } else {
    persistState();
    if (!isCheckedInToday(state, nowMs)) {
      setTimeout(() => {
        if (!activeModal) showToast(i18n.t('toastCheckInReadyHint'));
      }, 900);
    }
  }

  syncDocumentLocale();
  syncHud();

  // Main loop with ADAPTIVE FRAME PACING + QUALITY GOVERNOR (mobile performance, [L1210-121300]):
  //  - 60 FPS only while the player is actively casting/reeling (input-sensitive phases)
  //  - 30 FPS during calm idle/waiting (cozy scene animates smoothly at half the GPU/CPU cost)
  //  - 20 FPS while a full modal (journal/shop/settings) covers the pier
  //  - if a frame's render cost stays high on a weak phone, devicePixelRatio is stepped down 2 -> 1
  //  Simulation (engine/weather/focus timer) still updates every rAF so gameplay timing is unchanged.
  const INTERACTIVE_PHASES = new Set([
    PHASE.CHARGING,
    PHASE.CAST_FLIGHT,
    PHASE.NIBBLE,
    PHASE.LURE_RETRIEVE,
    PHASE.BITE,
    PHASE.REELING,
  ]);
  const perfStats = {
    rafFrames: 0,
    renderedFrames: 0,
    renderMsTotal: 0,
    renderMsEma: 0,
    govSamples: 0,
    dprDownshifts: 0,
    targetFps: 60,
  };
  let renderDtAccum = 0;
  let lastRenderAt = -Infinity;

  function pickTargetFps() {
    if (activeModal && activeModal !== 'catch') return 20;
    if (INTERACTIVE_PHASES.has(engine.phase) || renderer.hasActiveEffects()) return 60;
    return 30;
  }

  function runQualityGovernor(costMs) {
    perfStats.renderMsEma = perfStats.govSamples === 0 ? costMs : perfStats.renderMsEma * 0.93 + costMs * 0.07;
    perfStats.govSamples += 1;
    if (perfStats.govSamples >= 90 && perfStats.renderMsEma > 10 && renderer.qualityDprCap > 1) {
      renderer.qualityDprCap = Math.max(1, renderer.qualityDprCap - 0.25);
      renderer.resize(Boolean(state.settings.reduceEffects));
      perfStats.dprDownshifts += 1;
      perfStats.govSamples = 0;
    }
  }

  let lastFrame = performance.now();
  let lastHudPillText = '';
  let lastFocusSec = -1;
  let playSecAccum = 0;
  function tick(now) {
    const rawDt = (now - lastFrame) / 1000;
    lastFrame = now;

    if (document.visibilityState === 'hidden') {
      requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min(0.1, Math.max(0, rawDt));
    playSecAccum += dt;
    if (playSecAccum >= 1) {
      const whole = Math.floor(playSecAccum);
      playSecAccum -= whole;
      state.stats.totalPlaySec = (state.stats.totalPlaySec || 0) + whole;
    }

    if (activeModal !== 'away') {
      engine.update(dt);
      weatherSystem.update(dt, getActiveSpot());
      if (focusTimer.active) {
        focusTimer.update(dt, rollQuietFocusCatch);
        const rem = Math.ceil(focusTimer.remainingSec);
        if (rem !== lastFocusSec) {
          lastFocusSec = rem;
          focusValueEl.textContent = focusTimer.formatRemaining();
          if (engine.phase === PHASE.IDLE) {
            hintEl.textContent = i18n.t('hintFocusActive', { time: focusTimer.formatRemaining() });
          }
        }
      }
    }

    renderDtAccum += dt;
    perfStats.rafFrames += 1;
    const targetFps = pickTargetFps();
    perfStats.targetFps = targetFps;
    if (now - lastRenderAt >= 1000 / targetFps - 2) {
      lastRenderAt = now;
      const t0 = performance.now();
      renderer.render(renderDtAccum, engine, state, {
        weather: weatherSystem.getCurrent(),
        festivalActive: getFestivalStatus().active,
      });
      const cost = performance.now() - t0;
      renderDtAccum = 0;
      perfStats.renderedFrames += 1;
      perfStats.renderMsTotal += cost;
      runQualityGovernor(cost);
    }

    const curPill = formatPhaseWeatherPill();
    if (curPill !== lastHudPillText) {
      lastHudPillText = curPill;
      phaseEl.textContent = curPill;
    }

    if (engine.phase === PHASE.REELING && engine.needsTensionMinigame()) {
      const warn = engine.reelTension >= balance.reeling.tensionWarningThreshold;
      btnPrimary.textContent = i18n.t(warn ? 'btnReelingEase' : 'btnReelingHold');
      btnPrimary.classList.toggle('is-ease', warn);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Expose read-only diagnostics hook for automated mobile/CDP playtests
  window.__lanternPierDiag = {
    getAudio: () => sound.getDiagnostics(),
    getWakeLock: () => wakeLock.getState(),
    getRetention: () => anonRetention.getDiagnostics(),
    getVillageStats: () => computeVillageStats(state, fishList, spots, badgesList),
    getPerf: () => ({ ...perfStats, dpr: renderer.dpr, qualityDprCap: renderer.qualityDprCap }),
    getPortal: () => ({ ...portal }),
    resetPerf: () => {
      perfStats.rafFrames = 0;
      perfStats.renderedFrames = 0;
      perfStats.renderMsTotal = 0;
      return true;
    },
    getPierRankView: () => {
      const v = getPierRankView();
      return { id: v.rk.id, tier: v.rk.tier, totalTiers: v.rk.totalTiers, score: v.rk.score, title: v.title, tierLabel: v.tierLabel, cardValue: v.cardValue };
    },
    getStateSummary: () => ({
      coins: state.coins,
      lanternOil: state.lanternOil,
      activeSpotId: state.activeSpotId,
      fishingMode: state.fishingMode,
      keepScreenAwake: state.settings.keepScreenAwake,
      reduceEffects: state.settings.reduceEffects,
      showAmbientVillagers: state.settings.showAmbientVillagers,
      allowAnonymousDay2Counter: state.settings.allowAnonymousDay2Counter,
      visitDays: getVisitDaysCount(state),
      checkedInToday: isCheckedInToday(state, Date.now()),
    }),
  };

  if (
    portal.serviceWorker &&
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot().catch((err) => {
  const hint = document.getElementById('hint-line');
  if (hint) {
    hint.textContent = `Could not start Lantern Pier (${err.message}). Please serve via HTTP (e.g. python -m http.server).`;
  }
});
