import test from 'node:test';
import assert from 'node:assert/strict';
import { filterFavoriteWords, parseFavoriteWords } from '../lib/favorites.ts';

test('favorites games contain only selected cards, including older stored favorites', () => {
  const words = [{ ge: 'აი', ru: 'вот' }, { ge: 'ია', ru: 'фиалка' }, { ge: 'სია', ru: 'список' }];
  const favorites = parseFavoriteWords('["აი"]', '["სია","აი"]');
  assert.deepEqual(filterFavoriteWords(words, favorites).map(word => word.ge), ['აი', 'სია']);
  assert.deepEqual(filterFavoriteWords(words, new Set()), []);
});

test('a broken older favorites list cannot discard the valid current list', () => {
  assert.deepEqual([...parseFavoriteWords('["აი",3,null,""]', '{broken')], ['აი']);
  assert.equal(parseFavoriteWords('{"0":"აი"}', null).size, 0);
});
