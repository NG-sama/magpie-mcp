# Routing eval results

Claude wrote the first 2 sets after it read the catalog. The third set needs a person. See [BLIND-BRIEFS.md](BLIND-BRIEFS.md).
The synonym briefs avoid the words of the route table on purpose. Read that row as a worst case, not as a typical rate.

| Set | Briefs | Right route | A fitting entry in the answer | No word matched | Tokens (bytes / 4) |
| --- | --- | --- | --- | --- | --- |
| Catalog words (by Claude) | 15 | 15 of 15 | 12 of 12 | 0 | 427 |
| Synonyms (by Claude) | 15 | 0 of 15 | 4 of 12 | 15 | 396 |
| Blind briefs (by a person) | 0 | not measured | not measured | not measured | not measured |

An answer holds up to 2 routes, 2 styles, 2 palettes and 4 modules. When no word matches, the route is `build`.

## Misses

- p01-synonym, "Make a tile appear softly instead of popping up": missed route (got build) and entry (got aurora-glass, noir-glass-dusk, pxlkit-typewriter, animejs-draggable, animejs-scope, magpie-mascot)
- p02-synonym, "A pop-up that asks are you sure before removing something": missed route (got build)
- p03-synonym, "Six little squares for the digits we text to the customer": missed route (got build) and entry (got aurora-glass-night, aurora-glass-day, animejs-text, pxlkit-input, pxlkit-typewriter, animejs-easings-spring)
- p04-synonym, "Can people who do not use a mouse or have weak eyesight get through this?": missed route (got build)
- p05-synonym, "The first screen visitors see, moody and shiny like polished black stone": missed route (got build) and entry (got pixel-retro, aurora-glass, noir-glass-midnight, pixel-retro-dark, pxlkit-empty-state, pxlkit-sheet, pxlkit-stepper)
- p06-synonym, "Tell me what is wrong with this preferences screen": missed route (got build)
- p07-synonym, "It works but looks cheap, give the controls some finesse": missed route (got build)
- p08-synonym, "Sign-up fields that look like an old Nintendo cartridge game": missed route (got build)
- p09-synonym, "A brief note that slips in to say the save worked, then goes away": missed route (got build) and entry (got magpie-mascot)
- p10-synonym, "Let me fling a photo around and have it bounce back": missed route (got build) and entry (got aurora-glass, noir-glass, pixel-retro-dark, pixel-retro-light, magpie-mascot)
- p11-synonym, "A tiny graph of whether my balance is going up or down": missed route (got build) and entry (got pixel-retro, pxlkit-stat-card, pxlkit-modal, animejs-scope, magpie-mascot)
- p12-synonym, "Show newcomers how far along they are while they set up an account": missed route (got build) and entry (got pixel-retro, pixel-retro-dark, pixel-retro-light, pxlkit-progress, pxlkit-skeleton, pxlkit-timeline, magpie-mascot)
- p13-synonym, "A promo site in baby blue and pink with see-through layers": missed route (got build)
- p14-synonym, "Our emblem sketched stroke by stroke as if by hand": missed route (got build) and entry (got animejs-draggable)
- p15-synonym, "What to display before the user has added anything": missed route (got build)
