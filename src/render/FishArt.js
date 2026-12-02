/**
 * FishArt.js — Soft flat-shaded 2D procedural fish & mini-lantern renderer.
 * Zero external image dependencies, 100% copyright-clean, crisp at any DPR.
 */

export const RARITY_COLORS = {
  common: { border: '#9AA6B8', bg: 'rgba(154, 166, 184, 0.16)', text: '#DCE3EE' },
  uncommon: { border: '#4ADE80', bg: 'rgba(74, 222, 128, 0.16)', text: '#86EFAC' },
  rare: { border: '#C084FC', bg: 'rgba(192, 132, 252, 0.18)', text: '#E9D5FF' },
  legendary: { border: '#FBBF24', bg: 'rgba(251, 191, 36, 0.20)', text: '#FDE68A' },
};

export function drawFishIllustration(ctx, species, w, h, { silhouette = false } = {}) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.52;
  const cy = h * 0.5;
  const rx = w * 0.30;
  const ry = Math.max(h * 0.14, rx * (species.bodyRatio || 0.46));

  const bodyCol = silhouette ? '#25314F' : species.bodyColor;
  const finCol = silhouette ? '#1E2843' : species.finColor;
  const accentCol = silhouette ? '#182038' : species.accentColor;

  // Soft background aura for rare/legendary when discovered
  if (!silhouette && (species.rarity === 'rare' || species.rarity === 'legendary')) {
    const aura = ctx.createRadialGradient(cx, cy, ry * 0.2, cx, cy, rx * 1.45);
    const col = species.rarity === 'legendary' ? 'rgba(255, 180, 84, 0.32)' : 'rgba(192, 132, 252, 0.28)';
    aura.addColorStop(0, col);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
  }

  // Tail fin
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.85, cy);
  ctx.quadraticCurveTo(cx - rx * 1.25, cy - ry * 0.85, cx - rx * 1.42, cy - ry * 0.92);
  ctx.quadraticCurveTo(cx - rx * 1.18, cy, cx - rx * 1.42, cy + ry * 0.92);
  ctx.quadraticCurveTo(cx - rx * 1.25, cy + ry * 0.85, cx - rx * 0.85, cy);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.38, cy - ry * 0.85);
  ctx.quadraticCurveTo(cx + rx * 0.02, cy - ry * 1.45, cx + rx * 0.35, cy - ry * 0.82);
  ctx.closePath();
  ctx.fill();

  // Ventral fin
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.22, cy + ry * 0.82);
  ctx.quadraticCurveTo(cx - rx * 0.05, cy + ry * 1.28, cx + rx * 0.2, cy + ry * 0.82);
  ctx.closePath();
  ctx.fill();

  // Main fish body (smooth teardrop-ellipse)
  const bodyGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  bodyGrad.addColorStop(0, accentCol);
  bodyGrad.addColorStop(0.45, bodyCol);
  bodyGrad.addColorStop(1, finCol);

  ctx.fillStyle = silhouette ? bodyCol : bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx + rx, cy);
  ctx.bezierCurveTo(cx + rx * 0.72, cy - ry * 1.15, cx - rx * 0.45, cy - ry * 1.1, cx - rx * 0.95, cy);
  ctx.bezierCurveTo(cx - rx * 0.45, cy + ry * 1.1, cx + rx * 0.72, cy + ry * 1.15, cx + rx, cy);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    // Subtle decorative stripe/shimmer
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = Math.max(1.5, h * 0.018);
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.45, cy - ry * 0.15);
    ctx.quadraticCurveTo(cx + rx * 0.1, cy - ry * 0.42, cx + rx * 0.58, cy - ry * 0.12);
    ctx.stroke();

    // Pectoral fin
    ctx.fillStyle = finCol;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.12, cy + ry * 0.22, rx * 0.22, ry * 0.18, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Gill curve
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = Math.max(1.4, h * 0.015);
    ctx.beginPath();
    ctx.arc(cx + rx * 0.36, cy, ry * 0.48, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();

    // Eye
    const ex = cx + rx * 0.62;
    const ey = cy - ry * 0.16;
    const er = Math.max(2.5, Math.min(rx, ry) * 0.19);
    ctx.fillStyle = '#F5EFE6';
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#141B30';
    ctx.beginPath();
    ctx.arc(ex + er * 0.18, ey, er * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + er * 0.35, ey - er * 0.28, er * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawLanternShape(ctx, shape, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Cap & bottom tassel
  ctx.fillStyle = '#2B2230';
  ctx.fillRect(-radius * 0.45, -radius * 1.12, radius * 0.9, radius * 0.22);
  ctx.fillRect(-radius * 0.32, radius * 0.92, radius * 0.64, radius * 0.18);

  // Tassel cord
  ctx.strokeStyle = '#FFB454';
  ctx.lineWidth = Math.max(1, radius * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, radius * 1.08);
  ctx.lineTo(0, radius * 1.55);
  ctx.stroke();

  // Warm inner core gradient
  const grad = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius * 1.15);
  grad.addColorStop(0, '#FFF8E6');
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;

  ctx.beginPath();
  if (shape === 'tall') {
    ctx.roundRect(-radius * 0.68, -radius * 0.95, radius * 1.36, radius * 1.9, radius * 0.45);
  } else if (shape === 'teardrop') {
    ctx.moveTo(0, -radius * 1.02);
    ctx.bezierCurveTo(radius * 0.95, -radius * 0.45, radius * 0.95, radius * 0.72, 0, radius * 0.98);
    ctx.bezierCurveTo(-radius * 0.95, radius * 0.72, -radius * 0.95, -radius * 0.45, 0, -radius * 1.02);
  } else if (shape === 'lotus') {
    ctx.moveTo(0, -radius * 0.98);
    ctx.quadraticCurveTo(radius * 1.15, -radius * 0.2, radius * 0.72, radius * 0.88);
    ctx.quadraticCurveTo(0, radius * 1.08, -radius * 0.72, radius * 0.88);
    ctx.quadraticCurveTo(-radius * 1.15, -radius * 0.2, 0, -radius * 0.98);
  } else if (shape === 'star') {
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i += 1) {
      const r = i % 2 === 0 ? radius * 1.12 : radius * 0.68;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    // round
    ctx.ellipse(0, 0, radius * 0.92, radius * 0.95, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Subtle horizontal ribs for handmade paper-lantern feel
  ctx.strokeStyle = 'rgba(40, 24, 18, 0.22)';
  ctx.lineWidth = Math.max(0.8, radius * 0.08);
  ctx.beginPath();
  ctx.moveTo(-radius * 0.6, -radius * 0.25);
  ctx.quadraticCurveTo(0, -radius * 0.14, radius * 0.6, -radius * 0.25);
  ctx.moveTo(-radius * 0.6, radius * 0.25);
  ctx.quadraticCurveTo(0, radius * 0.36, radius * 0.6, radius * 0.25);
  ctx.stroke();

  ctx.restore();
}
