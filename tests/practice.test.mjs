import assert from 'node:assert/strict';
import test from 'node:test';
import { addPracticeDays, answerOptions, answerPractice, beginPractice, emptyPractice, learnPracticeWord, parsePractice, planPractice, practiceDate } from '../lib/practice.ts';

const today = '2026-12-07';
const cards = Array.from({ length: 12 }, (_, i) => ({ id: `ep1:${i}`, episodeId: 'ep1', ge: String(i), reading: `reading ${i}`, meaning: `meaning ${i}` }));

function finish(state, day, answers = [true, true, true, true, true]) {
  let next = beginPractice(cards, state, day);
  for (let i = 0; i < 5; i++) next = learnPracticeWord(next);
  for (const correct of answers) next = answerPractice(next, correct, day);
  return next;
}

test('a new reader starts with five cards in lesson order', () => {
  assert.deepEqual(planPractice(cards, emptyPractice(), today).map(card => card.id), cards.slice(0, 5).map(card => card.id));
});

test('completion requires the reading check, not just revealing cards', () => {
  let state = beginPractice(cards, emptyPractice(), today);
  state = answerPractice(state, true, today);
  assert.deepEqual(state.active.answers, []);
  for (let i = 0; i < 5; i++) state = learnPracticeWord(state);
  assert.equal(Object.keys(state.days).length, 0);
  assert.equal(Object.keys(state.words).length, 0);
});

test('an unfinished session survives serialization and a new calendar day', () => {
  let state = beginPractice(cards, emptyPractice(), today);
  state = learnPracticeWord(state);
  const restored = parsePractice(JSON.stringify(state));
  const resumed = beginPractice(cards, restored, '2026-12-08');
  assert.deepEqual(resumed.active, state.active);
  assert.equal(Object.keys(resumed.days).length, 0);
});

test('unfinished reading answers resume at the next question', () => {
  let state = beginPractice(cards, emptyPractice(), today);
  for (let i = 0; i < 5; i++) state = learnPracticeWord(state);
  state = answerPractice(state, false, today);
  assert.deepEqual(parsePractice(JSON.stringify(state)).active.answers, [false]);
});

test('a completed check records actual answers once and schedules tomorrow', () => {
  const state = finish(emptyPractice(), today, [false, true, false, true, true]);
  assert.equal(state.active, null);
  assert.deepEqual(state.days[today], { cardIds: cards.slice(0, 5).map(card => card.id), correct: 3, total: 5, completedSessions: 1 });
  assert.equal(state.words[cards[0].id].dueOn, '2026-12-08');
  assert.deepEqual(beginPractice(cards, state, today), state);
  assert.deepEqual(answerPractice(state, true, today), state);
});

test('successful repeat extends the interval; mistakes return tomorrow', () => {
  const first = finish(emptyPractice(), today);
  const second = finish(first, '2026-12-08', [false, true, true, true, true]);
  assert.equal(second.words[cards[0].id].dueOn, '2026-12-09');
  assert.equal(second.words[cards[1].id].dueOn, '2026-12-11');
  assert.deepEqual(planPractice(cards, second, '2026-12-09').map(card => card.id), [cards[0].id, ...cards.slice(5, 9).map(card => card.id)]);
});

test('overdue reading takes priority over introducing later cards', () => {
  const state = finish(emptyPractice(), today);
  assert.deepEqual(planPractice(cards, state, '2027-01-20').map(card => card.id), cards.slice(0, 5).map(card => card.id));
});

test('completed work is assigned to the day of completion', () => {
  const started = beginPractice(cards, emptyPractice(), today);
  const finished = finish(started, '2026-12-08');
  assert.equal(finished.days[today], undefined);
  assert.equal(finished.days['2026-12-08'].total, 5);
});

test('date arithmetic crosses years and uses the local calendar', () => {
  assert.equal(addPracticeDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addPracticeDays('2028-02-28', 1), '2028-02-29');
  assert.equal(practiceDate(new Date(2026, 11, 7, 23, 59)), today);
});

test('invalid storage cannot become a bogus completed session', () => {
  assert.deepEqual(parsePractice('{bad'), emptyPractice());
  assert.deepEqual(parsePractice(JSON.stringify({ version: 3 })), emptyPractice());
  const state = finish(emptyPractice(), today);
  const invalid = { ...state, active: { id: 'x', cardIds: ['x'], learned: 8, answers: [] } };
  const restored = parsePractice(JSON.stringify(invalid));
  assert.equal(restored.active, null);
  assert.deepEqual(restored.days, state.days);
});

test('the reading check does not test translations or create duplicate reading options', () => {
  const pool = [cards[0], { ...cards[1], reading: cards[0].reading }, cards[2], cards[3]];
  const options = answerOptions(pool[0], pool, today);
  assert.equal(options.length, 3);
  assert.equal(options.filter(option => option === pool[0].reading).length, 1);
  assert.ok(options.every(option => !option.startsWith('meaning')));
  assert.deepEqual(answerOptions(pool[0], pool, today), options);
});

test('a changed content set replaces a stale active session without deleting completed work', () => {
  const state = finish(emptyPractice(), today);
  state.active = { id: 'old', cardIds: ['deleted-card'], learned: 0, answers: [] };
  const next = beginPractice(cards, state, '2026-12-08');
  assert.ok(next.active.cardIds.every(id => cards.some(card => card.id === id)));
  assert.deepEqual(next.days, state.days);
});

test('the reader can continue the same lesson immediately after a five-card step', () => {
  const first = finish(emptyPractice(),today);
  let next = beginPractice(cards,first,today,true);
  assert.deepEqual(next.active.cardIds,cards.slice(5,10).map(card=>card.id));
  for(let i=0;i<5;i++) next=learnPracticeWord(next);
  for(let i=0;i<5;i++) next=answerPractice(next,true,today);
  assert.equal(Object.keys(next.words).length,10);
  assert.equal(next.days[today].completedSessions,2);
  assert.equal(next.days[today].total,5);
  assert.deepEqual(parsePractice(JSON.stringify(next)).words,next.words);
});

test('a new lesson cannot accidentally show another lesson’s completed step', () => {
  const first = finish(emptyPractice(),today);
  const nextLesson = cards.map(card=>({...card,id:card.id.replace('ep1','ep2'),episodeId:'ep2'}));
  const next=beginPractice(nextLesson,first,today);
  assert.ok(next.active.cardIds.every(id=>id.startsWith('ep2:')));
  assert.deepEqual(next.words,first.words);
});
