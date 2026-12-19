import { SaveManager } from './SaveManager.js';
import { POWERUP_INFO } from './PowerUp.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

/** All DOM work lives here: panels, HUD, settings, pop-ups and touch controls. */
export class UIManager {
  constructor(handlers) {
    this.h = handlers; // { play, resume, restart, toMenu, pause, settingsChanged, click }
    this.panels = ['menu-panel', 'howto-panel', 'pause-panel', 'gameover-panel', 'settings-panel'];
    this.settingsReturn = 'menu-panel';
    this.pills = new Map();
    this.last = {};
    this.bind();
    this.syncSettings();
    this.updateMenuStats();
    this.detectTouch();
  }

  detectTouch() {
    const touch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.isTouch = touch;
    $('touch-controls').classList.toggle('hidden', true);
    const hint = document.querySelector('.desktop-hint');
    if (touch && hint) hint.textContent = 'Swipe or use the buttons to move, jump and slide';
  }

  bind() {
    const on = (id, fn) => $(id).addEventListener('click', () => { this.h.click(); fn(); });
    on('btn-play', () => this.h.play());
    on('btn-howto', () => this.show('howto-panel'));
    on('btn-howto-back', () => this.show('menu-panel'));
    on('btn-settings', () => { this.settingsReturn = 'menu-panel'; this.show('settings-panel'); });
    on('btn-settings-back', () => { this.cancelReset(); this.show(this.settingsReturn); });
    on('btn-resume', () => this.h.resume());
    on('btn-pause-restart', () => this.h.restart());
    on('btn-pause-menu', () => this.h.toMenu());
    on('btn-play-again', () => this.h.restart());
    on('btn-go-menu', () => this.h.toMenu());
    on('btn-pause', () => this.h.pause());

    const s = SaveManager.data.settings;
    const slider = (id, valId, key) => {
      $(id).addEventListener('input', (e) => {
        s[key] = parseFloat(e.target.value);
        $(valId).textContent = Math.round(s[key] * 100) + '%';
        SaveManager.save();
        this.h.settingsChanged();
      });
    };
    slider('set-master', 'val-master', 'master');
    slider('set-music', 'val-music', 'music');
    slider('set-sfx', 'val-sfx', 'sfx');

    const toggle = (id, key) => $(id).addEventListener('click', () => {
      s[key] = !s[key];
      this.h.click();
      this.syncSettings();
      SaveManager.save();
      this.h.settingsChanged();
    });
    toggle('set-mute', 'muted');
    toggle('set-vfx', 'vfx');
    toggle('set-reduced', 'reducedMotion');

    $('set-quality').addEventListener('change', (e) => {
      s.quality = e.target.value;
      SaveManager.save();
      this.h.settingsChanged();
    });

    $('btn-reset').addEventListener('click', () => { this.h.click(); $('btn-reset').classList.add('hidden'); $('reset-confirm').classList.remove('hidden'); });
    $('btn-reset-no').addEventListener('click', () => { this.h.click(); this.cancelReset(); });
    $('btn-reset-yes').addEventListener('click', () => {
      SaveManager.reset();
      this.cancelReset();
      this.syncSettings();
      this.updateMenuStats();
    });
  }

  cancelReset() {
    $('btn-reset').classList.remove('hidden');
    $('reset-confirm').classList.add('hidden');
  }

  syncSettings() {
    const s = SaveManager.data.settings;
    $('set-master').value = s.master; $('val-master').textContent = Math.round(s.master * 100) + '%';
    $('set-music').value = s.music;   $('val-music').textContent = Math.round(s.music * 100) + '%';
    $('set-sfx').value = s.sfx;       $('val-sfx').textContent = Math.round(s.sfx * 100) + '%';
    $('set-mute').textContent = s.muted ? 'ON' : 'OFF';
    $('set-vfx').textContent = s.vfx ? 'ON' : 'OFF';
    $('set-reduced').textContent = s.reducedMotion ? 'ON' : 'OFF';
    $('set-quality').value = s.quality;
  }

  show(panelId) {
    for (const id of this.panels) $(id).classList.toggle('hidden', id !== panelId);
    if (panelId) $(panelId).classList.remove('hidden');
  }

  hideAllPanels() {
    for (const id of this.panels) $(id).classList.add('hidden');
  }

  openSettingsFromPause() {
    this.settingsReturn = 'pause-panel';
    this.show('settings-panel');
  }

  showHud(visible) {
    $('hud').classList.toggle('hidden', !visible);
    $('touch-controls').classList.toggle('hidden', !(visible && this.isTouch));
    if (!visible) this.clearPills();
  }

  updateMenuStats() {
    const d = SaveManager.data;
    $('stat-best-score').textContent = fmt(d.bestScore);
    $('stat-best-distance').textContent = fmt(d.bestDistance) + 'm';
    $('stat-total-coins').textContent = fmt(d.totalCoins);
  }

  // text is only written when it changes (cheaper than touching the DOM every frame)
  setText(id, value) {
    if (this.last[id] === value) return;
    this.last[id] = value;
    $(id).textContent = value;
  }

  updateHud({ score, distance, coins, speed }) {
    this.setText('hud-score', fmt(score));
    this.setText('hud-distance', fmt(distance) + 'm');
    this.setText('hud-coins', fmt(coins));
    this.setText('hud-speed', Math.round(speed * 3.6) + ' km/h');
  }

  updatePills(effects) {
    for (const [type, remaining] of Object.entries(effects)) {
      const info = POWERUP_INFO[type];
      let pill = this.pills.get(type);
      if (remaining > 0) {
        if (!pill) {
          const el = document.createElement('div');
          el.className = `powerup-pill powerup-${info.css}`;
          el.innerHTML = `<span class="pill-name">${info.name}</span><span class="pill-bar"><i></i></span>`;
          $('hud-powerups').appendChild(el);
          pill = { el, bar: el.querySelector('i') };
          this.pills.set(type, pill);
        }
        pill.bar.style.width = Math.min(100, (remaining / info.duration) * 100) + '%';
      } else if (pill) {
        pill.el.remove();
        this.pills.delete(type);
      }
    }
  }

  clearPills() {
    for (const p of this.pills.values()) p.el.remove();
    this.pills.clear();
  }

  popup(text, color = '#00e5ff') {
    const el = document.createElement('div');
    el.className = 'popup';
    el.style.color = color;
    el.textContent = text;
    $('popups').appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  flash() {
    const f = $('flash');
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  }

  showGameOver({ score, distance, coins, best, isNewBest }) {
    $('go-score').textContent = fmt(score);
    $('go-distance').textContent = fmt(distance) + 'm';
    $('go-coins').textContent = fmt(coins);
    $('go-best').textContent = fmt(best);
    $('go-newhi').classList.toggle('hidden', !isNewBest);
    this.show('gameover-panel');
    $('btn-play-again').focus({ preventScroll: true });
  }
}
