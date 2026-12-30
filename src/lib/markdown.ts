import { Marked, type Token, type Tokens } from 'marked';

export interface TocItem {
  id: string;
  text: string;
  depth: number;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(href: string): string | null {
  const cleaned = href.replace(/[\u0000- \u007f]/g, '');
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(cleaned);
  if (scheme && !['http', 'https', 'mailto'].includes(scheme[1].toLowerCase())) return null;
  return href;
}

function tokenText(tokens: Token[] | undefined): string {
  if (!tokens) return '';
  return tokens
    .map((token) => {
      switch (token.type) {
        case 'html':
          return '';
        case 'br':
        case 'space':
        case 'hr':
          return ' ';
        case 'list':
          return (token as Tokens.List).items.map((item) => tokenText(item.tokens)).join(' ');
        case 'table': {
          const table = token as Tokens.Table;
          return [table.header, ...table.rows]
            .map((row) => row.map((cell) => tokenText(cell.tokens)).join(' '))
            .join(' ');
        }
        default: {
          const t = token as { text?: string; tokens?: Token[] };
          const text = t.tokens?.length ? tokenText(t.tokens) : (t.text ?? '');
          return ['paragraph', 'heading', 'blockquote'].includes(token.type) ? `${text} ` : text;
        }
      }
    })
    .join('');
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

const AMOUNT = /\d+(?:\.\d+)?(?:[万亿]元?|元)(?:[～~—-]\d+(?:\.\d+)?(?:[万亿]元?|元))?/g;

/** Keep figures such as 500万～1000万元 on one line. Input must already be escaped text. */
export function wrapAmounts(text: string): string {
  return text.replace(AMOUNT, (match) => `<span class="nowrap">${match}</span>`);
}

export function wrapHtmlAmounts(html: string): string {
  return html
    .split(/(<[^>]+>)/)
    .map((part) => (part.startsWith('<') ? part : wrapAmounts(part)))
    .join('');
}

export function renderMarkdown(source: string): { html: string; toc: TocItem[] } {
  const headings: TocItem[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true });

  marked.use({
    renderer: {
      html({ text }) {
        return escapeHtml(text);
      },
      heading({ tokens, depth }) {
        const text = normalize(tokenText(tokens));
        const base = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
        const count = (used.get(base) ?? 0) + 1;
        used.set(base, count);
        const id = count === 1 ? base : `${base}-${count}`;
        if (depth <= 3) headings.push({ id, text, depth });
        return `<h${depth} id="${escapeHtml(id)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const url = safeUrl(href);
        if (!url) return inner;
        const external = /^https?:/i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
        const t = title ? ` title="${escapeHtml(title)}"` : '';
        return `<a href="${escapeHtml(url)}"${t}${external}>${inner}</a>`;
      },
      image({ href, title, text }) {
        const url = safeUrl(href);
        if (!url) return escapeHtml(text);
        const t = title ? ` title="${escapeHtml(title)}"` : '';
        return `<img src="${escapeHtml(url)}" alt="${escapeHtml(text)}"${t} loading="lazy">`;
      },
    },
  });

  const html = wrapHtmlAmounts(marked.parse(source, { async: false }));
  const top = headings.filter((h) => h.depth === 1).length > 1 ? 1 : 2;
  const toc = headings
    .filter((h) => h.depth === top || h.depth === top + 1)
    .map((h) => ({ ...h, depth: h.depth - top + 2 }));
  return { html, toc };
}

export function plainText(source: string): string {
  return normalize(tokenText(new Marked({ gfm: true }).lexer(source)));
}

export function excerpt(source: string, length = 90): string {
  const tokens = new Marked({ gfm: true }).lexer(source);
  const first = tokens.find((t) => t.type === 'paragraph');
  const text = first ? normalize(tokenText([first])) : plainText(source);
  const chars = Array.from(text);
  return chars.length > length ? `${chars.slice(0, length).join('')}…` : text;
}

export function readingMinutes(source: string): number {
  const text = plainText(source);
  const cjk = text.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = text.replace(/\p{Script=Han}/gu, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return Math.max(1, Math.ceil(cjk / 400 + words / 220));
}
