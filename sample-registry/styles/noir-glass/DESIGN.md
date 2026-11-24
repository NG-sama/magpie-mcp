---
name: Noir Glass
description: Frosted glass panes over a dark room that changes with the hour.
colors:
  dusk-bg: "#1a1d24"
  dusk-surface-solid: "#22262f"
  dusk-text: "#f4f5f7"
  dusk-text-dim: "#9aa1ae"
  midnight-bg: "#0b0d12"
  midnight-surface-solid: "#12151c"
  midnight-text: "#eef0f4"
  midnight-text-dim: "#8b93a3"
  void-bg: "#050506"
  void-surface-solid: "#0a0b0f"
  void-text: "#f5f6f8"
  void-text-dim: "#7c8494"
  glass-surface: "rgba(255, 255, 255, 0.06)"
  glass-border: "rgba(255, 255, 255, 0.10)"
  glass-highlight: "rgba(255, 255, 255, 0.07)"
  indigo: "#5f62f0"
  indigo-deep: "#4f46e5"
  indigo-soft: "#818cf8"
  success: "#34d399"
  danger: "#f87171"
typography:
  display:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.7rem"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  pill: "999px"
spacing:
  card-padding: "clamp(1.5rem, 4vw, 2.5rem)"
  button-padding: "0.6rem 1.1rem"
  input-padding: "0.65rem 0.9rem"
components:
  button-primary:
    backgroundColor: "{colors.indigo}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    padding: "{spacing.button-padding}"
  button-primary-hover:
    backgroundColor: "{colors.indigo-deep}"
  button-secondary:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.dusk-text}"
    rounded: "{rounded.sm}"
    padding: "{spacing.button-padding}"
  card:
    backgroundColor: "{colors.glass-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  input:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.dusk-text}"
    rounded: "{rounded.sm}"
    padding: "{spacing.input-padding}"
  badge:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.dusk-text-dim}"
    rounded: "{rounded.pill}"
    padding: "0.2rem 0.65rem"
  theme-toggle:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.indigo-soft}"
    rounded: "{rounded.sm}"
    size: "44px"
---

# Design System: Noir Glass

Source of truth: `style.css` in this folder. The 3 shades are also in `palettes/noir-glass-dusk.json`, `noir-glass-midnight.json` and `noir-glass-void.json`. The frontmatter lists the dusk shade for component text colors. Midnight and void swap the same token names.

## Overview

**North Star: The Night Window.** Frosted glass panes sit over a dark room. The room gets darker as the night goes on: dusk, then midnight, then void. The current hour picks the shade. A toggle cycles it by hand.

The mood is calm, glossy and restrained. Depth comes from blur, a thin top highlight and soft shadows, not from color. One indigo accent marks the main action. Everything else stays gray on near-black.

## Colors

### Primary

- **Indigo** `#5f62f0`: primary buttons, input focus ring, accent badges. White text on it is 4.7:1.
- **Deep indigo** `#4f46e5`: primary button hover. White text on it is 6.3:1.
- **Soft Indigo** `#818cf8`: focus outline, toggle icon, hover on non-filled parts. Never behind white text (3.0:1).

### Neutral

- **Backgrounds:** dusk `#1a1d24`, midnight `#0b0d12`, void `#050506`.
- **Text:** near-white per shade. **Dim text** goes from `#9aa1ae` (dusk) to `#7c8494` (void).
- **Glass surface:** white at 4–6% alpha, with a white border at 6–10% alpha.

### Status

- **Success** `#34d399` and **Danger** `#f87171`. Use them only in badges and messages.

### Named Rules

- **One accent.** Only indigo is a brand color. Do not add a second hue for decoration.

## Typography

Inter for all text. Body is 1rem with line height 1.55. Section labels are 0.7rem, weight 600, uppercase, with 0.08em tracking. Buttons are 0.9rem, weight 500.

## Layout

Cards get fluid padding: `clamp(1.5rem, 4vw, 2.5rem)`. Below 480px, the radii get smaller (`lg` 0.75rem, `md` 0.6rem) and blur drops from 20px to 14px.

## Elevation & Depth

Every raised surface has 3 layers:

1. A translucent fill with `backdrop-filter: blur(var(--blur)) saturate(180%)`.
2. An inset top highlight: `inset 0 1px 0 var(--highlight)`.
3. A soft drop shadow: `0 8px 24px` on `.glass`, `0 12px 32px` on `.card`. The shadow alpha grows from 0.35 (dusk) to 0.65 (void).

The primary button adds a colored glow: `0 4px 14px rgba(99, 102, 241, 0.35)`.

## Shapes

Soft rounded corners: 0.5rem for controls, 0.75rem for glass panels, 1rem for cards, full pill for badges. Borders are always 1px.

## Components

### Buttons

`.btn` plus a variant: `.btn-primary`, `.btn-secondary` (glass), `.btn-outline`, `.btn-ghost`. Press moves the button down 1px. Hover and focus move the border toward soft indigo. The primary fill goes to deep indigo.

### Cards / Containers

`.card` for content blocks. `.glass` for smaller floating panes.

### Inputs / Fields

`.input` is glass with a 1px border. Focus sets the border to indigo and adds a 3px indigo ring at 25% alpha.

### Badges

`.badge` plus `.badge-accent`, `.badge-success` or `.badge-danger`. The variant colors the text and border only.

### Theme toggle

`.theme-toggle` is a 44px glass square. It shows 1 of 3 icons from `html[data-theme]`.

## Do's and Don'ts

### Do:

- Put glass surfaces over something with texture or color. Blur over flat black shows nothing.
- Give every input a visible `<label>` or an `aria-label`. The demo input has only a placeholder (see the audit in README.md).
- Keep dim text for labels and help text only.

### Don't:

- Don't go lighter than `#5f62f0` behind white text. The old `#6366f1` was 4.47:1, just under the AA level of 4.5:1.
- Don't stack glass on glass more than 2 levels. The blur adds up and costs GPU time.
- Don't add hard offset shadows. They belong to `pixel-retro`, not this style.
