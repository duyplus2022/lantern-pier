/**
 * BillingAdapter — No-op implementation for Web v0.1.
 * Ready for Google Play Billing swap when packaging with Capacitor after Gate B.
 */

export class NoopBillingAdapter {
  constructor() {
    this.providerName = 'noop-web-v0.1';
  }

  isAvailable() {
    return false;
  }

  async initialize() {
    return { ready: true, available: false };
  }

  async hasRemoveAds() {
    return false;
  }

  async purchaseRemoveAds() {
    return { purchased: false, reason: 'billing_disabled_v0_1' };
  }

  async restorePurchases() {
    return { restored: false, items: [] };
  }
}
