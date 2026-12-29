import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { categories, getCategory } from '../src/lib/categories';
import { listPosts, readPost } from '../src/lib/posts';
import { createPost, deletePost, NotFoundError, slugify, updatePost, ValidationError } from '../src/lib/store';

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'human-os-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const input = {
  category: 'cosmos',
  title: '关于熵增',
  date: '2026-12-28',
  summary: '',
  tags: ['熵增'],
  body: '秩序需要持续支付。',
};

describe('categories', () => {
  it('defines the parts in order', () => {
    expect(categories.map((c) => c.name)).toEqual(['宇宙篇', '人性篇', '修行篇', '未来篇', '自由篇', '互联网理论']);
    expect(getCategory('future')?.question).toBe('AI时代如何保持人的价值');
    expect(getCategory('nope')).toBeUndefined();
  });
});

describe('reading posts', () => {
  it('returns an empty list when nothing exists', () => {
    expect(listPosts(root)).toEqual([]);
  });

  it('parses front matter and sorts newest first', () => {
    createPost(input, root);
    createPost({ ...input, category: 'freedom', title: '自由', date: '2026-12-30' }, root);
    const posts = listPosts(root);
    expect(posts.map((p) => p.title)).toEqual(['自由', '关于熵增']);
    expect(posts[1]).toMatchObject({ category: 'cosmos', slug: '关于熵增', date: '2026-12-28', tags: ['熵增'] });
    expect(posts[1].summary).toBe('秩序需要持续支付。');
    expect(posts[1].rawSummary).toBe('');
  });

  it('reports the file path of an invalid post', () => {
    fs.writeFileSync(path.join(root, 'bad.md'), 'no front matter');
    expect(() => listPosts(root)).toThrow(/bad\.md/);
  });

  it('reads the category from front matter', () => {
    fs.writeFileSync(path.join(root, 'a.md'), '---\ntitle: A\ncategory: freedom\ndate: 2026-12-28\n---\n\n正文\n');
    fs.writeFileSync(path.join(root, 'b.md'), '---\ntitle: B\ncategory: 人性篇\ndate: 2026-12-27\n---\n\n正文\n');
    expect(listPosts(root).map((p) => p.category)).toEqual(['freedom', 'humanity']);
    expect(readPost('cosmos', 'a', root)).toBeUndefined();
  });

  it('rejects a missing or unknown category', () => {
    fs.writeFileSync(path.join(root, 'bad.md'), '---\ntitle: A\ncategory: nope\ndate: 2026-12-28\n---\n');
    expect(() => listPosts(root)).toThrow(/bad\.md.*category/);
    fs.writeFileSync(path.join(root, 'bad.md'), '---\ntitle: A\ndate: 2026-12-28\n---\n');
    expect(() => listPosts(root)).toThrow(/bad\.md.*category/);
  });

  it('returns undefined for a missing post', () => {
    expect(readPost('cosmos', 'missing', root)).toBeUndefined();
  });
});

describe('writing posts', () => {
  it('slugifies titles', () => {
    expect(slugify('Hello, World!')).toBe('hello-world');
    expect(slugify('熵增：秩序')).toBe('熵增-秩序');
    expect(slugify('../../etc')).toBe('etc');
    expect(slugify('???')).toBe('post');
  });

  it('adds a suffix to duplicate slugs', () => {
    createPost(input, root);
    expect(createPost(input, root).slug).toBe('关于熵增-2');
    expect(createPost({ ...input, category: 'freedom' }, root).slug).toBe('关于熵增-3');
  });

  it('stores every post directly in the content root', () => {
    createPost(input, root);
    createPost({ ...input, category: 'freedom', title: '自由' }, root);
    expect(fs.readdirSync(root).sort()).toEqual(['关于熵增.md', '自由.md'].sort());
    expect(fs.readFileSync(path.join(root, '自由.md'), 'utf8')).toContain('category: freedom');
  });

  it('validates input', () => {
    expect(() => createPost({ ...input, title: '  ' }, root)).toThrow(ValidationError);
    expect(() => createPost({ ...input, category: '../x' }, root)).toThrow(ValidationError);
    expect(() => createPost({ ...input, date: '2026-02-31' }, root)).toThrow(ValidationError);
  });

  it('normalizes tags', () => {
    const post = createPost({ ...input, tags: [' 熵增 ', '熵增', ''] }, root);
    expect(post.tags).toEqual(['熵增']);
  });

  it('updates in place and keeps the slug', () => {
    const post = createPost(input, root);
    const updated = updatePost('cosmos', post.slug, { ...input, title: '新标题', summary: '摘要' }, root);
    expect(updated.slug).toBe(post.slug);
    expect(readPost('cosmos', post.slug, root)?.title).toBe('新标题');
    expect(readPost('cosmos', post.slug, root)?.summary).toBe('摘要');
  });

  it('moves a post to another category', () => {
    const post = createPost(input, root);
    updatePost('cosmos', post.slug, { ...input, category: 'practice' }, root);
    expect(readPost('cosmos', post.slug, root)).toBeUndefined();
    expect(readPost('practice', post.slug, root)?.title).toBe('关于熵增');
    expect(fs.readdirSync(root)).toEqual(['关于熵增.md']);
  });

  it('does not touch a post through the wrong category', () => {
    const post = createPost(input, root);
    expect(() => deletePost('freedom', post.slug, root)).toThrow(NotFoundError);
    expect(() => updatePost('freedom', post.slug, input, root)).toThrow(NotFoundError);
  });

  it('deletes a post', () => {
    const post = createPost(input, root);
    deletePost('cosmos', post.slug, root);
    expect(listPosts(root)).toEqual([]);
  });

  it('rejects unsafe slugs', () => {
    expect(() => deletePost('cosmos', '../../secret', root)).toThrow(ValidationError);
    expect(() => updatePost('cosmos', '..', input, root)).toThrow(ValidationError);
  });
});
