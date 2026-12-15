import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGameAnswerChoices } from '../lib/gameAnswerChoices.ts';
import { readingCardId, readingLetters, resumeReadingIndex, readingLessonRanges, readGameWordsThroughLesson } from '../lib/readingSequence.ts';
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

test('lesson segments match all source boundaries without changing the word order', () => {
  const ranges = readingLessonRanges(cards, 'all');
  assert.equal(ranges.length, 9);
  assert.deepEqual(ranges.map(({id,number,start,end})=>[id,number,start,end]),
    episodes.map((ep,i)=>[ep.id,i+1,i*35,(i+1)*35]));
  assert.deepEqual(ranges.flatMap(range=>cards.slice(range.start,range.end)),cards);
});

const pool = cards.map(card=>({ge:card.ge_text,ru:card.ru_meaning,sourceEpisodeId:card.sourceEpisodeId}));
for (let lesson = 1; lesson <= 9; lesson++) {
  test(`lesson ${lesson} includes every card from lessons 1 through ${lesson}, at both edges`, () => {
    for (const index of [(lesson-1)*35,lesson*35-1]) {
      const questions=readGameWordsThroughLesson(pool,'all',readingCardId(cards[index],'all'));
      assert.equal(questions.length,lesson*35);
      assert.deepEqual(questions,pool.slice(0,lesson*35));
      assert.ok(questions.every(word=>Number(word.sourceEpisodeId.slice(2))<=lesson));
    }
  });
}

test('seeking directly to lesson 5 opens its full prefix without marking skipped cards viewed', () => {
  const first=visitReadingCard(emptyPractice(),'all',readingCardId(cards[0],'all'),'2026-12-15');
  const moved=visitReadingCard(first,'all',readingCardId(cards[149],'all'),'2026-12-15');
  assert.equal(Object.keys(moved.words).length,2);
  assert.equal(readGameWordsThroughLesson(pool,'all',moved.reading.all).length,175);
});

test('returning to an earlier lesson shrinks the next game despite a full older archive', () => {
  let state=emptyPractice();
  for (const card of cards) state=visitReadingCard(state,'all',readingCardId(card,'all'),'2026-12-15');
  state=visitReadingCard(state,'all',readingCardId(cards[35],'all'),'2026-12-15');
  assert.equal(Object.keys(state.words).length,315);
  assert.equal(readGameWordsThroughLesson(pool,'all',state.reading.all).length,70);
});

test('a game entry snapshot is stable until re-entry applies a new cursor', () => {
  const state=visitReadingCard(emptyPractice(),'all',readingCardId(cards[35],'all'),'2026-12-15');
  const cursorAtEntry=state.reading.all;
  const later=visitReadingCard(state,'all',readingCardId(cards[210],'all'),'2026-12-15');
  assert.equal(readGameWordsThroughLesson(pool,'all',cursorAtEntry).length,70);
  assert.equal(readGameWordsThroughLesson(pool,'all',later.reading.all).length,245);
});

test('missing or invalid positions never unlock the complete course', () => {
  assert.deepEqual(readGameWordsThroughLesson(pool,'all'),[]);
  assert.deepEqual(readGameWordsThroughLesson(pool,'all','deleted-card'),[]);
  assert.deepEqual(readGameWordsThroughLesson([],'all','ep1:აი'),[]);
  assert.deepEqual(readingLessonRanges([],'all'),[]);
});

test('lesson grouping respects source IDs and variable lesson lengths', () => {
  const uneven=[{ge:'a',sourceEpisodeId:'ep1'},{ge:'b',sourceEpisodeId:'ep1'},{ge:'c',sourceEpisodeId:'ep2'},{ge:'d',sourceEpisodeId:'ep3'}];
  assert.deepEqual(readGameWordsThroughLesson(uneven,'all','ep2:c'),uneven.slice(0,3));
  assert.deepEqual(readingLessonRanges([{ge:'a'},{ge:'b'}],'ep4'),[{id:'ep4',number:4,start:0,end:2}]);
  assert.deepEqual(readGameWordsThroughLesson([{ge:'a'},{ge:'b'}],'ep4','ep4:a'),[{ge:'a'},{ge:'b'}]);
});

test('later lessons may supply distractors but never enter the selected question pool', () => {
  const questions=readGameWordsThroughLesson(pool,'all','ep1:აი');
  const choices=buildGameAnswerChoices(questions[0],questions,'ge-ru',(a,b)=>a===b,0,pool);
  assert.equal(choices.length,4);
  assert.ok(choices.includes(questions[0].ru));
  assert.equal(questions.length,35);
});
