/**
 * ui-kit.js — behavior for the ui-kit parts. No dependencies.
 *
 *   import { initUiKit, toast } from './ui-kit.js';
 *   initUiKit();                       // tabs, dialogs, nav bars, menus, tooltips
 *   toast('Saved', { tone: 'success' });
 *
 * Each init function also works alone: initTabs(el), initDialogs(root),
 * initNav(el), initMenu(el), initTooltips(root). paginate(nav, opts) draws
 * page buttons. The CSS is in ui-kit.css.
 */

const ICONS = {
  info: '<path d="M12 8h.01M11 12h1v5h1" /><circle cx="12" cy="12" r="9" />',
  success: '<path d="m8 12.5 2.8 2.8L16.5 9.5" /><circle cx="12" cy="12" r="9" />',
  danger: '<path d="M12 7.5v5.5M12 16.5h.01" /><circle cx="12" cy="12" r="9" />',
  close: '<path d="M6 6l12 12M18 6 6 18" />',
  prev: '<path d="m14.5 6-6 6 6 6" />',
  next: '<path d="m9.5 6 6 6-6 6" />',
  more: '<circle cx="5.5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18.5" cy="12" r="1.2" />',
  inbox: '<path d="M4 13.5 6.5 5h11l2.5 8.5V19H4z" /><path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20" />',
};

/** An inline SVG icon from the set above. Stroke icons, 24px grid, 2px lines. */
export function icon(name) {
  return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
}

// ─── Tabs ────────────────────────────────────────────────────────────────────

/**
 * Tabs that follow the WAI-ARIA tabs pattern.
 * Markup: [role=tablist] > button[role=tab][aria-controls], and one
 * [role=tabpanel] per tab. Arrow keys, Home and End move between tabs.
 */
export function initTabs(tablist) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  if (!tabs.length) return;

  const select = (tab, focus = false) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    }
    if (focus) tab.focus();
  };

  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab && tabs.includes(tab)) select(tab);
  });

  tablist.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const next = {
      ArrowRight: tabs[(i + 1) % tabs.length],
      ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    }[e.key];
    if (!next) return;
    e.preventDefault();
    select(next, true);
  });

  select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0]);
}

// ─── Dialog ──────────────────────────────────────────────────────────────────

/**
 * Native <dialog class="ui-dialog"> with open and close buttons.
 * A button with data-ui-open="<dialog id>" opens it as a modal.
 * A button with data-ui-close closes the dialog it is in. Its value becomes
 * dialog.returnValue. A click on the backdrop closes the dialog too.
 * Focus goes back to the button that opened it.
 */
export function initDialogs(root = document) {
  root.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-ui-open]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.uiOpen);
      if (!dialog || dialog.open) return;
      dialog.returnValue = '';
      dialog.showModal();
      dialog.addEventListener('close', () => opener.focus(), { once: true });
      return;
    }
    const closer = e.target.closest('[data-ui-close]');
    if (closer) {
      closer.closest('dialog')?.close(closer.value || '');
      return;
    }
    // The dialog element itself is the target only when the click is on the backdrop.
    if (e.target instanceof HTMLDialogElement && e.target.classList.contains('ui-dialog')) {
      const r = e.target.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) e.target.close('');
    }
  });
}

// ─── Toast ───────────────────────────────────────────────────────────────────

let region;

function toastRegion() {
  if (region?.isConnected) return region;
  region = document.querySelector('.ui-toasts');
  if (!region) {
    region = document.createElement('div');
    region.className = 'ui-toasts';
    document.body.append(region);
  }
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  return region;
}

/**
 * Show a short message at the bottom of the screen.
 * @param {string} message - plain text
 * @param {{ tone?: 'info' | 'success' | 'danger', timeout?: number }} [opts]
 *   timeout is in ms. 0 keeps the toast until the person closes it.
 *   The timer pauses while the pointer or focus is on the toast.
 * @returns {() => void} a function that closes the toast
 */
export function toast(message, { tone = 'info', timeout = 5000 } = {}) {
  const el = document.createElement('div');
  el.className = 'ui-toast';
  el.dataset.tone = tone;
  el.innerHTML = `${icon(tone)}<span class="ui-toast-text"></span><button class="ui-icon-btn" type="button" aria-label="Dismiss">${icon('close')}</button>`;
  el.querySelector('.ui-toast-text').textContent = message;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  const close = () => {
    clearTimeout(timer);
    if (reduce) return el.remove();
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 200);
  };
  const start = () => {
    if (timeout > 0) timer = setTimeout(close, timeout);
  };
  const pause = () => clearTimeout(timer);

  el.querySelector('button').addEventListener('click', close);
  el.addEventListener('pointerenter', pause);
  el.addEventListener('pointerleave', start);
  el.addEventListener('focusin', pause);
  el.addEventListener('focusout', start);

  toastRegion().append(el);
  start();
  return close;
}

// ─── Nav bar ─────────────────────────────────────────────────────────────────

/**
 * Nav bar with a menu button on narrow screens.
 * Markup: nav.ui-nav > button.ui-nav-toggle[aria-controls] + ul.ui-nav-links.
 * Escape closes the open menu and puts focus on the button.
 */
export function initNav(nav) {
  const toggle = nav.querySelector('.ui-nav-toggle');
  if (!toggle) return;
  const set = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.hasAttribute('data-open')) {
      set(false);
      toggle.focus();
    }
  });
  set(false);
}

// ─── Tooltip ─────────────────────────────────────────────────────────────────

let tip;

/**
 * Tooltips from a data-ui-tooltip="text" attribute on any focusable element.
 * The tooltip shows on hover and on keyboard focus. Escape hides it.
 * It adds a description (aria-describedby). It does not replace a name, so an
 * icon-only button still needs aria-label.
 */
