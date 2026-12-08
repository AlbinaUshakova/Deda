export type ReadingCard = { ge_text: string; sourceEpisodeId?: string };

export function readingCardId(card: ReadingCard, deckId: string): string {
  return `${card.sourceEpisodeId ?? deckId}:${card.ge_text}`;
}

export function resumeReadingIndex(cards: ReadingCard[], deckId: string, words: Record<string, unknown>, cursors?: Record<string, string>): number {
  const saved = cards.findIndex(card => readingCardId(card, deckId) === cursors?.[deckId]);
  if (saved >= 0) return saved;
  const firstUnseen = cards.findIndex(card => !words[readingCardId(card, deckId)]);
  return Math.max(0, firstUnseen);
}

export function readingLetters(cards: ReadingCard[], index: number) {
  const before = new Set(Array.from(cards.slice(0, index).map(card => card.ge_text).join('')).filter(ch => /[ა-ჰ]/.test(ch)));
  const current = Array.from(new Set(Array.from(cards[index]?.ge_text ?? '').filter(ch => /[ა-ჰ]/.test(ch))));
  return { letters: [...before, ...current.filter(ch => !before.has(ch))], added: current.filter(ch => !before.has(ch)) };
}

export function readGameWords<T extends { ge: string; sourceEpisodeId?: string }>(words: T[], deckId: string, readIds: Set<string>): T[] {
  return words.filter(word => readIds.has(`${word.sourceEpisodeId ?? deckId}:${word.ge}`));
}

export function readGameWordsAtEntry<T extends {ge:string;sourceEpisodeId?:string}>(orderedWords:T[],deckId:string,readIds:Set<string>,cursorId?:string):T[] {
  const current=orderedWords.findIndex(word=>`${word.sourceEpisodeId ?? deckId}:${word.ge}`===cursorId);
  if(current<0) return [];
  return readGameWords(orderedWords.slice(0,current+1),deckId,readIds);
}
