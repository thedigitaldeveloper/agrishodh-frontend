/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS on purpose: Next require()s the cacheHandler at startup. */
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const { createHash, randomUUID } = require('node:crypto');
// Bounded ISR/fetch cache. Uses Next 16.3.x's FileSystemCache only to read build-time seed pages,
// and its tags manifest for tag semantics (stale-while-revalidate is decided by IncrementalCache).
// Never use its set(): it writes an unlimited number of files into server/app.
const SeedCache = require('next/dist/server/lib/incremental-cache/file-system-cache').default;
const { areTagsExpired } = require('next/dist/server/lib/incremental-cache/tags-manifest.external');

module.exports = class BoundedRuntimeCache {
  constructor(ctx) {
    // Next's middleware adapter has no serverDistDir. It only sets response
    // headers here and needs no disk cache; do not resolve an undefined path.
    if (!ctx.serverDistDir) return;
    this.seed = new SeedCache({ ...ctx, flushToDisk: false, maxMemoryCacheSize: 0 });
    this.revalidatedTags = ctx.revalidatedTags || [];
    this.dir = path.join(ctx.serverDistDir, '..', 'cache', 'runtime-bounded');
    // Budget for ISR pages + fetch data on disk. Pages here are ~6 MB each
    // (HTML + RSC + segments), so 512 MB held only ~85 pages.
    this.limit = ctx.runtimeCacheBytes || (Number(process.env.NEXT_RUNTIME_CACHE_MB) || 3072) * 1024 ** 2;
    this.entryLimit = Math.min(this.limit, 8 * 1024 ** 2);
  }
  filename(key) {
    return path.join(this.dir, createHash('sha256').update(key).digest('hex') + '.bin');
  }
  async get(key, ctx) {
    if (!this.dir) return null;
    try {
      const filename = this.filename(key);
      const entry = v8.deserialize(fs.readFileSync(filename));
      const tags = [...(entry.tags || []), ...(ctx.tags || []), ...(ctx.softTags || []),
        ...(entry.value?.headers?.['x-next-cache-tags'] || '').split(',').filter(Boolean)];
      if (tags.some((tag) => this.revalidatedTags.includes(tag)) || areTagsExpired(tags, entry.lastModified)) return null;
      // Access time controls eviction, independently from the ISR freshness timestamp.
      const now = new Date();
      try { fs.utimesSync(filename, now, now); } catch {}
      return { value: entry.value, lastModified: entry.lastModified };
    } catch {
      const seed = await this.seed.get(key, ctx);
      // A seed larger than our write limit can never be replaced by ISR. Serving
      // it on every miss freezes the page at build time. Render current content
      // on a blocking miss instead, while keeping the disk limits unchanged.
      if (seed && v8.serialize(seed).length > this.entryLimit) return null;
      return seed;
    }
  }
  async set(key, value, ctx) {
    if (!this.dir) return;
    const target = this.filename(key);
    let temporary;
    let lock;
    try {
      if (!value) { fs.unlinkSync(target); return; }
      const bytes = v8.serialize({ value, lastModified: Date.now(), tags: ctx.tags || [] });
      if (bytes.length > this.entryLimit) {
        if (fs.existsSync(target)) fs.unlinkSync(target);
        return;
      }
      fs.mkdirSync(this.dir, { recursive: true });
      // Build workers share this directory. Competing writers may skip caching,
      // but cannot each consume the same free bytes and exceed the disk budget.
      lock = path.join(this.dir, 'writer.lock');
      let fd;
      try {
        fd = fs.openSync(lock, 'wx', 0o600);
      } catch {
        try {
          const stat = fs.statSync(lock);
          // If lock is older than 10 seconds, it is left from an interrupted process
          if (Date.now() - stat.mtimeMs > 10_000) {
            fs.unlinkSync(lock);
            fd = fs.openSync(lock, 'wx', 0o600);
          } else {
            lock = undefined;
            return;
          }
        } catch {
          lock = undefined;
          return;
        }
      }
      try { fs.writeFileSync(fd, String(process.pid)); }
      finally { fs.closeSync(fd); }
      const entries = fs.readdirSync(this.dir).filter((name) => /^[a-f0-9]{64}\.bin$/.test(name)).map((name) => {
        const file = path.join(this.dir, name);
        const stat = fs.statSync(file);
        return { file, size: stat.size, age: stat.mtimeMs };
      }).sort((a, b) => a.age - b.age);
      let total = entries.reduce((sum, entry) => sum + entry.size, 0);
      // Remove the replaced entry first so even temporary writes fit the budget.
      const old = entries.find((entry) => entry.file === target);
      if (old) { fs.unlinkSync(target); total -= old.size; }
      for (const entry of entries) {
        if (total + bytes.length <= this.limit) break;
        if (entry.file === target) continue;
        fs.unlinkSync(entry.file);
        total -= entry.size;
      }
      temporary = `${target}.${randomUUID()}.tmp`;
      fs.writeFileSync(temporary, bytes, { flag: 'wx', mode: 0o600 });
      fs.renameSync(temporary, target);
    } catch (error) {
      // A cache write must not turn a successfully rendered page into a 500.
      if (temporary) { try { fs.unlinkSync(temporary); } catch {} }
      if (error.code !== 'ENOENT') console.error('Runtime cache write skipped:', error.code || error.name);
    } finally {
      if (lock) { try { fs.unlinkSync(lock); } catch {} }
    }
  }
  revalidateTag(tags, durations) { return this.seed?.revalidateTag(tags, durations); }
  resetRequestCache() {}
};
