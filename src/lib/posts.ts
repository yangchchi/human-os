import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';
import { categories, getCategory } from './categories';
import { excerpt } from './markdown';

export interface Post {
  category: string;
  slug: string;
  title: string;
  date: string;
  summary: string;
  rawSummary: string;
  tags: string[];
  body: string;
}

export const postsRoot = path.resolve(process.cwd(), 'content');

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isSafeSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 120 && !slug.startsWith('.') && !/[/\\\u0000-\u001f]/.test(slug);
}

export function postPath(slug: string, root = postsRoot): string {
  const dir = path.resolve(root);
  const file = path.resolve(dir, `${slug}.md`);
  if (!isSafeSlug(slug) || path.dirname(file) !== dir) {
    throw new Error(`非法的文章路径：${slug}`);
  }
  return file;
}

function parseCategory(value: unknown): string {
  const raw = String(value ?? '').trim();
  const category = getCategory(raw) ?? categories.find((c) => c.name === raw);
  if (!category) throw new Error(`category 需要是 ${categories.map((c) => c.id).join('、')} 之一`);
  return category.id;
}

export function parsePost(slug: string, source: string): Post {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source);
  if (!match) throw new Error('缺少 front matter');
  const data = parse(match[1]) ?? {};
  const title = String(data.title ?? '').trim();
  if (!title) throw new Error('缺少 title');
  const category = parseCategory(data.category);
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? '');
  if (!isValidDate(date)) throw new Error('date 需要是 YYYY-MM-DD 格式');
  const body = source.slice(match[0].length).trim();
  const rawSummary = String(data.summary ?? '').trim();
  const tags = Array.isArray(data.tags) ? data.tags.map((t: unknown) => String(t).trim()).filter(Boolean) : [];
  return { category, slug, title, date, summary: rawSummary || excerpt(body), rawSummary, tags, body };
}

export function serializePost(post: Pick<Post, 'category' | 'title' | 'date' | 'rawSummary' | 'tags' | 'body'>): string {
  const front = stringify({
    title: post.title,
    category: post.category,
    date: post.date,
    summary: post.rawSummary,
    tags: post.tags,
  });
  return `---\n${front}---\n\n${post.body.trim()}\n`;
}

function load(slug: string, file: string): Post {
  try {
    return parsePost(slug, fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`无法解析文章 ${file}：${(error as Error).message}`);
  }
}

export function readPost(category: string, slug: string, root = postsRoot): Post | undefined {
  if (!getCategory(category) || !isSafeSlug(slug)) return undefined;
  const file = postPath(slug, root);
  if (!fs.existsSync(file)) return undefined;
  const post = load(slug, file);
  return post.category === category ? post : undefined;
}

export function listPosts(root = postsRoot): Post[] {
  const posts: Post[] = [];
  if (!fs.existsSync(root)) return posts;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const name = entry.name;
    if (!entry.isFile() || !name.endsWith('.md') || name.startsWith('.')) continue;
    const slug = name.slice(0, -3).normalize('NFC');
    posts.push(load(slug, path.join(root, name)));
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'zh-CN'));
}

export function postsIn(category: string, root = postsRoot): Post[] {
  return listPosts(root).filter((p) => p.category === category);
}
