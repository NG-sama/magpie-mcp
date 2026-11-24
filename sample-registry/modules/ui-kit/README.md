# UI Kit

Basic UI parts that take their look from CSS variables: buttons, form fields, switches, tabs, a dialog, toasts, a nav bar, badges, a tooltip, a menu, loading and empty states, and pagination. The defaults are a plain light theme. `themes.css` has one block for each style in this repo, so the same parts match noir-glass, pixel-retro or aurora-glass. aurora-glass has 2 blocks, 1 for day and 1 for night.

## Files

- `ui-kit.css`: the parts. Every color, radius, font and shadow comes from a `--ui-*` variable.
- `themes.css`: 7 theme blocks. Copy the one that you need.
- `ui-kit.js`: tab keys, dialog open and close, toasts, the nav menu button, the tooltip, menu keys and pagination. No dependencies.
- `demo.html`: a workshop booking page that uses every part, with a theme picker.

## Use it

1. Copy `ui-kit.css` and `ui-kit.js` into your project.
2. Choose a look:
   - To match a style in this repo, copy its block from `themes.css`. Put `data-ui-theme="<style>"` on `<html>`. Load the fonts that the block names.
   - To match your own design, set the `--ui-*` variables on `:root` from your tokens.
3. Load the files:
   ```html
   <link rel="stylesheet" href="ui-kit.css">
   <link rel="stylesheet" href="themes.css">
   <script type="module">
     import { initUiKit, toast } from './ui-kit.js';
     initUiKit();
   </script>
   ```
4. Copy the markup for each part from `demo.html`.

## Parts

| Class | What it is |
|---|---|
| `.ui-btn` | Button or link. Variants: `--secondary`, `--ghost`, `--danger`. Size: `--sm`. Supports `disabled` and `aria-busy="true"` (loading). |
| `.ui-field` + `.ui-label` + `.ui-input` | A field. `.ui-input` works on `input`, `textarea` and `select`. Wrap a `select` in `.ui-select` with a chevron icon. |
| `.ui-hint`, `.ui-error` | Text under a field. Link both with `aria-describedby`. Set `aria-invalid="true"` on the input to show the error border. |
| `.ui-check` | A label around a native checkbox or radio button. |
| `.ui-switch` | An on/off switch. Use `<input class="ui-switch" type="checkbox" role="switch">` inside `.ui-check`. |
| `.ui-fieldset` | A `<fieldset>` with a `<legend>` for a radio group. |
| `.ui-tablist` + `.ui-tab` + `.ui-tabpanel` | Tabs with `role="tablist"`, `role="tab"` and `role="tabpanel"`. |
| `.ui-dialog` | A native `<dialog>`. A button with `data-ui-open="<id>"` opens it. A button with `data-ui-close` closes it, and its `value` becomes `returnValue`. |
| `toast(message, { tone, timeout })` | A message at the bottom of the screen. Tones: `info`, `success`, `danger`. |
| `.ui-nav` | Nav bar. Below 640px, `.ui-nav-toggle` shows and hides `.ui-nav-links`. Mark the current link with `aria-current="page"`. |
| `.ui-badge` | A short status label. Variants with a colored dot: `--accent`, `--success`, `--danger`. The text gives the meaning, not only the color. |
| `data-ui-tooltip="<text>"` | Put it on a button. `initUiKit()` shows the text on hover and focus, and links it with `aria-describedby`. Escape hides it. Do not put the only name of a control in a tooltip. Give the button an `aria-label` too. |
| `.ui-menu` | A menu on the Popover API. Markup: a button with `popovertarget="<id>"` and `aria-haspopup="menu"`, and a `div.ui-menu[popover][role="menu"]` with `button[role="menuitem"][data-value]` items. The menu sends a `ui-select` event with `detail.value`. Add `data-tone="danger"` to an item for red text. |
| `.ui-skeleton` | A gray bar that shimmers while content loads. Sizes: `--title`, `--line`, `--short`. Put `aria-busy="true"` on the area that loads, and `aria-hidden="true"` on the bars. |
| `.ui-empty` + `.ui-empty-title` | An empty state: an icon, a title, 1 line of text and 1 action. |
| `.ui-pagination` | A `<nav>` with page buttons. `paginate(nav, { pages, page, onChange })` draws them. It calls `onChange(page)` at the start and after each click. It returns `{ set(page) }`. Above 7 pages, far pages fold into an ellipsis. |

