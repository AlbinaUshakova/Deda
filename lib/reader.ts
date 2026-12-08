export type ReaderLesson = {
  id: string;
  title: string;
  letters: string[];
  cards: { ge: string; meaning: string }[];
};

export type ReaderPassage = {
  id: string;
  title: string;
  lessonId: string;
  lines: { ge: string; meaning: string }[];
  unfamiliarLetters: string[];
  familiarWords: number;
  totalWords: number;
};

// Each line comes from an existing course card. Curated groups keep related
// sentences together instead of treating arbitrary word combinations as Georgian.
export const READER_TEXTS = [
  { id: 'first-flower', title: 'Первая фиалка', lessonId: 'ep1', lines: ['აი ია'] },
  { id: 'first-look', title: 'Посмотри вокруг', lessonId: 'ep1', lines: ['აი სოსო', 'აი ია'] },
  { id: 'soso', title: 'Сосо и его вещи', lessonId: 'ep1', lines: ['აი სოსო', 'აი სოსოს სია', 'აი სოსოს ოთახი'] },
  { id: 'flowers', title: 'Фиалки Ии', lessonId: 'ep1', lines: ['აი ია', 'იას ოთხი ია'] },
  { id: 'room', title: 'Что это?', lessonId: 'ep2', lines: ['ეს რა არის?', 'ეს არის ოთახი', 'ეს არის თარო'] },
  { id: 'friends', title: 'Гиорги и его друг', lessonId: 'ep3', lines: ['მე გიორგი ვარ', 'დათო გიორგის მეგობარია', 'ეს გიორგის მეგობარია'] },
  { id: 'name', title: 'Знакомство', lessonId: 'ep4', lines: ['რა გქვია?', 'მე მქვია დათო', 'კი, მე დათო ვარ'] },
  { id: 'tea', title: 'Чай с сахаром', lessonId: 'ep4', lines: ['მე მაქვს ჩაი', 'მე მაქვს შაქარი'] },
  { id: 'table', title: 'На столе', lessonId: 'ep5', lines: ['ეს ტორტია', 'ტორტი მაგიდაზეა', 'ზეთი მაგიდაზეა'] },
  { id: 'georgia', title: 'В Грузии', lessonId: 'ep6', lines: ['მე ვარ საქართველოში', 'საქართველო ლამაზია', 'სახლები ლამაზია'] },
  { id: 'brother', title: 'Мой брат', lessonId: 'ep7', lines: ['მე მყავს ძმა', 'ეს ჩემი ძმაა', 'მე მიყვარს ჩემი ძმა'] },
  { id: 'bread', title: 'Хлеб и сыр', lessonId: 'ep8', lines: ['ეს პურია', 'მე მაქვს პური და ყველი', 'პომიდორი მაგიდაზეა'] },
  { id: 'water', title: 'Немного воды', lessonId: 'ep9', lines: ['მე მინდა წყალი', 'ჰო, მინდა წყალი', 'ეს წყალია'] },
] as const;

export const isGeorgianLetter = (letter: string) => /^[\u10d0-\u10ff]$/u.test(letter);
export const readerWords = (text: string) => text.match(/[\u10d0-\u10ff]+/gu) ?? [];

export function readerKnowledge(lessons: ReaderLesson[], lessonId: string, readIds: string[], source: 'lesson' | 'archive') {
  const selectedIndex = Math.max(0, lessons.findIndex(lesson => lesson.id === lessonId));
  const read = new Set(readIds);
  const cards = source === 'archive'
    ? lessons.flatMap(lesson => lesson.cards.filter(card => read.has(`${lesson.id}:${card.ge}`)))
    : lessons.slice(0, selectedIndex + 1).flatMap(lesson => lesson.cards);
  const letters = new Set(source === 'archive'
    ? cards.flatMap(card => Array.from(card.ge).filter(isGeorgianLetter))
    : lessons.slice(0, selectedIndex + 1).flatMap(lesson => lesson.letters));
  return { letters, words: new Set(cards.flatMap(card => readerWords(card.ge))), readCount: cards.length };
}

export function planReaderTexts(lessons: ReaderLesson[], options: {
  lessonId: string;
  source: 'lesson' | 'archive';
  readIds: string[];
  allowNewLetters: boolean;
}): ReaderPassage[] {
  const knowledge = readerKnowledge(lessons, options.lessonId, options.readIds, options.source);
  if (knowledge.letters.size === 0) return [];
  const selectedIndex = Math.max(0, lessons.findIndex(lesson => lesson.id === options.lessonId));
  return READER_TEXTS.flatMap(template => {
    const lesson = lessons.find(item => item.id === template.lessonId);
    if (!lesson) return [];
    const lines = template.lines.map(ge => lesson.cards.find(card => card.ge === ge));
    if (lines.some(line => !line)) return [];
    const resolved = lines as ReaderPassage['lines'];
    const text = resolved.map(line => line.ge).join(' ');
    const unfamiliarLetters = [...new Set(Array.from(text).filter(letter => isGeorgianLetter(letter) && !knowledge.letters.has(letter)))];
    if (!options.allowNewLetters && unfamiliarLetters.length > 0) return [];
    const words = readerWords(text);
    const familiarWords = words.filter(word => knowledge.words.has(word)).length;
    if (options.source === 'archive' && familiarWords === 0) return [];
    return [{ ...template, lines: resolved, unfamiliarLetters, familiarWords, totalWords: words.length }];
  }).sort((a, b) => {
    const score = (text: ReaderPassage) => {
      const index = lessons.findIndex(lesson => lesson.id === text.lessonId);
      return (text.familiarWords / text.totalWords) * 100 - text.unfamiliarLetters.length * 6
        + (options.source === 'lesson' && index === selectedIndex ? 30 : 0)
        - (index > selectedIndex ? index - selectedIndex : 0);
    };
    return score(b) - score(a);
  });
}
