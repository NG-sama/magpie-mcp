# Pixel Retro

A neo-brutalist/8-bit design system: hard borders, zero radius, flat offset
"comic-book" shadows, and two pixel-styled Google Fonts. Ported from
[NG-sama.github.io](https://github.com/NG-sama/NG-sama.github.io)'s personal site.

## What's in here

- **`style.css`** — the whole system: design tokens (`:root` + `html[data-theme]`),
  the global `border-radius: 0` reset, the shadow/border utility classes, and
  ready-made components (`.card`, `.pixel-button`, `.theme-toggle`, `.floaty`,
  `.scanlines`, `.cursor`).
- **`icons.html`** — the 8×8-grid `<rect>`-based pixel-icon authoring pattern, as
  copy-paste reference markup (open it to see several worked examples).
- **`demo.html`** — standalone runnable preview with a working theme toggle.

## Use it

1. Load the two Google Fonts (or self-host them):
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap" rel="stylesheet">
   ```
2. Copy `style.css` into your project and link it.
3. Set `data-theme="dark"` or `data-theme="light"` on `<html>` (ideally in an
   inline `<head>` script reading `localStorage`/`prefers-color-scheme`, to avoid
   a flash of the wrong theme — see the snippet in `demo.html`).
4. Reach for `.card`, `.pixel-button`, `.theme-toggle`, `.floaty` as needed, or
   compose your own components from the `.pixel-border` / `.pixel-shadow-sm` /
   `.pixel-shadow-lg` / `.pixel-pressable` utility classes.

Everything reads its colors from the same 10 CSS custom properties (`--bg`,
`--surface`, `--text`, `--text-dim`, `--border`, `--shadow-color`, and four
`--accent-*`), so swapping in a different palette — see [`../../palettes/`](../../palettes/) —
reskins the whole thing without touching a single component rule.

## Run the demo

From the repo root: `npm run serve`, then open `styles/pixel-retro/demo.html`.

## Design spec

[`DESIGN.md`](DESIGN.md) lists this style's tokens, components and rules in the DESIGN.md format. Agents can read it before they copy the style.

## Audit (2026-11-14)

Source: `impeccable detect` at 1280x800 and 390x844, plus a Playwright check (page errors, overflow, focus, touch targets, landmarks). P1 = WCAG AA problem. P2 = minor. P3 = polish.

- **Fixed (2026-11-15):** the light-theme green is now `#1d7a47`. `.section-title` is 5.1:1 on `#fffaf0`. The change is in `style.css` and `pixel-retro-light`.
- **Fixed (2026-11-15):** `.section-title` is 11px.
- **Fixed (2026-11-15):** `.cursor` stops blinking under `prefers-reduced-motion`.
- **Style choice, not a bug:** hard offset shadows, stripes, the blinking cursor and the cream background. They belong to the neo-brutalist direction.
- **Passed:** 0 page errors, no horizontal scroll at 390px, dashed focus outline, `prefers-reduced-motion` support.
