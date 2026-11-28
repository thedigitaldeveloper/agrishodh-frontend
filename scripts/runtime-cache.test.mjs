import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const Cache = createRequire(import.meta.url)('../runtime-cache.cjs');

function makeCache(t, budget = 4096) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agrico-cache-test-'));
  t.after(() => {
    assert.ok(path.resolve(root).startsWith(path.resolve(os.tmpdir()) + path.sep));
    fs.rmSync(root, { recursive: true, force: true });
  });
  return { root, cache: new Cache({ fs: fsp, serverDistDir: path.join(root, 'server'), revalidatedTags: [], runtimeCacheBytes: budget }) };
}
const context = { kind: 'APP_PAGE', tags: [] };
function page(value) { return { kind: 'APP_PAGE', html: value, rscData: Buffer.from(value), segmentData: new Map([['/test', Buffer.from('segment')]]) }; }

test('middleware adapter without a filesystem directory stays uncached', async () => {
  const cache = new Cache({});
  await cache.set('/headers-only', page('ok'), context);
  assert.equal(await cache.get('/headers-only', context), null);
  await cache.revalidateTag('middleware-tag');
});

test('cache round-trips HTML, RSC Buffers and segment Maps without writing server/app', async (t) => {
  const { root, cache } = makeCache(t);
  const value = page('<h1>Amity</h1>');
  await cache.set('/university/amity', value, context);
  assert.deepEqual((await cache.get('/university/amity', context)).value, value);
  assert.equal(fs.existsSync(path.join(root, 'server/app')), false);
});

test('sustained unique routes stay within budget and evicted pages are cache misses', async (t) => {
  const { cache } = makeCache(t);
  for (let i = 0; i < 100; i++) await cache.set('/route-' + i, page('x'.repeat(900)), context);
  const total = fs.readdirSync(cache.dir).reduce((sum, file) => sum + fs.statSync(path.join(cache.dir, file)).size, 0);
  assert.ok(total <= 4096, `Cache grew to ${total}`);
  assert.equal(await cache.get('/route-0', context), null);
  assert.ok(await cache.get('/route-99', context));
});

test('oversized entries are served without being persisted', async (t) => {
  const { cache } = makeCache(t);
  await cache.set('/large', page('x'.repeat(10_000)), context);
  assert.equal(await cache.get('/large', context), null);
  assert.equal(fs.existsSync(cache.filename('/large')), false);
});

test('build-time seed HTML remains available on runtime-cache miss', async (t) => {
  const { root, cache } = makeCache(t);
  const seed = path.join(root, 'server/app');
  fs.mkdirSync(seed, { recursive: true });
  fs.writeFileSync(path.join(seed, 'index.html'), '<html>Seed</html>');
  fs.writeFileSync(path.join(seed, 'index.rsc'), 'seed-rsc');
  const result = await cache.get('index', context);
  assert.equal(result.value.html, '<html>Seed</html>');
  assert.ok(Buffer.isBuffer(result.value.rscData));
});

test('an oversized build seed cannot freeze a page when fresh ISR output cannot be stored', async (t) => {
  const { root, cache } = makeCache(t);
  const seed = path.join(root, 'server/app');
  fs.mkdirSync(seed, { recursive: true });
  fs.writeFileSync(path.join(seed, 'news.html'), '<html>Old October 12 listing</html>' + 'x'.repeat(6000));
  fs.writeFileSync(path.join(seed, 'news.rsc'), 'old-news-rsc');
  // This mirrors the production 9.54 MB seed exceeding the 8 MB entry limit.
  // A blocking miss lets Next render the current published articles.
  assert.equal(await cache.get('/news', context), null);
  await cache.set('/news', page('fresh-news'.repeat(1000)), context);
  assert.equal(await cache.get('/news', context), null);
  assert.ok(fs.readFileSync(path.join(seed, 'news.html'), 'utf8').includes('October 12'));
});

test('tag revalidation expires a cached response', async (t) => {
  const { cache } = makeCache(t);
  await cache.set('/tagged', page('old'), { ...context, tags: ['college-test'] });
  await new Promise((resolve) => setTimeout(resolve, 25));
  await cache.revalidateTag('college-test');
  assert.equal(await cache.get('/tagged', context), null);
});

test('contended writes skip cache without breaking the successful page response', async (t) => {
  const { cache } = makeCache(t);
  fs.mkdirSync(cache.dir, { recursive: true });
  fs.writeFileSync(path.join(cache.dir, 'writer.lock'), 'occupied');
  await cache.set('/contended', page('ready'), context);
  assert.equal(fs.existsSync(cache.filename('/contended')), false);
  assert.equal(fs.readFileSync(path.join(cache.dir, 'writer.lock'), 'utf8'), 'occupied');
});

test('stale writer.lock older than 10s is recovered and write succeeds', async (t) => {
  const { cache } = makeCache(t);
  fs.mkdirSync(cache.dir, { recursive: true });
  const lockFile = path.join(cache.dir, 'writer.lock');
  fs.writeFileSync(lockFile, 'stale-pid');
  const past = new Date(Date.now() - 15_000);
  fs.utimesSync(lockFile, past, past);
  const value = page('recovered');
  await cache.set('/stale-recovered', value, context);
  assert.deepEqual((await cache.get('/stale-recovered', context)).value, value);
});


test('stale-while-revalidate tag refresh keeps serving the cached response', async (t) => {
  // revalidateTag(tag, 'max') marks the tag stale with a future expiry; the
  // handler must still return the entry so IncrementalCache can serve it stale
  // while it regenerates, instead of a blocking miss for every embedding page.
  const { cache } = makeCache(t);
  await cache.set('/swr', page('old'), { ...context, tags: ['swr-tag'] });
  await new Promise((resolve) => setTimeout(resolve, 5));
  await cache.revalidateTag('swr-tag', { expire: 3600 });
  assert.ok(await cache.get('/swr', { ...context, tags: ['swr-tag'] }));
});
