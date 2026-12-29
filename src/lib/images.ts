import fs from 'node:fs';
import path from 'node:path';

export const imagesRoot = path.resolve(process.cwd(), 'public/images');
export const maxImageBytes = 8 * 1024 * 1024;

export class ImageError extends Error {}

const types = [
  { ext: '.png', test: (buf: Buffer) => buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: '.jpg', test: (buf: Buffer) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff },
  { ext: '.gif', test: (buf: Buffer) => buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a') },
  {
    ext: '.webp',
    test: (buf: Buffer) => buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP',
  },
] as const;

function detectExt(data: Buffer): string {
  const type = types.find((t) => t.test(data));
  if (!type) throw new ImageError('只支持 PNG、JPEG、GIF 和 WebP 图片');
  return type.ext;
}

function stem(name: string): string {
  const base = path.basename(name).normalize('NFC').replace(/\.[^.]+$/, '');
  const cleaned = base.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^[-.]+|[-.]+$/g, '');
  return Array.from(cleaned).slice(0, 60).join('') || 'image';
}

function uniqueName(base: string, ext: string, root: string): string {
  let name = `${base}${ext}`;
  for (let i = 2; fs.existsSync(path.join(root, name)); i++) name = `${base}-${i}${ext}`;
  return name;
}

const contentTypes: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

export function imageUrl(name: string): string {
  return `/images/${name}`;
}

export function serveImage(pathname: string, root = imagesRoot): Response | undefined {
  if (!pathname.startsWith('/images/')) return undefined;
  let name = pathname.slice('/images/'.length);
  try {
    name = decodeURIComponent(name);
  } catch {
    return new Response(null, { status: 404 });
  }
  name = name.normalize('NFC');
  const file = path.resolve(root, name);
  const type = contentTypes[path.extname(name).toLowerCase()];
  if (!type || name.includes('/') || name.includes('\\') || path.dirname(file) !== path.resolve(root) || !fs.existsSync(file)) {
    return new Response(null, { status: 404 });
  }
  return new Response(fs.readFileSync(file), {
    headers: { 'content-type': type, 'cache-control': 'no-cache' },
  });
}

export function imageMarkdown(filename: string, url: string): string {
  const alt = stem(filename).replace(/[\[\]]/g, '');
  return `![${alt}](${url})`;
}

export function saveImage(data: Buffer, filename: string, root = imagesRoot): { name: string; url: string } {
  if (data.length === 0) throw new ImageError('图片内容为空');
  if (data.length > maxImageBytes) throw new ImageError('图片过大，请控制在 8 MB 以内');
  const ext = detectExt(data);
  fs.mkdirSync(root, { recursive: true });
  const name = uniqueName(stem(filename), ext, root);
  const file = path.resolve(root, name);
  if (path.dirname(file) !== path.resolve(root)) throw new ImageError('图片路径无效');
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
  return { name, url: imageUrl(name) };
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function handleImageUpload(request: Request, root = imagesRoot): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== 'POST') return json({ error: '不支持的请求方法' }, 405);
  if (request.headers.get('origin') !== url.origin) return json({ error: '只允许同源请求' }, 403);

  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new ImageError('请选择一张图片');
    const saved = saveImage(Buffer.from(await file.arrayBuffer()), file.name || 'image', root);
    return json({ ...saved, markdown: imageMarkdown(file.name || saved.name, saved.url) }, 201);
  } catch (error) {
    if (error instanceof ImageError) return json({ error: error.message }, 400);
    console.error(error);
    return json({ error: '图片保存失败，请查看终端日志' }, 500);
  }
}
