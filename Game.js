import * as THREE from 'three';
import { GameState } from './GameState.js';
import { SaveManager } from './SaveManager.js';
import { InputManager } from './InputManager.js';
import { AudioManager } from './AudioManager.js';
import { World } from './World.js';
import { Player } from './Player.js';
import { ObstacleManager } from './ObstacleManager.js';
import { ObstacleType } from './Obstacle.js';
import { CoinManager } from './CoinManager.js';
import { PowerUpManager } from './PowerUpManager.js';
import { PowerUpType, POWERUP_INFO } from './PowerUp.js';
import { CollisionSystem } from './CollisionSystem.js';
import { ScoreSystem } from './ScoreSystem.js';
import { DifficultySystem } from './DifficultySystem.js';
import { ParticleSystem } from './ParticleSystem.js';
import { UIManager } from './UIManager.js';
import { SPAWN_Z, BASE_SPEED, MAX_SPEED, laneX, COLORS } from './Config.js';

const MENU_SPEED = 7;
const DEATH_DELAY = 1.1;

export class Game {
  constructor() {
    SaveManager.load();
    this.state = GameState.MENU;
    this.dying = false;
    this.deathTimer = 0;
    this.speed = MENU_SPEED;
    this.invulnerable = 0;
    this.dodgeCooldown = 0;
    this.streakAcc = 0;
    this.dustAcc = 0;
    this.pendingPowerUp = false;
    this.effects = { [PowerUpType.MAGNET]: 0, [PowerUpType.SHIELD]: 0, [PowerUpType.BOOST]: 0 };

    this.audio = new AudioManager();
    this.world = new World(document.getElementById('game-container'));
    const scene = this.world.scene;
    this.player = new Player();
    scene.add(this.player.group);
    this.obstacles = new ObstacleManager(scene);
    this.coins = new CoinManager(scene);
    this.powerUps = new PowerUpManager(scene);
    this.particles = new ParticleSystem(scene);
    this.collision = new CollisionSystem();
    this.score = new ScoreSystem();
    this.difficulty = new DifficultySystem();

    this.ui = new UIManager({
      play: () => this.start(),
      resume: () => this.resume(),
      restart: () => this.start(),
      toMenu: () => this.toMenu(),
      pause: () => this.pause(),
      click: () => { this.audio.unlock(); this.audio.play('click'); },
      settingsChanged: () => this.applySettings()
    });

    this.obstacles.onSpawn = (info) => this.onPatternSpawned(info);
    this.obstacles.onPass = (o) => this.onObstaclePassed(o);
    this.coins.onCollect = (pos) => this.onCoinCollected(pos);
    this.powerUps.onCollect = (type, pos) => this.onPowerUpCollected(type, pos);

    this.input = new InputManager(document.getElementById('touch-controls'));
    this.input.onAction = (a) => this.onAction(a);

    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    window.addEventListener('blur', () => this.pause());
    // browsers only allow audio after a gesture
    const unlock = () => { this.audio.unlock(); this.syncMusic(); };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    this.applySettings();
    this.ui.show('menu-panel');
    this.ui.showHud(false);

    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---------------------------------------------------------------- settings
  applySettings() {
    const s = SaveManager.data.settings;
    this.audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx, muted: s.muted });
    this.particles.enabled = s.vfx;
    this.world.cameraController.reducedMotion = s.reducedMotion;
    if (this.world.quality !== s.quality) this.world.applyQuality(s.quality);
    if (!s.vfx) this.particles.reset();
  }

  syncMusic() {
    if (this.state === GameState.PLAYING) this.audio.startMusic('game');
    else if (this.state === GameState.PAUSED) this.audio.stopMusic();
    else this.audio.startMusic('menu');
  }

  // ------------------------------------------------------------------ states
  start() {
    this.audio.unlock();
    this.player.reset();
    this.obstacles.reset();
    this.coins.reset();
    this.powerUps.reset();
    this.particles.reset();
    this.score.reset();
    this.difficulty.reset();
    this.world.cameraController.reset();
    for (const k of Object.keys(this.effects)) this.effects[k] = 0;
    this.score.setMultiplier(1);
    this.dying = false;
    this.invulnerable = 0;
    this.pendingPowerUp = false;
    this.state = GameState.PLAYING;
    this.ui.hideAllPanels();
    this.ui.showHud(true);
    this.syncMusic();
  }

  pause() {
    if (this.state !== GameState.PLAYING || this.dying) return;
    this.state = GameState.PAUSED;
    this.ui.show('pause-panel');
    this.audio.stopMusic();
  }

  resume() {
    if (this.state !== GameState.PAUSED) return;
    this.state = GameState.PLAYING;
    this.ui.hideAllPanels();
    this.last = performance.now();
    this.syncMusic();
  }

  toMenu() {
    this.state = GameState.MENU;
    this.dying = false;
    this.player.reset();
    this.obstacles.reset();
    this.coins.reset();
    this.powerUps.reset();
    this.particles.reset();
    this.world.cameraController.reset();
    this.ui.showHud(false);
    this.ui.updateMenuStats();
    this.ui.show('menu-panel');
    this.speed = MENU_SPEED;
    this.syncMusic();
  }

  gameOver() {
    this.state = GameState.GAMEOVER;
    const result = { score: this.score.score, distance: Math.floor(this.score.distance), coins: this.score.coins };
    const isNewBest = SaveManager.recordRun(result);
    this.ui.showHud(false);
    this.ui.showGameOver({ ...result, best: SaveManager.data.bestScore, isNewBest });
    this.audio.stopMusic();
    this.audio.play('gameover');
  }

  // ------------------------------------------------------------------- input
  onAction(action) {
    const settingsOpen = !document.getElementById('settings-panel').classList.contains('hidden');
    const howtoOpen = !document.getElementById('howto-panel').classList.contains('hidden');
    if (action === 'pause' && (settingsOpen || howtoOpen)) {
      document.getElementById(settingsOpen ? 'btn-settings-back' : 'btn-howto-back').click();
      return;
    }
    if (action === 'confirm') {
      if (this.state === GameState.MENU && !settingsOpen && !howtoOpen) this.start();
      else if (this.state === GameState.GAMEOVER) this.start();
      return;
    }
    if (action === 'pause') {
      if (this.state === GameState.PLAYING) this.pause();
      else if (this.state === GameState.PAUSED) this.resume();
      return;
    }
    if (this.state !== GameState.PLAYING || this.dying) return;

    const p = this.player;
    switch (action) {
      case 'left': if (p.moveLane(-1)) this.audio.play('lane'); break;
      case 'right': if (p.moveLane(1)) this.audio.play('lane'); break;
      case 'jump':
        if (p.jump()) {
          this.audio.play('jump');
          this.particles.burst({ x: p.x, y: 0.1, z: 0 }, 0x3aa8ff, 8, 3, 0.4);
        }
        break;
      case 'slide':
        if (p.slide()) this.audio.play('slide');
        break;
    }
  }

  // ------------------------------------------------------- gameplay callbacks
  onPatternSpawned({ items, usedLanes }) {
    const free = [0, 1, 2].filter((l) => !usedLanes.has(l));
    const r = Math.random();

    // coin trail in a free lane
    if (free.length && r < 0.7) {
      const lane = free[Math.floor(Math.random() * free.length)];
      this.coins.spawnLine(lane, SPAWN_Z + 2, 4 + Math.floor(Math.random() * 4));
    }
    // coin arc rewarding a jump over a low barrier
    const low = items.find((o) => o.type === ObstacleType.LOW);
    if (low && Math.random() < 0.55) this.coins.spawnArc(low.lane, SPAWN_Z - low.z, 5);

    if (this.pendingPowerUp || this.powerUps.wantsSpawn(0)) {
      if (free.length) {
        this.powerUps.spawn(free[Math.floor(Math.random() * free.length)], SPAWN_Z - 6);
        this.pendingPowerUp = false;
      } else {
        this.pendingPowerUp = true;
      }
    }
  }

  onObstaclePassed(o) {
    if (o.hit || this.dying) return;
    const pts = this.score.addDodge();
    const close = Math.abs(this.player.x - o.group.position.x) < 2.4;
    if (close && this.dodgeCooldown <= 0) {
      this.dodgeCooldown = 0.6;
      this.ui.popup(`DODGE +${pts}`, '#7df9ff');
      this.audio.play('lane');
    }
  }

  onCoinCollected(pos) {
    this.audio.play('coin');
    this.particles.burst(pos, COLORS.gold, 10, 4.5, 0.45);
  }

  onPowerUpCollected(type, pos) {
    const info = POWERUP_INFO[type];
    this.effects[type] = info.duration;
    this.audio.play('powerup');
    this.particles.burst(pos, info.color, 34, 8, 0.8);
    this.ui.popup(info.name.toUpperCase(), '#' + info.color.toString(16).padStart(6, '0'));
    if (type === PowerUpType.BOOST) this.score.setMultiplier(2);
  }

  onHit(o) {
    const p = this.player;
    o.hit = true;
    const pos = { x: p.x, y: p.y + 1, z: 0 };

    if (this.effects[PowerUpType.SHIELD] > 0) {
      this.effects[PowerUpType.SHIELD] = 0;
      this.invulnerable = 0.8;
      this.obstacles.destroy(o);
      this.audio.play('shield');
      this.particles.burst(pos, COLORS.purple, 40, 9, 0.8);
      this.world.cameraController.addShake(0.35);
      this.ui.flash();
      this.ui.popup('SHIELD BROKEN', '#e08bff');
      return;
    }

    p.die();
    this.dying = true;
    this.deathTimer = 0;
    this.audio.stopMusic();
    this.audio.play('hit');
    this.particles.burst(pos, COLORS.magenta, 50, 11, 0.9);
    this.particles.burst(pos, COLORS.cyan, 30, 7, 0.7);
    this.world.cameraController.addShake(0.8);
    this.ui.flash();
  }

  // -------------------------------------------------------------- main loop
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    try {
      this.update(dt);
      this.world.render();
    } catch (err) {
      console.error('NEON RUSH frame error', err);
    }
  }

  update(dt) {
    switch (this.state) {
      case GameState.PLAYING: this.updatePlaying(dt); break;
      case GameState.PAUSED: break; // frozen
      default: this.updateIdle(dt); break; // menu / game over: gentle background run
    }
  }

  updateIdle(dt) {
    const speed = this.state === GameState.GAMEOVER ? 0 : MENU_SPEED;
    this.speed = speed;
    this.world.update(dt, speed, this.player, false);
    if (this.state === GameState.MENU) this.player.update(dt);
    this.particles.update(dt);
  }

  updatePlaying(dt) {
    const p = this.player;

    if (this.dying) {
      // slow the world to a halt while the runner tumbles, then show the game-over panel
      this.deathTimer += dt;
      this.speed = Math.max(0, this.speed * Math.exp(-4 * dt));
      p.update(dt);
      this.world.update(dt, this.speed, p, true);
      this.particles.update(dt);
      if (this.deathTimer >= DEATH_DELAY) this.gameOver();
      return;
    }

    this.difficulty.update(dt, this.score.distance);
    const speed = this.difficulty.speed;
    this.speed = speed;
    const move = speed * dt;
    this.score.addDistance(move);
    this.dodgeCooldown -= dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);

    p.update(dt);
    for (const e of p.events) {
      if (e === 'land') {
        this.audio.play('land');
        this.particles.burst({ x: p.x, y: 0.1, z: 0 }, 0x3aa8ff, 10, 3.5, 0.4);
      }
    }
    p.events.length = 0;

    this.world.update(dt, speed, p, false);
    this.obstacles.update(dt, speed, this.difficulty.level);
    if (this.powerUps.wantsSpawn(move)) this.pendingPowerUp = true;
    const got = this.coins.update(dt, speed, p, this.effects[PowerUpType.MAGNET] > 0);
    if (got) this.score.addCoins(got);
    this.powerUps.update(dt, speed, p);

    if (!this.invulnerable) {
      const hit = this.collision.check(p, this.obstacles.list, move);
      if (hit) {
        this.onHit(hit);
        if (this.dying) return;
      }
    }

    this.updateEffects(dt);
    this.updateEffectsVisuals();
    this.emitAmbient(dt, speed);
    this.particles.update(dt);
    this.audio.setIntensity((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED));

    this.ui.updateHud({ score: this.score.score, distance: this.score.distance, coins: this.score.coins, speed });
  }

  updateEffects(dt) {
    let changed = false;
    for (const k of Object.keys(this.effects)) {
      if (this.effects[k] > 0) {
        this.effects[k] = Math.max(0, this.effects[k] - dt);
        if (this.effects[k] === 0) {
          changed = true;
          if (k === PowerUpType.BOOST) this.score.setMultiplier(1);
        }
      }
    }
    this.ui.updatePills(this.effects);
    return changed;
  }

  updateEffectsVisuals() {
    const p = this.player;
    const e = this.effects;
    p.shield.visible = e[PowerUpType.SHIELD] > 0 && (e[PowerUpType.SHIELD] > 2 || Math.floor(e[PowerUpType.SHIELD] * 6) % 2 === 0);
    if (e[PowerUpType.BOOST] > 0) p.setGlow(true, COLORS.magenta);
    else if (e[PowerUpType.MAGNET] > 0) p.setGlow(true, COLORS.cyan);
    else p.setGlow(false);
    // blink while invulnerable after a shield break
    p.pivot.visible = !(this.invulnerable > 0 && Math.floor(this.invulnerable * 20) % 2 === 0);
  }

  emitAmbient(dt, speed) {
    const level = (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
    this.streakAcc += dt * (20 + level * 60);
    while (this.streakAcc >= 1) { this.streakAcc -= 1; this.particles.streak(speed); }
    if (this.player.grounded && !this.player.sliding) {
      this.dustAcc += dt * 30;
      while (this.dustAcc >= 1) { this.dustAcc -= 1; this.particles.dust(this.player.x, 0.3); }
    } else if (this.player.sliding) {
      // sparks while sliding
      this.particles.emit(this.player.x, 0.1, 0.2, (Math.random() - 0.5) * 2, 1.5, 3, COLORS.cyan, 0.3, 6);
    }
  }
}
