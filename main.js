import { Game } from './Game.js';

try {
  window.neonRush = new Game(); // exposed for debugging in the browser console
} catch (err) {
  console.error('NEON RUSH failed to start', err);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:#fff;background:#05050a;z-index:999;font-family:sans-serif';
  el.innerHTML = '<div><h2>NEON RUSH could not start</h2><p>Your browser or device may not support WebGL.<br>Try Chrome, Edge or Firefox with hardware acceleration enabled.</p></div>';
  document.body.appendChild(el);
}
