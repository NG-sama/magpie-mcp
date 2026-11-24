# Aurora Glass

A liquid glass design system. Frosted panels with a bright top edge float over 4 slow color blobs. Day mode is clear glass over pastel light. Night mode is smoked glass over deep blue, violet and teal.

Written for this repo, from a status dashboard that the repo owner wrote. See [`DESIGN.md`](DESIGN.md) for the tokens and rules.

## Files

- `style.css`: tokens for day and night, and all components. Copy this file.
- `demo.html`: a made-up observatory page with a day/night button, stats, a session table and a sign-up form.
- `DESIGN.md`: tokens, components, and do's and don'ts.

## Use it

1. Copy `style.css` into your project.
2. Load Inter and the style:
   ```html
   <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
   <link rel="stylesheet" href="style.css">
   ```
3. Add `class="aurora"` to `<body>`.
4. Put the color field first in `<body>`:
   ```html
   <div class="aurora-field" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
   ```
5. Add `class="aurora-glass"` to each panel.
6. Choose a mode. With no attribute, the page follows the system setting. To fix a mode, put `data-mode="day"` or `data-mode="night"` on `<html>`.

## Components

| Class | What it is |
|---|---|
| `.aurora-glass` | Frosted glass. Add `.is-strong` for more fill. |
| `.aurora-bar` | Top bar with a title and controls. Use with `.aurora-glass`. |
| `.aurora-panel` | Padding for a glass panel. |
| `.aurora-eyebrow`, `.aurora-title`, `.aurora-heading`, `.aurora-dim` | Type: small uppercase label, page title, section heading, secondary text. |
| `.aurora-btn` | Glass pill button. `.is-primary` is the accent button. Supports `disabled`. |
| `.aurora-segment` | A segmented control. Its buttons use `aria-pressed` or `aria-selected`. |
| `.aurora-stats` + `.aurora-stat` | Stat tiles: a big number in `<b>` and a label in `<span>`. |
| `.aurora-badge` | Status pill. `.is-ok`, `.is-warn`, `.is-danger`. |
| `.aurora-table-wrap` + `.aurora-table` | A table on glass. `.num` gives tabular numbers. |
| `.aurora-list` | A list of glass rows. Put `.aurora-glass` on each `li`. |
| `.aurora-form-row`, `.aurora-label`, `.aurora-input` | A form field. `aria-invalid="true"` shows the error border. |
| `.aurora-ground` | A glass strip at the bottom of the window, for the `magpie-mascot` module. |

## Contrast

I sampled the glass color in the demo, 12 points per panel, over the blobs, in both modes at 1280px and 390px. Dim text on the worst sample was 6.6:1 by day and 5.2:1 at night. The table below gives the pairs on the plain background.

| Pair | Day | Night |
|---|---|---|
| Text on background | 15.9:1 | 17.0:1 |
| Dim text on background | 7.2:1 | 9.6:1 |
| Accent text on accent | 5.9:1 | 9.6:1 |
| Input border on background | 3.4:1 | 4.2:1 |

**Warning:** glass is see-through. If you change a blob color or the glass fill, measure text contrast again on the page, over the brightest part of the blob.

## Browser support

`backdrop-filter` works in current Chrome, Edge, Safari and Firefox. Where it does not work, an `@supports` rule makes the glass 90% opaque, so text stays readable.

## Motion

The blobs drift on 25 to 34 second loops. Buttons lift by 1px on hover. Under `prefers-reduced-motion`, the blobs stop and nothing lifts.

## Run the demo

Run `npm run serve` from the repo root. Then open `http://localhost:8080/styles/aurora-glass/demo.html`. Add `?mode=night` to open night mode.
