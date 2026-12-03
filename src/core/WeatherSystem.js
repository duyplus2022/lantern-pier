/**
 * WeatherSystem.js — Smooth atmospheric weather cycling (Clear, Breeze, Mist, Light Rain).
 * Data-driven via data/weather.json with spot-specific weather weights.
 */

export class WeatherSystem {
  constructor(weatherList, { initialWeatherId = 'clear', rng = Math.random, onChange = () => {} } = {}) {
    this.weatherList = Array.isArray(weatherList) && weatherList.length ? weatherList : [
      {
        id: 'clear',
        icon: '✨',
        durationMinSec: 180,
        durationMaxSec: 260,
        baseWeight: 1,
        preferredWeightMultiplier: 1,
        lanternGlowBoost: 1,
        rainDensity: 0,
        mistOpacity: 0,
        swayMultiplier: 1,
        audioRainGain: 0,
        audioBreezeGain: 0.15,
      },
    ];
    this.weatherMap = new Map(this.weatherList.map((w) => [w.id, w]));
    this.rng = rng;
    this.onChange = onChange;

    this.currentId = this.weatherMap.has(initialWeatherId) ? initialWeatherId : this.weatherList[0].id;
    this.remainingSec = this._rollDuration(this.getCurrent());
    this.nextId = this._pickNextWeather(null, this.currentId);
  }

  getCurrent() {
    return this.weatherMap.get(this.currentId) || this.weatherList[0];
  }

  getNext() {
    return this.weatherMap.get(this.nextId) || this.weatherList[0];
  }

  _rollDuration(w) {
    const min = w?.durationMinSec || 160;
    const max = w?.durationMaxSec || 240;
    return min + this.rng() * Math.max(10, max - min);
  }

  _pickNextWeather(spot = null, avoidId = null) {
    const bias = spot?.atmosphere?.weatherBias || {};
    const candidates = this.weatherList.filter((w) => w.id !== avoidId);
    const pool = candidates.length > 0 ? candidates : this.weatherList;
    let total = 0;
    const weighted = pool.map((w) => {
      const wt = (w.baseWeight || 1) * (bias[w.id] ?? 1);
      total += wt;
      return { w, wt };
    });
    let roll = this.rng() * total;
    for (const item of weighted) {
      roll -= item.wt;
      if (roll <= 0) return item.w.id;
    }
    return pool[0].id;
  }

  setWeather(weatherId, spot = null) {
    if (!this.weatherMap.has(weatherId)) return false;
    const prev = this.currentId;
    this.currentId = weatherId;
    this.remainingSec = this._rollDuration(this.getCurrent());
    this.nextId = this._pickNextWeather(spot, weatherId);
    if (prev !== weatherId) {
      this.onChange(this.getCurrent(), prev);
    }
    return true;
  }

  onSpotChanged(spot) {
    // Gently pick an appropriate upcoming forecast when switching spots
    this.nextId = this._pickNextWeather(spot, this.currentId);
  }

  update(dt, spot = null) {
    const clampedDt = Math.min(0.25, Math.max(0, dt));
    this.remainingSec -= clampedDt;
    if (this.remainingSec <= 0) {
      const prev = this.currentId;
      this.currentId = this.weatherMap.has(this.nextId) ? this.nextId : this._pickNextWeather(spot, prev);
      this.remainingSec = this._rollDuration(this.getCurrent());
      this.nextId = this._pickNextWeather(spot, this.currentId);
      this.onChange(this.getCurrent(), prev);
    }
  }
}
