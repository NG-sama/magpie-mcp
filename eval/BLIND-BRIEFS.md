# How to collect blind briefs

A blind brief comes from a person who has not seen this repo, its catalog or its demo.
The current briefs do not meet that rule, so their scores are probably too high.

## Send this text to the writer

> Please write 30 short requests for a designer, 1 sentence each.
> Think of web pages, app screens, and small parts of a screen that you use or want.
> Include some requests about looks, some about movement, some about a single part, and some that ask for a check of an existing page.
> Use your own words. Do not look anything up. Do not use an AI assistant.

Do not send a link to the repo. Do not give examples.

## Add the briefs

1. Copy each brief into `blind-briefs.json` without changes. Keep the spelling mistakes.
2. Open the catalog and the route table, then label each brief before you run the eval.
   - `routes`: each route in `src/routing/routes.json` that fits.
   - `entries`: each style, palette or module that fits. Use `[]` if the catalog has nothing that fits.
3. Commit the labels.
4. Run `pnpm eval:route`. Do not change a label after you see a score.

```json
{ "id": "h01", "brief": "...", "routes": ["component"], "entries": ["pxlkit-tabs"] }
```

Do not record the writer's name.
