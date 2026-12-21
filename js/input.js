// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - input.js
// Turns keyboard + mouse events into simple game "actions"
// ('left', 'right', 'jump', 'shoot', ...).
// ============================================================

const Input = {
  _down: {},    // action -> currently held?
  _pressed: {}, // action -> went down this frame? (cleared each frame)
  _padDir: 0,   // on-screen move pad direction (-1 / 0 / 1)

  // Physical keys (KeyboardEvent.code) -> action names
  KEYMAP: {
    KeyA: 'left',  ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
    KeyJ: 'shoot',
    KeyE: 'heal',
    Enter: 'confirm',
    KeyR: 'restart',
    KeyM: 'menu',
    KeyP: 'music',
  },

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      const action = this.KEYMAP[e.code];
      if (!action) return;
      // stop Space / arrow keys from scrolling the page
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this._down[action]) this._pressed[action] = true; // ignore auto-repeat
      this._down[action] = true;
    });

    window.addEventListener('keyup', (e) => {
      const action = this.KEYMAP[e.code];
      if (action) this._down[action] = false;
    });

    // Left mouse button shoots (only when clicking the canvas itself)
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (!this._down.shoot) this._pressed.shoot = true;
      this._down.shoot = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this._down.shoot = false;
    });

    // Avoid "stuck keys" when the window loses focus
    window.addEventListener('blur', () => this.clear());
  },

  // ---------------- touch / phone controls ----------------
  // A shared move pad (drag left/right) and round action buttons.
  // The pad is handled here; the buttons are plain HTML buttons that
  // call press()/release() from main.js.

  // Turn the virtual move pad into 'left' / 'right' actions.
  // The pad center is fixed (its middle), the drag distance maps to a
  // direction with a small dead zone so a careless tap does nothing.
  bindPad(padEl) {
    const DEAD_ZONE = 14; // px of travel before a direction kicks in
    let moveTouchId = null;
    let startX = 0;

    const setDir = (dir) => {
      this._down.left = dir < 0;
      this._down.right = dir > 0;
      // -1 / 0 / 1 for the on-screen knob position
      this._padDir = dir === 0 ? 0 : Math.sign(dir);
    };

    padEl.addEventListener('touchstart', (e) => {
      if (moveTouchId !== null) return; // one finger drives the pad
      const t = e.changedTouches[0];
      moveTouchId = t.identifier;
      const r = padEl.getBoundingClientRect();
      startX = r.left + r.width / 2;
      setDir(t.clientX - startX);
      padEl.classList.add('active');
      e.preventDefault();
    }, { passive: false });

    padEl.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== moveTouchId) continue;
        const dx = t.clientX - startX;
        setDir(Math.abs(dx) < DEAD_ZONE ? 0 : dx);
      }
      e.preventDefault();
    }, { passive: false });

    const endPad = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== moveTouchId) continue;
        moveTouchId = null;
        setDir(0);
        padEl.classList.remove('active');
      }
    };
    padEl.addEventListener('touchend', endPad);
    padEl.addEventListener('touchcancel', endPad);

    // mouse fallback so the pad can be tried in a desktop devtools
    // emulator (and on hybrid laptops with a mouse)
    let mouseDown = false;
    const padDirFromMouse = (ev) => {
      const r = padEl.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2);
      setDir(Math.abs(dx) < DEAD_ZONE ? 0 : dx);
    };
    padEl.addEventListener('mousedown', (ev) => {
      mouseDown = true;
      padEl.classList.add('active');
      padDirFromMouse(ev);
      ev.preventDefault();
    });
    window.addEventListener('mousemove', (ev) => { if (mouseDown) padDirFromMouse(ev); });
    window.addEventListener('mouseup', () => {
      if (!mouseDown) return;
      mouseDown = false;
      setDir(0);
      padEl.classList.remove('active');
    });
  },

  // Current pad direction for the on-screen knob (-1, 0 or 1).
  padDir() { return this._padDir || 0; },

  // Round action buttons (jump / shoot): held-down flags just like keys.
  press(action) {
    if (!this._down[action]) this._pressed[action] = true;
    this._down[action] = true;
  },

  release(action) { this._down[action] = false; },

  isDown(action) { return !!this._down[action]; },
  justPressed(action) { return !!this._pressed[action]; },

  // Called at the end of every frame by the game loop
  endFrame() { this._pressed = {}; },
  clear() { this._down = {}; this._pressed = {}; this._padDir = 0; },
};
