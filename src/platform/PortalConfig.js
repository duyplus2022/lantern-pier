/**
 * PortalConfig.js — ONE codebase, several distribution targets ([L1210-121300]).
 *
 * The same src/ tree ships to:
 *   - web         https://lanternpier.eu.cc (PWA + service worker, anonymous V3 counter)
 *   - itch        itch.io HTML5 embed (iframe on itch CDN: no service worker)
 *   - crazygames  CrazyGames HTML5 (iframe: no service worker, no external links,
 *                 anonymous counter OFF until portal policy is confirmed, SDK NOT loaded)
 *
 * Target resolution order: window.__LP_PORTAL__ (written by tools/build_portals.mjs)
 * -> ?portal= query (QA only) -> hostname sniffing -> 'web'.
 *
 * HARD RULE: no ads / payments / IAP are enabled by any preset. `portalSdk` is a
 * documentation flag only; wiring a portal SDK requires Anh Duy's approval.
 */

const BRAND_URL = 'https://lanternpier.eu.cc';

export const PORTAL_PRESETS = Object.freeze({
  web: Object.freeze({
    id: 'web',
    serviceWorker: true,
    anonRetention: true,
    externalLinks: true,
    portalSdk: null,
  }),
  itch: Object.freeze({
    id: 'itch',
    serviceWorker: false,
    anonRetention: true,
    externalLinks: true,
    portalSdk: null,
  }),
  crazygames: Object.freeze({
    id: 'crazygames',
    serviceWorker: false,
    anonRetention: false,
    externalLinks: false,
    portalSdk: 'crazygames-v3-pending-approval',
  }),
});

function sniffHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  if (h.endsWith('.itch.io') || h.endsWith('.itch.zone') || h.endsWith('.hwcdn.net')) return 'itch';
  if (h.includes('crazygames')) return 'crazygames';
  return 'web';
}

export function resolvePortal(win = typeof window !== 'undefined' ? window : undefined) {
  let id = 'web';
  try {
    const fromBuild = win?.__LP_PORTAL__;
    const fromQuery = new URLSearchParams(win?.location?.search || '').get('portal');
    if (fromBuild && PORTAL_PRESETS[fromBuild]) id = fromBuild;
    else if (fromQuery && PORTAL_PRESETS[fromQuery]) id = fromQuery;
    else id = sniffHost(win?.location?.hostname);
  } catch {
    id = 'web';
  }
  return PORTAL_PRESETS[id] || PORTAL_PRESETS.web;
}

/** Replace the public game URL in user-facing text on portals that forbid external links. */
export function portalSafeText(text, portal) {
  const s = String(text ?? '');
  if (portal?.externalLinks) return s;
  return s
    .replaceAll(`${BRAND_URL}`, 'Lantern Pier')
    .replaceAll('lanternpier.eu.cc', 'Lantern Pier')
    .replace(/\s*[—-]\s*Lantern Pier\s*$/u, ' — Lantern Pier');
}

export function portalBrandLine(portal) {
  return portal?.externalLinks ? 'lanternpier.eu.cc' : 'Lantern Pier';
}
