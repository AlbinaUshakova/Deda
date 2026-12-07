import assert from 'node:assert/strict';
import test from 'node:test';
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
test('a small favorites deck falls back to typing instead of inventing distractors', () => {
  assert.deepEqual(buildGameAnswerChoices(words[0], words.slice(0, 3), 'ge-ru', same), []);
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
