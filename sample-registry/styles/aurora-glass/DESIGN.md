---
name: Aurora Glass
description: Frosted glass over slow northern lights, clear by day and smoked by night.
colors:
  day-bg: "#eef2fb"
  day-glass: "rgba(255, 255, 255, 0.62)"
  day-glass-strong: "rgba(255, 255, 255, 0.78)"
  day-text: "#0f1729"
  day-text-dim: "#44506a"
  day-control-border: "#7a8398"
  day-accent: "#1d5bd8"
  day-ok: "#13703a"
  day-warn: "#9a4a00"
  day-danger: "#b4233f"
  night-bg: "#0b0e1a"
  night-glass: "rgba(22, 26, 44, 0.58)"
  night-glass-strong: "rgba(26, 30, 52, 0.74)"
  night-text: "#eef1f8"
  night-text-dim: "#aeb7cc"
  night-control-border: "#6c7591"
  night-accent: "#8fb8ff"
  night-ok: "#7fe0a6"
  night-warn: "#ffd27a"
  night-danger: "#ff8a9e"
typography:
  title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 3.4vw, 2.1rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 700
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  sm: "14px"
  md: "22px"
  lg: "28px"
  pill: "999px"
spacing:
  panel-padding: "1.25rem 1.4rem"
  button-padding: "0.45rem 1.1rem"
components:
  glass-panel:
    backgroundColor: "{colors.day-glass}"
    textColor: "{colors.day-text}"
    rounded: "{rounded.md}"
    padding: "{spacing.panel-padding}"
  button:
    backgroundColor: "{colors.day-glass-strong}"
    textColor: "{colors.day-text}"
    rounded: "{rounded.pill}"
    padding: "{spacing.button-padding}"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.day-accent}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
  button-primary-night:
    backgroundColor: "{colors.night-accent}"
    textColor: "{colors.night-bg}"
  input:
    backgroundColor: "{colors.day-glass-strong}"
    textColor: "{colors.day-text}"
    rounded: "{rounded.sm}"
    height: "44px"
---

# Design System: Aurora Glass

Source of truth: `style.css` in this folder. The colors are also in `palettes/aurora-glass-day.json` and `palettes/aurora-glass-night.json`.

## Overview

**North Star: Glass Over Northern Lights.** Content sits on frosted glass. Behind the glass, 4 soft color blobs drift slowly. The blobs give the glass something to blur, so the page feels deep without pictures. By day the glass is clear and the light is pastel. At night the glass is smoked and the colors are deep.

The look follows the liquid glass idea: a bright top edge, a light catch on one corner, and a blur that also lifts color. It uses CSS `backdrop-filter` only. For real SVG refraction of the content behind a panel, see the liquid-glass-js project (https://github.com/dashersw/liquid-glass-js).

## Colors

### Day

- **Background** `#eef2fb` with blobs in sky blue, pink, mint and lilac.
- **Glass** white at 62%. **Strong glass** white at 78%, for buttons, stats and the selected segment.
- **Ink** `#0f1729` for text. **Dim ink** `#44506a` for secondary text.
- **Accent** `#1d5bd8` with white text.

### Night

- **Background** `#0b0e1a` with blobs in deep blue, violet and teal.
- **Glass** `#161a2c` at 58%. **Strong glass** `#1a1e34` at 74%.
- **Text** `#eef1f8`. **Dim text** `#aeb7cc`.
- **Accent** `#8fb8ff` with dark text.

### Named Rules

- **The glass carries the text, not the blobs.** Text sits on glass, never on the bare background. The glass fill keeps contrast above 4.5:1 over any blob.
- **One accent.** Only the primary button and links use the accent. Status colors (ok, warn, danger) appear only in badges and errors.
- **No blur, more fill.** Where `backdrop-filter` does not work, the glass is 90% opaque.

## Typography

Inter in 4 weights. 700 for the title and headings, 600 for buttons, labels and the eyebrow, 500 for links and code, 400 for body text. Tight tracking on the title (-0.02em). The eyebrow is uppercase with wide tracking (0.08em).

## Layout

One column at most 1000px wide. Panels stack with 1rem to 1.5rem between them. Card grids use `auto-fit` with a 290px minimum. The top bar wraps its controls under the title on narrow screens.

## Elevation & Depth

Every glass element has 4 shadows: a bright 1px top edge, a faint bottom edge, a tight 1px shadow and a wide soft drop shadow. The `::before` layer adds a 135-degree light catch on the top-left. Strong glass sits one step above glass.

## Shapes

Panels 22px, the top bar 28px, inputs 14px, stat tiles 16px. Buttons, badges and the segmented control are full pills.

## Components

- `.aurora-glass` is the base. Add `.is-strong` for more fill.
- `.aurora-bar`, `.aurora-panel`, `.aurora-stats` + `.aurora-stat`, `.aurora-table`, `.aurora-list`.
- `.aurora-btn`, with `.is-primary` for the one main action.
- `.aurora-segment` holds buttons with `aria-pressed` or `aria-selected`.
- `.aurora-badge` with `.is-ok`, `.is-warn` or `.is-danger`. The text says the state, so color is not the only sign.
- `.aurora-input` in `.aurora-form-row` with `.aurora-label`. `aria-invalid="true"` shows a 2px danger border.
- `.aurora-ground` is a glass strip at the bottom of the window, for the `magpie-mascot` module.

## Do's and Don'ts

### Do:

- Put the `.aurora-field` element first in `<body>`, so every panel has color behind it.
- Keep panels big and few. Glass reads best in large pieces.
- Test contrast in both modes, over the brightest blob.

### Don't:

- Don't put glass on glass more than 2 levels deep. The blur stacks and text gets soft.
- Don't add a second accent color or gradient text.
- Don't speed up the blobs. Under 20 seconds per loop, the motion pulls the eye from the content.
