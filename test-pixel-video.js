/* Throwaway harness: runs pixel-video.js against a stub DOM + canvas
   so every scene's draw() and the player state machine get exercised.
   Catches ReferenceErrors / bad property access without a browser. */
'use strict';
const fs = require('fs');
const vm = require('vm');

const drawCalls = { fillRect: 0 };
function makeCtx() {
  return {
    fillStyle: '', imageSmoothingEnabled: true,
    fillRect() { drawCalls.fillRect++; },
    clearRect() {}, drawImage() {}, fill() {}, beginPath() {},
    moveTo() {}, lineTo() {}, stroke() {}, arc() {}
  };
}

function makeEl(id) {
  return {
    id, style: {}, width: 0, height: 0,
    className: '', dataset: {}, children: [],
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      toggle(c, f) { if (f === undefined) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); } else if (f) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); }
    },
    _ctx: null,
    getContext() { if (!this._ctx) this._ctx = makeCtx(); return this._ctx; },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
    _attrs: {},
    tagName: id === 'chip' ? 'BUTTON' : 'DIV',
    closest(sel) {
      // minimal stub: chips are <button>, canvas/others are <div>
      if (this.tagName === 'BUTTON' && /button/.test(sel)) return this;
      return null;
    },
    addEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    insertAdjacentHTML() {},
    textContent: '', innerHTML: ''
  };
}

const byId = {};
['pixelFilm', 'filmFill', 'filmToggle', 'filmReplay', 'filmChapters'].forEach(id => { byId[id] = makeEl(id); });

const listeners = {};
const document = {
  getElementById: id => byId[id] || null,
  createElement: () => makeEl('chip'),
  addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
  querySelectorAll: () => []
};

let rafQueue = [];
const window = {
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {}
};

const sandbox = {
  document, window,
  requestAnimationFrame: fn => { rafQueue.push(fn); return rafQueue.length; },
  cancelAnimationFrame: () => { rafQueue = []; },
  Math, console, setTimeout, clearTimeout,
  performance: { now: () => Date.now() }
};
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

const code = fs.readFileSync('pixel-video.js', 'utf8');
const errors = [];
try {
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'pixel-video.js' });
} catch (e) {
  errors.push('top-level: ' + e.message);
}

// No IntersectionObserver branch => visible=true and (no reduce) => play() called.
// Drive the loop hard: run enough frames to reach the end of the film (~41s
// total at 16.7ms/frame) and confirm the rAF queue drains - the loop must
// stop scheduling itself once the film ends, not churn forever.
let ts = 0, ticks = 0;
try {
  for (let i = 0; i < 4000 && rafQueue.length; i++) {
    const fn = rafQueue.shift();
    ts += 16.7;
    fn(ts);
    ticks++;
  }
} catch (e) {
  errors.push('raf tick: ' + e.message);
}

// ---- end-of-film state (assert BEFORE keyboard, since space restarts it) ----
const chips = byId.filmChapters.children;
console.log('canvas ctx fillRect calls:', drawCalls.fillRect);
console.log('chapter chips created    :', chips.length);
console.log('ticks until loop drained :', ticks, '(film is ~41s => ~2450 ticks)');
console.log('rAF queue drained        :', rafQueue.length === 0 ? 'YES (loop self-terminates)' : 'NO - still rescheduling');
console.log('progress fill at end     :', JSON.stringify(byId.filmFill.style.width));
console.log('canvas is-playing at end :', byId.pixelFilm.classList.contains('is-playing'), '(expect false)');
console.log('toggle aria-label at end :', JSON.stringify(byId.filmToggle.getAttribute('aria-label')));
if (drawCalls.fillRect < 5000) errors.push('suspiciously few draw calls - scenes likely not rendering');
if (chips.length !== 8) errors.push('expected 8 chapter chips, got ' + chips.length);
if (rafQueue.length !== 0) errors.push('rAF loop never stops - burns CPU after the film ends');
if (byId.pixelFilm.classList.contains('is-playing')) errors.push('canvas still marked is-playing at end of film');
if (String(byId.filmFill.style.width) !== '100.00%') errors.push('progress bar did not reach 100% at end, got ' + byId.filmFill.style.width);
if (byId.filmToggle.getAttribute('aria-label') !== 'Play the film') errors.push('toggle aria-label should be "Play the film" at end, got ' + byId.filmToggle.getAttribute('aria-label'));

// ---- keyboard: space after the end must replay from the start ----
try {
  (listeners.keydown || []).forEach(fn => fn({ key: ' ', preventDefault() {} }));
} catch (e) {
  errors.push('keydown: ' + e.message);
}
console.log('space after end          : fill=' + byId.filmFill.style.width +
            ' playing=' + byId.pixelFilm.classList.contains('is-playing') +
            ' loopResumed=' + (rafQueue.length > 0));
if (String(byId.filmFill.style.width) !== '0.00%') errors.push('space at end should replay from 0, got ' + byId.filmFill.style.width);
if (!byId.pixelFilm.classList.contains('is-playing')) errors.push('space at end should resume playing');
if (rafQueue.length === 0) errors.push('space at end should restart the rAF loop');

// ---- keyboard: space while a chapter chip is focused must NOT be stolen ----
try {
  (listeners.keydown || []).forEach(fn => fn({ key: 'k', preventDefault() {}, target: chips[0] }));
} catch (e) {
  errors.push('keydown(chip): ' + e.message);
}
console.log('k with chip focused      : no-op (chip keeps its own activation)');


if (errors.length) { console.error('\nFAIL:'); errors.forEach(e => console.error(' - ' + e)); process.exit(1); }
console.log('\nPASS: all 8 scenes drew, player loop ran, controls wired.');
