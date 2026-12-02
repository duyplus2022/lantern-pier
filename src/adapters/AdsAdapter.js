/**
 * AdsAdapter — No-op implementation for Web v0.1 (Zero Ads).
 * Keeps the exact async contract so Capacitor + AdMob can be swapped in post-Gate B
 * without touching core game logic.
 */

export class NoopAdsAdapter {
  constructor() {
    this.providerName = 'noop-web-v0.1';
  }

  isEnabled() {
    return false;
  }

  async initialize() {
    return { ready: true, enabled: false };
  }

  async preloadRewarded(_placement) {
    return { loaded: false };
  }

  async showRewarded(_placement) {
    return { shown: false, rewarded: false, reason: 'ads_disabled_v0_1' };
  }

  async showBanner() {
    return { shown: false };
  }

  async hideBanner() {
    return { hidden: true };
  }
}
