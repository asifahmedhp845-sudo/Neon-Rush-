const COIN_POINTS = 25;
const DODGE_POINTS = 15;

export class ScoreSystem {
  constructor() { this.reset(); }

  reset() {
    this.distance = 0;
    this.coins = 0;
    this.dodges = 0;
    this.bonus = 0;
    this.multiplier = 1;
  }

  addDistance(d) { this.distance += d; }

  addCoins(n) {
    this.coins += n;
    this.bonus += n * COIN_POINTS * this.multiplier;
  }

  addDodge() {
    this.dodges++;
    const pts = DODGE_POINTS * this.multiplier;
    this.bonus += pts;
    return pts;
  }

  setMultiplier(m) { this.multiplier = m; }

  get score() { return Math.floor(this.distance * 2 + this.bonus); }
}
