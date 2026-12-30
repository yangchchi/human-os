import { describe, expect, it } from 'vitest';
import { plainText, readingMinutes, renderMarkdown, wrapAmounts } from '../src/lib/markdown';

describe('renderMarkdown', () => {
  it('renders headings with anchors and collects a table of contents', () => {
    const { html, toc } = renderMarkdown('## 熵增\n\n正文\n\n### 维护\n\n## 熵增');
    expect(toc.map((h) => h.text)).toEqual(['熵增', '维护', '熵增']);
    expect(new Set(toc.map((h) => h.id)).size).toBe(3);
    expect(html).toContain(`id="${toc[0].id}"`);
  });

  it('uses h1 and h2 for the table of contents when the body has several h1 chapters', () => {
    const { toc } = renderMarkdown('# 第一章\n\n## 1.1\n\n### 细节\n\n# 第二章');
    expect(toc.map((h) => [h.text, h.depth])).toEqual([
      ['第一章', 2],
      ['1.1', 3],
      ['第二章', 2],
    ]);
  });

  it('does not emit raw html', () => {
    const { html } = renderMarkdown('<script>alert(1)</script>\n\n段落 <img src=x onerror=alert(1)>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
  });

  it('drops unsafe link and image protocols', () => {
    const { html } = renderMarkdown('[a](javascript:alert(1)) ![b](javascript:alert(1)) [c](https://example.com)');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="https://example.com"');
  });

  it('keeps ordinary formatting', () => {
    const { html } = renderMarkdown('**重点**\n\n> 引文');
    expect(html).toContain('<strong>重点</strong>');
    expect(html).toContain('<blockquote>');
  });

  it('keeps money ranges from splitting across lines', () => {
    const { html, toc } = renderMarkdown('## 500万～1000万元现金\n\n拥有800万现金。');
    expect(toc[0].text).toBe('500万～1000万元现金');
    expect(html).toContain('<span class="nowrap">500万～1000万元</span>现金');
    expect(html).toContain('<span class="nowrap">800万</span>现金');
    expect(wrapAmounts('2026年')).toBe('2026年');
  });

  it('renders markdown images', () => {
    const { html } = renderMarkdown('![星空](/images/sky.png "夜里")');
    expect(html).toContain('<img src="/images/sky.png" alt="星空" title="夜里"');
  });
});

describe('text helpers', () => {
  it('extracts plain text', () => {
    expect(plainText('# 标题\n\n**粗体** 与 [链接](https://a.b)')).toBe('标题 粗体 与 链接');
  });

  it('estimates reading time with a minimum of one minute', () => {
    expect(readingMinutes('短')).toBe(1);
    expect(readingMinutes('字'.repeat(1200))).toBe(3);
  });
});
