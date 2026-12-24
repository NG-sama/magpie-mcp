# Third-party notices

**Scope:** the MIT licence in `LICENSE` covers the owner's own code and the entries in `sample-registry/`.
It does not cover `skills/vendor/` or other third-party parts. They keep their own licences, listed below.

## Anime.js

- Project: Anime.js, a JavaScript animation engine, by Julian Garnier.
- Repository: https://github.com/juliangarnier/anime
- Site: https://animejs.com
- Licence: MIT. Copyright (c) 2025 Julian Garnier.
- How this repo uses it: as an npm dependency (`pnpm add animejs`, version 4.5.0 when written).
  No Anime.js source code is copied into this repo.
  When the demo page runs on a web host, it loads Anime.js 4.5.0 from the jsDelivr CDN.
- Where it appears: `src/sources/animejs/` describes 15 parts of Anime.js as registry entries.
  The MCP server offers them next to the entries in `sample-registry/`.
  Each entry carries the origin URL, the licence and the install path.

The MIT licence text is in the package: `node_modules/animejs/LICENSE.md`.
If you ever copy Anime.js source files into this repo, copy that licence text next to them.

## Demo page fonts

`demo/index.html` loads Bricolage Grotesque, Inter, Press Start 2P and VT323 from Google Fonts. All 4 use the SIL Open Font License 1.1.
No font files are copied into this repo.

## Pxlkit UI kit

- Project: Pxlkit, a pixel-style UI kit, by Joangel De La Rosa and Pxlkit Contributors.
- Repository: https://github.com/joangeldelarosa/pxlkit
- Site: https://pxlkit.xyz
- Code licence: MIT. Copyright (c) 2026 Joangel De La Rosa and Pxlkit Contributors.
- How this repo uses it: as an npm dependency (`@pxlkit/ui-kit`, version 2.2.0).
  No Pxlkit code, icon data or artwork is copied into this repo.
- Where it appears: `src/sources/pxlkit/` describes 22 React components as registry entries.
  The descriptions and tags are written for this repo.
  At request time the server reads prop types and accessibility notes from the installed package.
- Icons: the UI kit depends on the icon packs `@pxlkit/ui` and `@pxlkit/gamification`.
  An install downloads them into `node_modules`. They have a separate licence, the Pxlkit Asset License.
  This repo does not serve, show or redistribute them. If you show them in a product,
  that licence asks for visible credit ("Icons by Pxlkit") with a link to https://pxlkit.xyz.
- Preview: `preview/` renders some of these components. Its build bundle holds code from `ui-kit` and `ui-kit-core` only, with no icon pack code. Its footer credits Pxlkit.
- Trademark: "Pxlkit" is a name of its author. It appears here only to say where an entry comes from.
  This project is not endorsed by Pxlkit.

The MIT licence text is in the package: `node_modules/@pxlkit/ui-kit/LICENSE`.

## Design rules

`src/sources/rules/rules.json` holds 22 short rules from the owner's design notes, rewritten for this repo.
Several of them teach the same ideas as [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT)
and [jakubkrehel/make-interfaces-feel-better](https://github.com/jakubkrehel/make-interfaces-feel-better) (MIT).
A comparison with the Markdown files of both repos found 1 shared phrase of 6 words before the rewrite.

## Copied design skills

This repo holds copies of Markdown files from 6 skills that other people wrote. The files are unchanged.
Each folder keeps the project's licence file. Impeccable also keeps its `NOTICE.md`.
No scripts, images or other assets are copied, so parts of a skill that need them do not work from this copy.
`skills/vendor.json` pins each commit. `skills/vendor.lock.json` holds a hash for each file, and a test checks it.

| Folder | Source | Commit | Licence |
| --- | --- | --- | --- |
| `skills/vendor/frontend-design/` | https://github.com/anthropics/skills | `e4bb5d960d` | Apache-2.0 |
| `skills/vendor/emil-design-eng/` | https://github.com/emilkowalski/skills | `64eb3deb9a` | MIT |
| `skills/vendor/make-interfaces-feel-better/` | https://github.com/jakubkrehel/make-interfaces-feel-better | `6d9f2f1df1` | MIT |
| `skills/vendor/impeccable/` | https://github.com/pbakaus/impeccable | `2fc5e1459e` | Apache-2.0 |
| `skills/vendor/userinterface-wiki/` | https://github.com/raphaelsalaja/userinterface-wiki | `256a954080` | MIT |
| `skills/vendor/frontend-ui-engineering/` | https://github.com/addyosmani/agent-skills | `e997ac5b9a` | MIT |

The authors do not endorse this project.

## magpie-css-ui entries

`sample-registry/` holds 12 entries that the repo owner wrote. See `docs/DESIGN.md`.
