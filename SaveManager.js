const STORAGE_KEY = 'neon_rush_v1';

const defaultSettings = {
  master: 1,
  music: 0.6,
  sfx: 0.8,
  muted: false,
  vfx: true,
  reducedMotion: false,
  quality: 'High'
};

const defaults = {
  bestScore: 0,
  bestDistance: 0,
  totalCoins: 0,
  settings: { ...defaultSettings }
};

const num = (v, fallback) => (Number.isFinite(v) && v >= 0 ? v : fallback);

function parse(raw) {
  if (!raw) return structuredClone(defaults);
  try {
    const o = JSON.parse(raw);
    const s = o.settings || {};
    return {
      bestScore: num(o.bestScore, 0),
      bestDistance: num(o.bestDistance, 0),
      totalCoins: num(o.totalCoins, 0),
      settings: {
        master: Math.min(1, num(s.master, defaultSettings.master)),
        music: Math.min(1, num(s.music, defaultSettings.music)),
        sfx: Math.min(1, num(s.sfx, defaultSettings.sfx)),
        muted: !!s.muted,
        vfx: s.vfx !== false,
        reducedMotion: !!s.reducedMotion,
        quality: ['High', 'Medium', 'Low'].includes(s.quality) ? s.quality : 'High'
      }
    };
  } catch {
    return structuredClone(defaults);
  }
}

function read() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

export const SaveManager = {
  data: structuredClone(defaults),

  load() {
    this.data = parse(read());
    return this.data;
  },

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('NEON RUSH: could not save progress', e);
    }
  },

  /** Record the end of a run. Returns true if it is a new best score. */
  recordRun({ score, distance, coins }) {
    const isBest = score > this.data.bestScore;
    if (isBest) this.data.bestScore = score;
    if (distance > this.data.bestDistance) this.data.bestDistance = distance;
    this.data.totalCoins += coins;
    this.save();
    return isBest;
  },

  reset() {
    const keepSettings = this.data.settings;
    this.data = structuredClone(defaults);
    this.data.settings = keepSettings;
    this.save();
  }
};
