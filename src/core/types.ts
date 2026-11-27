/** One registry entry. The shape follows the magpie-css-ui manifest, plus where the entry came from. */
export interface EntrySource {
  /** Where the work comes from: "original", or the URL of the other project. */
  origin: string;
  /** Not every local entry has a licence yet. The owner must pick one before publishing. */
  license?: string;
  /** How the code reaches the user, for example "npm:animejs@4.5.0". */
  via?: string;
  note?: string;
}

export interface Entry {
  slug: string;
  name: string;
  category: "style" | "module" | "palette" | "rule" | "skill";
  type?: string;
  description: string;
  tags: string[];
  aesthetic?: string[];
  stack?: string[];
  status: string;
  mode?: string;
  /** Color tokens, for palettes. */
  colors?: Record<string, string>;
  source: EntrySource;
  /** Import path for entries that ship as a package. */
  importPath?: string;
  /** What the entry is for, and when it is the wrong choice. */
  useWhen?: string;
  avoidWhen?: string;
  /** Slugs that work well with this entry. */
  pairsWith?: string[];
  /** For skills: the install command that the project documents. The server never runs it. */
  install?: string;
  /** The named export to import, when importPath holds many components. */
  exportName?: string;
  /** Folder or file path (relative to the registry root) for entries that live in this repo. */
  path?: string;
  /** The source that gave this entry. Set by the core. */
  sourceId?: string;
}

/** A source gives entries to the core. The core does not care where they live. */
export interface SourceAdapter {
  id: string;
  load(): Promise<Entry[]>;
  /** Optional. Builds the whole readme text. Use it when one doc file covers many entries. */
  readme?(entry: Entry): Promise<string>;
  /** Optional. Files that document the entry's real API, for example the .d.ts files of a package. */
  docFiles?(entry: Entry): Promise<string[]>;
  /** Optional. Extra text that the doc files refer to, for example shared types with their comments. */
  docExtra?(entry: Entry): Promise<string>;
}

export type Detail = "card" | "manifest" | "readme" | "files";
