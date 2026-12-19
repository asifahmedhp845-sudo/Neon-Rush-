/**
 * Keyboard, swipe and on-screen button input.
 * Emits discrete actions through a single callback: left, right, jump, slide, pause.
 */
export class InputManager {
  constructor(touchRoot) {
    this.onAction = null;
    this.enabled = true;
    this.swipe = null;
    this.minSwipe = 28;

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('blur', () => this.emit('blur'));

    // Swipe on the 3D canvas (touch / pen only)
    const surface = document.getElementById('game-container');
    surface.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    surface.addEventListener('pointermove', (e) => this.onPointerMove(e));
    surface.addEventListener('pointerup', (e) => this.onPointerUp(e));
    surface.addEventListener('pointercancel', () => { this.swipe = null; });
    surface.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

    // On-screen buttons
    if (touchRoot) {
      touchRoot.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.emit(btn.dataset.action);
        });
      });
    }
  }

  emit(action) {
    if (this.onAction) this.onAction(action);
  }

  onKeyDown(e) {
    if (e.repeat) return;
    // Don't hijack keys while a form control has focus (settings sliders)
    const tag = e.target && e.target.tagName;
    const formField = tag === 'INPUT' || tag === 'SELECT';
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': this.emit('left'); e.preventDefault(); break;
      case 'ArrowRight': case 'KeyD': this.emit('right'); e.preventDefault(); break;
      case 'ArrowUp': case 'KeyW': this.emit('jump'); e.preventDefault(); break;
      case 'Space':
        if (tag === 'BUTTON') return; // let Space activate a focused button
        this.emit('jump'); e.preventDefault(); break;
      case 'ArrowDown': case 'KeyS': this.emit('slide'); e.preventDefault(); break;
      case 'Escape': this.emit('pause'); break;
      case 'KeyP': if (!formField) this.emit('pause'); break;
      case 'Enter': if (tag !== 'BUTTON' && !formField) this.emit('confirm'); break;
    }
  }

  onPointerDown(e) {
    if (e.pointerType === 'mouse') return;
    this.swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }

  onPointerMove(e) {
    // Fire as soon as the threshold is passed so lane changes feel instant
    if (!this.swipe || this.swipe.id !== e.pointerId) return;
    const dx = e.clientX - this.swipe.x;
    const dy = e.clientY - this.swipe.y;
    if (Math.abs(dx) < this.minSwipe && Math.abs(dy) < this.minSwipe) return;
    if (Math.abs(dx) > Math.abs(dy)) this.emit(dx > 0 ? 'right' : 'left');
    else this.emit(dy < 0 ? 'jump' : 'slide');
    this.swipe = null;
  }

  onPointerUp(e) {
    if (this.swipe && this.swipe.id === e.pointerId) this.swipe = null;
  }
}
