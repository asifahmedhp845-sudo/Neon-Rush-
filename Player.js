import * as THREE from 'three';
import { LANE_COUNT, laneX } from './Config.js';

const GRAVITY = 52;
const JUMP_HEIGHT = 2.7;
const JUMP_VELOCITY = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT);
const SLIDE_DURATION = 0.7;
const STAND_HEIGHT = 1.9;
const SLIDE_HEIGHT = 0.9;
const HALF_WIDTH = 0.42;
const HALF_DEPTH = 0.4;
const MODEL_OFFSET = 0.85; // model origin -> feet

export class Player {
  constructor() {
    // group origin sits at the player's FEET
    this.group = new THREE.Group();
    this.pivot = new THREE.Group();      // leans / tumbles
    this.group.add(this.pivot);
    this.buildModel();
    this.buildShield();
    this.reset();
  }

  reset() {
    this.lane = 1;
    this.x = 0;
    this.y = 0;
    this.vy = 0;
    this.grounded = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.dead = false;
    this.runPhase = 0;
    this.slideQueued = false;
    this.events = []; // 'land' etc, consumed by Game
    this.group.rotation.set(0, 0, 0);
    this.pivot.rotation.set(0, 0, 0);
    this.group.position.set(0, 0, 0);
    this.model.position.y = MODEL_OFFSET;
    this.shield.visible = false;
    this.setGlow(false);
  }

