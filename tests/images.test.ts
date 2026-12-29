import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { handleImageUpload, imageMarkdown, saveImage, serveImage } from '../src/lib/images';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'human-os-images-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('saveImage', () => {
  it('stores a png and returns a site path', () => {
    const saved = saveImage(png, '星空.png', root);
    expect(saved.url).toBe('/images/星空.png');
    expect(saved.name.endsWith('.png')).toBe(true);
    expect(fs.readFileSync(path.join(root, saved.name)).equals(png)).toBe(true);
  });

  it('keeps colliding names distinct', () => {
    const first = saveImage(png, 'sky.png', root);
    const second = saveImage(png, 'sky.png', root);
    expect(first.name).toBe('sky.png');
    expect(second.name).toBe('sky-2.png');
  });

  it('rejects files that are not images', () => {
    expect(() => saveImage(Buffer.from('not an image'), 'note.txt', root)).toThrow(/图片/);
    expect(() => saveImage(Buffer.from('<svg></svg>'), 'icon.svg', root)).toThrow(/图片/);
  });

  it('rejects oversized files', () => {
    const huge = Buffer.concat([png, Buffer.alloc(8 * 1024 * 1024)]);
    expect(() => saveImage(huge, 'big.png', root)).toThrow(/过大/);
  });
});

describe('imageMarkdown', () => {
  it('uses the file name as alt text', () => {
    expect(imageMarkdown('星空.png', '/images/sky.png')).toBe('![星空](/images/sky.png)');
  });
});

describe('handleImageUpload', () => {
  const base = 'http://localhost:4321';

  function upload(file: Blob, name: string, origin = base) {
    const data = new FormData();
    data.set('file', file, name);
    return new Request(`${base}/api/images`, {
      method: 'POST',
      headers: { origin },
      body: data,
    });
  }

  it('accepts an uploaded image', async () => {
    const res = await handleImageUpload(upload(new Blob([png], { type: 'image/png' }), 'sky.png'), root);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.url).toBe('/images/sky.png');
    expect(body.markdown).toBe('![sky](/images/sky.png)');
  });

  it('rejects cross-origin uploads', async () => {
    const res = await handleImageUpload(upload(new Blob([png], { type: 'image/png' }), 'sky.png', 'http://evil.test'), root);
    expect(res.status).toBe(403);
  });
});

describe('serveImage', () => {
  it('returns a freshly saved image for encoded and plain paths', () => {
    saveImage(png, '大运.png', root);
    for (const pathName of ['/images/大运.png', '/images/%E5%A4%A7%E8%BF%90.png']) {
      const res = serveImage(pathName, root);
      expect(res?.status).toBe(200);
      expect(res?.headers.get('content-type')).toBe('image/png');
    }
  });

  it('rejects paths outside the image directory', () => {
    expect(serveImage('/images/../secret.png', root)?.status).toBe(404);
    expect(serveImage('/images/missing.png', root)?.status).toBe(404);
  });
});
