import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { READER_TEXTS, planReaderTexts, readerKnowledge, isGeorgianLetter } from '../lib/reader.ts';
import { orderLessonCardsByLetterProgression } from '../lib/lessonCardOrder.ts';

const lessons = Array.from({ length: 9 }, (_, index) => {
  const value = JSON.parse(readFileSync(new URL(`../public/content/ka_ru_ep${index + 1}.json`, import.meta.url), 'utf8'));
  return { id: value.id, title: value.title, letters: value.letters, cards: value.cards.filter(card => card.type === 'word').map(card => ({ ge: card.ge_text, meaning: card.ru_meaning })) };
});

test('every reader sentence exists in the course and every lesson has a text', () => {
  for (const text of READER_TEXTS) {
    const lesson = lessons.find(lesson => lesson.id === text.lessonId);
    for (const ge of text.lines) assert.ok(lesson.cards.some(card => card.ge === ge), `${text.id}: ${ge}`);
  }
  for (const lesson of lessons) assert.ok(READER_TEXTS.some(text => text.lessonId === lesson.id));
});

test('strict reading never includes a letter outside the selected and preceding lessons', () => {
  for (const lesson of lessons) {
    const options = { lessonId: lesson.id, source: 'lesson', readIds: [], allowNewLetters: false };
    const known = readerKnowledge(lessons, lesson.id, [], 'lesson').letters;
    const texts = planReaderTexts(lessons, options);
    assert.ok(texts.length > 0);
    for (const text of texts) {
      assert.deepEqual(text.unfamiliarLetters, []);
      for (const letter of Array.from(text.lines.map(line => line.ge).join(' ')).filter(isGeorgianLetter)) assert.ok(known.has(letter));
    }
  }
});

test('new letters are all identified, deduplicated and may be allowed explicitly', () => {
  const texts = planReaderTexts(lessons, { lessonId: 'ep1', source: 'lesson', readIds: [], allowNewLetters: true });
  const known = readerKnowledge(lessons, 'ep1', [], 'lesson').letters;
  assert.ok(texts.some(text => text.unfamiliarLetters.length > 0));
  for (const text of texts) assert.deepEqual(text.unfamiliarLetters, [...new Set(Array.from(text.lines.map(line => line.ge).join(' ')).filter(letter => isGeorgianLetter(letter) && !known.has(letter)))]);
});

test('archive uses completed card IDs and offers a text after the first five cards', () => {
  const firstStep = orderLessonCardsByLetterProgression(lessons[0].cards.map(card => ({ ...card, ge_text: card.ge })), lessons[0].letters).slice(0, 5);
  assert.deepEqual(firstStep.map(card => card.ge), ['აი', 'ია', 'აი ია', 'სია', 'იას']);
  const readIds = firstStep.map(card => `ep1:${card.ge}`);
  assert.equal(planReaderTexts(lessons, { lessonId: 'ep9', source: 'archive', readIds: [], allowNewLetters: true }).length, 0);
  const known = readerKnowledge(lessons, 'ep9', readIds, 'archive');
  assert.equal(known.readCount, 5);
  assert.ok(!known.letters.has('წ'));
  const texts = planReaderTexts(lessons, { lessonId: 'ep9', source: 'archive', readIds, allowNewLetters: false });
  assert.ok(texts.length > 0);
  assert.ok(texts.every(text => text.familiarWords > 0 && text.unfamiliarLetters.length === 0));
});
