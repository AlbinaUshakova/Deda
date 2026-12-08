export function parseFavoriteWords(...values: (string | null)[]): Set<string> {
  const words = new Set<string>();
  for (const raw of values) {
    try {
      const value: unknown = JSON.parse(raw ?? 'null');
      if (Array.isArray(value)) for (const word of value) if (typeof word === 'string' && word.trim()) words.add(word);
    } catch { /* A damaged older key must not discard a valid newer list. */ }
  }
  return words;
}

export function filterFavoriteWords<T extends { ge: string }>(words: T[], favorites: Set<string>): T[] {
  return words.filter(word => favorites.has(word.ge));
}
