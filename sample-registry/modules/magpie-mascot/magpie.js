/**
 * magpie-mascot — a pixel magpie that hops along the bottom of the window,
 * pecks, and flies up to take things that you click.
 *
 * One file, no dependencies. Copy it into your project.
 *
 *   import { createMagpie } from './magpie.js';
 *   const magpie = createMagpie({ toggle: document.getElementById('magpie-toggle') });
 *   button.addEventListener('click', () => magpie.steal(button));
 *
 * The bird is decoration: it has aria-hidden="true" and never takes clicks.
 * Under prefers-reduced-motion it stands still and does not fly.
 */

// 20 x 13 pixels, facing right.
// K black, B blue sheen, T teal sheen, W white, E eye glint, G beak and legs.
export const FRAMES = {
  stand: [
    '............KKK.....',
    '...........KKKKK....',
    '...........KKEKKGG..',
    '...........KKKKK....',
    '..........KKKKK.....',
    'KK.......KWWKKK.....',
    'KBBK....KWWWWKK.....',
    '.KBTBKKKBWWWWWK.....',
    '...KBTBBTBWWWWK.....',
    '.....KKBBTKWWK......',
    '.........KKKK.......',
    '..........G.G.......',
    '.........GG.GG......',
  ],
  hop: [
    '............KKK.....',
    '...........KKKKK....',
    '...........KKEKKGG..',
    '...........KKKKK....',
    'KK........KKKKK.....',
    'KBBK.....KWWKKK.....',
    '.KBTBK..KWWWWKK.....',
    '...KBTBKBWWWWWK.....',
    '.....KBBTBWWWWK.....',
    '.......KKTKWWK......',
    '.........KKKK.......',
    '.........GG.GG......',
    '....................',
  ],
  peck: [
    '....................',
    '....................',
    '....................',
    'KK..................',
    'KBBK.........KKK....',
    '.KBTBK......KKKKK...',
    '...KBTBKKKKKKKEKKGG.',
    '.....KBBTBWWKKKKK...',
    '.......KBTWWWWKK....',
    '........KKWWWWK.....',
    '.........KKKKK......',
    '..........G.G.......',
    '.........GG.GG......',
  ],
};

export const COLORS = { K: '#0b0b0e', B: '#2a7bd8', T: '#45d6c8', W: '#f4f4f4', E: '#f4f4f4', G: '#5a5a5a' };

const SPRITE_W = 20;
const SPRITE_H = 13;

// Default look. :where() keeps these rules at zero specificity, so any page rule wins.
const CSS = `
:where(.magpie) { position: fixed; left: 0; top: 0; z-index: 50; pointer-events: none; will-change: transform; }
:where(.magpie)[hidden] { display: none; }
:where(.magpie) svg {
  display: block; width: 100%; height: 100%; shape-rendering: crispEdges;
  filter: drop-shadow(2px 0 0 var(--magpie-edge, transparent)) drop-shadow(-2px 0 0 var(--magpie-edge, transparent))
          drop-shadow(0 2px 0 var(--magpie-edge, transparent)) drop-shadow(0 -2px 0 var(--magpie-edge, transparent));
}
:where(.magpie-say) {
  position: absolute; bottom: 100%; left: 50%; translate: -50% -6px;
  padding: 4px 8px; background: #0b0b0e; color: #f4f4f4;
  font: 600 0.75rem/1.2 system-ui, sans-serif; white-space: nowrap;
  opacity: 0; transition: opacity 120ms;
}
:where(.magpie.is-talking) .magpie-say { opacity: 1; }
@media (prefers-reduced-motion: reduce) { :where(.magpie-say) { transition: none; } }
`;

function addStyles() {
  if (document.getElementById('magpie-mascot-css')) return;
  const style = document.createElement('style');
  style.id = 'magpie-mascot-css';
  style.textContent = CSS;
  document.head.prepend(style);   // first in <head>, so page styles come later and win
}

/**
 * Put a magpie on the page.
 * @param {object} [options]
 * @param {number} [options.scale=4] Screen pixels per sprite pixel. 4 gives an 80 x 52 bird.
 * @param {number} [options.ground=12] Gap in px between the bird's feet and the bottom of the window.
 * @param {object} [options.colors] Replace some sprite colors, for example { B: '#c33' }.
 * @param {string} [options.text='mine!'] What the bird says when it takes something.
 * @param {HTMLElement} [options.toggle] A button that turns the bird on and off. Gets aria-pressed.
 * @param {string|null} [options.storageKey='magpie'] localStorage key for the on/off choice. null: do not save.
 * @param {boolean} [options.wander=true] Hop around on its own every few seconds.
 * @param {(on: boolean) => void} [options.onChange] Called when the bird turns on or off.
 * @param {HTMLElement} [options.parent=document.body]
 */