export function initTooltips(root = document) {
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'ui-tooltip';
    tip.id = 'ui-tooltip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    document.body.append(tip);
  }
  let current = null;

  const show = (el) => {
    current = el;
    tip.textContent = el.dataset.uiTooltip;
    tip.hidden = false;
    const ids = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    if (!ids.includes(tip.id)) el.setAttribute('aria-describedby', [...ids, tip.id].join(' '));
    const r = el.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    let top = r.top - t.height - 8;
    if (top < 8) top = r.bottom + 8;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - t.width / 2), window.innerWidth - t.width - 8);
    tip.style.top = `${Math.round(top)}px`;
    tip.style.left = `${Math.round(left)}px`;
  };
  const hide = () => {
    if (!current) return;
    const ids = (current.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== tip.id);
    if (ids.length) current.setAttribute('aria-describedby', ids.join(' '));
    else current.removeAttribute('aria-describedby');
    current = null;
    tip.hidden = true;
  };

  const target = (e) => e.target.closest?.('[data-ui-tooltip]');
  root.addEventListener('pointerover', (e) => { const el = target(e); if (el && el !== current) show(el); });
  root.addEventListener('pointerout', (e) => { const el = target(e); if (el && !el.contains(e.relatedTarget)) hide(); });
  root.addEventListener('focusin', (e) => { const el = target(e); if (el) show(el); });
  root.addEventListener('focusout', (e) => { if (target(e)) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true });
}

// ─── Menu ────────────────────────────────────────────────────────────────────

/**
 * A menu built on the Popover API.
 * Markup: button[popovertarget="<id>"][aria-haspopup="menu"] and
 * div.ui-menu[popover][role="menu"][id] > button[role="menuitem"][data-value].
 * The browser handles outside clicks and Escape. This adds placement under the
 * button, arrow keys, focus return and a "ui-select" event with detail.value.
 */
export function initMenu(menu) {
  const trigger = document.querySelector(`[popovertarget="${menu.id}"]`);
  if (!trigger || !('showPopover' in menu)) return;
  trigger.setAttribute('aria-expanded', 'false');
  const items = () => [...menu.querySelectorAll('[role="menuitem"]:not([disabled])')];

  menu.addEventListener('toggle', (e) => {
    const open = e.newState === 'open';
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      const r = trigger.getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      let top = r.bottom + 6;
      if (top + m.height > window.innerHeight - 8) top = Math.max(8, r.top - m.height - 6);
      const left = Math.min(Math.max(8, r.left), window.innerWidth - m.width - 8);
      menu.style.position = 'fixed';
      menu.style.top = `${Math.round(top)}px`;
      menu.style.left = `${Math.round(left)}px`;
      items()[0]?.focus();
    } else if (menu.contains(document.activeElement) || document.activeElement === document.body) {
      trigger.focus();
    }
  });

  menu.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    const next = {
      ArrowDown: list[(i + 1) % list.length],
      ArrowUp: list[(i - 1 + list.length) % list.length],
      Home: list[0],
      End: list[list.length - 1],
    }[e.key];
    if (next) {
      e.preventDefault();
      next.focus();
    } else if (e.key === 'Tab') {
      menu.hidePopover();
    }
  });

  menu.addEventListener('click', (e) => {
    const item = e.target.closest('[role="menuitem"]');
    if (!item) return;
    menu.hidePopover();
    menu.dispatchEvent(new CustomEvent('ui-select', { detail: { value: item.dataset.value ?? item.textContent.trim() } }));
  });
}

// ─── Pagination ──────────────────────────────────────────────────────────────

/**
 * Draw page buttons into nav.ui-pagination. Call onChange(page) at the start
 * and after each click.
 * With more than 7 pages, far pages fold into an ellipsis.
 * @returns {{ set: (page: number) => void }}
 */
export function paginate(nav, { pages, page = 1, onChange }) {
  const list = (p) => {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const set = new Set([1, pages, p - 1, p, p + 1].filter((n) => n >= 1 && n <= pages));
    const sorted = [...set].sort((a, b) => a - b);
    const out = [];
    sorted.forEach((n, i) => { if (i && n - sorted[i - 1] > 1) out.push('…'); out.push(n); });
    return out;
  };
  const draw = () => {
    const btn = (label, target, extra = '') => `<li><button type="button" data-page="${target}" ${extra}>${label}</button></li>`;
    nav.innerHTML = `<ol>${
      btn(icon('prev'), page - 1, `aria-label="Previous page"${page === 1 ? ' disabled' : ''}`)
    }${
      list(page).map((n) => (n === '…' ? '<li aria-hidden="true">…</li>' : btn(n, n, `aria-label="Page ${n}"${n === page ? ' aria-current="page"' : ''}`))).join('')
    }${
      btn(icon('next'), page + 1, `aria-label="Next page"${page === pages ? ' disabled' : ''}`)
    }</ol>`;
  };
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-page]');
    if (!b || b.disabled) return;
    set(Number(b.dataset.page));
    nav.querySelector('[aria-current="page"]')?.focus();
  });
  const set = (p) => {
    page = Math.min(Math.max(1, p), pages);
    draw();
    onChange?.(page);
  };
  set(page);   // the first draw also calls onChange, so the caller can render page 1
  return { set };
}

/** Set up every tablist, dialog button, nav bar, menu and tooltip under root. */
export function initUiKit(root = document) {
  root.querySelectorAll('.ui-tablist[role="tablist"]').forEach(initTabs);
  root.querySelectorAll('.ui-nav').forEach(initNav);
  root.querySelectorAll('.ui-menu[popover]').forEach(initMenu);
  initDialogs(root);
  initTooltips(root);
}
