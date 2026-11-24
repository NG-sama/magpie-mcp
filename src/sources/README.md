# Sources

A source gives registry entries to the core. The core treats all sources the same.

| Source | Where entries live | How code reaches the user |
| --- | --- | --- |
| `sample-registry/` | Folders in this repo | Copy the files |
| `animejs/` | `entries.json` in this folder | Install the npm package `animejs`, then import |

Each entry has a `source` block with the origin URL, the licence and the way it is pulled.
The demo uses this to build one screen from 2 systems: a magpie style plus Anime.js motion.

To add a source, write a `SourceAdapter` (see `src/core/types.ts`) and register it in the core.
Credit every source in `THIRD_PARTY_NOTICES.md`.
