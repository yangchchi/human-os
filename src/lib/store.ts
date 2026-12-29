import fs from 'node:fs';
import path from 'node:path';
import { getCategory } from './categories';
import { isSafeSlug, isValidDate, postPath, postsRoot, readPost, serializePost, type Post } from './posts';

export class ValidationError extends Error {}
export class NotFoundError extends Error {}

export interface PostInput {
  category: string;
  title: string;
  date: string;
  summary?: string;
  tags?: string[];
  body?: string;
}

export function slugify(title: string): string {
  const slug = title
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return Array.from(slug).slice(0, 60).join('').replace(/-+$/, '') || 'post';
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function validate(input: PostInput) {
  const category = text(input?.category);
  if (!getCategory(category)) throw new ValidationError('请选择一个有效的目录');
  const title = text(input.title).trim();
  if (!title) throw new ValidationError('请填写标题');
  if (title.length > 120) throw new ValidationError('标题不能超过 120 个字');
  const date = text(input.date);
  if (!isValidDate(date)) throw new ValidationError('请填写有效的日期');
  const tags = Array.isArray(input.tags)
    ? [...new Set(input.tags.map((t) => text(t).trim()).filter(Boolean))]
    : [];
  return { category, title, date, rawSummary: text(input.summary).trim(), tags, body: text(input.body) };
}

function existingPath(category: string, slug: string, root: string): string {
  if (!getCategory(category) || !isSafeSlug(slug)) throw new ValidationError('文章路径无效');
  if (!readPost(category, slug, root)) throw new NotFoundError('找不到这篇文章');
  return postPath(slug, root);
}

function uniqueSlug(base: string, root: string): string {
  let slug = base;
  for (let i = 2; fs.existsSync(postPath(slug, root)); i++) slug = `${base}-${i}`;
  return slug;
}

function write(slug: string, data: ReturnType<typeof validate>, root: string): Post {
  const file = postPath(slug, root);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, serializePost(data), 'utf8');
  fs.renameSync(tmp, file);
  return readPost(data.category, slug, root)!;
}

export function createPost(input: PostInput, root = postsRoot): Post {
  const data = validate(input);
  return write(uniqueSlug(slugify(data.title), root), data, root);
}

export function updatePost(category: string, slug: string, input: PostInput, root = postsRoot): Post {
  existingPath(category, slug, root);
  return write(slug, validate(input), root);
}

export function deletePost(category: string, slug: string, root = postsRoot): void {
  fs.unlinkSync(existingPath(category, slug, root));
}
