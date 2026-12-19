import * as THREE from 'three';

const BUILDING_COUNT = 36;
const FAR = -260;
const NEAR = 40;

/** Distant neon skyline, stars and a retro sun. Purely decorative. */
export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.buildings = [];
    this.build();
  }

  build() {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const bodyMats = [
      new THREE.MeshStandardMaterial({ color: 0x0b1030, roughness: 0.8, metalness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0x100a2e, roughness: 0.8, metalness: 0.3 })
    ];
    const stripMats = [
      new THREE.MeshBasicMaterial({ color: 0x00e5ff }),
      new THREE.MeshBasicMaterial({ color: 0xbc13fe }),
      new THREE.MeshBasicMaterial({ color: 0xff2bd6 })
    ];

    for (let i = 0; i < BUILDING_COUNT; i++) {
      const g = new THREE.Group();
      const w = 4 + Math.random() * 6;
      const h = 8 + Math.random() * 34;
      const d = 5 + Math.random() * 6;
      const body = new THREE.Mesh(box, bodyMats[i % 2]);
      body.scale.set(w, h, d);
      body.position.y = h / 2 - 0.5;
      g.add(body);
      // neon strip on the track-facing side
      const strip = new THREE.Mesh(box, stripMats[Math.floor(Math.random() * 3)]);
      strip.scale.set(0.12, h * 0.9, 0.12);
      g.add(strip);
      this.buildings.push({ g, w, h, d, strip, side: i % 2 ? 1 : -1 });
      this.place(this.buildings[i], FAR + (i / BUILDING_COUNT) * (NEAR - FAR) * 2);
      this.scene.add(g);
    }

    // stars
    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 300;
      pos[i * 3 + 1] = 20 + Math.random() * 90;
      pos[i * 3 + 2] = -80 - Math.random() * 200;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x9be8ff, size: 0.9, fog: false, transparent: true, opacity: 0.8 }));
    this.scene.add(this.stars);

    // retro sun
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(38, 48),
      new THREE.MeshBasicMaterial({ color: 0xff2bd6, fog: false, transparent: true, opacity: 0.55 })
    );
    sun.position.set(0, 34, -285);
    this.scene.add(sun);
    this.sun = sun;

    this.scene.fog = new THREE.Fog(0x05050a, 60, 230);
  }

  place(b, z) {
    const x = b.side * (12 + Math.random() * 38);
    b.g.position.set(x, 0, z);
    b.strip.position.set(-b.side * (b.w / 2 + 0.05), b.h / 2 - 0.5, 0);
  }

  update(dt, speed) {
    const move = speed * dt * 0.7; // parallax: far things move slower
    for (const b of this.buildings) {
      b.g.position.z += move;
      if (b.g.position.z > NEAR) this.place(b, b.g.position.z - (NEAR - FAR));
    }
  }
}
