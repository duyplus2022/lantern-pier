/**
 * PierRenderer.js — 60 FPS mobile-friendly HTML5 Canvas 2D renderer.
 * Uses offscreen backdrop & glow sprite caching (no heavy per-frame shadowBlur).
 * Palette matches Bon V2: sky #1B2340, water #1F5C6B, lantern amber #FFB454, text #F5EFE6.
 */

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
  constructor(canvas, fishList, balance) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.fishMap = new Map(fishList.map((f) => [f.id, f]));
    this.balance = balance;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.time = 0;

    // Offscreen caches for 60 FPS on mid-range mobile devices
    this._backdropCanvas = document.createElement('canvas');
    this._backdropCtx = this._backdropCanvas.getContext('2d');
    this._cachedPhase = -1;
    this._cachedW = 0;
    this._cachedH = 0;
    this._glowCache = new Map();

    // Deterministic stars & floating fireflies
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

    // Active water ripples & celebratory sparkles
    this._ripples = [];
    this._catExciteTimer = 0;
    this._catJumpPhase = 0;
    this._newLanternFlash = 0;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(320, Math.round(rect.width));
    this.height = Math.max(420, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this._cachedW = 0; // force backdrop rebake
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

  _getSkyPalette(cyclePhase) {
    // 0.0 -> Dusk (warm coral/indigo), 0.35 -> Twilight (#1B2340), 0.65 -> Starlight Night, 0.92 -> soft pre-dawn returning to Dusk
    if (cyclePhase < 0.35) {
      const t = cyclePhase / 0.35;
      return {
        top: lerpColor('#242752', '#151B36', t),
        mid: lerpColor('#4D3B6B', '#1B2340', t),
        horizon: lerpColor('#D97E5C', '#344068', t),
        waterTop: lerpColor('#2E6674', '#1F5C6B', t),
        waterBottom: lerpColor('#153644', '#0F2B38', t),
        starAlpha: lerp(0.18, 0.82, t),
      };
    }
    if (cyclePhase < 0.78) {
      const t = (cyclePhase - 0.35) / 0.43;
      return {
        top: lerpColor('#151B36', '#0D1328', t),
        mid: lerpColor('#1B2340', '#16203C', t),
        horizon: lerpColor('#344068', '#223354', t),
        waterTop: lerpColor('#1F5C6B', '#174857', t),
        waterBottom: lerpColor('#0F2B38', '#0A1E29', t),
        starAlpha: lerp(0.82, 1.0, Math.sin(t * Math.PI)),
      };
    }
    const t = (cyclePhase - 0.78) / 0.22;
    return {
      top: lerpColor('#0D1328', '#242752', t),
      mid: lerpColor('#16203C', '#4D3B6B', t),
      horizon: lerpColor('#223354', '#D97E5C', t),
      waterTop: lerpColor('#174857', '#2E6674', t),
      waterBottom: lerpColor('#0A1E29', '#153644', t),
      starAlpha: lerp(0.85, 0.18, t),
    };
  }

  _getLayout(w, h) {
    const isPortrait = h > w * 1.05;
    const horizonY = h * (isPortrait ? 0.53 : 0.56);
    const pierDeckY = horizonY + h * 0.045;
    const pierEndX = w * (isPortrait ? 0.44 : 0.39);
    const waterLeftX = pierEndX + w * 0.08;
    const waterRightX = w * 0.90;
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

  _ensureBackdrop(w, h, cyclePhase) {
    const needsBake =
      this._cachedW !== w ||
      this._cachedH !== h ||
      Math.abs(this._cachedPhase - cyclePhase) > 0.014;

    if (!needsBake) return;

    this._cachedW = w;
    this._cachedH = h;
    this._cachedPhase = cyclePhase;

    this._backdropCanvas.width = w;
    this._backdropCanvas.height = h;
    const ctx = this._backdropCtx;
    const pal = this._getSkyPalette(cyclePhase);
    const g = this._getLayout(w, h);

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, g.horizonY);
    skyGrad.addColorStop(0, pal.top);
    skyGrad.addColorStop(0.58, pal.mid);
    skyGrad.addColorStop(1, pal.horizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, g.horizonY + 2);

    // Distant layered soft hills
    ctx.fillStyle = 'rgba(20, 29, 54, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, g.horizonY);
    ctx.quadraticCurveTo(w * 0.22, g.horizonY - h * 0.09, w * 0.48, g.horizonY - h * 0.03);
    ctx.quadraticCurveTo(w * 0.76, g.horizonY - h * 0.11, w, g.horizonY - h * 0.02);
    ctx.lineTo(w, g.horizonY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(17, 26, 46, 0.82)';
    ctx.beginPath();
    ctx.moveTo(0, g.horizonY);
    ctx.quadraticCurveTo(w * 0.34, g.horizonY - h * 0.04, w * 0.62, g.horizonY - h * 0.015);
    ctx.quadraticCurveTo(w * 0.84, g.horizonY - h * 0.055, w, g.horizonY - h * 0.01);
    ctx.lineTo(w, g.horizonY);
    ctx.closePath();
    ctx.fill();

    // Water gradient
    const waterGrad = ctx.createLinearGradient(0, g.horizonY, 0, h);
    waterGrad.addColorStop(0, pal.waterTop);
    waterGrad.addColorStop(0.6, '#174857');
    waterGrad.addColorStop(1, pal.waterBottom);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, g.horizonY, w, h - g.horizonY);

    // Soft dusk glow reflection across horizon water
    const horRef = ctx.createLinearGradient(0, g.horizonY, 0, g.horizonY + h * 0.16);
    horRef.addColorStop(0, 'rgba(255, 180, 110, 0.20)');
    horRef.addColorStop(1, 'rgba(255, 180, 110, 0)');
    ctx.fillStyle = horRef;
    ctx.fillRect(0, g.horizonY, w, h * 0.16);

    // Pier submerged shadow & timber pilings
    const postPositions = [g.postLeftX, (g.postLeftX + g.postRightX) * 0.5, g.postRightX];
    ctx.fillStyle = '#1B1926';
    for (const px of postPositions) {
      ctx.fillRect(px - 6, g.pierDeckY + 8, 12, h - g.pierDeckY);
    }

    // Pier dark underside beam
    ctx.fillStyle = '#252130';
    ctx.fillRect(0, g.pierDeckY + 4, g.pierEndX + 4, 14);

    // Pier wooden planks (warm flat-shaded timber)
    const plankCount = 9;
    const plankW = g.pierEndX / plankCount;
    for (let i = 0; i < plankCount; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#4B3A3E' : '#423338';
      ctx.fillRect(i * plankW, g.pierDeckY - 6, plankW - 2, 12);
    }
    // Warm top edge highlight on pier deck
    ctx.fillStyle = 'rgba(255, 198, 130, 0.22)';
    ctx.fillRect(0, g.pierDeckY - 6, g.pierEndX, 2);

    // Vertical wooden lantern posts
    ctx.fillStyle = '#382C33';
    ctx.fillRect(g.postLeftX - 4, g.postTopY, 8, g.pierDeckY - g.postTopY);
    ctx.fillRect(g.postRightX - 4, g.postTopY + 8, 8, g.pierDeckY - (g.postTopY + 8));

    // Crossbar arm on right post for the welcoming starter lamp
    ctx.fillRect(g.postRightX - 4, g.postTopY + 14, 24, 5);
  }

  _drawSceneToContext(ctx, w, h, engine, state, { isSnapshot = false, watermarkText = '' } = {}) {
    this._ensureBackdrop(w, h, engine.cyclePhase);
    const pal = this._getSkyPalette(engine.cyclePhase);
    const g = this._getLayout(w, h);

    // 1. Cached sky, hills, water, pier
    ctx.drawImage(this._backdropCanvas, 0, 0, w, h);

    // 2. Twinkling stars & crescent moon
    if (pal.starAlpha > 0.05) {
      for (const s of this._stars) {
        const tw = 0.55 + 0.45 * Math.sin(this.time * s.twinkleSpeed + s.phase);
        ctx.fillStyle = `rgba(245, 239, 230, ${(pal.starAlpha * tw * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crescent moon
    const moonX = w * 0.80;
    const moonY = h * 0.16;
    const moonR = Math.min(w, h) * 0.038;
    const moonGlow = this._getGlowSprite('#FFF2CC');
    ctx.globalAlpha = 0.35 + pal.starAlpha * 0.25;
    ctx.drawImage(moonGlow, moonX - moonR * 3, moonY - moonR * 3, moonR * 6, moonR * 6);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#F7ECCF';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.36, moonY - moonR * 0.18, moonR * 0.84, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Moon shimmer reflection in water
    ctx.fillStyle = 'rgba(247, 236, 207, 0.14)';
    for (let i = 0; i < 6; i += 1) {
      const ry = g.horizonY + 14 + i * 16;
      const rw = (28 - i * 3) + Math.sin(this.time * 1.4 + i) * 5;
      ctx.fillRect(moonX - rw / 2, ry, rw, 2.5);
    }

    // 3. Gentle horizontal water shimmer lines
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

    // 4. Overhead draped lantern rope + player's collected lanterns (1..15)
    // Two draped rows across the pier posts when collection grows beyond 7 so 15 lanterns look lush and balanced
    const lanterns = state.lanternOrder || [];
    const litCount = lanterns.length;
    const upperCap = 8;

    const drawRopeAndLanterns = (startX, startY, endX, endY, sag, items, rowOffset) => {
      ctx.strokeStyle = 'rgba(35, 28, 38, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + endX) / 2, (startY + endY) / 2 + sag, endX, endY);
      ctx.stroke();

      items.forEach((speciesId, idx) => {
        const sp = this.fishMap.get(speciesId);
        if (!sp) return;
        const frac = (idx + 1) / (items.length + 1);
        // Point on quadratic Bezier
        const u = 1 - frac;
        const mx = (startX + endX) / 2;
        const my = (startY + endY) / 2 + sag;
        const lx = u * u * startX + 2 * u * frac * mx + frac * frac * endX;
        const ly = u * u * startY + 2 * u * frac * my + frac * frac * endY;

        const sway = Math.sin(this.time * 1.5 + idx * 0.9 + rowOffset) * 3.2;
        const radius = Math.min(12.5, Math.max(8, w * 0.018));
        const pulse = 0.84 + 0.16 * Math.sin(this.time * 2.1 + idx * 1.3);
        const flashBoost = idx === items.length - 1 && this._newLanternFlash > 0 ? 1 + this._newLanternFlash * 0.5 : 1;

        // Pre-rendered glow sprite (fast!)
        const glow = this._getGlowSprite(sp.lanternColor || '#FFB454');
        const glowSize = radius * 7.2 * flashBoost;
        ctx.globalAlpha = 0.42 * pulse;
        ctx.drawImage(glow, lx + sway - glowSize / 2, ly + radius - glowSize / 2, glowSize, glowSize);
        ctx.globalAlpha = 1;

        // Short hanging cord
        ctx.strokeStyle = 'rgba(245, 239, 230, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + sway, ly + radius * 0.9);
        ctx.stroke();

        // Lantern shape
        drawLanternShape(ctx, sp.lanternShape, lx + sway, ly + radius * 1.55, radius, sp.lanternColor || '#FFB454');

        // Soft warm water reflection directly beneath each lantern
        const refY = g.horizonY + 14 + ((idx * 17) % 52);
        const refW = radius * 2.4 + Math.sin(this.time * 2.4 + idx) * 4;
        ctx.fillStyle = (sp.lanternColor || '#FFB454') + '36';
        ctx.fillRect(lx + sway - refW / 2, refY, refW, 3);
      });
    };

    // Always draw starter welcome lantern on right pier arm
    const starterX = g.postRightX + 16;
    const starterY = g.postTopY + 30;
    const starterSway = Math.sin(this.time * 1.3) * 2.2;
    const starterGlow = this._getGlowSprite('#FFB454');
    ctx.globalAlpha = 0.46 + 0.1 * Math.sin(this.time * 2.0);
    ctx.drawImage(starterGlow, starterX + starterSway - 42, starterY - 42, 84, 84);
    ctx.globalAlpha = 1;
    drawLanternShape(ctx, 'round', starterX + starterSway, starterY, 9.5, '#FFB454');
    // Starter lantern water reflection
    ctx.fillStyle = 'rgba(255, 180, 84, 0.24)';
    ctx.fillRect(starterX - 14, g.horizonY + 18, 28, 3);
    ctx.fillRect(starterX - 10, g.horizonY + 30, 20, 2.5);

    // Main draped string #1 (first 8 collected lanterns)
    drawRopeAndLanterns(
      g.postLeftX,
      g.postTopY + 14,
      g.postRightX,
      g.postTopY + 20,
      Math.min(44, h * 0.065),
      lanterns.slice(0, upperCap),
      0,
    );

    // Second draped string #2 (lanterns 9..15, slightly lower & extending gracefully)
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

    // 5. Cozy pier companion cat (reacts when Rare/Legendary fish bites!)
    this._drawCompanionCat(ctx, g.postLeftX + (g.postRightX - g.postLeftX) * 0.34, g.pierDeckY - 6);

    // 6. Seated cozy fisher & rod
    const fisherX = g.pierEndX - 18;
    const fisherY = g.pierDeckY - 6;
    const rodTip = this._drawFisherAndRod(ctx, fisherX, fisherY, engine);

    // 7. Fishing line & bobber & ripples (hidden in postcard snapshot if IDLE)
    if (!isSnapshot || engine.phase !== PHASE.IDLE) {
      this._drawFishingLineAndBobber(ctx, rodTip, g, engine);
    }

    // 8. Expanding water ripple rings
    for (const r of this._ripples) {
      ctx.strokeStyle = `rgba(245, 239, 230, ${r.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 9. Gentle drifting amber fireflies (more appear as lantern count grows!)
    const activeFlies = Math.min(this._fireflies.length, 4 + Math.floor(litCount * 0.7));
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

    // 10. On-canvas interactive meters (never drawn on postcard snapshots)
    if (!isSnapshot) {
      if (engine.phase === PHASE.CHARGING) {
        this._drawCastMeter(ctx, w, h, g, engine);
      } else if (engine.phase === PHASE.BITE && !engine.isAutoCastRun) {
        this._drawBiteAlert(ctx, g, engine);
      } else if (engine.phase === PHASE.REELING && engine.needsTensionMinigame()) {
        this._drawTensionMeter(ctx, w, h, g, engine);
      } else if (engine.phase === PHASE.REELING && !engine.isAutoCastRun) {
        this._drawCalmReelProgress(ctx, w, h, g, engine);
      }
    } else {
      // Snapshot postcard frame & subtle title badge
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
      ctx.fillText('lanternpier.eu.cc', w / 2, h - barH * 0.22);
      ctx.textAlign = 'left';
    }
  }

  _drawCompanionCat(ctx, x, y) {
    const excited = this._catExciteTimer > 0;
    const bounce = excited ? Math.abs(Math.sin(this._catJumpPhase * 10)) * 7 : 0;
    const cy = y - bounce;

    ctx.save();
    ctx.translate(x, cy);

    // Tail swaying smoothly
    const tailAngle = Math.sin(this.time * (excited ? 9 : 2.1)) * (excited ? 0.45 : 0.22);
    ctx.strokeStyle = '#2B2436';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.quadraticCurveTo(-22, -12 + tailAngle * 14, -18 + tailAngle * 10, -24);
    ctx.stroke();

    // Soft body silhouette
    ctx.fillStyle = '#2B2436';
    ctx.beginPath();
    ctx.ellipse(0, -8, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(8, -16, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Pointed ears
    ctx.beginPath();
    ctx.moveTo(3, -21);
    ctx.lineTo(5, -28);
    ctx.lineTo(9, -22);
    ctx.moveTo(9, -22);
    ctx.lineTo(13, -28);
    ctx.lineTo(14, -20);
    ctx.fill();

    // Eyes (warm amber glow, blinks occasionally unless excited)
    const isBlinking = !excited && Math.sin(this.time * 0.7) > 0.96;
    ctx.fillStyle = '#FFB454';
    if (isBlinking) {
      ctx.fillRect(6, -16.5, 3, 1);
      ctx.fillRect(10.5, -16.5, 3, 1);
    } else {
      ctx.beginPath();
      ctx.arc(7.5, -16.5, excited ? 1.8 : 1.3, 0, Math.PI * 2);
      ctx.arc(11.8, -16.5, excited ? 1.8 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little sparkle exclamation when Rare/Legendary fish bites!
    if (excited) {
      ctx.fillStyle = '#FFB454';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦!', 8, -33 - bounce * 0.3);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }

  _drawFisherAndRod(ctx, x, y, engine) {
    ctx.save();
    ctx.translate(x, y);

    // Legs dangling over pier edge
    ctx.strokeStyle = '#1E253D';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.lineTo(13, 12);
    ctx.moveTo(11, -4);
    ctx.lineTo(19, 10);
    ctx.stroke();

    // Cozy cloak/sweater torso
    ctx.fillStyle = '#334263';
    ctx.beginPath();
    ctx.roundRect(-8, -28, 18, 25, 7);
    ctx.fill();

    // Warm amber scarf accent
    ctx.fillStyle = '#D9894C';
    ctx.fillRect(-6, -28, 15, 4);

    // Head & cozy brimmed hat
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

    // Fishing rod (flexes gracefully during charging / reeling!)
    let rodFlex = 0;
    if (engine.phase === PHASE.CHARGING) {
      rodFlex = -engine.castPower * 16;
    } else if (engine.phase === PHASE.REELING) {
      rodFlex = 12 + Math.sin(this.time * 16) * (engine.needsTensionMinigame() ? 6 : 2.5);
    } else if (engine.phase === PHASE.BITE) {
      rodFlex = 16;
    }

    const tipX = 56 - rodFlex * 0.4;
    const tipY = -58 + rodFlex;

    ctx.strokeStyle = '#9C7B5C';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.quadraticCurveTo(32, -46 + rodFlex * 0.35, tipX, tipY);
    ctx.stroke();

    ctx.restore();
    return { x: x + tipX, y: y + tipY };
  }

  _drawFishingLineAndBobber(ctx, rodTip, g, engine) {
    if (engine.phase === PHASE.IDLE || engine.phase === PHASE.CHARGING || engine.phase === PHASE.CATCH_CARD) {
      // Resting line hanging softly from rod tip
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
    } else if (engine.phase === PHASE.NIBBLE) {
      by += Math.sin(this.time * 18) * 4.5 + 2;
    } else if (engine.phase === PHASE.BITE) {
      by += 9 + Math.sin(this.time * 24) * 2.5;
    } else if (engine.phase === PHASE.REELING) {
      const prog = Math.min(1, engine.reelProgress / Math.max(0.01, engine.reelTarget));
      bx = lerp(targetX, g.pierEndX + 26, prog);
      by = g.bobberY + Math.sin(this.time * 14) * 3.5;
    }

    // Fishing line curve
    const taut = engine.phase === PHASE.REELING || engine.phase === PHASE.BITE;
    const midX = (rodTip.x + bx) * 0.5;
    const midY = (rodTip.y + by) * 0.5 + (taut ? 4 : 26);

    ctx.strokeStyle = taut ? 'rgba(255, 232, 184, 0.78)' : 'rgba(245, 239, 230, 0.48)';
    ctx.lineWidth = taut ? 1.5 : 1.1;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();

    // Cute warm-red & cream bobber
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = '#E86A58';
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#F5EFE6';
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, 0, Math.PI);
    ctx.fill();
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

    // Base track
    ctx.fillStyle = 'rgba(245, 239, 230, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 8);
    ctx.fill();

    // Green sweet spot
    const sx = bx + barW * cfg.sweetZoneMin;
    const sw = barW * (cfg.sweetZoneMax - cfg.sweetZoneMin);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.72)';
    ctx.beginPath();
    ctx.roundRect(sx, by, sw, barH, 6);
    ctx.fill();

    // Moving indicator knob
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

    // Catch progress bar (top)
    ctx.fillStyle = 'rgba(245, 239, 230, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * progRatio, 10, 5);
    ctx.fill();

    // Line tension bar (bottom)
    ctx.fillStyle = 'rgba(245, 239, 230, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by + 16, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = warn ? '#F97316' : '#FFB454';
    ctx.beginPath();
    ctx.roundRect(bx, by + 16, barW * tensRatio, 10, 5);
    ctx.fill();

    // Warning marker line
    const wx = bx + barW * (this.balance.reeling.tensionWarningThreshold / 100);
    ctx.strokeStyle = '#F5EFE6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx, by + 15);
    ctx.lineTo(wx, by + 27);
    ctx.stroke();

    ctx.restore();
  }

  render(dt, engine, state) {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    if (this._catExciteTimer > 0) {
      this._catExciteTimer = Math.max(0, this._catExciteTimer - clampedDt);
      this._catJumpPhase += clampedDt;
    }
    if (this._newLanternFlash > 0) {
      this._newLanternFlash = Math.max(0, this._newLanternFlash - clampedDt);
    }

    // Update water ripples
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
    this._drawSceneToContext(this.ctx, this.width, this.height, engine, state, { isSnapshot: false });
    this.ctx.restore();
  }

  createSnapshotCanvas(engine, state, watermarkText) {
    const snap = document.createElement('canvas');
    const isPortrait = this.height > this.width;
    snap.width = isPortrait ? 1080 : 1600;
    snap.height = isPortrait ? 1920 : 900;
    const sctx = snap.getContext('2d', { alpha: false });

    // Force backdrop to render cleanly at snapshot resolution, then restore
    const prevW = this._cachedW;
    const prevH = this._cachedH;
    this._cachedW = 0;
    this._drawSceneToContext(sctx, snap.width, snap.height, engine, state, {
      isSnapshot: true,
      watermarkText,
    });
    this._cachedW = prevW;
    this._cachedH = prevH;
    this._cachedW = 0; // next live frame rebakes to viewport size
    return snap;
  }
}
