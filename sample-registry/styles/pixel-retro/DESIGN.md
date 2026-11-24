---
name: Pixel Retro
description: An arcade cabinet UI with hard edges, press-down buttons and pixel fonts.
colors:
  dark-bg: "#0f1b2d"
  dark-surface: "#17263f"
  dark-text: "#e9edf5"
  dark-text-dim: "#9fb0c9"
  dark-shadow: "#060b14"
  dark-red: "#ff5a5f"
  dark-blue: "#3fa7ff"
  dark-yellow: "#ffd23f"
  dark-green: "#3ddc84"
  light-bg: "#f6efe1"
  light-surface: "#fffaf0"
  light-text: "#1c1508"
  light-text-dim: "#5b4d38"
  light-shadow: "#d8c9a8"
  light-red: "#c8383d"
  light-blue: "#1e6fbf"
  light-yellow: "#b8860b"
  light-green: "#1d7a47"
typography:
  display:
    fontFamily: "Press Start 2P, Courier New, monospace"
    fontSize: "0.7rem"
    lineHeight: 1.6
  body:
    fontFamily: "VT323, Courier New, monospace"
    fontSize: "1.25rem"
    lineHeight: 1.5
  label:
    fontFamily: "Press Start 2P, Courier New, monospace"
    fontSize: "0.65rem"
rounded:
  none: "0"
spacing:
  border: "4px"
  border-mobile: "3px"
  card-padding: "clamp(1.25rem, 4vw, 2.5rem)"
  button-padding: "0.85rem 1rem"
components:
  button:
    backgroundColor: "{colors.dark-bg}"
    textColor: "{colors.dark-text}"
    rounded: "{rounded.none}"
    padding: "{spacing.button-padding}"
  card:
    backgroundColor: "{colors.dark-surface}"
    rounded: "{rounded.none}"
    padding: "{spacing.card-padding}"
  theme-toggle:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-yellow}"
    rounded: "{rounded.none}"
    size: "44px"
---

# Design System: Pixel Retro

Source of truth: `style.css` in this folder. The colors are also in `palettes/pixel-retro-dark.json` and `palettes/pixel-retro-light.json`. The frontmatter components use the dark theme. The light theme swaps the same token names.

## Overview

**North Star: The Arcade Cabinet.** Every control is a physical button in a cabinet. It has a thick border and a 2-layer shadow under it. When you press it, it drops into its shadow. CRT scanlines lie over the whole screen. Pixel sprites float in the background.

The mood is loud, playful and honest about its 8-bit roots. Corners are always square. Shadows never blur.

## Colors

### Primary

4 arcade accents, one per role. Each theme has its own value.

| Role | Dark | Light |
|---|---|---|
| Red | `#ff5a5f` | `#c8383d` |
| Blue (focus) | `#3fa7ff` | `#1e6fbf` |
| Yellow (toggle) | `#ffd23f` | `#b8860b` |
| Green (section titles) | `#3ddc84` | `#1d7a47` |

### Neutral

- **Dark:** navy background `#0f1b2d`, surface `#17263f`, off-white text and border `#e9edf5`.
- **Light:** cream background `#f6efe1`, surface `#fffaf0`, near-black text and border `#1c1508`.

### Named Rules

- **The border is the text color.** Borders and the second shadow layer use `--border`, which equals `--text`. This keeps the outlines as strong as the type.

## Typography

- **Display and labels:** Press Start 2P at 0.65–0.7rem. It is wide, so small sizes still read as big.
- **Body:** VT323 at 1.25rem with line height 1.5. It is narrow, so it needs a large size.

## Layout

Cards get fluid padding: `clamp(1.25rem, 4vw, 2.5rem)`. Below 480px, the border drops from 4px to 3px and each shadow step gets 1–2px smaller.

## Elevation & Depth

Depth comes from 2 flat, hard shadows, never blur:

- **Small** (buttons): `3px 3px 0 var(--shadow-color), 6px 6px 0 var(--border)`.
- **Large** (cards): `4px 4px 0 var(--shadow-color), 8px 8px 0 var(--border)`.
- **Pressed** (hover and focus): the element moves `translate(2px, 2px)` and the shadow shrinks to `1px 1px 0, 4px 4px 0`.

## Shapes

`border-radius: 0 !important` on every element. Images use `image-rendering: pixelated`.

## Components

### Buttons

`.pixel-button`, `.link-card` and `.project-card` share one look. They have a 4px border, the small shadow and the press-down hover. A `.label` inside uses the display font.

### Cards / Containers

`.card` uses the surface color, a 4px border and the large shadow.

### Theme toggle

`.theme-toggle` is a 44px square with a yellow icon. It presses down like a button.

### Signature effects

- `.scanlines`: a fixed overlay of 2px stripes. It uses `screen` blend in dark mode and `multiply` in light mode.
- `.floaty`: pixel sprites that float 14px up and down.
- `.cursor`: a blinking block cursor.

## Do's and Don'ts

### Do:

- Use `.pixel-pressable` for any new clickable element so it presses down like the others.
- Keep the focus outline: 3px dashed blue.
- Stop the float animation under `prefers-reduced-motion`. The CSS does this.

### Don't:

- Don't go lighter than `#1d7a47` for the light-theme green. It is 5.1:1 on `#fffaf0`. The old `#2a9e5f` was 3.3:1.
- Don't round any corner or blur any shadow.
- Don't use VT323 below 1rem. It gets hard to read.
- Don't forget that `.cursor` keeps blinking under `prefers-reduced-motion`. Stop it if you use it next to body text.
