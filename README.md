# NEON RUSH
**RUN FAST. DODGE EVERYTHING. BREAK YOUR LIMITS.**

A 3D endless runner for desktop and mobile browsers, built with Three.js (WebGL), vanilla JavaScript and Vite.
No asset files: all models, effects and audio are generated in code.

## Run it locally
Requires Node.js 18 or newer.

```bash
cd neon-rush
npm install
npm run dev
```
Open the address Vite prints (usually http://localhost:5173).

## Build
```bash
npm run build      # outputs the static site to dist/
npm run preview    # serve the production build locally
```

## Deploy to GitHub Pages
The build uses relative paths (`base: './'`), so it works from any sub-path.

**Automatic (recommended):** push this project to a GitHub repository whose default branch is `main`, then
Settings -> Pages -> Source: **GitHub Actions**. The included workflow
(`.github/workflows/deploy.yml`) builds and publishes on every push.

**Manual:** run `npm run build` and publish the contents of `dist/` (for example with the `gh-pages` branch).

## Controls
| Action | Keyboard | Touch |
|---|---|---|
| Move left / right | `A` `D` or `←` `→` | Swipe left / right, or the L / R buttons |
| Jump | `W`, `↑` or `Space` | Swipe up, or the ↑ button |
| Slide | `S` or `↓` | Swipe down, or the ↓ button |
| Pause / resume | `Esc` or `P` | Pause button (top right) |
| Start / play again | `Enter` | Tap the button |

Sliding in mid-air makes you fast-fall and slide as soon as you land.

## How to play
- **Jump** over low barriers (cyan), **slide** under overhead bars (purple), **change lane** around solid blocks (magenta).
- Yellow blocks sweep across the track: time them or jump them.
- Collect coins (+25). Coin arcs over barriers reward a jump. Dodging obstacles scores bonus points.
- Power-ups (they spawn every so often in a free lane):
  - **Magnet** - pulls in nearby coins (10 s)
  - **Shield** - absorbs one hit (12 s)
  - **x2 Score** - doubles all points (10 s)
- Speed and obstacle complexity rise with distance. Your best score, best distance, total coins and settings are saved in the browser (`localStorage`).

## Settings
Master / music / effects volume, mute, visual effects on/off, reduced motion, graphics quality (High / Medium / Low), and reset of saved data.

## Project layout
```
src/
  main.js                 entry point
  core/                   Game loop + states, Config, Input, Audio, Save
  world/                  Track, Environment, CameraController, World (renderer/lights)
  player/Player.js        procedural runner model, lanes, jump, slide
  obstacles/              Obstacle types, spawn patterns, manager
  collectibles/           Coins and power-ups (+ managers)
  systems/                Collision, Score, Difficulty, Particles
  ui/UIManager.js         HUD, menus, settings, touch-control wiring
  styles/main.css
```
Coordinate system: the runner stays at z = 0 facing -z, everything else scrolls toward +z (see `src/core/Config.js`).

## Known limitations
- Audio is synthesized with the Web Audio API (simple chiptune style, not recorded music). Browsers only start audio after the first tap/click/key press.
- The runner is built from boxes (stylised, no skeletal animation).
- Tested in headless Chrome (desktop and a phone-sized touch viewport). It has not been tested on real iOS Safari, Android or Firefox devices, or with a physical GPU, so frame rate on low-end phones is unverified. Use Settings -> Graphics Quality -> Low there.
- The production JavaScript bundle is about 540 kB (Three.js), roughly 137 kB gzipped.
