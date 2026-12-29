import { getCategory, postUrl } from '../lib/categories';
import { plainText } from '../lib/markdown';
import { listPosts } from '../lib/posts';
import { readPrologue } from '../lib/prologue';
import type { SearchEntry } from '../lib/search';
import { site } from '../lib/site';

export function GET() {
  const entries: SearchEntry[] = listPosts().map((p) => ({
    url: postUrl(p.category, p.slug),
    title: p.title,
    category: getCategory(p.category)!.name,
    date: p.date,
    summary: p.summary,
    tags: p.tags,
    text: plainText(p.body),
  }));
  entries.push({
    url: '/',
    title: site.title,
    category: '序章',
    date: '',
    summary: site.subtitle,
    tags: [],
    text: plainText(readPrologue()),
  });
  return new Response(JSON.stringify(entries), { headers: { 'content-type': 'application/json; charset=utf-8' } });
}
