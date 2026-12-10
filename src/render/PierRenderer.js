/**
 * PierRenderer.js — 60 FPS mobile-friendly HTML5 Canvas 2D renderer (v0.3-dev).
 * Features:
 *   - 3 distinct spots (Harbor Pier, Misty Lotus Cove, Rainy Night Harbor with lighthouse & moored boat)
 *   - Weather effects (Clear, Breeze, Mist, Light Rain with rain-boosted lantern glow + reduceEffects toggle)
 *   - Cosmetic Pier Decor props (bench, tea table, moonflower pot, fairy lights, festival banner, string colors, cat coats)
 *   - Lantern Festival floating sky lanterns
 *   - Equipped rod/bait colors + Lure retrieve pulse indicator
 *   - Clean Snapshot Pier PNG + 1080x1350 Shareable Pier Card PNG (100% offline)
 */

import { DEFAULT_SPOT_ID, getSpotLanterns } from '../adapters/StorageAdapter.js';
import { getEquippedBait, getEquippedRod } from '../core/Economy.js';
import { PHASE } from '../core/FishingEngine.js';
import { drawLanternShape } from './FishArt.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(hexA, hexB, t) {
  const pa = parseInt(hexA.slice(1), 16);
  const pb = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, t));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
  const b = Math.round(lerp(pa & 255, pb & 255, t));
  return `rgb(${r}, ${g}, ${b})`;
}

