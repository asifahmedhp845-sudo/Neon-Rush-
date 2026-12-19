import * as THREE from 'three';

/** Pooled additive point-sprite particles - one draw call for every effect. */
export class ParticleSystem {
  constructor(scene, max = 900) {
    this.max = max;
    this.enabled = true;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.base = new Float32Array(max * 3);
    this.gravity = new Float32Array(max);
    this.cursor = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.28, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.tmp = new THREE.Color();
    this.pos.fill(9999);
  }

  reset() {
    this.life.fill(0);
    this.pos.fill(9999);
    this.points.geometry.attributes.position.needsUpdate = true;
  }

  emit(x, y, z, vx, vy, vz, color, life, gravity = 0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    const i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    this.tmp.setHex(color);
    this.base[i3] = this.tmp.r; this.base[i3 + 1] = this.tmp.g; this.base[i3 + 2] = this.tmp.b;
    this.life[i] = this.maxLife[i] = life;
    this.gravity[i] = gravity;
  }

  burst(pos, color, count = 16, speed = 6, life = 0.6) {
    if (!this.enabled) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const e = Math.random() * 2 - 1;
      const r = Math.sqrt(1 - e * e);
      const s = speed * (0.4 + Math.random() * 0.8);
      this.emit(pos.x, pos.y, pos.z, Math.cos(a) * r * s, e * s + 1.5, Math.sin(a) * r * s, color, life * (0.6 + Math.random() * 0.6), 9);
    }
  }

  /** Small puff of dust kicked up by the runner's feet. */
  dust(x, z) {
    if (!this.enabled) return;
    this.emit(x + (Math.random() - 0.5) * 0.4, 0.08, z + 0.2, (Math.random() - 0.5) * 1.2, 0.8 + Math.random(), 2 + Math.random() * 2, 0x3aa8ff, 0.35, 0);
  }

  /** One streak flying past the camera - sells the speed. */
  streak(speed) {
    if (!this.enabled) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (4.2 + Math.random() * 9);
    const color = Math.random() < 0.5 ? 0x00e5ff : 0xbc13fe;
    const v = speed * 1.4;
    this.emit(x, 0.4 + Math.random() * 7, -75 - Math.random() * 15, 0, 0, v, color, 85 / v, 0);
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0) {
        this.pos[i3] = this.pos[i3 + 1] = this.pos[i3 + 2] = 9999;
        continue;
      }
      this.vel[i3 + 1] -= this.gravity[i] * dt;
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const f = this.life[i] / this.maxLife[i];
      this.col[i3] = this.base[i3] * f;
      this.col[i3 + 1] = this.base[i3 + 1] * f;
      this.col[i3 + 2] = this.base[i3 + 2] * f;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
