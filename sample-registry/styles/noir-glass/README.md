# Noir Glass

A dark, glossy, sophisticated design system in the visual family of
shadcn/ui's dark theme: soft rounded corners, translucent frosted-glass
surfaces with backdrop blur, subtle low-opacity borders, a restrained
indigo accent, and Inter typography. The deliberate opposite of
[`pixel-retro`](../pixel-retro)'s hard-edged, zero-radius look.

Hand-authored for `magpie-css-ui` (not ported from an existing site).

## What's in here

- **`style.css`** — the whole system: design tokens (`:root` +
  `html[data-theme]`), the `.glass`/`.card` frosted-surface treatment, and
  ready-made components (`.card`, `.btn` + 4 variants, `.badge` + 3
  variants, `.input`, `.theme-toggle`).
- **`demo.html`** — standalone runnable preview with the auto/override
  shade mechanism wired up.

## The three shades

Instead of a plain light/dark toggle, Noir Glass ships three dark-leaning
"shades" of the same theme, all set via `data-theme` on `<html>`:

| Shade | Feel | Auto-selected |
|---|---|---|
| `dusk` | lightest — charcoal background, softest glass | 06:00–17:00 |
| `midnight` | deep navy-black | 17:00–21:00 |
| `void` | near-black, strongest gloss/contrast | 21:00–06:00 |

On load, an inline pre-paint script picks a shade from
`localStorage['noir-glass-theme']` if the user has overridden it before,
otherwise from the current hour (`new Date().getHours()`), and sets
`data-theme` before first paint (avoiding a flash of the wrong shade — see
the snippet in `demo.html`). The `.theme-toggle` button cycles
`dusk → midnight → void → dusk`, persisting the override to `localStorage`.

All three shades share one accent color set (indigo primary, plus
success/danger for badges) for brand coherence — only the background,
surface translucency, and shadow strength change between them.

## Use it

1. Load Inter (or self-host it):
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
   ```
2. Copy `style.css` into your project and link it.
3. Set `data-theme` on `<html>` to one of `dusk` / `midnight` / `void` —
   ideally via an inline pre-paint `<head>` script like the one in
   `demo.html`, so it can read `localStorage`/the current hour before the
   page renders.
4. Reach for `.card`, `.btn-primary`/`-secondary`/`-outline`/`-ghost`,
   `.badge` (+ `-accent`/`-success`/`-danger`), `.input`, and
   `.theme-toggle` as needed, or build your own glass surfaces from the
   `.glass` utility class.

Everything reads its colors from the same set of CSS custom properties
(`--bg`, `--surface`, `--text`, `--text-dim`, `--border`, `--shadow-color`,
`--highlight`, `--accent`, `--accent-soft`, `--success`, `--danger`), so
swapping in a different palette — see
[`../../palettes/`](../../palettes/) for `noir-glass-dusk` /
`-midnight` / `-void` — reskins the whole thing without touching a single
component rule.

## Run the demo

From the repo root: `npm run serve`, then open `styles/noir-glass/demo.html`.

## Design spec

[`DESIGN.md`](DESIGN.md) lists this style's tokens, components and rules in the DESIGN.md format. Agents can read it before they copy the style.

## Audit (2026-11-14)

Source: `impeccable detect` at 1280x800 and 390x844, plus a Playwright check (page errors, overflow, focus, touch targets, landmarks). P1 = WCAG AA problem. P2 = minor. P3 = polish.

- **Fixed (2026-11-15):** the demo email input has `aria-label="Email address"`, `type="email"` and `autocomplete="email"`.
- **Fixed (2026-11-15):** `--accent` is now `#5f62f0`, 4.7:1 with white text, in `style.css` and all 3 palettes. The hover was `--accent-soft` at 3.0:1. It is now `--accent-strong` `#4f46e5`, 6.3:1.
- **Fixed (2026-11-15):** `style.css` has a `prefers-reduced-motion` rule. It turns off transitions and animations.
- **Style choice, not a bug:** the detector flags the colored glow shadow and the icon tile above the `h1` as signs of AI-made design.
- **Passed:** 0 page errors, no horizontal scroll at 390px, visible focus ring.
