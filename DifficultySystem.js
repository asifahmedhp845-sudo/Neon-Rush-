import { BASE_SPEED, MAX_SPEED } from './Config.js';

/**
 * Speed and obstacle density grow with distance, easing toward a cap.
 * `level` runs 0..1 and drives pattern complexity and gap size.
 */
export class DifficultySystem {
  constructor() { this.reset(); }

  reset() {
    this.level = 0;
    this.speed = BASE_SPEED;
    this.rampIn = 0;
  }

  update(dt, distance) {
    this.rampIn = Math.min(1, this.rampIn + dt / 1.6);        // eased start of each run
    this.level = Math.min(1, distance / 4000);
    const target = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * Math.pow(this.level, 0.85);
    const ease = this.rampIn * this.rampIn * (3 - 2 * this.rampIn);
    this.speed = (BASE_SPEED * 0.45 + (target - BASE_SPEED * 0.45) * ease);
  }
}
