import * as THREE from 'three';
import { Track } from './Track.js';
import { Environment } from './Environment.js';
import { CameraController } from './CameraController.js';

export class World {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05050a);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0x5a6bff, 0x14081f, 0.9));

    this.sun = new THREE.DirectionalLight(0xbfd4ff, 1.0);
    this.sun.position.set(6, 16, 8);
    this.sun.target.position.set(0, 0, -6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -9; sc.right = 9; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 40;
    this.scene.add(this.sun, this.sun.target);

    const purple = new THREE.PointLight(0xbc13fe, 40, 60);
    purple.position.set(0, 7, -25);
    this.scene.add(purple);

    this.track = new Track(this.scene);
    this.environment = new Environment(this.scene);
    this.cameraController = new CameraController(this.camera);

    this.quality = 'High';
    this.applyQuality('High');
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  applyQuality(q) {
    this.quality = q;
    const ratio = { High: 2, Medium: 1.5, Low: 1 }[q] || 2;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, ratio);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.shadowMap.enabled = q !== 'Low';
    this.sun.castShadow = q !== 'Low';
    this.sun.shadow.mapSize.set(q === 'High' ? 1024 : 512, q === 'High' ? 1024 : 512);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    // portrait phones: widen FOV so all three lanes stay in view
    const cc = this.cameraController;
    if (cc) {
      cc.baseFov = this.camera.aspect < 1 ? Math.min(98, 62 + (1 - this.camera.aspect) * 60) : 62;
      this.camera.fov = cc.baseFov;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  update(dt, speed, player, dead) {
    this.track.update(dt, speed);
    this.environment.update(dt, speed);
    this.cameraController.update(dt, player, speed, dead);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
