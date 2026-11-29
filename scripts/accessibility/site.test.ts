import { describe, expect, test } from 'bun:test';
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { discoverPages, isAllowedRequest } from './site';

describe('offline scan boundaries', () => {
  test('only the owned origin and embedded resources are allowed', () => {
    const origin = 'http://127.0.0.1:12345';
    for (const url of [origin + '/post/', 'data:image/png;base64,AA', 'about:blank', 'blob:' + origin + '/123']) expect(isAllowedRequest(url, origin)).toBe(true);
    for (const url of ['https://example.org/', 'http://127.0.0.1:12346/', 'http://localhost:12345/', 'file:///etc/passwd', 'https://127.0.0.1:12345/']) expect(isAllowedRequest(url, origin)).toBe(false);
  });
  test('discovers unlisted pages and identifies redirect stubs', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'a11y-pages-'));
    try {
      await mkdir(join(dir, 'new-post'));
      await writeFile(join(dir, 'index.html'), '<h1>Home</h1>');
      await writeFile(join(dir, 'new-post/index.html'), '<h1>New post</h1>');
      await writeFile(join(dir, '404.html'), '<h1>Not found</h1>');
      await writeFile(join(dir, 'old.html'), '<meta http-equiv="refresh" content="0;url=/">');
      await writeFile(join(dir, 'feed.xml'), '<feed/>');
      expect(discoverPages(dir)).toEqual([
        { path: '/404.html', redirect: false }, { path: '/', redirect: false },
        { path: '/new-post/', redirect: false }, { path: '/old.html', redirect: true },
      ]);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});
