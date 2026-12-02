/**
 * main.js — Lantern Pier MVP v0.1 entry point.
 * Wires Data JSON + Adapters (Storage / NoopAds / NoopBilling / Share) +
 * SoundEngine + FishingEngine + PierRenderer + Responsive UI + PWA registration.
 */

import { LocalStorageAdapter, createDefaultSave } from './adapters/StorageAdapter.js';
import { NoopAdsAdapter } from './adapters/AdsAdapter.js';
import { NoopBillingAdapter } from './adapters/BillingAdapter.js';
import { WebShareAdapter } from './adapters/ShareAdapter.js';
import { I18n } from './i18n/i18n.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { calculateOfflineEarnings, getNextUpgrade } from './core/Economy.js';
import { FishingEngine, PHASE } from './core/FishingEngine.js';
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
  const [balance, fishList] = await Promise.all([
    loadJson('./data/balance.json'),
    loadJson('./data/fish.json'),
  ]);

  // Cleanly separated platform adapters (ready for Capacitor later)
  const storage = new LocalStorageAdapter();
  const ads = new NoopAdsAdapter();
  const billing = new NoopBillingAdapter();
  const share = new WebShareAdapter();
  await Promise.all([ads.initialize(), billing.initialize()]);

  const nowMs = Date.now();
  let state = storage.load(nowMs) || createDefaultSave(nowMs);
  const i18n = new I18n(state.settings.lang);
  const sound = new SoundEngine(state.settings);

  // DOM elements
  const canvas = document.getElementById('game-canvas');
  const coinsEl = document.getElementById('coins-value');
  const lanternsEl = document.getElementById('lanterns-value');
  const phaseEl = document.getElementById('phase-label');
  const hintEl = document.getElementById('hint-line');
  const btnPrimary = document.getElementById('btn-primary');
  const btnAuto = document.getElementById('btn-auto');
  const lblAuto = document.getElementById('lbl-auto');
  const btnUpgrades = document.getElementById('btn-upgrades');
  const lblUpgrades = document.getElementById('lbl-upgrades');
  const btnCollection = document.getElementById('btn-collection');
  const lblCollection = document.getElementById('lbl-collection');
  const btnSnapshot = document.getElementById('btn-snapshot');
  const lblSnapshot = document.getElementById('lbl-snapshot');
  const btnSettings = document.getElementById('btn-settings');
  const btnMuteQuick = document.getElementById('btn-mute-quick');
  const toastContainer = document.getElementById('toast-container');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalCard = document.getElementById('modal-card');

  let activeModal = null; // null | 'catch' | 'upgrades' | 'collection' | 'away' | 'settings'
  let resetConfirmArmed = false;

  const renderer = new PierRenderer(canvas, fishList, balance);
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());

  function persistState({ force = false } = {}) {
    // Do not overwrite lastActiveTs while an unclaimed Away modal is open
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

  // Close non-blocking modals on backdrop click
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop && activeModal !== 'catch' && activeModal !== 'away') {
      closeModal();
    }
  });

  const engine = new FishingEngine({
    fishList,
    balance,
    state,
    onEvent(type, payload) {
      switch (type) {
        case 'cast':
          sound.playCast(payload.isSweet);
          if (payload.isSweet) {
            showToast(i18n.t('toastSweetCast'));
          }
          break;
        case 'bobberLanded':
          sound.playPlop();
          renderer.spawnRipple(payload.targetRatio, 1.1);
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
        case 'catchResolved':
          if (payload.hungNewLantern) {
            sound.playLanternHang();
            renderer.triggerNewLanternFlash();
            showToast(i18n.t('toastLanternHung'));
          } else if (payload.coinsDelta > 0 && !payload.silentAuto) {
            sound.playCoin();
          }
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

  function syncHud() {
    coinsEl.textContent = state.coins.toLocaleString();
    lanternsEl.textContent = `${state.lanternOrder.length}/${fishList.length}`;
    phaseEl.textContent = i18n.t(renderer.getAtmospherePhaseKey(engine.cyclePhase));
    btnMuteQuick.textContent = anySoundEnabled() ? '🔊' : '🔇';

    lblUpgrades.textContent = i18n.t('btnUpgrades');
    lblCollection.textContent = i18n.t('btnCollection');
    lblSnapshot.textContent = i18n.t('btnSnapshot');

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

    // Update primary button & hint text according to phase
    btnPrimary.classList.remove('is-bite', 'is-waiting', 'is-ease', 'is-holding');
    if (engine.isHoldingInput) {
      btnPrimary.classList.add('is-holding');
    }

    switch (engine.phase) {
      case PHASE.IDLE:
        btnPrimary.textContent = i18n.t('btnHoldCast');
        hintEl.textContent = state.autoFishEnabled ? i18n.t('hintAutoActive') : i18n.t('hintIdle');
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
    openModal('catch', `rarity-${sp.rarity}`);

    modalCard.innerHTML = `
      <div class="catch-badges">
        <span class="badge" style="color:${rc.text};background:${rc.bg};border-color:${rc.border}">${i18n.rarityLabel(sp.rarity)}</span>
        ${caught.isFirstEver ? `<span class="badge badge-new">🏮 ${i18n.t('modalCatchNewSpecies')}</span>` : ''}
        ${caught.isNewRecord ? `<span class="badge badge-record">★ ${i18n.t('modalCatchNewRecord')}</span>` : ''}
      </div>
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${i18n.fishName(sp.id)}</h3>
        </div>
      </div>
      <div class="catch-canvas-wrap">
        <canvas id="catch-fish-canvas" width="240" height="128"></canvas>
      </div>
      <p class="catch-note">${i18n.fishNote(sp.id)}</p>
      <div class="catch-meta">
        <span>📏 ${i18n.t('modalCatchSize', { cm: caught.cm })}</span>
        <span style="color:#FFB454">🪙 ${i18n.t('modalCatchValue', { coins: caught.sellCoins })}</span>
      </div>
      <div class="btn-stack">
        ${
          caught.isFirstEver
            ? `<button class="btn-solid" id="btn-keep-catch" type="button">🏮 ${i18n.t('modalCatchKeepLantern', { bonus: caught.discoveryBonus })}</button>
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

  function renderUpgradesModal() {
    openModal('upgrades');
    const tracks = [
      { key: 'rod', icon: '🎋', name: i18n.t('upgradeRodName'), desc: i18n.t('upgradeRodDesc') },
      { key: 'line', icon: '🧵', name: i18n.t('upgradeLineName'), desc: i18n.t('upgradeLineDesc') },
      { key: 'bait', icon: '✨', name: i18n.t('upgradeBaitName'), desc: i18n.t('upgradeBaitDesc') },
    ];

    const itemsHtml = tracks
      .map((tr) => {
        const lvl = state.upgrades[tr.key];
        const next = getNextUpgrade(balance, tr.key, lvl);
        const canBuy = next && state.coins >= next.cost;
        const btnLabel = next ? i18n.t('upgradeBuy', { cost: next.cost }) : i18n.t('upgradeMaxed');
        return `
          <div class="upgrade-item">
            <div class="upgrade-info">
              <h4>${tr.icon} ${tr.name} <span style="color:#FFB454;font-size:0.82rem">${i18n.t('upgradeLevel', { level: lvl })}</span></h4>
              <p>${tr.desc}</p>
            </div>
            <button class="upgrade-action" data-track="${tr.key}" type="button" ${!canBuy ? 'disabled' : ''}>${btnLabel}</button>
          </div>
        `;
      })
      .join('');

    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${i18n.t('modalUpgradesTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalUpgradesSub')}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      ${itemsHtml}
    `;

    document.getElementById('modal-close').addEventListener('click', closeModal);
    modalCard.querySelectorAll('.upgrade-action').forEach((btn) => {
      btn.addEventListener('click', () => {
        const track = btn.dataset.track;
        const lvl = state.upgrades[track];
        const next = getNextUpgrade(balance, track, lvl);
        if (!next) return;
        if (state.coins < next.cost) {
          showToast(i18n.t('toastNotEnoughCoins', { cost: next.cost }));
          return;
        }
        state.coins -= next.cost;
        state.upgrades[track] = next.level;
        sound.playCoin();
        persistState();
        syncHud();
        const nameKey = track === 'rod' ? 'upgradeRodName' : track === 'line' ? 'upgradeLineName' : 'upgradeBaitName';
        showToast(i18n.t('toastUpgradeBought', { name: i18n.t(nameKey), level: next.level }));
        renderUpgradesModal();
      });
    });
  }

  function renderCollectionModal() {
    openModal('collection');

    const tilesHtml = fishList
      .map((sp) => {
        const entry = state.collection[sp.id];
        const discovered = Boolean(entry && entry.caughtCount > 0);
        const lit = Boolean(entry && entry.kept);
        const rc = RARITY_COLORS[sp.rarity] || RARITY_COLORS.common;
        return `
          <div class="fish-tile ${lit ? 'is-lit' : ''}" style="border-color:${discovered ? rc.border : 'rgba(245,239,230,0.12)'}">
            <canvas class="col-fish-canvas" data-id="${sp.id}" data-sil="${discovered ? '0' : '1'}" width="150" height="72"></canvas>
            <div class="fish-tile-name">${discovered ? i18n.fishName(sp.id) : '???'}</div>
            <div class="fish-tile-meta" style="color:${rc.text}">${i18n.rarityLabel(sp.rarity)} • ${
              lit ? `🏮 ${i18n.t('collectionLitBadge')}` : i18n.t('collectionUnlitBadge')
            }</div>
            <div class="fish-tile-meta">${
              discovered
                ? `${i18n.t('collectionCaughtCount', { count: entry.caughtCount })} • ${i18n.t('collectionBestSize', { cm: entry.bestCm })}`
                : (sp.minBaitLevel || 1) > state.upgrades.bait
                  ? i18n.t('collectionNeedsBait', { level: sp.minBaitLevel })
                  : i18n.t('collectionUndiscovered')
            }</div>
          </div>
        `;
      })
      .join('');

    modalCard.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${i18n.t('modalCollectionTitle')}</h3>
          <p class="modal-sub">${i18n.t('modalCollectionSub', { lit: state.lanternOrder.length, total: fishList.length })}</p>
        </div>
        <button class="close-btn" id="modal-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="collection-grid">${tilesHtml}</div>
    `;

    document.getElementById('modal-close').addEventListener('click', closeModal);
    const fishMap = new Map(fishList.map((f) => [f.id, f]));
    modalCard.querySelectorAll('.col-fish-canvas').forEach((cv) => {
      const sp = fishMap.get(cv.dataset.id);
      if (sp) {
        drawFishIllustration(cv.getContext('2d'), sp, cv.width, cv.height, {
          silhouette: cv.dataset.sil === '1',
        });
      }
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
          <p class="modal-sub">${i18n.t('modalAwaySub', { duration: i18n.formatDuration(report.awaySec) })}</p>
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
      // Apply offline rewards cleanly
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
        if (item.hungLantern && !state.lanternOrder.includes(item.speciesId)) {
          state.lanternOrder.push(item.speciesId);
        }
      }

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
        // user can still copy directly from textarea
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
      i18n.setLang(state.settings.lang);
      syncDocumentLocale();
      sound.setLayer('ambience', state.settings.soundAmbience);
      sound.setLayer('music', state.settings.soundMusic);
      sound.setLayer('sfx', state.settings.soundSfx);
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
      engine.setStateReference(state);
      persistState({ force: true });
      closeModal();
      syncHud();
      showToast(i18n.t('toastSaveReset'));
    });
  }

  // Primary pointer handlers (shared by primary button & canvas tap/hold)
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
  window.addEventListener('pointerup', onHoldEnd);
  window.addEventListener('pointercancel', onHoldEnd);

  // Desktop keyboard support (Space / Enter)
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (activeModal) return;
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

  // Dock & HUD buttons
  btnAuto.addEventListener('click', () => {
    sound.unlock();
    engine.toggleAutoFish();
  });
  btnUpgrades.addEventListener('click', () => {
    sound.unlock();
    renderUpgradesModal();
  });
  btnCollection.addEventListener('click', () => {
    sound.unlock();
    renderCollectionModal();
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
  btnSnapshot.addEventListener('click', async () => {
    sound.unlock();
    sound.playShutter();
    const watermark = i18n.t('snapshotWatermark', {
      lit: state.lanternOrder.length,
      total: fishList.length,
    });
    const snapCanvas = renderer.createSnapshotCanvas(engine, state, watermark);
    const stamp = new Date().toISOString().slice(0, 10);
    const res = await share.shareOrDownloadPng(
      snapCanvas,
      `lantern-pier-${state.lanternOrder.length}lanterns-${stamp}.png`,
      i18n.t('snapshotShareText', {
        lit: state.lanternOrder.length,
        total: fishList.length,
      }),
    );
    if (res.ok) {
      showToast(i18n.t('toastSnapshotSaved'));
    } else if (res.method === 'cancelled') {
      showToast(i18n.t('toastSnapshotCancelled'));
    }
  });

  // Periodic save + visibility timestamp update (for accurate 8h offline earnings)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      persistState();
    }
  });
  window.addEventListener('beforeunload', () => persistState());
  setInterval(() => persistState(), 20000);

  // Check offline earnings on launch
  const offlineReport = calculateOfflineEarnings(fishList, balance, state, nowMs);
  if (offlineReport) {
    renderAwayModal(offlineReport);
  } else {
    persistState();
  }

  syncDocumentLocale();
  syncHud();

  // Main 60 FPS animation loop
  let lastFrame = performance.now();
  let lastHudPhaseKey = '';
  function tick(now) {
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;

    if (activeModal !== 'away') {
      engine.update(dt);
    }
    renderer.render(dt, engine, state);

    const curPhaseKey = renderer.getAtmospherePhaseKey(engine.cyclePhase);
    if (curPhaseKey !== lastHudPhaseKey) {
      lastHudPhaseKey = curPhaseKey;
      phaseEl.textContent = i18n.t(curPhaseKey);
    }

    if (engine.phase === PHASE.REELING && engine.needsTensionMinigame()) {
      const warn = engine.reelTension >= balance.reeling.tensionWarningThreshold;
      btnPrimary.textContent = i18n.t(warn ? 'btnReelingEase' : 'btnReelingHold');
      btnPrimary.classList.toggle('is-ease', warn);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Register offline PWA Service Worker when served over HTTP(S)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot().catch((err) => {
  const hint = document.getElementById('hint-line');
  if (hint) {
    hint.textContent = `Could not start Lantern Pier (${err.message}). Please serve via HTTP (e.g. python -m http.server).`;
  }
});