export class PierRenderer {
  constructor(canvas, fishList, balance, spots = [], shop = null, decorData = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.fishMap = new Map(fishList.map((f) => [f.id, f]));
    this.balance = balance;
    this.spots = Array.isArray(spots) ? spots : [];
    this.spotsMap = new Map(this.spots.map((s) => [s.id, s]));
    this.shop = shop;
    this.decorData = decorData;
    this.stringPaletteMap = new Map((decorData?.strings || []).map((s) => [s.id, s]));

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.time = 0;

    // Offscreen caches for 60 FPS on mid-range phones
    this._backdropCanvas = document.createElement('canvas');
    this._backdropCtx = this._backdropCanvas.getContext('2d');
    this._cachedPhase = -1;
    this._cachedSpotId = '';
    this._cachedW = 0;
    this._cachedH = 0;
    this._glowCache = new Map();

    // Spot 2 floating lotus pads & drifting paper lanterns
    this._lotusPads = [
      { x: 0.46, y: 0.14, rx: 16, ry: 6, flower: true, phase: 0.4 },
      { x: 0.56, y: 0.28, rx: 20, ry: 7.5, flower: false, phase: 1.8 },
      { x: 0.67, y: 0.19, rx: 14, ry: 5.5, flower: true, phase: 2.9 },
      { x: 0.78, y: 0.36, rx: 22, ry: 8, flower: true, phase: 4.1 },
      { x: 0.5, y: 0.52, rx: 17, ry: 6.5, flower: false, phase: 5.2 },
      { x: 0.86, y: 0.22, rx: 15, ry: 5.5, flower: false, phase: 0.9 },
    ];
    this._paperLanterns = [
      { baseX: 0.54, yFrac: 0.12, speed: 4.5, phase: 0.5, color: '#FFD6A5' },
      { baseX: 0.72, yFrac: 0.24, speed: 3.4, phase: 2.1, color: '#FBCFE8' },
      { baseX: 0.85, yFrac: 0.44, speed: 2.8, phase: 4.0, color: '#FDE68A' },
    ];

    // Deterministic stars, fireflies, raindrops, breeze petals, festival sky lanterns
    this._stars = Array.from({ length: 58 }, (_, i) => ({
      x: ((i * 73.13 + 17) % 100) / 100,
      y: ((i * 41.77 + 5) % 44) / 100,
      r: 0.7 + ((i * 19) % 10) * 0.14,
      twinkleSpeed: 1.1 + (i % 7) * 0.35,
      phase: i * 1.37,
    }));

    this._fireflies = Array.from({ length: 14 }, (_, i) => ({
      baseX: 0.08 + ((i * 29.3) % 84) / 100,
      baseY: 0.28 + ((i * 17.7) % 34) / 100,
      speed: 0.35 + (i % 5) * 0.14,
      ampX: 12 + (i % 4) * 7,
      ampY: 6 + (i % 3) * 5,
      phase: i * 2.1,
    }));

    this._rainDrops = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 37.9 + 11) % 100) / 100,
      y: ((i * 53.7 + 7) % 100) / 100,
      speed: 0.65 + (i % 5) * 0.13,
      len: 10 + (i % 4) * 4,
    }));

    this._breezePetals = Array.from({ length: 12 }, (_, i) => ({
      x: ((i * 41.3 + 9) % 100) / 100,
      y: 0.14 + ((i * 23.1) % 46) / 100,
      speed: 0.035 + (i % 4) * 0.012,
      phase: i * 1.7,
    }));

    this._skyLanterns = Array.from({ length: 14 }, (_, i) => ({
      x: 0.12 + ((i * 31.7) % 80) / 100,
      y: ((i * 27.3) % 100) / 100,
      speed: 0.022 + (i % 4) * 0.006,
      scale: 0.65 + (i % 4) * 0.18,
      phase: i * 1.45,
      color: i % 3 === 0 ? '#FFB454' : i % 3 === 1 ? '#FDE68A' : '#FDBA74',
    }));

    this._ripples = [];
    this.qualityDprCap = 2;
    this._rainSplashTimer = 0;
    this._catExciteTimer = 0;
    this._catJumpPhase = 0;
    this._newLanternFlash = 0;
  }

  resize(reduceEffects = false) {
    const rect = this.canvas.getBoundingClientRect();
    const baseCap = reduceEffects ? 1.5 : 2;
    // qualityDprCap is lowered at runtime by the adaptive quality governor in main.js on slow devices
    const dprCap = Math.min(baseCap, this.qualityDprCap || 2);
    this.dpr = Math.max(1, Math.min(dprCap, window.devicePixelRatio || 1));
    this.width = Math.max(320, Math.round(rect.width));
    this.height = Math.max(280, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this._cachedW = 0;
  }

  spawnRipple(targetRatio, strength = 1) {
    const geom = this._getLayout(this.width, this.height);
    const x = lerp(geom.waterLeftX, geom.waterRightX, targetRatio);
    const y = geom.bobberY;
    this._ripples.push({
      x,
      y,
      radius: 4,
      maxRadius: 26 + strength * 26,
      alpha: 0.72,
      speed: 32 + strength * 22,
    });
  }

  triggerCatExcitement() {
    this._catExciteTimer = 3.2;
  }

  triggerNewLanternFlash() {
    this._newLanternFlash = 1.6;
  }

  getAtmospherePhaseKey(cyclePhase) {
    if (cyclePhase < 0.28) return 'phaseDusk';
    if (cyclePhase < 0.54) return 'phaseTwilight';
    if (cyclePhase < 0.86) return 'phaseNight';
    return 'phaseDawn';
  }

  _getSkyPalette(cyclePhase, spot = null) {
    const p = spot?.atmosphere?.palettes;
    const dusk = p?.dusk || { top: '#242752', mid: '#4D3B6B', horizon: '#D97E5C', waterTop: '#2E6674', waterBottom: '#153644' };
    const twilight = p?.twilight || { top: '#151B36', mid: '#1B2340', horizon: '#344068', waterTop: '#1F5C6B', waterBottom: '#0F2B38' };
    const night = p?.night || { top: '#0D1328', mid: '#16203C', horizon: '#223354', waterTop: '#174857', waterBottom: '#0A1E29' };

    if (cyclePhase < 0.35) {
      const t = cyclePhase / 0.35;
      return {
        top: lerpColor(dusk.top, twilight.top, t),
        mid: lerpColor(dusk.mid, twilight.mid, t),
        horizon: lerpColor(dusk.horizon, twilight.horizon, t),
        waterTop: lerpColor(dusk.waterTop, twilight.waterTop, t),
        waterBottom: lerpColor(dusk.waterBottom, twilight.waterBottom, t),
        starAlpha: lerp(0.18, 0.82, t),
      };
    }
    if (cyclePhase < 0.78) {
      const t = (cyclePhase - 0.35) / 0.43;
      return {
        top: lerpColor(twilight.top, night.top, t),
        mid: lerpColor(twilight.mid, night.mid, t),
        horizon: lerpColor(twilight.horizon, night.horizon, t),
        waterTop: lerpColor(twilight.waterTop, night.waterTop, t),
        waterBottom: lerpColor(twilight.waterBottom, night.waterBottom, t),
        starAlpha: lerp(0.82, 1.0, Math.sin(t * Math.PI)),
      };
    }
    const t = (cyclePhase - 0.78) / 0.22;
    return {
      top: lerpColor(night.top, dusk.top, t),
      mid: lerpColor(night.mid, dusk.mid, t),
      horizon: lerpColor(night.horizon, dusk.horizon, t),
      waterTop: lerpColor(night.waterTop, dusk.waterTop, t),
      waterBottom: lerpColor(night.waterBottom, dusk.waterBottom, t),
      starAlpha: lerp(0.85, 0.18, t),
    };
  }

  _getLayout(w, h) {
    const isPortrait = h > w * 1.05;
    const horizonY = h * (isPortrait ? 0.53 : 0.56);
    const pierDeckY = horizonY + h * 0.045;
    const pierEndX = w * (isPortrait ? 0.44 : 0.39);
    const waterLeftX = pierEndX + w * 0.08;
    const waterRightX = w * 0.9;
    const bobberY = horizonY + (h - horizonY) * 0.34;
    const postLeftX = w * 0.07;
    const postRightX = pierEndX - w * 0.03;
    const postTopY = pierDeckY - h * (isPortrait ? 0.22 : 0.29);

    return {
      isPortrait,
      horizonY,
      pierDeckY,
      pierEndX,
      waterLeftX,
      waterRightX,
      bobberY,
      postLeftX,
      postRightX,
      postTopY,
    };
  }

  _getGlowSprite(color) {
    if (this._glowCache.has(color)) {
      return this._glowCache.get(color);
    }
    const size = 96;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d');
    const grad = gctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color + '66');
    grad.addColorStop(1, color + '00');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
    this._glowCache.set(color, c);
    return c;
  }

  _ensureBackdrop(w, h, cyclePhase, spot) {
    const spotId = spot?.id || DEFAULT_SPOT_ID;
    const needsBake =
      this._cachedW !== w ||
      this._cachedH !== h ||
      this._cachedSpotId !== spotId ||
      Math.abs(this._cachedPhase - cyclePhase) > 0.014;

    if (!needsBake) return;

    this._cachedW = w;
    this._cachedH = h;
    this._cachedSpotId = spotId;
    this._cachedPhase = cyclePhase;

    this._backdropCanvas.width = w;
    this._backdropCanvas.height = h;
    const ctx = this._backdropCtx;
    const pal = this._getSkyPalette(cyclePhase, spot);
    const g = this._getLayout(w, h);
    const isLotusCove = spotId === 'misty_lotus_cove';
    const isRainyHarbor = spotId === 'rainy_night_harbor';

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, g.horizonY);
    skyGrad.addColorStop(0, pal.top);
    skyGrad.addColorStop(0.58, pal.mid);
    skyGrad.addColorStop(1, pal.horizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, g.horizonY + 2);

    // Distant hills / harbor breakwater
    ctx.fillStyle = isRainyHarbor
      ? 'rgba(13, 21, 40, 0.70)'
      : isLotusCove
        ? 'rgba(18, 38, 52, 0.56)'
        : 'rgba(20, 29, 54, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, g.horizonY);
    ctx.quadraticCurveTo(w * 0.22, g.horizonY - h * 0.09, w * 0.48, g.horizonY - h * 0.03);
    ctx.quadraticCurveTo(w * 0.76, g.horizonY - h * 0.11, w, g.horizonY - h * 0.02);
    ctx.lineTo(w, g.horizonY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isRainyHarbor
      ? 'rgba(10, 18, 34, 0.90)'
      : isLotusCove
        ? 'rgba(14, 32, 42, 0.84)'
        : 'rgba(17, 26, 46, 0.82)';
    ctx.beginPath();
    ctx.moveTo(0, g.horizonY);
    ctx.quadraticCurveTo(w * 0.34, g.horizonY - h * 0.04, w * 0.62, g.horizonY - h * 0.015);
    ctx.quadraticCurveTo(w * 0.84, g.horizonY - h * 0.055, w, g.horizonY - h * 0.01);
    ctx.lineTo(w, g.horizonY);
    ctx.closePath();
    ctx.fill();

    // Spot 2: distant lantern pavilion silhouette
    if (isLotusCove) {
      const px = w * 0.74;
      const py = g.horizonY - 2;
      ctx.fillStyle = 'rgba(12, 24, 34, 0.86)';
      ctx.fillRect(px - 22, py - 18, 44, 18);
      ctx.beginPath();
      ctx.moveTo(px - 32, py - 18);
      ctx.quadraticCurveTo(px, py - 34, px + 32, py - 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 206, 140, 0.72)';
      ctx.fillRect(px - 5, py - 13, 10, 8);
    }

    // Spot 3: Rainy Night Harbor distant lighthouse + moored sailboat silhouette
    if (isRainyHarbor) {
      const lx = w * 0.82;
      const ly = g.horizonY - 2;
      ctx.fillStyle = 'rgba(14, 24, 42, 0.94)';
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly);
      ctx.lineTo(lx - 6, ly - 52);
      ctx.lineTo(lx + 6, ly - 52);
      ctx.lineTo(lx + 10, ly);
      ctx.closePath();
      ctx.fill();
      // Lighthouse dome & warm lamp room
      ctx.fillStyle = '#FFE4A3';
      ctx.fillRect(lx - 5, ly - 60, 10, 8);
      ctx.fillStyle = 'rgba(14, 24, 42, 0.96)';
      ctx.beginPath();
      ctx.moveTo(lx - 8, ly - 60);
      ctx.lineTo(lx, ly - 68);
      ctx.lineTo(lx + 8, ly - 60);
      ctx.closePath();
      ctx.fill();

      // Distant moored sailboat silhouette
      const bx = w * 0.6;
      const by = g.horizonY + 2;
      ctx.fillStyle = 'rgba(12, 20, 36, 0.88)';
      ctx.beginPath();
      ctx.moveTo(bx - 16, by);
      ctx.lineTo(bx + 18, by);
      ctx.lineTo(bx + 12, by + 6);
      ctx.lineTo(bx - 12, by + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(28, 42, 68, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - 32);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 196, 118, 0.78)';
      ctx.beginPath();
      ctx.arc(bx + 5, by - 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Water gradient
    const waterGrad = ctx.createLinearGradient(0, g.horizonY, 0, h);
    waterGrad.addColorStop(0, pal.waterTop);
    waterGrad.addColorStop(0.6, isRainyHarbor ? '#0E2E3E' : isLotusCove ? '#123A44' : '#174857');
    waterGrad.addColorStop(1, pal.waterBottom);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, g.horizonY, w, h - g.horizonY);

    // Horizon glow reflection
    const horRef = ctx.createLinearGradient(0, g.horizonY, 0, g.horizonY + h * 0.16);
    horRef.addColorStop(
      0,
      isRainyHarbor
        ? 'rgba(180, 165, 190, 0.16)'
        : isLotusCove
          ? 'rgba(232, 168, 178, 0.22)'
          : 'rgba(255, 180, 110, 0.20)',
    );
    horRef.addColorStop(1, 'rgba(255, 180, 110, 0)');
    ctx.fillStyle = horRef;
    ctx.fillRect(0, g.horizonY, w, h * 0.16);

    // Pier submerged pilings / stone quay wall
    const postPositions = [g.postLeftX, (g.postLeftX + g.postRightX) * 0.5, g.postRightX];
    if (isRainyHarbor) {
      ctx.fillStyle = '#182235';
      ctx.fillRect(0, g.pierDeckY + 6, g.pierEndX + 2, h - g.pierDeckY);
      ctx.fillStyle = '#24324A';
      for (let row = 0; row < 5; row += 1) {
        const sy = g.pierDeckY + 12 + row * 18;
        for (let col = 0; col < 5; col += 1) {
          ctx.fillRect(col * (g.pierEndX / 4.5) + (row % 2) * 12, sy, g.pierEndX / 5 - 3, 14);
        }
      }
    } else {
      ctx.fillStyle = isLotusCove ? '#192826' : '#1B1926';
      for (const px of postPositions) {
        ctx.fillRect(px - 6, g.pierDeckY + 8, 12, h - g.pierDeckY);
      }
    }

    ctx.fillStyle = isRainyHarbor ? '#1F2C42' : isLotusCove ? '#293530' : '#252130';
    ctx.fillRect(0, g.pierDeckY + 4, g.pierEndX + 4, 14);

    // Pier deck planks / wet stone blocks
    const plankCount = 9;
    const plankW = g.pierEndX / plankCount;
    for (let i = 0; i < plankCount; i += 1) {
      const archLift = isLotusCove ? Math.sin((i / (plankCount - 1)) * Math.PI) * 3.5 : 0;
      ctx.fillStyle = isRainyHarbor
        ? (i % 2 === 0 ? '#36455E' : '#2D3B52')
        : isLotusCove
          ? (i % 2 === 0 ? '#4B443C' : '#3F3A34')
          : (i % 2 === 0 ? '#4B3A3E' : '#423338');
      ctx.fillRect(i * plankW, g.pierDeckY - 6 - archLift, plankW - 2, 12);
    }
    ctx.fillStyle = isRainyHarbor
      ? 'rgba(186, 224, 245, 0.28)'
      : isLotusCove
        ? 'rgba(244, 212, 198, 0.24)'
        : 'rgba(255, 198, 130, 0.22)';
    ctx.fillRect(0, g.pierDeckY - 6, g.pierEndX, 2);

    // Vertical posts
    ctx.fillStyle = isRainyHarbor ? '#29384F' : isLotusCove ? '#343A34' : '#382C33';
    ctx.fillRect(g.postLeftX - 4, g.postTopY, 8, g.pierDeckY - g.postTopY);
    ctx.fillRect(g.postRightX - 4, g.postTopY + 8, 8, g.pierDeckY - (g.postTopY + 8));
    ctx.fillRect(g.postRightX - 4, g.postTopY + 14, 24, 5);
  }

  _drawSceneToContext(
    ctx,
    w,
    h,
    engine,
    state,
    {
      isSnapshot = false,
      watermarkText = '',
      weather = { id: 'clear', lanternGlowBoost: 1, rainDensity: 0, mistOpacity: 0, swayMultiplier: 1 },
      festivalActive = false,
    } = {},
  ) {
    const spotId = state?.activeSpotId || DEFAULT_SPOT_ID;
    const spot = this.spotsMap.get(spotId) || engine.getActiveSpot?.() || null;
    const isLotusCove = spotId === 'misty_lotus_cove';
    const isRainyHarbor = spotId === 'rainy_night_harbor';
    const reduceEffects = Boolean(state?.settings?.reduceEffects);
    const weatherId = weather?.id || 'clear';
    const swayMult = weather?.swayMultiplier || 1;
    const glowBoost = (weather?.lanternGlowBoost || 1) * (festivalActive ? 1.12 : 1);

    this._ensureBackdrop(w, h, engine.cyclePhase, spot);
    const pal = this._getSkyPalette(engine.cyclePhase, spot);
    const g = this._getLayout(w, h);

    // 1. Cached backdrop
    ctx.drawImage(this._backdropCanvas, 0, 0, w, h);

    // 1b. Spot-specific ambient animated elements
    if (isLotusCove) {
      for (let i = 0; i < 3; i += 1) {
        const mx = ((w * 0.22 * i + this.time * (5 + i * 2)) % (w + 180)) - 90;
        const my = g.horizonY + 8 + i * 16;
        ctx.fillStyle = 'rgba(218, 236, 242, 0.08)';
        ctx.beginPath();
        ctx.ellipse(mx, my, 95 + i * 24, 9 + i * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const pad of this._lotusPads) {
        const px = pad.x * w + Math.sin(this.time * 0.7 + pad.phase) * 3;
        const py = g.horizonY + (h - g.horizonY) * pad.y + Math.cos(this.time * 0.9 + pad.phase) * 1.5;
        ctx.fillStyle = 'rgba(42, 108, 88, 0.78)';
        ctx.beginPath();
        ctx.ellipse(px, py, pad.rx, pad.ry, 0, 0.25, Math.PI * 1.9);
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
        if (pad.flower) {
          ctx.fillStyle = 'rgba(248, 186, 206, 0.9)';
          ctx.beginPath();
          ctx.ellipse(px - 3, py - 4, 4.5, 2.8, -0.35, 0, Math.PI * 2);
          ctx.ellipse(px + 3, py - 4, 4.5, 2.8, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FDE68A';
          ctx.beginPath();
          ctx.arc(px, py - 4, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const pl of this._paperLanterns) {
        const span = w * 0.56;
        const px = g.pierEndX + 28 + (((pl.baseX * w - g.pierEndX + this.time * pl.speed) % span) + span) % span;
        const py = g.horizonY + (h - g.horizonY) * pl.yFrac + Math.sin(this.time * 1.2 + pl.phase) * 2;
        const gl = this._getGlowSprite(pl.color);
        ctx.globalAlpha = 0.28 + 0.08 * Math.sin(this.time * 2 + pl.phase);
        ctx.drawImage(gl, px - 18, py - 18, 36, 36);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = pl.color;
        ctx.beginPath();
        ctx.moveTo(px - 5, py);
        ctx.lineTo(px, py - 7);
        ctx.lineTo(px + 5, py);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    if (isRainyHarbor) {
      // Sweeping soft lighthouse beam & warm harbor buoy blink
      const lx = w * 0.82;
      const ly = g.horizonY - 56;
      const sweep = Math.sin(this.time * 0.65);
      const beamAlpha = 0.09 + 0.06 * Math.abs(sweep);
      ctx.save();
      ctx.fillStyle = `rgba(255, 232, 168, ${beamAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - w * 0.34 * (0.4 + 0.6 * (sweep * 0.5 + 0.5)), ly - 30);
      ctx.lineTo(lx - w * 0.3 * (0.4 + 0.6 * (sweep * 0.5 + 0.5)), ly + 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const lhGlow = this._getGlowSprite('#FFE4A3');
      ctx.globalAlpha = 0.38 + 0.14 * Math.sin(this.time * 1.3);
      ctx.drawImage(lhGlow, lx - 32, ly - 32, 64, 64);
      ctx.globalAlpha = 1;

      // Floating harbor buoy light on right water
      const buoyX = w * 0.86;
      const buoyY = g.horizonY + (h - g.horizonY) * 0.22 + Math.sin(this.time * 1.8) * 2;
      const buoyPulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 2.2));
      const buoyGlow = this._getGlowSprite('#FFB454');
      ctx.globalAlpha = buoyPulse * 0.45;
      ctx.drawImage(buoyGlow, buoyX - 22, buoyY - 22, 44, 44);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#334155';
      ctx.fillRect(buoyX - 3, buoyY - 4, 6, 8);
      ctx.fillStyle = '#FFB454';
      ctx.beginPath();
      ctx.arc(buoyX, buoyY - 6, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Stars & crescent moon (softened during rain/mist)
    const skyVisibility = weatherId === 'rain' ? 0.38 : weatherId === 'mist' ? 0.58 : 1.0;
    if (pal.starAlpha * skyVisibility > 0.05) {
      for (const s of this._stars) {
        const tw = 0.55 + 0.45 * Math.sin(this.time * s.twinkleSpeed + s.phase);
        ctx.fillStyle = `rgba(245, 239, 230, ${(pal.starAlpha * skyVisibility * tw * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crescent moon
    const moonX = w * 0.8;
    const moonY = h * 0.16;
    const moonR = Math.min(w, h) * 0.038;
    const moonGlow = this._getGlowSprite('#FFF2CC');
    ctx.globalAlpha = (0.35 + pal.starAlpha * 0.25) * skyVisibility;
    ctx.drawImage(moonGlow, moonX - moonR * 3, moonY - moonR * 3, moonR * 6, moonR * 6);
    ctx.globalAlpha = 0.92 * skyVisibility;
    ctx.fillStyle = '#F7ECCF';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.36, moonY - moonR * 0.18, moonR * 0.84, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 2b. Lantern Festival rising sky lanterns!
    if (festivalActive) {
      const count = reduceEffects ? 5 : this._skyLanterns.length;
      for (let i = 0; i < count; i += 1) {
        const sl = this._skyLanterns[i];
        const sy = g.horizonY * (1 - ((sl.y + this.time * sl.speed) % 1));
        const sx = sl.x * w + Math.sin(this.time * 0.6 + sl.phase) * 14;
        const r = 6.5 * sl.scale;
        const sg = this._getGlowSprite(sl.color);
        ctx.globalAlpha = 0.36;
        ctx.drawImage(sg, sx - r * 3.5, sy - r * 3.5, r * 7, r * 7);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = sl.color;
        ctx.beginPath();
        ctx.roundRect(sx - r * 0.65, sy - r * 0.85, r * 1.3, r * 1.7, r * 0.45);
        ctx.fill();
        ctx.fillStyle = '#FFF9E6';
        ctx.beginPath();
        ctx.arc(sx, sy + r * 0.2, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Moon shimmer reflection
    ctx.fillStyle = `rgba(247, 236, 207, ${(0.14 * skyVisibility).toFixed(3)})`;
    for (let i = 0; i < 6; i += 1) {
      const ry = g.horizonY + 14 + i * 16;
      const rw = 28 - i * 3 + Math.sin(this.time * 1.4 + i) * 5;
      ctx.fillRect(moonX - rw / 2, ry, rw, 2.5);
    }

    // 3. Water shimmer lines
    ctx.strokeStyle = 'rgba(180, 226, 232, 0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i += 1) {
      const wy = g.horizonY + 18 + i * ((h - g.horizonY) / 10);
      const wx = ((i * 113 + this.time * (9 + (i % 3) * 4)) % (w + 120)) - 60;
      const len = 32 + (i % 4) * 18;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + len, wy);
      ctx.stroke();
    }

    // 3b. Cosmetic Pier Decor props (placed behind characters on pier deck & posts)
    const activeProps = new Set(state?.decor?.activeProps || []);
    const stringPal = this.stringPaletteMap.get(state?.decor?.activeString || 'warm_amber') || {
      cordColor: 'rgba(35, 28, 38, 0.78)',
      sparkColor: '#FFB454',
    };
    this._drawPierDecor(ctx, g, activeProps, stringPal);

    // 3c. Simulated offline ambient villagers (strictly cozy atmosphere — zero fake online counters)
    if (state?.settings?.showAmbientVillagers !== false) {
      this._drawSimulatedVillagers(ctx, w, h, g, state, reduceEffects);
    }

    // 4. Overhead lantern ropes + active spot lanterns
    const lanterns = getSpotLanterns(state, spotId);
    const litCount = lanterns.length;
    const upperCap = 8;

    const drawRopeAndLanterns = (startX, startY, endX, endY, sag, items, rowOffset) => {
      ctx.strokeStyle = stringPal.cordColor;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + endX) / 2, (startY + endY) / 2 + sag, endX, endY);
      ctx.stroke();

      // Tiny fairy lights along string when unlocked & placed
      if (activeProps.has('fairy_string_lights') && rowOffset === 0) {
        const count = reduceEffects ? 6 : 11;
        for (let k = 1; k <= count; k += 1) {
          const frac = k / (count + 1);
          const u = 1 - frac;
          const mx = (startX + endX) / 2;
          const my = (startY + endY) / 2 + sag;
          const fx = u * u * startX + 2 * u * frac * mx + frac * frac * endX;
          const fy = u * u * startY + 2 * u * frac * my + frac * frac * endY;
          const tw = 0.55 + 0.45 * Math.sin(this.time * 3.1 + k * 1.4);
          ctx.fillStyle = stringPal.sparkColor;
          ctx.globalAlpha = tw * 0.9;
          ctx.beginPath();
          ctx.arc(fx, fy + 2, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      items.forEach((speciesId, idx) => {
        const sp = this.fishMap.get(speciesId);
        if (!sp) return;
        const frac = (idx + 1) / (items.length + 1);
        const u = 1 - frac;
        const mx = (startX + endX) / 2;
        const my = (startY + endY) / 2 + sag;
        const lx = u * u * startX + 2 * u * frac * mx + frac * frac * endX;
        const ly = u * u * startY + 2 * u * frac * my + frac * frac * endY;

        const sway = Math.sin(this.time * 1.5 * swayMult + idx * 0.9 + rowOffset) * 3.2 * swayMult;
        const radius = Math.min(12.5, Math.max(8, w * 0.018));
        const pulse = 0.84 + 0.16 * Math.sin(this.time * 2.1 + idx * 1.3);
        const flashBoost = idx === items.length - 1 && this._newLanternFlash > 0 ? 1 + this._newLanternFlash * 0.5 : 1;

        const glow = this._getGlowSprite(sp.lanternColor || '#FFB454');
        const glowSize = radius * 7.2 * flashBoost * glowBoost;
        ctx.globalAlpha = Math.min(0.85, 0.42 * pulse * glowBoost);
        ctx.drawImage(glow, lx + sway - glowSize / 2, ly + radius - glowSize / 2, glowSize, glowSize);
        ctx.globalAlpha = 1;

        ctx.strokeStyle = 'rgba(245, 239, 230, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + sway, ly + radius * 0.9);
        ctx.stroke();

        drawLanternShape(ctx, sp.lanternShape, lx + sway, ly + radius * 1.55, radius, sp.lanternColor || '#FFB454');

        const refY = g.horizonY + 14 + ((idx * 17) % 52);
        const refW = radius * 2.4 + Math.sin(this.time * 2.4 + idx) * 4;
        ctx.fillStyle = (sp.lanternColor || '#FFB454') + (weatherId === 'rain' ? '52' : '36');
        ctx.fillRect(lx + sway - refW / 2, refY, refW, 3);
      });
    };

    // Welcoming starter lamp
    const starterX = g.postRightX + 16;
    const starterY = g.postTopY + 30;
    const starterSway = Math.sin(this.time * 1.3 * swayMult) * 2.2 * swayMult;
    const starterGlow = this._getGlowSprite(stringPal.sparkColor || '#FFB454');
    const sgSize = 84 * glowBoost;
    ctx.globalAlpha = Math.min(0.82, (0.46 + 0.1 * Math.sin(this.time * 2.0)) * glowBoost);
    ctx.drawImage(starterGlow, starterX + starterSway - sgSize / 2, starterY - sgSize / 2, sgSize, sgSize);
    ctx.globalAlpha = 1;
    drawLanternShape(ctx, 'round', starterX + starterSway, starterY, 9.5, stringPal.sparkColor || '#FFB454');
    ctx.fillStyle = 'rgba(255, 180, 84, 0.26)';
    ctx.fillRect(starterX - 14, g.horizonY + 18, 28, 3);
    ctx.fillRect(starterX - 10, g.horizonY + 30, 20, 2.5);

    drawRopeAndLanterns(
      g.postLeftX,
      g.postTopY + 14,
      g.postRightX,
      g.postTopY + 20,
      Math.min(44, h * 0.065),
      lanterns.slice(0, upperCap),
      0,
    );

    if (litCount > upperCap) {
      drawRopeAndLanterns(
        g.postLeftX,
        g.postTopY + 56,
        g.postRightX,
        g.postTopY + 58,
        Math.min(36, h * 0.052),
        lanterns.slice(upperCap),
        3.1,
      );
    }

    // 5. Companion pier cat (customizable coat via Pier Decor!)
    const catCoat = this._resolveCatCoat(state, spotId);
    this._drawCompanionCat(ctx, g.postLeftX + (g.postRightX - g.postLeftX) * 0.34, g.pierDeckY - 6, catCoat);

    // 6. Fisher & equipped rod
    const eqRod = getEquippedRod(this.shop, state);
    const eqBait = getEquippedBait(this.shop, state);
    const fisherX = g.pierEndX - 18;
    const fisherY = g.pierDeckY - 6;
    const rodTip = this._drawFisherAndRod(ctx, fisherX, fisherY, engine, eqRod);

    // 7. Fishing line & bobber/lure
    if (!isSnapshot || engine.phase !== PHASE.IDLE) {
      this._drawFishingLineAndBobber(ctx, rodTip, g, engine, eqBait);
    }

    // 8. Expanding water ripple rings
    for (const r of this._ripples) {
      ctx.strokeStyle = `rgba(245, 239, 230, ${r.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 9. Fireflies
    const activeFlies = Math.min(this._fireflies.length, reduceEffects ? 4 : 4 + Math.floor(litCount * 0.7));
    for (let i = 0; i < activeFlies; i += 1) {
      const f = this._fireflies[i];
      const fx = f.baseX * w + Math.sin(this.time * f.speed + f.phase) * f.ampX;
      const fy = f.baseY * h + Math.cos(this.time * f.speed * 0.8 + f.phase) * f.ampY;
      const fa = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 2.2 + f.phase));
      ctx.fillStyle = `rgba(255, 206, 118, ${fa.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9b. Weather atmospheric overlays (Mist, Breeze petals, Light Rain — respects reduceEffects)
    this._drawWeatherOverlay(ctx, w, h, g, weather, reduceEffects);

    // 10. On-canvas interactive meters (never drawn on snapshots)
    if (!isSnapshot) {
      if (engine.phase === PHASE.CHARGING) {
        this._drawCastMeter(ctx, w, h, g, engine);
      } else if (engine.phase === PHASE.LURE_RETRIEVE) {
        this._drawLurePulse(ctx, g, engine);
      } else if (engine.phase === PHASE.BITE && !engine.isAutoCastRun) {
        this._drawBiteAlert(ctx, g, engine);
      } else if (engine.phase === PHASE.REELING && engine.needsTensionMinigame()) {
        this._drawTensionMeter(ctx, w, h, g, engine);
      } else if (engine.phase === PHASE.REELING && !engine.isAutoCastRun) {
        this._drawCalmReelProgress(ctx, w, h, g, engine);
      }
    } else if (watermarkText !== null) {
      const barH = Math.max(54, h * 0.068);
      const grad = ctx.createLinearGradient(0, h - barH * 1.8, 0, h);
      grad.addColorStop(0, 'rgba(15, 21, 40, 0)');
      grad.addColorStop(1, 'rgba(15, 21, 40, 0.86)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h - barH * 1.8, w, barH * 1.8);

      ctx.fillStyle = '#F5EFE6';
      ctx.font = `600 ${Math.round(Math.max(16, w * 0.026))}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(watermarkText || `LANTERN PIER  •  ${litCount}/15 LANTERNS`, w / 2, h - barH * 0.55);
      ctx.fillStyle = 'rgba(255, 180, 84, 0.85)';
      ctx.font = `500 ${Math.round(Math.max(12, w * 0.017))}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(this.brandLine || 'lanternpier.eu.cc', w / 2, h - barH * 0.22);
      ctx.textAlign = 'left';
    }
  }

  _drawPierDecor(ctx, g, activeProps, stringPal) {
    const deckY = g.pierDeckY - 6;

    // Wooden bench between left post and cat
    if (activeProps.has('wooden_bench')) {
      const bx = g.postLeftX + 14;
      ctx.fillStyle = '#5C4033';
      ctx.fillRect(bx, deckY - 14, 34, 4);
      ctx.fillRect(bx + 2, deckY - 22, 30, 4);
      ctx.fillStyle = '#3E2B23';
      ctx.fillRect(bx + 4, deckY - 10, 4, 10);
      ctx.fillRect(bx + 26, deckY - 10, 4, 10);
      ctx.fillRect(bx + 3, deckY - 22, 3, 12);
      ctx.fillRect(bx + 28, deckY - 22, 3, 12);
    }

    // Warm tea table with steaming cup
    if (activeProps.has('tea_table')) {
      const tx = g.postLeftX + (g.postRightX - g.postLeftX) * 0.58;
      ctx.fillStyle = '#6B4D3B';
      ctx.fillRect(tx - 13, deckY - 14, 26, 4);
      ctx.fillStyle = '#47332A';
      ctx.fillRect(tx - 9, deckY - 10, 3, 10);
      ctx.fillRect(tx + 6, deckY - 10, 3, 10);
      // Teapot & soft steam curl
      ctx.fillStyle = '#D99B66';
      ctx.beginPath();
      ctx.arc(tx - 2, deckY - 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5EFE6';
      ctx.fillRect(tx + 5, deckY - 18, 4, 4);
      const steamAlpha = 0.25 + 0.15 * Math.sin(this.time * 2.5);
      ctx.strokeStyle = `rgba(245, 239, 230, ${steamAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx + 7, deckY - 20);
      ctx.quadraticCurveTo(tx + 9 + Math.sin(this.time * 2) * 2, deckY - 26, tx + 6, deckY - 31);
      ctx.stroke();
    }

    // Moonflower pot beside left post
    if (activeProps.has('flower_pot')) {
      const fx = g.postLeftX + 6;
      ctx.fillStyle = '#9C5B42';
      ctx.beginPath();
      ctx.moveTo(fx - 7, deckY - 11);
      ctx.lineTo(fx + 7, deckY - 11);
      ctx.lineTo(fx + 5, deckY);
      ctx.lineTo(fx - 5, deckY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(fx - 4, deckY - 14, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.ellipse(fx + 4, deckY - 14, 5, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.arc(fx, deckY - 18, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(fx, deckY - 18, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Festival paper pennant banner draped near top posts
    if (activeProps.has('festival_banner')) {
      const y1 = g.postTopY + 4;
      const y2 = g.postTopY + 10;
      const count = 7;
      const cols = ['#F87171', '#FBBF24', '#F9A8D4', '#5EEAD4'];
      for (let i = 0; i < count; i += 1) {
        const t = (i + 0.5) / count;
        const px = lerp(g.postLeftX + 6, g.postRightX - 6, t);
        const py = lerp(y1, y2, t) + Math.sin(t * Math.PI) * 14;
        const flutter = Math.sin(this.time * 3 + i) * 2.5;
        ctx.fillStyle = cols[i % cols.length];
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(px - 5, py);
        ctx.lineTo(px + 5, py);
        ctx.lineTo(px + flutter, py + 11);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      void stringPal;
    }

    // Milestone Day 7: Bamboo Wind Chime hanging gently beneath right post beam
    if (activeProps.has('wind_chime')) {
      const cx = g.postRightX + 6;
      const cy = g.postTopY + 19;
      const sway = Math.sin(this.time * 2.1) * 2.4;
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 239, 230, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + sway * 0.4, cy + 7);
      ctx.stroke();
      ctx.fillStyle = '#D99B66';
      ctx.fillRect(cx - 6 + sway * 0.4, cy + 6, 12, 3);
      for (let i = -1; i <= 1; i += 1) {
        const tx = cx + i * 4 + sway * 0.7;
        ctx.fillStyle = i === 0 ? '#FDE68A' : '#CBD5E1';
        ctx.fillRect(tx - 1, cy + 9, 2, 11 + (i === 0 ? 3 : 0));
      }
      ctx.fillStyle = '#F87171';
      ctx.fillRect(cx - 2.5 + sway, cy + 23, 5, 9);
      ctx.restore();
    }

    // Milestone Day 30: Grand Stone Pier Lantern beside left pier rail
    if (activeProps.has('shrine_lantern')) {
      const sx = g.postLeftX + 54;
      const sy = deckY;
      const glow = this._getGlowSprite('#FDE68A');
      ctx.globalAlpha = 0.42 + 0.1 * Math.sin(this.time * 2.2);
      ctx.drawImage(glow, sx - 24, sy - 44, 48, 48);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#64748B';
      ctx.fillRect(sx - 8, sy - 5, 16, 5);
      ctx.fillRect(sx - 4, sy - 19, 8, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 7, sy - 27, 14, 9);
      ctx.fillStyle = '#FFE4A3';
      ctx.fillRect(sx - 4, sy - 25, 8, 5);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(sx - 11, sy - 27);
      ctx.lineTo(sx, sy - 35);
      ctx.lineTo(sx + 11, sy - 27);
      ctx.closePath();
      ctx.fill();
    }
  }

  /**
   * Simulated ambient village life (100% offline procedural silhouettes).
   * Adds cozy warmth without showing fake "online player" numbers.
   */
  _drawSimulatedVillagers(ctx, w, h, g, state, reduceEffects) {
    const deckY = g.pierDeckY - 6;

    // 1. Strolling Pier Lantern Keeper (slowly walks left pier section carrying a warm lamp)
    const walkSpan = Math.max(24, (g.postRightX - g.postLeftX) * 0.48);
    const cycleA = (this.time * 0.09) % 2;
    const rawT = cycleA <= 1 ? cycleA : 2 - cycleA;
    // Gentle smoothstep pause at both ends so villager pauses to enjoy the view
    const smoothT = rawT * rawT * (3 - 2 * rawT);
    const vx = g.postLeftX + 12 + smoothT * walkSpan;
    const facing = cycleA <= 1 ? 1 : -1;
    const isMoving = Math.abs(rawT - 0.5) < 0.43;
    const bob = isMoving ? Math.abs(Math.sin(this.time * 5.2)) * 1.8 : 0;

    ctx.save();
    ctx.translate(vx, deckY - bob);
    // Soft shadow
    ctx.fillStyle = 'rgba(10, 14, 28, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, bob, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak silhouette
    ctx.fillStyle = '#293556';
    ctx.beginPath();
    ctx.roundRect(-5.5, -21, 11, 16, 4);
    ctx.fill();
    // Legs
    const step = isMoving ? Math.sin(this.time * 5.2) * 2.5 : 0;
    ctx.strokeStyle = '#1E2742';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-2 - step, 0);
    ctx.moveTo(2, -6);
    ctx.lineTo(2 + step, 0);
    ctx.stroke();
    // Head & conical straw hat
    ctx.fillStyle = '#E6CBB5';
    ctx.beginPath();
    ctx.arc(0, -25, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C99B63';
    ctx.beginPath();
    ctx.moveTo(-9, -27);
    ctx.lineTo(0, -33);
    ctx.lineTo(9, -27);
    ctx.closePath();
    ctx.fill();
    // Tiny handheld warm lantern
    const lampX = facing * 9;
    const lampY = -13;
    ctx.strokeStyle = '#9C7B5C';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(facing * 4, -17);
    ctx.lineTo(lampX, lampY - 2);
    ctx.stroke();
    const lampGlow = this._getGlowSprite('#FFB454');
    ctx.globalAlpha = 0.36;
    ctx.drawImage(lampGlow, lampX - 15, lampY - 15, 30, 30);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#FFE4A3';
    ctx.beginPath();
    ctx.arc(lampX, lampY + 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (reduceEffects) return;

    // 2. Distant Neighbor Rowboat gliding peacefully along far twilight horizon
    const waterSpan = w * 0.56;
    const boatPhase = ((this.time * 4.2) % (waterSpan + 120)) / (waterSpan + 120);
    const bx = g.pierEndX + 24 + boatPhase * waterSpan;
    const by = g.horizonY + (h - g.horizonY) * 0.1 + Math.sin(this.time * 1.4) * 1.4;

    ctx.save();
    ctx.translate(bx, by);
    // Soft water wake
    ctx.strokeStyle = 'rgba(200, 232, 238, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-24, 3);
    ctx.lineTo(-9, 3);
    ctx.stroke();
    // Wooden skiff hull
    ctx.fillStyle = 'rgba(24, 32, 54, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(9, 4.5);
    ctx.lineTo(-9, 4.5);
    ctx.closePath();
    ctx.fill();
    // Seated neighbor silhouette
    ctx.fillStyle = 'rgba(34, 46, 74, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-3, -9, 6, 9, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -11.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    // Tiny bow lamp + water shimmer
    const bowGlow = this._getGlowSprite('#FDBA74');
    ctx.globalAlpha = 0.3;
    ctx.drawImage(bowGlow, 11 - 12, -4 - 12, 24, 24);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#FFE4A3';
    ctx.beginPath();
    ctx.arc(11, -3.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 140, 0.22)';
    ctx.fillRect(6, 6, 10, 1.8);
    ctx.restore();

    // 3. Second cozy neighbor resting / admiring lanterns when pier has >= 3 lanterns lit
    const totalLit = Array.isArray(state?.lanternOrder) ? state.lanternOrder.length : 0;
    if (totalLit >= 3) {
      const nx = g.postLeftX + (g.postRightX - g.postLeftX) * 0.72;
      const sway = Math.sin(this.time * 1.1) * 0.8;
      ctx.save();
      ctx.translate(nx, deckY);
      ctx.fillStyle = '#3B4268';
      ctx.beginPath();
      ctx.roundRect(-5, -19, 10, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#9C5B42';
      ctx.fillRect(-5, -19, 10, 3);
      ctx.fillStyle = '#E6CBB5';
      ctx.beginPath();
      ctx.arc(sway * 0.4, -23, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#232842';
      ctx.beginPath();
      ctx.arc(sway * 0.4, -24.5, 4.2, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawWeatherOverlay(ctx, w, h, g, weather, reduceEffects) {
    const id = weather?.id || 'clear';
    const mistOpacity = weather?.mistOpacity || 0;

    if (mistOpacity > 0) {
      if (reduceEffects) {
        ctx.fillStyle = `rgba(210, 228, 240, ${(mistOpacity * 0.55).toFixed(3)})`;
        ctx.fillRect(0, g.horizonY - 26, w, 64);
      } else {
        for (let i = 0; i < 4; i += 1) {
          const mx = ((w * 0.28 * i + this.time * (9 + i * 3)) % (w + 260)) - 130;
          const my = g.horizonY - 16 + i * 24;
          ctx.fillStyle = `rgba(216, 234, 244, ${(mistOpacity * 0.45).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(mx, my, 130 + i * 30, 16 + i * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (id === 'breeze' && !reduceEffects) {
      ctx.fillStyle = 'rgba(255, 226, 178, 0.55)';
      for (const p of this._breezePetals) {
        const px = (((p.x + this.time * p.speed) % 1.1) - 0.05) * w;
        const py = p.y * h + Math.sin(this.time * 2.2 + p.phase) * 10;
        ctx.beginPath();
        ctx.ellipse(px, py, 3.2, 1.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (id === 'rain') {
      const count = reduceEffects ? 12 : Math.min(this._rainDrops.length, weather.rainDensity || 42);
      ctx.strokeStyle = 'rgba(196, 224, 246, 0.34)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        const d = this._rainDrops[i];
        const rx = ((d.x + this.time * 0.14) % 1) * w;
        const ry = ((d.y + this.time * d.speed) % 1) * h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + d.len);
      }
      ctx.stroke();
    }
  }

  _resolveCatCoat(state, spotId) {
    const selected = state?.decor?.activeCat || 'spot_default';
    if (selected !== 'spot_default') return selected;
    if (spotId === 'misty_lotus_cove') return 'calico';
    if (spotId === 'rainy_night_harbor') return 'ginger';
    return 'tuxedo';
  }

  _drawCompanionCat(ctx, x, y, coat = 'tuxedo') {
    const excited = this._catExciteTimer > 0;
    const bounce = excited ? Math.abs(Math.sin(this._catJumpPhase * 10)) * 7 : 0;
    const cy = y - bounce;

    const coats = {
      tuxedo: { body: '#2B2436', ear: '#2B2436', tail: '#2B2436', patchA: null, patchB: null, eye: '#FFB454' },
      calico: { body: '#F2E7D8', ear: '#332B3A', tail: '#D98A54', patchA: '#D98A54', patchB: '#332B3A', eye: '#FFB454' },
      ginger: { body: '#DC8B49', ear: '#A85D2A', tail: '#C9783B', patchA: '#F5C48E', patchB: null, eye: '#FDE68A' },
      moon_white: { body: '#EEF2F8', ear: '#CBD5E1', tail: '#E2E8F0', patchA: null, patchB: null, eye: '#67E8F9' },
    };
    const c = coats[coat] || coats.tuxedo;

    ctx.save();
    ctx.translate(x, cy);

    const tailAngle = Math.sin(this.time * (excited ? 9 : 2.1)) * (excited ? 0.45 : 0.22);
    ctx.strokeStyle = c.tail;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.quadraticCurveTo(-22, -12 + tailAngle * 14, -18 + tailAngle * 10, -24);
    ctx.stroke();

    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(0, -8, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.patchA) {
      ctx.fillStyle = c.patchA;
      ctx.beginPath();
      ctx.ellipse(-4, -10, 5.5, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (c.patchB) {
      ctx.fillStyle = c.patchB;
      ctx.beginPath();
      ctx.ellipse(3, -6, 4.5, 3.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.arc(8, -16, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.ear;
    ctx.beginPath();
    ctx.moveTo(3, -21);
    ctx.lineTo(5, -28);
    ctx.lineTo(9, -22);
    ctx.moveTo(9, -22);
    ctx.lineTo(13, -28);
    ctx.lineTo(14, -20);
    ctx.fill();

    const isBlinking = !excited && Math.sin(this.time * 0.7) > 0.96;
    ctx.fillStyle = c.eye;
    if (isBlinking) {
      ctx.fillRect(6, -16.5, 3, 1);
      ctx.fillRect(10.5, -16.5, 3, 1);
    } else {
      ctx.beginPath();
      ctx.arc(7.5, -16.5, excited ? 1.8 : 1.3, 0, Math.PI * 2);
      ctx.arc(11.8, -16.5, excited ? 1.8 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (excited) {
      ctx.fillStyle = '#FFB454';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦!', 8, -33 - bounce * 0.3);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }

  _drawFisherAndRod(ctx, x, y, engine, eqRod) {
    ctx.save();
    ctx.translate(x, y);

    ctx.strokeStyle = '#1E253D';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.lineTo(13, 12);
    ctx.moveTo(11, -4);
    ctx.lineTo(19, 10);
    ctx.stroke();

    ctx.fillStyle = '#334263';
    ctx.beginPath();
    ctx.roundRect(-8, -28, 18, 25, 7);
    ctx.fill();

    ctx.fillStyle = '#D9894C';
    ctx.fillRect(-6, -28, 15, 4);

    ctx.fillStyle = '#E6CBB5';
    ctx.beginPath();
    ctx.arc(2, -34, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#262E4A';
    ctx.beginPath();
    ctx.ellipse(2, -38, 12, 3.2, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, -39, 6.4, Math.PI, 0);
    ctx.fill();

    let rodFlex = 0;
    if (engine.phase === PHASE.CHARGING) {
      rodFlex = -engine.castPower * 16;
    } else if (engine.phase === PHASE.LURE_RETRIEVE) {
      rodFlex = 6 + Math.sin(this.time * 6) * 3;
    } else if (engine.phase === PHASE.REELING) {
      rodFlex = 12 + Math.sin(this.time * 16) * (engine.needsTensionMinigame() ? 6 : 2.5);
    } else if (engine.phase === PHASE.BITE) {
      rodFlex = 16;
    }

    const tipX = 56 - rodFlex * 0.4;
    const tipY = -58 + rodFlex;

    ctx.strokeStyle = eqRod?.color || '#9C7B5C';
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.quadraticCurveTo(32, -46 + rodFlex * 0.35, tipX, tipY);
    ctx.stroke();

    // Accent tip marker
    ctx.fillStyle = eqRod?.tipColor || '#EBD4B4';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return { x: x + tipX, y: y + tipY };
  }

  _drawFishingLineAndBobber(ctx, rodTip, g, engine, eqBait) {
    if (engine.phase === PHASE.IDLE || engine.phase === PHASE.CHARGING || engine.phase === PHASE.CATCH_CARD) {
      ctx.strokeStyle = 'rgba(245, 239, 230, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rodTip.x, rodTip.y);
      ctx.lineTo(rodTip.x + 2, rodTip.y + 34);
      ctx.stroke();
      return;
    }

    const targetX = lerp(g.waterLeftX, g.waterRightX, engine.castTargetRatio);
    let bx = targetX;
    let by = g.bobberY;

    if (engine.phase === PHASE.CAST_FLIGHT) {
      const t = Math.min(1, engine.phaseTime / (this.balance.casting.flightDurationMs / 1000));
      bx = lerp(rodTip.x, targetX, t);
      by = lerp(rodTip.y, g.bobberY, t) - Math.sin(t * Math.PI) * 75;
    } else if (engine.phase === PHASE.WAITING) {
      by += Math.sin(this.time * 3.1) * 2.5;
    } else if (engine.phase === PHASE.LURE_RETRIEVE) {
      bx = lerp(g.waterLeftX, g.waterRightX, engine.lurePosRatio);
      by += Math.sin(this.time * 5.2) * 2;
    } else if (engine.phase === PHASE.NIBBLE) {
      by += Math.sin(this.time * 18) * 4.5 + 2;
    } else if (engine.phase === PHASE.BITE) {
      by += 9 + Math.sin(this.time * 24) * 2.5;
    } else if (engine.phase === PHASE.REELING) {
      const prog = Math.min(1, engine.reelProgress / Math.max(0.01, engine.reelTarget));
      bx = lerp(targetX, g.pierEndX + 26, prog);
      by = g.bobberY + Math.sin(this.time * 14) * 3.5;
    }

    const taut = engine.phase === PHASE.REELING || engine.phase === PHASE.BITE || engine.phase === PHASE.LURE_RETRIEVE;
    const midX = (rodTip.x + bx) * 0.5;
    const midY = (rodTip.y + by) * 0.5 + (taut ? 4 : 26);

    ctx.strokeStyle = taut ? 'rgba(255, 232, 184, 0.78)' : 'rgba(245, 239, 230, 0.48)';
    ctx.lineWidth = taut ? 1.5 : 1.1;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();

    ctx.save();
    ctx.translate(bx, by);
    if (engine.lastUsedLure) {
      // Shimmering spinner lure
      ctx.fillStyle = eqBait?.bobberColor || '#FCD34D';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF7E8';
      ctx.beginPath();
      ctx.arc(2.5, -0.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = eqBait?.bobberColor || '#E86A58';
      ctx.beginPath();
      ctx.arc(0, -1, 5.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#F5EFE6';
      ctx.beginPath();
      ctx.arc(0, -1, 5.5, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLurePulse(ctx, g, engine) {
    const bx = lerp(g.waterLeftX, g.waterRightX, engine.lurePosRatio);
    const by = g.bobberY;
    const cfg = this.balance.lure || {};
    const inSweet = engine.lurePulsePhase >= (cfg.sweetPulseMin ?? 0.42) && engine.lurePulsePhase <= (cfg.sweetPulseMax ?? 0.86);
    const r = 10 + engine.lurePulsePhase * 28;

    ctx.save();
    ctx.strokeStyle = inSweet ? '#FFB454' : 'rgba(245, 239, 230, 0.55)';
    ctx.lineWidth = inSweet ? 3 : 1.6;
    ctx.beginPath();
    ctx.ellipse(bx, by, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Sweet ring guide
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.65)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(bx, by, 26, 26 * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawCastMeter(ctx, w, _h, g, engine) {
    const barW = Math.min(260, w * 0.68);
    const barH = 14;
    const bx = (w - barW) / 2;
    const by = g.horizonY - 38;
    const cfg = this.balance.casting;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 21, 40, 0.78)';
    ctx.beginPath();
    ctx.roundRect(bx - 4, by - 4, barW + 8, barH + 8, 12);
    ctx.fill();

    ctx.fillStyle = 'rgba(245, 239, 230, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 8);
    ctx.fill();

    const sx = bx + barW * cfg.sweetZoneMin;
    const sw = barW * (cfg.sweetZoneMax - cfg.sweetZoneMin);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.72)';
    ctx.beginPath();
    ctx.roundRect(sx, by, sw, barH, 6);
    ctx.fill();

    const kx = bx + barW * engine.castPower;
    ctx.fillStyle = '#FFB454';
    ctx.beginPath();
    ctx.arc(kx, by + barH / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF7E8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawBiteAlert(ctx, g, engine) {
    const bx = lerp(g.waterLeftX, g.waterRightX, engine.castTargetRatio);
    const by = g.bobberY - 34;
    const pulse = 1 + Math.sin(this.time * 18) * 0.12;
    const isRare = engine.activeCatch?.species?.rarity === 'rare' || engine.activeCatch?.species?.rarity === 'legendary';

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = isRare ? '#FFB454' : '#F5EFE6';
    ctx.beginPath();
    ctx.roundRect(-22, -22, 44, 34, 12);
    ctx.fill();
    ctx.fillStyle = '#1B2340';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isRare ? '★!' : '!', 0, 2);
    ctx.restore();
  }

  _drawCalmReelProgress(ctx, w, _h, g, engine) {
    const barW = Math.min(200, w * 0.54);
    const barH = 10;
    const bx = (w - barW) / 2;
    const by = g.horizonY - 34;
    const ratio = Math.min(1, engine.reelProgress / Math.max(0.01, engine.reelTarget));

    ctx.save();
    ctx.fillStyle = 'rgba(15, 21, 40, 0.72)';
    ctx.beginPath();
    ctx.roundRect(bx - 4, by - 4, barW + 8, barH + 8, 10);
    ctx.fill();

    ctx.fillStyle = '#5EEAD4';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * ratio, barH, 6);
    ctx.fill();
    ctx.restore();
  }

  _drawTensionMeter(ctx, w, _h, g, engine) {
    const barW = Math.min(270, w * 0.72);
    const bx = (w - barW) / 2;
    const by = g.horizonY - 56;
    const progRatio = Math.min(1, engine.reelProgress / Math.max(1, engine.reelTarget));
    const tensRatio = Math.min(1, engine.reelTension / 100);
    const warn = engine.reelTension >= this.balance.reeling.tensionWarningThreshold;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 21, 40, 0.84)';
    ctx.beginPath();
    ctx.roundRect(bx - 8, by - 8, barW + 16, 42, 12);
    ctx.fill();

    ctx.fillStyle = 'rgba(245, 239, 230, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * progRatio, 10, 5);
    ctx.fill();

    ctx.fillStyle = 'rgba(245, 239, 230, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by + 16, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = warn ? '#F97316' : '#FFB454';
    ctx.beginPath();
    ctx.roundRect(bx, by + 16, barW * tensRatio, 10, 5);
    ctx.fill();

    const wx = bx + barW * (this.balance.reeling.tensionWarningThreshold / 100);
    ctx.strokeStyle = '#F5EFE6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx, by + 15);
    ctx.lineTo(wx, by + 27);
    ctx.stroke();

    ctx.restore();
  }

  hasActiveEffects() {
    return this._ripples.length > 0 || this._catExciteTimer > 0 || this._newLanternFlash > 0;
  }

  render(dt, engine, state, { weather = null, festivalActive = false } = {}) {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    if (this._catExciteTimer > 0) {
      this._catExciteTimer = Math.max(0, this._catExciteTimer - clampedDt);
      this._catJumpPhase += clampedDt;
    }
    if (this._newLanternFlash > 0) {
      this._newLanternFlash = Math.max(0, this._newLanternFlash - clampedDt);
    }

    // Gentle raindrop ripples on water when raining
    if (weather?.id === 'rain' && !state?.settings?.reduceEffects) {
      this._rainSplashTimer += clampedDt;
      if (this._rainSplashTimer >= 0.22 && this._ripples.length < 18) {
        this._rainSplashTimer = 0;
        const g = this._getLayout(this.width, this.height);
        this._ripples.push({
          x: g.pierEndX + Math.random() * (this.width - g.pierEndX),
          y: g.horizonY + 18 + Math.random() * (this.height - g.horizonY - 30),
          radius: 2,
          maxRadius: 16 + Math.random() * 10,
          alpha: 0.42,
          speed: 26,
        });
      }
    }

    for (let i = this._ripples.length - 1; i >= 0; i -= 1) {
      const r = this._ripples[i];
      r.radius += r.speed * clampedDt;
      r.alpha = Math.max(0, 0.72 * (1 - r.radius / r.maxRadius));
      if (r.radius >= r.maxRadius) {
        this._ripples.splice(i, 1);
      }
    }

    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._drawSceneToContext(this.ctx, this.width, this.height, engine, state, {
      isSnapshot: false,
      weather: weather || { id: 'clear', lanternGlowBoost: 1, rainDensity: 0, mistOpacity: 0, swayMultiplier: 1 },
      festivalActive,
    });
    this.ctx.restore();
  }

  createSnapshotCanvas(engine, state, watermarkText, { weather = null, festivalActive = false } = {}) {
    const snap = document.createElement('canvas');
    const isPortrait = this.height > this.width;
    snap.width = isPortrait ? 1080 : 1600;
    snap.height = isPortrait ? 1920 : 900;
    const sctx = snap.getContext('2d', { alpha: false });

    this._cachedW = 0;
    this._drawSceneToContext(sctx, snap.width, snap.height, engine, state, {
      isSnapshot: true,
      watermarkText,
      weather: weather || { id: 'clear', lanternGlowBoost: 1, rainDensity: 0, mistOpacity: 0, swayMultiplier: 1 },
      festivalActive,
    });
    this._cachedW = 0;
    return snap;
  }

  /**
   * Upgraded Offline Pier Card PNG (1080x1350) — Personal Rank, Village Stats, Record & Shareable Link.
   */
  createPierCardCanvas(engine, state, cardMeta, { weather = null, festivalActive = false } = {}) {
    const card = document.createElement('canvas');
    card.width = 1080;
    card.height = 1350;
    const ctx = card.getContext('2d', { alpha: false });

    // Rich night background
    const bg = ctx.createLinearGradient(0, 0, 0, card.height);
    bg.addColorStop(0, '#121933');
    bg.addColorStop(1, '#0B1224');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, card.width, card.height);

    // Header bar
    ctx.fillStyle = '#FFB454';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cardMeta.title || 'LANTERN PIER CARD', 540, 62);
    ctx.fillStyle = 'rgba(245, 239, 230, 0.82)';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(cardMeta.subtitle || '', 540, 98);

    // Framed live pier artwork (960 x 580)
    const sceneW = 960;
    const sceneH = 580;
    const sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = sceneW;
    sceneCanvas.height = sceneH;
    const sctx = sceneCanvas.getContext('2d', { alpha: false });
    this._cachedW = 0;
    this._drawSceneToContext(sctx, sceneW, sceneH, engine, state, {
      isSnapshot: true,
      watermarkText: null,
      weather: weather || { id: 'clear', lanternGlowBoost: 1, rainDensity: 0, mistOpacity: 0, swayMultiplier: 1 },
      festivalActive,
    });
    this._cachedW = 0;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(60, 124, sceneW, sceneH, 26);
    ctx.clip();
    ctx.drawImage(sceneCanvas, 60, 124);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 180, 84, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(60, 124, sceneW, sceneH, 26);
    ctx.stroke();

    // 3x2 Summary stat cards (Personal Pier Rank, Lanterns, Visits & Playtime, Total Fish, Biggest Catch, Seed & Badges)
    const boxes = [
      { label: cardMeta.rankLabel || 'Pier Rank', val: cardMeta.rankValue || '—', accent: '#FDE68A' },
      { label: cardMeta.lanternsLabel || 'Lanterns', val: cardMeta.lanternsValue || '0/45', accent: '#FFB454' },
      { label: cardMeta.visitsLabel || 'Visits & Time', val: cardMeta.visitsValue || '—', accent: '#67E8F9' },
      { label: cardMeta.totalFishLabel || 'Fish Caught', val: cardMeta.totalFishValue || '0', accent: '#4ADE80' },
      { label: cardMeta.biggestLabel || 'Biggest Record', val: cardMeta.biggestValue || '—', accent: '#F9A8D4' },
      { label: cardMeta.seedLabel || 'Seed & Badges', val: cardMeta.seedValue || '—', accent: '#FFB454' },
    ];
    boxes.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 60 + col * 492;
      const by = 736 + row * 164;
      ctx.fillStyle = 'rgba(24, 34, 62, 0.92)';
      ctx.beginPath();
      ctx.roundRect(bx, by, 468, 142, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 239, 230, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(245, 239, 230, 0.72)';
      ctx.font = '600 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(b.label, bx + 26, by + 46, 416);

      ctx.fillStyle = b.accent || '#FFB454';
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(b.val), bx + 26, by + 98, 416);
    });

    // Prominent Shareable Game Link pill at bottom
    ctx.fillStyle = 'rgba(255, 180, 84, 0.14)';
    ctx.beginPath();
    ctx.roundRect(140, 1244, 800, 68, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 180, 84, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE4A3';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(cardMeta.shareLinkLine || 'Lantern Pier', 540, 1286, 760);
    ctx.textAlign = 'left';
    return card;
  }
}