export function createMagpie(options = {}) {
  const {
    scale = 4,
    ground = 12,
    colors = {},
    text = 'mine!',
    toggle = null,
    storageKey = 'magpie',
    wander: wanders = true,
    onChange = null,
    parent = document.body,
  } = options;
  const pal = { ...COLORS, ...colors };
  const W = SPRITE_W * scale;
  const H = SPRITE_H * scale;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  addStyles();
  const el = document.createElement('div');
  el.className = 'magpie';
  el.setAttribute('aria-hidden', 'true');
  el.style.width = `${W}px`;
  el.style.height = `${H}px`;
  el.innerHTML = `<span class="magpie-say"></span><svg viewBox="0 0 ${SPRITE_W} ${SPRITE_H}"></svg>`;
  const bubble = el.firstElementChild;
  const svg = el.lastElementChild;
  parent.append(el);

  let x = 24, y = 0, facing = 1, busy = false, timer = 0, enabled = true, alive = true;
  let run = 0, stealing = false;   // each new action takes a new number; an older action stops when it sees a newer one

  const draw = (name) => {
    let out = '';
    FRAMES[name].forEach((row, yy) => {
      [...row].forEach((ch, xx) => {
        if (ch !== '.') out += `<rect x="${xx}" y="${yy}" width="1" height="1" fill="${pal[ch]}"/>`;
      });
    });
    svg.innerHTML = out;
  };
  const floorY = () => window.innerHeight - H - ground;
  const clampX = (v) => Math.min(Math.max(12, v), Math.max(12, window.innerWidth - W - 12));
  const place = () => {
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    svg.style.transform = `scaleX(${facing})`;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // One hop or flight along an arc from (x, y) to (tx, ty).
  const arc = (tx, ty, ms, lift) => new Promise((done) => {
    const x0 = x, y0 = y, t0 = performance.now(), my = run;
    facing = tx >= x0 ? 1 : -1;
    draw('hop');
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      x = x0 + (tx - x0) * t;
      y = y0 + (ty - y0) * t - Math.sin(Math.PI * t) * lift;
      place();
      if (t < 1 && alive && my === run) requestAnimationFrame(step);
      else { draw('stand'); done(); }
    };
    requestAnimationFrame(step);
  });

  const peck = async () => { draw('peck'); await wait(240); draw('stand'); await wait(160); };

  function schedule() {
    clearTimeout(timer);
    if (wanders && alive) timer = setTimeout(wander, 1800 + Math.random() * 2600);
  }

  async function wander() {
    if (!enabled || busy || reduceMotion.matches || document.hidden) return schedule();
    busy = true;
    const my = ++run;
    const target = clampX(12 + Math.random() * (window.innerWidth - W - 24));
    const hops = Math.max(1, Math.min(4, Math.round(Math.abs(target - x) / 140)));
    const stepX = (target - x) / hops;
    for (let i = 0; i < hops && enabled; i++) {
      await arc(x + stepX, floorY(), 320, 22);
      if (my !== run) return;   // steal() took over
      await wait(90);
    }
    if (enabled && my === run && Math.random() < 0.5) { await peck(); await peck(); }
    if (my !== run) return;
    busy = false;
    schedule();
  }

  async function say(words, ms = 900) {
    if (!enabled) return;
    bubble.textContent = words;
    el.classList.add('is-talking');
    await wait(ms);
    el.classList.remove('is-talking');
  }

  /** Fly to target, peck it, say something, hop back down. Resolves when the bird lands. */
  async function steal(target, words = text) {
    if (!enabled || stealing || reduceMotion.matches) return;
    clearTimeout(timer);
    stealing = busy = true;
    run++;   // stop a hop that is in progress
    const r = target.getBoundingClientRect();
    const tx = Math.min(Math.max(8, r.left + Math.min(r.width / 2, 60) - W / 2), window.innerWidth - W - 8);
    const ty = Math.max(8, r.top - H + 6);
    await arc(tx, ty, 520, 60);
    bubble.textContent = words;
    el.classList.add('is-talking');
    await peck();
    await wait(600);
    el.classList.remove('is-talking');
    await arc(clampX(x + (Math.random() < 0.5 ? -120 : 120)), floorY(), 560, 50);
    stealing = busy = false;
    schedule();
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    el.hidden = !enabled;
    toggle?.setAttribute('aria-pressed', String(enabled));
    if (storageKey) { try { localStorage.setItem(storageKey, enabled ? 'on' : 'off'); } catch { /* storage blocked */ } }
    if (enabled) { y = floorY(); place(); schedule(); } else clearTimeout(timer);
    onChange?.(enabled);
  }

  const onToggle = () => setEnabled(!enabled);
  const onResize = () => {
    if (busy) return;
    x = clampX(x);
    y = floorY();
    place();
  };
  toggle?.addEventListener('click', onToggle);
  window.addEventListener('resize', onResize);

  function destroy() {
    alive = false;
    clearTimeout(timer);
    toggle?.removeEventListener('click', onToggle);
    window.removeEventListener('resize', onResize);
    el.remove();
  }

  if (storageKey) { try { enabled = localStorage.getItem(storageKey) !== 'off'; } catch { /* storage blocked */ } }
  draw('stand');
  setEnabled(enabled);

  return {
    el,
    steal,
    say,
    setEnabled,
    destroy,
    get enabled() { return enabled; },
  };
}
