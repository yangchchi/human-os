export interface SearchEntry {
  url: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  tags: string[];
  text: string;
}

export interface SearchResult extends SearchEntry {
  snippet: string;
}

function snippetFor(entry: SearchEntry, terms: string[]): string {
  const lower = entry.text.toLowerCase();
  const index = terms.map((t) => lower.indexOf(t)).find((i) => i >= 0);
  if (index === undefined) return entry.summary || entry.text.slice(0, 80);
  const start = Math.max(0, index - 30);
  const end = Math.min(entry.text.length, index + 60);
  return `${start > 0 ? '…' : ''}${entry.text.slice(start, end)}${end < entry.text.length ? '…' : ''}`;
}

export function searchEntries(entries: SearchEntry[], query: string): SearchResult[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];

  return entries
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const tags = entry.tags.join(' ').toLowerCase();
      const rest = `${entry.summary} ${entry.category} ${entry.text}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        const s = (title.includes(term) ? 10 : 0) + (tags.includes(term) ? 5 : 0) + (rest.includes(term) ? 1 : 0);
        if (!s) return null;
        score += s;
      }
      return { entry, score };
    })
    .filter((r): r is { entry: SearchEntry; score: number } => r !== null)
    .sort((a, b) => b.score - a.score || b.entry.date.localeCompare(a.entry.date))
    .map(({ entry }) => ({ ...entry, snippet: snippetFor(entry, terms) }));
}
