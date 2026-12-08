type Word = { ge: string; ru: string };
type Direction = 'ge-ru' | 'ru-ge';
type Equivalent = (a: string, b: string) => boolean;

export function buildGameAnswerChoices(
  question: Word,
  words: Word[],
  direction: Direction,
  equivalent: Equivalent,
  seed = 0,
  fallbackWords: Word[] = [],
): string[] {
  const prompt = (word: Word) => direction === 'ge-ru' ? word.ge : word.ru;
  const answer = (word: Word) => direction === 'ge-ru' ? word.ru : word.ge;
  const correct = answer(question);
  const same = (a: string, b: string) => equivalent(a, b) || equivalent(b, a);
  // A word can have multiple legitimate meanings in the source deck. None may be a distractor.
  const validAnswers = [...words, ...fallbackWords].filter(word => same(prompt(word), prompt(question))).map(answer);
  validAnswers.push(correct);
  const distractors: string[] = [];
  for (const word of words) {
    const candidate = answer(word).trim();
    if (!candidate || validAnswers.some(valid => same(valid, candidate)) || distractors.some(existing => same(existing, candidate))) continue;
    distractors.push(candidate);
  }
  // Small selections still ask only their own words. Borrow real distractors
  // from the course, preferring words with fewer unfamiliar Georgian letters.
  if (distractors.length < 3) {
    const letters = (text: string) => Array.from(text).filter(ch => /[\u10d0-\u10ff]/u.test(ch));
    const knownLetters = new Set(words.flatMap(word => letters(word.ge)));
    const extra = fallbackWords.map(word => ({
      word,
      unfamiliar: new Set(letters(word.ge).filter(letter => !knownLetters.has(letter))).size,
    })).sort((a, b) => a.unfamiliar - b.unfamiliar);
    for (const { word } of extra) {
      const candidate = answer(word).trim();
      if (!candidate || validAnswers.some(valid => same(valid, candidate)) || distractors.some(existing => same(existing, candidate))) continue;
      distractors.push(candidate);
      if (distractors.length === 3) break;
    }
  }
  if (distractors.length < 3) return [];
  const hash = Array.from(`${question.ge}:${question.ru}:${seed}`).reduce((value, ch) => (value * 31 + ch.charCodeAt(0)) >>> 0, 0);
  const start = hash % distractors.length;
  const choices = [...distractors.slice(start), ...distractors.slice(0, start)].slice(0, 3);
  choices.splice(hash % 4, 0, correct);
  return choices;
}
