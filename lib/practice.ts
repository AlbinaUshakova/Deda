export type PracticeCard = { id: string; episodeId: string; ge: string; reading: string; meaning: string };
export type WordMemory = { level: number; dueOn: string; reviewedOn: string };
export type PracticeSession = {
  id: string;
  cardIds: string[];
  learned: number;
  answers: boolean[];
};
export type PracticeDay = { cardIds: string[]; correct: number; total: number; completedSessions?: number };
export type PracticeState = {
  version: 1;
  words: Record<string, WordMemory>;
  days: Record<string, PracticeDay>;
  active: PracticeSession | null;
  reading?: Record<string, string>;
};

export const DAILY_WORDS = 5;
const INTERVALS = [1, 3, 7, 14, 30];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const emptyPractice = (): PracticeState => ({ version: 1, words: {}, days: {}, active: null });

// Local calendar days keep a late-evening session on the user's day, including across DST.
export function practiceDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addPracticeDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return practiceDate(new Date(year, month - 1, date + days, 12));
}

export function parsePractice(raw: string | null): PracticeState {
  if (!raw) return emptyPractice();
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !value.words || !value.days) return emptyPractice();
    const state = emptyPractice();
    if (value.reading && typeof value.reading === 'object') {
      state.reading = Object.fromEntries(Object.entries(value.reading).filter(([deck, id]) => deck.length < 100 && typeof id === 'string' && id.length < 1000)) as Record<string, string>;
    }
    for (const [id, entry] of Object.entries(value.words)) {
      const memory = entry as WordMemory;
      if (memory && Number.isInteger(memory.level) && memory.level >= 0 && memory.level < INTERVALS.length && DATE_PATTERN.test(memory.dueOn) && DATE_PATTERN.test(memory.reviewedOn)) {
        state.words[id] = memory;
      }
    }
    for (const [day, entry] of Object.entries(value.days)) {
      const result = entry as PracticeDay;
      if (DATE_PATTERN.test(day) && result && Array.isArray(result.cardIds) && result.cardIds.length > 0 && result.cardIds.length <= DAILY_WORDS && result.cardIds.every(id => typeof id === 'string') && Number.isInteger(result.correct) && result.correct >= 0 && result.correct <= result.cardIds.length && result.total === result.cardIds.length) {
        state.days[day] = result;
      }
    }
    const active = value.active as PracticeSession | null;
    if (active && typeof active.id === 'string' && Array.isArray(active.cardIds) && active.cardIds.length > 0 && active.cardIds.length <= DAILY_WORDS && active.cardIds.every(id => typeof id === 'string') && new Set(active.cardIds).size === active.cardIds.length && Number.isInteger(active.learned) && active.learned >= 0 && active.learned <= active.cardIds.length && Array.isArray(active.answers) && active.answers.length < active.cardIds.length && active.answers.every(answer => typeof answer === 'boolean') && (active.answers.length === 0 || active.learned === active.cardIds.length)) {
      state.active = active;
    }
    return state;
  } catch {
    return emptyPractice();
  }
}

// Viewing a card adds it to the reading archive, without grading it or changing game scores.
export function visitReadingCard(state: PracticeState, deckId: string, cardId: string, today: string): PracticeState {
  if (state.reading?.[deckId] === cardId && state.words[cardId]) return state;
  return {
    ...state,
    reading: { ...state.reading, [deckId]: cardId },
    words: state.words[cardId] ? state.words : { ...state.words, [cardId]: { level: 0, dueOn: addPracticeDays(today, 1), reviewedOn: today } },
  };
}

export function planPractice(cards: PracticeCard[], state: PracticeState, today: string): PracticeCard[] {
  const due = cards.filter(card => state.words[card.id]?.dueOn <= today)
    .sort((a, b) => state.words[a.id].dueOn.localeCompare(state.words[b.id].dueOn) || state.words[a.id].level - state.words[b.id].level);
  const unseen = cards.filter(card => !state.words[card.id]);
  return [...due, ...unseen].slice(0, DAILY_WORDS);
}

export function beginPractice(cards: PracticeCard[], state: PracticeState, today: string, continueLesson = false): PracticeState {
  const result = state.days[today];
  if (!continueLesson && result && result.cardIds.some(id => cards.some(card => card.id === id))) return state;
  if (state.active && state.active.cardIds.every(id => cards.some(card => card.id === id))) return state;
  const planned = planPractice(cards, state, today);
  return { ...state, active: planned.length ? { id: `${today}:${planned.map(card => card.id).join('|')}`, cardIds: planned.map(card => card.id), learned: 0, answers: [] } : null };
}

export function learnPracticeWord(state: PracticeState): PracticeState {
  if (!state.active || state.active.learned >= state.active.cardIds.length) return state;
  return { ...state, active: { ...state.active, learned: state.active.learned + 1 } };
}

export function answerPractice(state: PracticeState, correct: boolean, today: string): PracticeState {
  const session = state.active;
  if (!session || session.learned < session.cardIds.length) return state;
  const answers = [...session.answers, correct];
  if (answers.length < session.cardIds.length) return { ...state, active: { ...session, answers } };
  const words = { ...state.words };
  session.cardIds.forEach((id, index) => {
    const previous = words[id];
    const level = answers[index] ? Math.min(previous ? previous.level + 1 : 0, INTERVALS.length - 1) : 0;
    words[id] = { level, dueOn: addPracticeDays(today, INTERVALS[level]), reviewedOn: today };
  });
  return {
    ...state, words, active: null,
    days: { ...state.days, [today]: { cardIds: session.cardIds, correct: answers.filter(Boolean).length, total: session.cardIds.length, completedSessions: (state.days[today]?.completedSessions ?? (state.days[today] ? 1 : 0)) + 1 } },
  };
}

export function answerOptions(card: PracticeCard, cards: PracticeCard[], seed: string): string[] {
  const meanings = [...new Set(cards.map(item => item.reading))].filter(reading => reading !== card.reading);
  const hash = Array.from(`${seed}:${card.id}`).reduce((value, ch) => (value * 31 + ch.charCodeAt(0)) >>> 0, 0);
  const start = meanings.length ? hash % meanings.length : 0;
  const wrong = [...meanings.slice(start), ...meanings.slice(0, start)].slice(0, 2);
  const choices = [...wrong];
  choices.splice(hash % (choices.length + 1), 0, card.reading);
  return choices;
}
