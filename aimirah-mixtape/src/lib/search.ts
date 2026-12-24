import { CatalogItem } from '../types/catalog';

function scoreItem(item: CatalogItem, q: string): number {
  const name = item.name.toLowerCase();
  if (name.startsWith(q)) return 0;
  if (name.includes(q)) return 1;
  if (item.category.toLowerCase().includes(q)) return 2;
  if (item.description.toLowerCase().includes(q)) return 3;
  if (item.path.toLowerCase().includes(q)) return 4;
  return -1;
}

/**
 * Case-insensitive catalogue search across name, category, description and path.
 * Prefix name matches rank first; downloads only break ties.
 */
export function rankSearchResults(
  items: CatalogItem[],
  query: string,
  limit = 24
): CatalogItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [...items].sort((a, b) => b.downloads - a.downloads).slice(0, limit);
  }
  return items
    .map((item) => ({ item, score: scoreItem(item, q) }))
    .filter((r) => r.score >= 0)
    .sort(
      (a, b) =>
        a.score - b.score ||
        b.item.downloads - a.item.downloads ||
        a.item.name.localeCompare(b.item.name)
    )
    .slice(0, limit)
    .map((r) => r.item);
}
