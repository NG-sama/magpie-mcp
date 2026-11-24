# Magpie Mascot

A pixel magpie that hops along the bottom of the window. When you call `steal(el)`, it flies up to the element, pecks it, says "mine!" and hops back down. It is the mascot of this repo, from the gallery page.

## Files

- `magpie.js`: the sprite, the motion and the default CSS. No dependencies. Copy this file.
- `demo.html`: shiny things to click, an on/off button, a size picker and a dark page.

## Use it

1. Copy `magpie.js` into your project.
2. Add a button to turn the bird on and off. Optional, but some people find motion distracting.
   ```html
   <button type="button" id="magpie-toggle">Magpie: on</button>
   ```
3. Create the bird and call `steal()` from your click handlers:
   ```html
   <script type="module">
     import { createMagpie } from './magpie.js';
     const toggle = document.getElementById('magpie-toggle');
     const magpie = createMagpie({
       toggle,
       onChange: (on) => { toggle.textContent = on ? 'Magpie: on' : 'Magpie: off'; },
     });
     document.querySelector('#copy').addEventListener('click', (e) => magpie.steal(e.currentTarget));
   </script>
   ```
4. Leave about 70px of empty space at the bottom of the page, so the bird does not cover content.

**Warning:** a content blocker can block `magpie.js` by its URL. A static `import` then stops the whole script on your page. The bird is decoration, so load it with a dynamic import and ignore a failure:

```js
import('./magpie.js')
  .then(({ createMagpie }) => { magpie = createMagpie({ toggle }); })
  .catch(() => { toggle.hidden = true; });
```

The gallery (`index.html`) and `demo.html` load it this way.

## Options

| Option | Default | What it does |
|---|---|---|
| `scale` | `4` | Screen pixels per sprite pixel. 4 gives an 80 x 52 bird. |
| `ground` | `12` | Gap in px between the feet and the bottom of the window. Match it to a ground strip if you draw one. |
| `colors` | | Replace sprite colors by letter: `K` black, `B` blue, `T` teal, `W` white, `E` eye, `G` beak and legs. |
| `text` | `"mine!"` | What `steal()` says when you do not pass text. |
| `toggle` | | A button. A click turns the bird on or off. The module sets `aria-pressed` on it. |
| `onChange` | | Called with `true` or `false` when the bird turns on or off. Use it to change the button label. |
| `storageKey` | `"magpie"` | localStorage key for the on/off choice. Pass `null` to not save it. |
| `wander` | `true` | Hop around every 2 to 4 seconds. |
| `parent` | `document.body` | Where the bird element goes. |

## Methods

| Method | What it does |
|---|---|
| `steal(el, text?)` | Fly to `el`, peck, say `text`, hop back. Stops a hop that is in progress. Returns a promise that resolves when the bird lands. |
| `say(text, ms?)` | Show a speech bubble for `ms` (default 900). |
| `setEnabled(on)` | Show or hide the bird. |
| `destroy()` | Remove the bird and its listeners. |
| `enabled` | `true` when the bird shows. |

## Styling

The module adds a small stylesheet with zero specificity (`:where()`), so your own rules win.

- `.magpie` is the bird. `.magpie-say` is the speech bubble. Style the bubble to match your page.
- Set `--magpie-edge` to a light color on a dark page. The bird then gets a 2px outline. Without it, the black bird is hard to see on black.

## Accessibility

- The bird has `aria-hidden="true"` and `pointer-events: none`. It never takes a click or focus.
- Under `prefers-reduced-motion`, the bird stands still. `steal()` does nothing.
- The bird is decoration. Do not use it as the only sign that an action worked. Also show a text change, such as "Copied".

## Run the demo

Run `npm run serve` from the repo root. Then open `http://localhost:8080/modules/magpie-mascot/demo.html`.