  buildModel() {
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b2656, roughness: 0.4, metalness: 0.4, emissive: 0x0c1a55, emissiveIntensity: 0.9 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00b8ff, emissiveIntensity: 2.2 });
    const accent = new THREE.MeshStandardMaterial({ color: 0xbc13fe, emissive: 0xbc13fe, emissiveIntensity: 1.2 });
    this.glowMat = glow;

    const body = new THREE.Group();
    const add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      body.add(m);
      return m;
    };
    this.head = add(new THREE.BoxGeometry(0.58, 0.58, 0.58), dark, 0, 0.98, 0);
    add(new THREE.BoxGeometry(0.5, 0.15, 0.1), glow, 0, 1.0, -0.3);            // visor (faces -z)
    this.torso = add(new THREE.BoxGeometry(0.72, 0.95, 0.42), dark, 0, 0.3, 0);
    add(new THREE.BoxGeometry(0.3, 0.26, 0.05), glow, 0, 0.35, -0.22);          // chest light
    add(new THREE.BoxGeometry(0.74, 0.08, 0.44), accent, 0, -0.12, 0);          // belt
    add(new THREE.BoxGeometry(0.1, 0.8, 0.05), glow, 0, 0.32, 0.23);            // back stripe (camera sees the back)
    add(new THREE.BoxGeometry(0.5, 0.1, 0.05), accent, 0, 0.62, 0.23);

    // limbs are pivoted at shoulder / hip so they swing naturally
    const limb = (w, h, d, mat, x, y) => {
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.y = -h / 2;
      m.castShadow = true;
      g.add(m);
      body.add(g);
      return g;
    };
    this.lArm = limb(0.2, 0.8, 0.2, dark, -0.5, 0.72);
    this.rArm = limb(0.2, 0.8, 0.2, dark, 0.5, 0.72);
    this.lLeg = limb(0.26, 0.9, 0.26, dark, -0.18, -0.15);
    this.rLeg = limb(0.26, 0.9, 0.26, dark, 0.18, -0.15);

    // glow strip on the shoes
    [this.lLeg, this.rLeg].forEach((leg) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.3), glow);
      s.position.y = -0.87;
      leg.add(s);
    });

    this.model = body;
    this.pivot.add(body);

    // soft glow under the runner so it reads on the dark floor
    const light = new THREE.PointLight(0x00e5ff, 1.4, 7);
    light.position.set(0, 0.6, 0);
    this.group.add(light);
  }

  buildShield() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbc13fe, transparent: true, opacity: 0.28, wireframe: true
    });
    this.shield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), mat);
    this.shield.position.y = 1;
    this.group.add(this.shield);
  }

  setGlow(on, color = 0x00e5ff) {
    this.glowMat.emissive.setHex(on ? color : 0x00b8ff);
    this.glowMat.emissiveIntensity = on ? 4 : 2.2;
  }

  moveLane(dir) {
    if (this.dead) return false;
    const next = Math.max(0, Math.min(LANE_COUNT - 1, this.lane + dir));
    if (next === this.lane) return false;
    this.lane = next;
    return true;
  }

  jump() {
    if (this.dead || !this.grounded) return false;
    if (this.sliding) this.endSlide();
    this.grounded = false;
    this.vy = JUMP_VELOCITY;
    return true;
  }

  slide() {
    if (this.dead) return false;
    if (!this.grounded) {
      // fast-fall, then slide the moment we touch down
      this.vy = Math.min(this.vy, -26);
      this.slideQueued = true;
      return true;
    }
    this.startSlide();
    return true;
  }

  startSlide() {
    this.sliding = true;
    this.slideTimer = SLIDE_DURATION;
    this.slideQueued = false;
  }

  endSlide() {
    this.sliding = false;
  }

  die() {
    this.dead = true;
    this.sliding = false;
    this.vy = 6;
    this.tumble = { x: 5 + Math.random() * 3, z: (Math.random() - 0.5) * 8 };
  }

  update(dt) {
    if (this.dead) {
      // knocked back and tumbling
      this.vy -= GRAVITY * 0.6 * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      this.group.position.z += 6 * dt;
      this.pivot.rotation.x -= this.tumble.x * dt;
      this.pivot.rotation.z += this.tumble.z * dt;
      this.group.position.y = this.y;
      return;
    }

    // lane smoothing (frame-rate independent)
    const targetX = laneX(this.lane);
    this.x += (targetX - this.x) * (1 - Math.exp(-20 * dt));

    // vertical motion
    if (!this.grounded) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.grounded = true;
        this.events.push('land');
        if (this.slideQueued) this.startSlide();
      }
    }

    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.endSlide();
    }

    this.animate(dt, targetX);

    this.group.position.x = this.x;
    this.group.position.y = this.y;
  }

  animate(dt, targetX) {
    const k = 1 - Math.exp(-18 * dt);
    // lean into lane changes
    const bank = THREE.MathUtils.clamp((this.x - targetX) * 0.35, -0.4, 0.4);
    this.group.rotation.z += (bank - this.group.rotation.z) * k;

    // slide pose: pivot rotates around the feet, so the body lies low
    const slideRot = this.sliding ? -1.15 : 0;
    this.pivot.rotation.x += (slideRot - this.pivot.rotation.x) * k;

    if (this.grounded && !this.sliding) {
      this.runPhase += dt * 15;
      const s = Math.sin(this.runPhase);
      this.lArm.rotation.x = s * 0.9;
      this.rArm.rotation.x = -s * 0.9;
      this.lLeg.rotation.x = -s * 1.0;
      this.rLeg.rotation.x = s * 1.0;
      this.model.position.y = MODEL_OFFSET + Math.abs(Math.cos(this.runPhase)) * 0.07;
    } else if (!this.grounded) {
      this.lArm.rotation.x = -2.4;                // arms up in the air
      this.rArm.rotation.x = -2.4;
      this.lLeg.rotation.x = -0.6;
      this.rLeg.rotation.x = 0.7;
      this.model.position.y = MODEL_OFFSET;
    } else {
      this.lArm.rotation.x = -1.2;
      this.rArm.rotation.x = -1.2;
      this.lLeg.rotation.x = 0;
      this.rLeg.rotation.x = 0;
      this.model.position.y = MODEL_OFFSET;
    }
    this.shield.rotation.y += dt * 2;
    this.shield.rotation.x += dt * 1.2;
  }

  /** World-space AABB used for collisions (feet-based). */
  getBox(out = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }) {
    const h = this.sliding ? SLIDE_HEIGHT : STAND_HEIGHT;
    out.minX = this.x - HALF_WIDTH; out.maxX = this.x + HALF_WIDTH;
    out.minY = this.y; out.maxY = this.y + h;
    out.minZ = -HALF_DEPTH; out.maxZ = HALF_DEPTH;
    return out;
  }
}
