import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { handleApi } from '../src/dev/api';

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'human-os-api-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const base = 'http://localhost:4321';
const post = { category: 'humanity', title: '欲望', date: '2026-12-28', summary: '', tags: [], body: '正文' };

function req(method: string, url: string, body?: unknown, origin = base) {
  return new Request(base + url, {
    method,
    headers: { origin, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe('handleApi', () => {
  it('creates, reads, updates and deletes', async () => {
    const created = await handleApi(req('POST', '/api/posts', post), root);
    expect(created.status).toBe(201);
    const { slug } = await created.json();
    const q = `/api/posts?category=humanity&slug=${encodeURIComponent(slug)}`;
    expect((await (await handleApi(req('GET', q), root)).json()).title).toBe('欲望');
    const updated = await handleApi(req('PUT', q, { ...post, title: '恐惧' }), root);
    expect((await updated.json()).title).toBe('恐惧');
    expect((await handleApi(req('DELETE', q), root)).status).toBe(204);
    expect((await handleApi(req('GET', q), root)).status).toBe(404);
  });

  it('returns 400 for invalid input', async () => {
    const res = await handleApi(req('POST', '/api/posts', { ...post, title: '' }), root);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeTruthy();
  });

  it('rejects cross-origin writes', async () => {
    const res = await handleApi(req('POST', '/api/posts', post, 'http://evil.test'), root);
    expect(res.status).toBe(403);
  });
});
