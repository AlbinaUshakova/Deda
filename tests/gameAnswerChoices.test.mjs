import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { buildGameAnswerChoices } from '../lib/gameAnswerChoices.ts';

const same = (a, b) => a.trim().toLowerCase().replaceAll('ё', 'е') === b.trim().toLowerCase().replaceAll('ё', 'е');
const words = [
  { ge: 'აი', ru: 'вот' }, { ge: 'ია', ru: 'фиалка' },
  { ge: 'სია', ru: 'список' }, { ge: 'სოსო', ru: 'Сосо' },
  { ge: 'ხე', ru: 'дерево' }, { ge: 'აქ', ru: 'тут' },
];

test('four unique answers contain exactly one correct translation', () => {
  const options = buildGameAnswerChoices(words[0], words, 'ge-ru', same);
  assert.equal(options.length, 4);
  assert.equal(new Set(options).size, 4);
  assert.equal(options.filter(value => same(value, 'вот')).length, 1);
});
test('reverse translation mode offers Georgian words', () => {
  const options = buildGameAnswerChoices(words[0], words, 'ru-ge', same);
  assert.equal(options.length, 4);
  assert.ok(options.includes('აი'));
  assert.ok(options.every(value => /[\u10D0-\u10FF]/.test(value)));
});
test('equivalent spellings cannot become distractors', () => {
  const pool = [...words, { ge: 'other', ru: ' ВОТ ' }];
  const options = buildGameAnswerChoices(words[0], pool, 'ge-ru', same);
  assert.equal(options.filter(value => same(value, 'вот')).length, 1);
});
test('another valid translation of the same prompt cannot become a wrong choice', () => {
  const pool = [...words, { ge: 'აი', ru: 'смотри' }];
  for (let seed = 0; seed < 12; seed++) {
    const options = buildGameAnswerChoices(words[0], pool, 'ge-ru', same, seed);
    assert.equal(options.includes('смотри'), false);
    assert.ok(options.includes('вот'));
  }
});
test('a source without three real distractors does not invent answers', () => {
  assert.deepEqual(buildGameAnswerChoices(words[0], words.slice(0, 3), 'ge-ru', same), []);
});
test('one to three favorites still offer four choices from the source course', () => {
  for (const count of [1, 2, 3]) {
    const selected = words.slice(0, count);
    for (const direction of ['ge-ru', 'ru-ge']) {
      const options = buildGameAnswerChoices(selected[0], selected, direction, same, 2, words);
      const correct = direction === 'ge-ru' ? selected[0].ru : selected[0].ge;
      assert.equal(options.length, 4);
      assert.equal(new Set(options).size, 4);
      assert.equal(options.filter(value => same(value, correct)).length, 1);
      assert.ok(options.every(option => words.some(word => same(option, direction === 'ge-ru' ? word.ru : word.ge))));
    }
  }
});
test('fallback prefers familiar letters and excludes other valid meanings', () => {
  const source = [words[4], words[0], words[1], { ge: 'იას', ru: 'Ии (чей?)' }];
  const options = buildGameAnswerChoices(words[2], [words[2]], 'ge-ru', same, 0, source);
  assert.equal(options.length, 4);
  assert.ok(!options.includes('дерево'));
  const aliases = [...words, { ge: 'აი', ru: 'смотри' }];
  for (let seed = 0; seed < 8; seed++) {
    const choices = buildGameAnswerChoices(words[0], [words[0]], 'ge-ru', same, seed, aliases);
    assert.equal(choices.length, 4);
    assert.ok(!choices.includes('смотри'));
  }
});
test('a full selection does not borrow distractors from outside its deck', () => {
  const extra = [{ ge: 'გარე', ru: 'постороннее' }];
  for (let seed = 0; seed < 8; seed++) {
    assert.ok(!buildGameAnswerChoices(words[0], words, 'ge-ru', same, seed, extra).includes('постороннее'));
  }
});
test('every course card can be the only favorite and still get four unique answers in either direction', () => {
  const course = Array.from({ length: 9 }, (_, index) => JSON.parse(readFileSync(new URL(`../public/content/ka_ru_ep${index + 1}.json`, import.meta.url), 'utf8')).cards
    .filter(card => card.type === 'word').map(card => ({ ge: card.ge_text, ru: card.ru_meaning }))).flat();
  for (const question of course) for (const direction of ['ge-ru', 'ru-ge']) {
    const options = buildGameAnswerChoices(question, [question], direction, same, 0, course);
    assert.equal(options.length, 4, `${question.ge}: ${direction}`);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.includes(direction === 'ge-ru' ? question.ru : question.ge));
  }
});
test('correct positions vary and a question stays stable during retries', () => {
  const positions = new Set();
  for (const question of words) {
    const options = buildGameAnswerChoices(question, words, 'ge-ru', same, 2);
    assert.deepEqual(buildGameAnswerChoices(question, words, 'ge-ru', same, 2), options);
    positions.add(options.indexOf(question.ru));
  }
  assert.ok(positions.size > 1);
});
