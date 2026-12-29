import { describe, expect, it } from 'vitest';
import { searchEntries } from '../src/lib/search';

const entries = [
  { url: '/a/', title: '熵增', category: '宇宙篇', date: '2026-12-01', summary: '', tags: ['熵增'], text: '秩序需要维护' },
  { url: '/b/', title: '欲望', category: '人性篇', date: '2026-12-02', summary: '', tags: ['欲望'], text: '模仿与熵增' },
];

describe('searchEntries', () => {
  it('returns nothing for an empty query', () => {
    expect(searchEntries(entries, '  ')).toEqual([]);
  });

  it('ranks title matches first and includes a snippet', () => {
    const results = searchEntries(entries, '熵增');
    expect(results.map((r) => r.url)).toEqual(['/a/', '/b/']);
    expect(results[1].snippet).toContain('熵增');
  });

  it('requires every term to match', () => {
    expect(searchEntries(entries, '熵增 模仿').map((r) => r.url)).toEqual(['/b/']);
  });
});
