import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGameAnswerChoices } from '../lib/gameAnswerChoices.ts';
import { readingCardId, readingLetters, resumeReadingIndex, readGameWords } from '../lib/readingSequence.ts';
import { orderReadingCards } from '../lib/lessonCardOrder.ts';
import { emptyPractice, parsePractice, visitReadingCard } from '../lib/practice.ts';

const episodes = Array.from({length:9}, (_,i) => JSON.parse(readFileSync(new URL(`../public/content/ka_ru_ep${i+1}.json`, import.meta.url))));
const letters = Object.fromEntries(episodes.map(ep => [ep.id,ep.letters]));
const cards = orderReadingCards(episodes.flatMap(ep => ep.cards.map(card => ({...card,sourceEpisodeId:ep.id}))), 'all', letters);

test('all 315 course cards stay in one sequence, with phrases and original lesson identities', () => {
  assert.equal(cards.length,315);
  assert.equal(new Set(cards.map(card => readingCardId(card,'all'))).size,315);
  assert.deepEqual(cards.slice(0,5).map(card => card.ge_text), ['აი','ია','აი ია','სია','იას']);
  assert.equal(cards[35].sourceEpisodeId,'ep2');
  assert.equal(cards[314].sourceEpisodeId,'ep9');
  for (const ep of episodes) assert.equal(cards.filter(card => card.sourceEpisodeId === ep.id).length,35);
});

test('letters appear only when first encountered, including within a phrase', () => {
  assert.deepEqual(readingLetters(cards,0),{letters:['ა','ი'],added:['ა','ი']});
  assert.deepEqual(readingLetters(cards,2),{letters:['ა','ი'],added:[]});
  assert.deepEqual(readingLetters(cards,3),{letters:['ა','ი','ს'],added:['ს']});
  assert.equal(readingLetters(cards,314).letters.length,33);
});

test('viewing and resuming reading preserves graded history, daily results and the old active session', () => {
  const state = emptyPractice();
  state.words['ep1:აი'] = {level:3,dueOn:'2026-12-22',reviewedOn:'2026-12-07'};
  state.days['2026-12-07'] = {cardIds:['ep1:აი'],correct:1,total:1};
  state.active = {id:'old',cardIds:['ep1:ია'],learned:0,answers:[]};
  const next = visitReadingCard(state,'all','ep1:აი','2026-12-08');
  assert.deepEqual(next.words,state.words);
  assert.deepEqual(next.days,state.days);
  assert.deepEqual(next.active,state.active);
  assert.equal(visitReadingCard(next,'all','ep1:აი','2026-12-08'),next);
  const after = visitReadingCard(next,'all','ep1:ია','2026-12-08');
  const restored = parsePractice(JSON.stringify(after));
  assert.equal(resumeReadingIndex(cards,'all',restored.words,restored.reading),1);
  assert.equal(restored.words['ep1:ია'].level,0);
  assert.deepEqual(restored.days,state.days);
  assert.equal(resumeReadingIndex(cards,'ep1',state.words),1);
  assert.equal(resumeReadingIndex(cards,'all',state.words,{all:'deleted-card'}),1);
});

test('game questions use only encountered cards, including when the reading archive is empty', () => {
  const pool = cards.map(card => ({ge:card.ge_text,sourceEpisodeId:card.sourceEpisodeId}));
  assert.deepEqual(readGameWords(pool,'all',new Set(['ep1:აი','ep2:ლალი'])),pool.filter(word => ['ep1:აი','ep2:ლალი'].includes(`${word.sourceEpisodeId}:${word.ge}`)));
  assert.deepEqual(readGameWords(pool,'all',new Set()),[]);
  assert.deepEqual(readGameWords(pool,'ep9',new Set(['unrelated:აი'])),[]);
});

// One seen card must remain the only prompt while the full source can supply distractors.
test('an unread card can be a distractor but cannot enter the question queue', () => {
  const pool = cards.map(card => ({ge:card.ge_text,ru:card.ru_meaning,sourceEpisodeId:card.sourceEpisodeId}));
  const seen = new Set(['ep1:აი']);
  const questions = readGameWords(pool,'all',seen);
  assert.deepEqual(questions.map(word => word.ge),['აი']);
  const choices = buildGameAnswerChoices(questions[0],questions,'ge-ru',(a,b) => a === b,0,pool);
  assert.equal(choices.length,4);
  assert.ok(choices.includes('вот'));
  assert.equal(readGameWords(pool,'all',seen).length,1);
});
