type LessonCard = {
  ge_text: string;
};

function getLessonLettersInText(text: string, lessonLetters: Set<string>) {
  const found = new Set<string>();

  for (const ch of Array.from(String(text || ''))) {
    if (lessonLetters.has(ch)) found.add(ch);
  }

  return found;
}

export function orderLessonCardsByLetterProgression<T extends LessonCard>(
  cards: T[],
  letters?: string[],
) {
  if (!Array.isArray(cards) || cards.length <= 1 || !Array.isArray(letters) || letters.length === 0) {
    return cards;
  }

  const lessonLetters = new Set(letters);
  const letterToIndex = new Map(letters.map((letter, index) => [letter, index]));
  const ordered: T[] = [];
  const used = new Set<number>();

  const meta = cards.map(card => {
    const presentLetters = getLessonLettersInText(card.ge_text, lessonLetters);
    const sortedIndexes = Array.from(presentLetters)
      .map(letter => letterToIndex.get(letter))
      .filter((index): index is number => typeof index === 'number')
      .sort((a, b) => a - b);

    return {
      card,
      singleIndex: sortedIndexes.length === 1 ? sortedIndexes[0] : null,
      maxIndex: sortedIndexes.length > 0 ? sortedIndexes[sortedIndexes.length - 1] : null,
    };
  });

  for (let currentIndex = 0; currentIndex < letters.length; currentIndex += 1) {
    meta.forEach((entry, cardIndex) => {
      if (used.has(cardIndex)) return;
      if (entry.singleIndex !== currentIndex) return;
      ordered.push(entry.card);
      used.add(cardIndex);
    });

    meta.forEach((entry, cardIndex) => {
      if (used.has(cardIndex)) return;
      if (entry.maxIndex !== currentIndex) return;
      ordered.push(entry.card);
      used.add(cardIndex);
    });
  }

  meta.forEach((entry, cardIndex) => {
    if (used.has(cardIndex)) return;
    ordered.push(entry.card);
  });

  return ordered;
}

export function orderReadingCards<T extends LessonCard & { sourceEpisodeId?: string }>(cards: T[], deckId: string, letters: Record<string, string[]>) {
  const groups = new Map<string, T[]>();
  for (const card of cards) {
    const id = card.sourceEpisodeId ?? deckId;
    const group = groups.get(id) ?? [];
    group.push(card);
    groups.set(id, group);
  }
  return [...groups].flatMap(([id, group]) => orderLessonCardsByLetterProgression(group, letters[id]));
}
