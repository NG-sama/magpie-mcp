import { readFile, stat } from "node:fs/promises";
import { LRUCache } from "lru-cache";

/** Reads files through an LRU cache. The key holds the file's mtime, so an edited file misses the cache. */
export class FileCache {
  private cache = new LRUCache<string, string>({ max: 200 });
  hits = 0;
  misses = 0;

  async read(path: string): Promise<{ text: string; hit: boolean }> {
    const key = `${path}@${(await stat(path)).mtimeMs}`;
    const cached = this.cache.get(key);
    if (cached !== undefined) {
      this.hits++;
      return { text: cached, hit: true };
    }
    this.misses++;
    const text = await readFile(path, "utf8");
    this.cache.set(key, text);
    return { text, hit: false };
  }
}
