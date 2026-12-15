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

export type ReadingLessonRange = { id: string; number: number; start: number; end: number };

export function readingLessonRanges(cards: Array<{ sourceEpisodeId?: string }>, deckId: string): ReadingLessonRange[] {
  const ranges: ReadingLessonRange[] = [];
  cards.forEach((card, index) => {
    const id = card.sourceEpisodeId ?? deckId;
    const previous = ranges[ranges.length - 1];
    if (previous?.id === id) previous.end = index + 1;
    else ranges.push({ id, number: /^ep\d+$/.test(id) ? Number(id.slice(2)) : ranges.length + 1, start: index, end: index + 1 });
  });
  return ranges;
}

export function readGameWordsThroughLesson<T extends {ge:string;sourceEpisodeId?:string}>(orderedWords:T[],deckId:string,cursorId?:string):T[] {
  const current=orderedWords.findIndex(word=>`${word.sourceEpisodeId ?? deckId}:${word.ge}`===cursorId);
  if(current<0) return [];
  const lesson=readingLessonRanges(orderedWords,deckId).find(range=>current>=range.start && current<range.end);
  return lesson ? orderedWords.slice(0,lesson.end) : [];
}
