# Sources

A source gives registry entries to the core. The core treats all sources the same.

| Source | Where entries live | How code reaches the user |
| --- | --- | --- |
| `sample-registry/` | Folders in this repo | Copy the files |
| `animejs/` | `entries.json` in this folder | Install the npm package `animejs`, then import |
| `pxlkit/` | `entries.json` in this folder | Install `@pxlkit/ui-kit`. Needs React and Tailwind CSS v4. Components only, no icons |

Each entry has a `source` block with the origin URL, the licence and the way it is pulled.
The demo uses this to build one screen from 2 systems: a magpie style plus Anime.js motion.

A source can document its entries in 2 ways. `docFiles` returns whole files (Anime.js: 1 folder of `.d.ts` files for each part).
`readme` builds the text itself (pxlkit: 1 large type file covers all components, so the adapter cuts out 1 block).

| `rules/` | `rules.json` in this folder | Read the rule |
| `skills/` | `skills.json` in this folder | Copied skills: `read_skill`. Others: a person reads and installs them |

To add a source, write a `SourceAdapter` (see `src/core/types.ts`) and register it in `src/bootstrap.ts`.
Credit every source in `THIRD_PARTY_NOTICES.md`.