## Variables

| Variable | Use |
|---|---|
| `--ui-font`, `--ui-font-display`, `--ui-font-size` | Body font, title font, base size |
| `--ui-bg`, `--ui-surface`, `--ui-panel` | Page, hover fill, dialog and toast fill |
| `--ui-text`, `--ui-text-dim` | Main and secondary text |
| `--ui-border`, `--ui-control-border`, `--ui-control-bg` | Lines, input borders, input fill |
| `--ui-accent`, `--ui-accent-ink`, `--ui-accent-line` | Primary button fill, its text, its border. Also the switch, radio, current page and badge dot. |
| `--ui-accent-hover`, `--ui-danger-hover` | Hover fill for the primary and danger buttons. The default mixes the fill toward `--ui-text`. Set them when the button text is dark. |
| `--ui-indicator` | Selected tab mark and current nav link underline |
| `--ui-danger`, `--ui-danger-ink`, `--ui-danger-text`, `--ui-success` | Danger button, error text, success icon |
| `--ui-focus` | Focus ring |
| `--ui-border-w`, `--ui-radius-control`, `--ui-radius-panel` | Line width and corners |
| `--ui-radius-pill` | Corners of badges, badge dots and switches. Default `999px`. pixel-retro sets `0`. |
| `--ui-shadow`, `--ui-backdrop`, `--ui-panel-filter` | Dialog and toast depth, the dialog backdrop, glass blur |
| `--ui-btn-weight`, `--ui-btn-case`, `--ui-btn-tracking` | Button and label type |

**Warning:** a new theme must pass these contrast levels. If it does not, text or controls become hard to see.

- 4.5:1: `--ui-text` and `--ui-text-dim` on `--ui-bg` and `--ui-surface`.
- 4.5:1: `--ui-accent-ink` on `--ui-accent`, and `--ui-danger-ink` on `--ui-danger`.
- 4.5:1: `--ui-accent-ink` on `--ui-accent-hover`, and `--ui-danger-ink` on `--ui-danger-hover`.
- 4.5:1: `--ui-danger-text` on `--ui-bg`.
- 3:1: `--ui-control-border`, `--ui-focus`, `--ui-accent-line` and `--ui-indicator` on `--ui-bg`.

All 7 blocks in `themes.css` and the defaults pass. Some blocks change a style color for this reason. A comment in the block says which color and why.

## Accessibility

- Every control has a visible focus ring and a target of at least 24px.
- Tabs follow the WAI-ARIA tabs pattern: arrow keys, Home and End.
- The dialog uses `showModal()`. Escape closes it. Focus goes back to the button that opened it.
- Toasts go into a `role="status"` live region. The timer pauses while the pointer or focus is on a toast.
- Menus: the first item gets focus when the menu opens. Arrow keys, Home and End move focus. Escape, Tab and a click outside close the menu. Focus goes back to the menu button.
- Switches use a native checkbox with `role="switch"`, so Space toggles them.
- Pagination marks the current page with `aria-current="page"`. Previous and Next are disabled at the ends.
- Under `prefers-reduced-motion`, nothing slides or scales. The loading spinner turns slowly. Skeletons do not shimmer.

## Run the demo

Run `npm run serve` from the repo root. Then open `http://localhost:8080/modules/ui-kit/demo.html`. Add `?theme=noir-glass` to the URL to open a theme.
