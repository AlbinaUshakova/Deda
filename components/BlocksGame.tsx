// src/components/BlocksGame.tsx
'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import BlocksGrid from './BlocksGrid';
import { upsertProgress } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { trackEvent } from '@/lib/analytics';
import { buildGameAnswerChoices } from '@/lib/gameAnswerChoices';

type Word = { ge: string; ru: string; audio?: string };

type BlocksGameProps = {
  words: Word[];
  episodeId?: string;
  // рекорд уровня, который пришёл с карты
  initialBest?: number;
  topActions?: React.ReactNode;
  nextStudyHref?: Route | null;
  nextStudyLabel?: string;
};

type Question = {
  ge: string;
  ru: string;
};

type Mode = 'question' | 'pieces' | 'gameOver';
type AnswerState = 'idle' | 'wrong' | 'correct';
type LetterCellState = 'correct' | 'present' | 'absent';
type TranslationDirection = 'ge-ru' | 'ru-ge';
type AnswerMode = 'input' | 'choice';
const ANSWER_MODE_KEY = 'deda_answer_mode_v1';
const RECENT_WORD_GAP = 4;
const NUMBER_WORDS_RU: Record<string, number> = {
  'ноль': 0, 'один': 1, 'одна': 1, 'одно': 1, 'два': 2, 'две': 2, 'три': 3, 'четыре': 4, 'пять': 5,
  'шесть': 6, 'семь': 7, 'восемь': 8, 'девять': 9, 'десять': 10,
  'одиннадцать': 11, 'двенадцать': 12, 'тринадцать': 13, 'четырнадцать': 14,
  'пятнадцать': 15, 'шестнадцать': 16, 'семнадцать': 17, 'восемнадцать': 18,
  'девятнадцать': 19, 'двадцать': 20, 'тридцать': 30, 'сорок': 40,
  'пятьдесят': 50, 'шестьдесят': 60, 'семьдесят': 70, 'восемьдесят': 80,
  'девяносто': 90, 'сто': 100, 'двести': 200, 'триста': 300, 'четыреста': 400,
  'пятьсот': 500, 'шестьсот': 600, 'семьсот': 700, 'восемьсот': 800,
  'девятьсот': 900, 'тысяча': 1000,
};
const NUMBER_WORDS_GE: Record<string, number> = {
  'ნული': 0,
  'ერთი': 1,
  'ორი': 2,
  'სამი': 3,
  'ოთხი': 4,
  'ხუთი': 5,
  'ექვსი': 6,
  'შვიდი': 7,
  'რვა': 8,
  'ცხრა': 9,
  'ათი': 10,
  'ასი': 100,
  'ათასი': 1000,
};
const NUMBER_WORDS: Record<string, number> = {
  ...NUMBER_WORDS_RU,
  ...NUMBER_WORDS_GE,
};

// ключи избранного — новый (общий с карточками) и старый (из BlocksGame)
const FAVORITES_KEY = 'deda_fav_ge';
const OLD_FAVORITES_KEY = 'deda_favorite_words';

function normalizeGeorgianCase(str: string) {
  return Array.from(str)
    .map(ch => {
      const code = ch.codePointAt(0);
      if (code !== undefined && code >= 0x1C90 && code <= 0x1CBF) {
        return String.fromCodePoint(code - 0xBC0);
      }
      return ch;
    })
    .join('');
}

function stripParentheticalText(str: string) {
  return str.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
}

function normalizeRu(str: string) {
  return normalizeGeorgianCase(stripParentheticalText(str))
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е');
}

/**
 * Нормализация числовых форм
 */
function normalizeNumberForms(str: string): string {
  const smallNumbers: Record<number, string> = {
    0: 'ноль',
    1: 'один',
    2: 'два',
    3: 'три',
    4: 'четыре',
    5: 'пять',
    6: 'шесть',
    7: 'семь',
    8: 'восемь',
    9: 'девять',
    10: 'десять',
    11: 'одиннадцать',
    12: 'двенадцать',
    13: 'тринадцать',
    14: 'четырнадцать',
    15: 'пятнадцать',
    16: 'шестнадцать',
    17: 'семнадцать',
    18: 'восемнадцать',
    19: 'девятнадцать',
    20: 'двадцать',
    30: 'тридцать',
    40: 'сорок',
    50: 'пятьдесят',
    60: 'шестьдесят',
    70: 'семьдесят',
    80: 'восемьдесят',
    90: 'девяносто',
    100: 'сто',
    200: 'двести',
    300: 'триста',
    400: 'четыреста',
    500: 'пятьсот',
    600: 'шестьсот',
    700: 'семьсот',
    800: 'восемьсот',
    900: 'девятьсот',
    1000: 'тысяча',
  };

  const normalizeDigitsToWords = (numStr: string): string => {
    const num = parseInt(numStr, 10);
    if (isNaN(num) || num < 0 || num > 1000) return numStr;
    if (smallNumbers[num]) return smallNumbers[num];

    if (num < 100) {
      const tens = Math.floor(num / 10) * 10;
      const ones = num % 10;
      if (!ones) return smallNumbers[tens];
      return `${smallNumbers[tens]} ${smallNumbers[ones]}`;
    }

    if (num < 1000) {
      const hundreds = Math.floor(num / 100) * 100;
      const rest = num % 100;
      if (!rest) return smallNumbers[hundreds];
      return `${smallNumbers[hundreds]} ${normalizeDigitsToWords(String(rest))}`;
    }

    return 'тысяча';
  };

  const normalizeWordsToDigits = (text: string): string => {
    const mapEntries = Object.entries(smallNumbers);
    let result = 0;
    let temp = 0;
    let hasAny = false;

    const words = text.split(/\s+/);
    for (const w of words) {
      const entry = mapEntries.find(([, v]) => v === w);
      if (!entry) continue;
      hasAny = true;
      const val = parseInt(entry[0], 10);

      if (val === 1000) {
        result += (temp || 1) * 1000;
        temp = 0;
      } else if (val >= 100) {
        temp += val;
      } else {
        temp += val;
      }
    }

    result += temp;

    if (!hasAny) return text;
    return String(result);
  };

  if (/^\d+$/.test(str)) return normalizeDigitsToWords(str);

  const numVersion = normalizeWordsToDigits(str);
  if (numVersion !== str) return numVersion;

  return str;
}

// --- пытаемся распарсить числовую фразу в цифры (например "два" / "ორი" -> "2")
function parseNumberWordToDigits(str: string): string | null {
  const words = str
    .toLowerCase()
    .replace(/[^\p{L}\s-]/gu, ' ')
    .replace(/-+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return null;

  let result = 0;
  let temp = 0;
  let matched = false;

  for (const w of words) {
    const val = NUMBER_WORDS[w];
    if (val === undefined) {
      // если встретили слово, которое не входит в числительные — прекращаем
      return null;
    }
    matched = true;

    if (val === 1000) {
      result += (temp || 1) * 1000;
      temp = 0;
    } else if (val >= 100) {
      temp += val;
    } else {
      temp += val;
    }
  }

  result += temp;
  if (!matched) return null;
  return String(result);
}

function normalizeSimpleNumberSequence(str: string): string | null {
  const tokens = normalizeRu(str)
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/-+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length < 2) return null;

  const normalizedTokens: string[] = [];

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      normalizedTokens.push(token);
      continue;
    }

    const value = NUMBER_WORDS[token];
    if (value === undefined || value < 0 || value > 10) {
      return null;
    }

    normalizedTokens.push(String(value));
  }

  return normalizedTokens.join(' ');
}

// Приводит числа внутри фразы к единому цифровому виду: "два стула" -> "2 стула"
function normalizeNumbersInText(str: string): string {
  const normalized = normalizeRu(str);
  const tokens = normalized
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/-+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (!tokens.length) return normalized;

  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (/^\d+$/.test(token)) {
      out.push(token);
      i += 1;
      continue;
    }
    if (!(token in NUMBER_WORDS)) {
      out.push(token);
      i += 1;
      continue;
    }

    let j = i;
    while (j < tokens.length && tokens[j] in NUMBER_WORDS) {
      j += 1;
    }
    const parsed = parseNumberWordToDigits(tokens.slice(i, j).join(' '));
    if (parsed !== null) {
      out.push(parsed);
      i = j;
      continue;
    }

    out.push(token);
    i += 1;
  }

  return out.join(' ');
}

// нормализуем строку для сравнения: только буквы и цифры
function normalizeForCompare(str: string): string {
  const base = normalizeRu(str);
  // оставляем только буквы и цифры (любые юникод-буквы + числа)
  return base.replace(/[^\p{L}\p{N}]+/gu, '');
}

// Нормализуем "фразу": переносы строк/пунктуация -> пробел, лишние пробелы схлопываем.
// Нужна для кейсов вида:
// "Пакет?\nНет, спасибо." == "Пакет нет спасибо"
function normalizeSentenceForCompare(str: string): string {
  return normalizeRu(str)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function buildAcceptedAnswerVariants(correctAnswer: string): string[] {
  const rawParts = normalizeRu(correctAnswer)
    .split('/')
    .map(part => part.trim())
    .filter(Boolean);

  if (!rawParts.length) return [correctAnswer];

  const variants = new Set<string>();
  rawParts.forEach(part => variants.add(part));

  if (rawParts.length > 1) {
    variants.add(rawParts.join(' '));
  }

  return Array.from(variants);
}

function tokenizeAnswerCells(str: string): string[] {
  return Array.from(normalizeRu(str).replace(/[^\p{L}\p{N}]+/gu, ''));
}

function evaluateLetterCells(
  guessRaw: string,
  solutionRaw: string,
): Array<{ char: string; state: LetterCellState }> {
  const guess = tokenizeAnswerCells(guessRaw);
  const solution = tokenizeAnswerCells(solutionRaw);
  if (!guess.length || !solution.length) return [];

  const states: LetterCellState[] = Array(guess.length).fill('absent');
  const remaining = new Map<string, number>();
  const overlapLen = Math.min(guess.length, solution.length);

  // 1) точные совпадения позиции
  for (let i = 0; i < overlapLen; i += 1) {
    if (guess[i] === solution[i]) {
      states[i] = 'correct';
    } else {
      const ch = solution[i];
      remaining.set(ch, (remaining.get(ch) ?? 0) + 1);
    }
  }
  for (let i = overlapLen; i < solution.length; i += 1) {
    const ch = solution[i];
    remaining.set(ch, (remaining.get(ch) ?? 0) + 1);
  }

  // 2) есть в ответе, но в другой позиции
  for (let i = 0; i < guess.length; i += 1) {
    if (states[i] === 'correct') continue;
    const ch = guess[i];
    const cnt = remaining.get(ch) ?? 0;
    if (cnt > 0) {
      states[i] = 'present';
      remaining.set(ch, cnt - 1);
    }
  }

  return guess.map((char, i) => ({ char, state: states[i] }));
}

// сравнение ответов: сначала числовые формы, потом "только буквы/цифры"
function isSameAnswer(userInput: string, correctAnswer: string): boolean {
  const nu = normalizeRu(userInput);

  if (!nu) return false;

  const acceptedVariants = buildAcceptedAnswerVariants(correctAnswer);

  return acceptedVariants.some(variant => {
    const nc = normalizeRu(variant);

    // 1) числа: "два" == "2", "двадцать пять" == "25"
    const userNum =
      parseNumberWordToDigits(nu) ?? (/^\d+$/.test(nu) ? nu : null);
    const correctNum =
      parseNumberWordToDigits(nc) ?? (/^\d+$/.test(nc) ? nc : null);

    if (userNum && correctNum && userNum === correctNum) {
      return true;
    }

    // 2) сравниваем только буквы/цифры, игнорируя запятые, точки, пробелы и т.п.
    const cleanUser = normalizeForCompare(userInput);
    const cleanCorrect = normalizeForCompare(variant);
    if (cleanUser === cleanCorrect) return true;

    // 2.1) сравниваем как фразы с сохранением слов, но без пунктуации/переносов
    const sentenceUser = normalizeSentenceForCompare(userInput);
    const sentenceCorrect = normalizeSentenceForCompare(variant);
    if (sentenceUser === sentenceCorrect) return true;

    // 2.2) последовательности отдельных чисел: "1 2 3" == "один два три"
    const sequenceUser = normalizeSimpleNumberSequence(userInput);
    const sequenceCorrect = normalizeSimpleNumberSequence(variant);
    if (sequenceUser && sequenceCorrect && sequenceUser === sequenceCorrect) {
      return true;
    }

    // 3) сравнение c числами внутри фраз: "2 стула" == "два стула"
    const numericUser = normalizeForCompare(normalizeNumbersInText(userInput));
    const numericCorrect = normalizeForCompare(normalizeNumbersInText(variant));
    return numericUser === numericCorrect;
  });
}

/**
 * Строим один "цикл" слов
 */
function buildCycle(total: number, hardSet: Set<number>): number[] {
  if (total <= 0) return [];

  const base: number[] = [];
  for (let i = 0; i < total; i++) base.push(i);

  const extra: number[] = [];
  hardSet.forEach(idx => {
    if (idx >= 0 && idx < total) extra.push(idx);
  });

  const combined = [...base, ...extra];

  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return combined;
}

function wordKey(word: Word): string {
  return `${normalizeRu(word.ge)}|${normalizeRu(word.ru)}`;
}

function pickNextIndexFromQueue(
  queue: number[],
  words: Word[],
  recentIndices: number[],
  recentKeys: string[],
): { nextIdx: number; rest: number[] } | null {
  if (!queue.length) return null;

  const recentWindow = Math.max(1, Math.min(RECENT_WORD_GAP, words.length - 1));
  const recentIdxSet = new Set(recentIndices.slice(-recentWindow));
  const recentKeySet = new Set(recentKeys.slice(-recentWindow));
  const lastKey = recentKeys[recentKeys.length - 1] ?? null;

  let pickPos = queue.findIndex(idx => {
    const w = words[idx];
    if (!w) return false;
    if (recentIdxSet.has(idx)) return false;
    if (recentKeySet.has(wordKey(w))) return false;
    return true;
  });

  // fallback: выбираем наименее конфликтный вариант
  // и отдельно стараемся никогда не давать тот же ключ подряд
  if (pickPos === -1) {
    if (lastKey) {
      const nonSameAsLast = queue.findIndex(idx => {
        const w = words[idx];
        return !!w && wordKey(w) !== lastKey;
      });
      if (nonSameAsLast !== -1) {
        pickPos = nonSameAsLast;
      }
    }

    if (pickPos === -1) {
      let bestPos = 0;
      let bestScore = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < queue.length; i += 1) {
        const idx = queue[i];
        const w = words[idx];
        if (!w) continue;
        const key = wordKey(w);
        let score = 0;
        if (!recentIdxSet.has(idx)) score += 2;
        if (!recentKeySet.has(key)) score += 3;
        if (lastKey && key !== lastKey) score += 4;
        if (score > bestScore) {
          bestScore = score;
          bestPos = i;
        }
      }
      pickPos = bestPos;
    }
  }

  const nextIdx = queue[pickPos];
  const rest = [...queue.slice(0, pickPos), ...queue.slice(pickPos + 1)];
  return { nextIdx, rest };
}

export default function BlocksGame({
  words,
  episodeId,
  initialBest = 0,
  topActions,
  nextStudyHref,
  nextStudyLabel,
}: BlocksGameProps) {
  const isFavoritesEpisode = episodeId === 'favorites';
  const gameStartTrackedRef = useRef(false);

  const hasWords = useMemo(() => words && words.length > 0, [words]);

  const [mode, setMode] = useState<Mode>('question');
  const [roundId, setRoundId] = useState(0);
  const [direction, setDirection] = useState<TranslationDirection>(() => {
    if (typeof window === 'undefined') return getSettings().translationDirection;
    return getSettings().translationDirection;
  });

  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState('');
  const [answerMode, setAnswerMode] = useState<AnswerMode>('choice');
  const [rejectedChoices, setRejectedChoices] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [isAnswerFocused, setIsAnswerFocused] = useState(false);

  const [attempts, setAttempts] = useState(0);
  const [showCorrect, setShowCorrect] = useState(false);

  const [showPalette, setShowPalette] = useState(false);
  const [hardGameOver, setHardGameOver] = useState(false);

  const [currentWordIndex, setCurrentWordIndex] = useState<number | null>(null);
  const [hardSet, setHardSet] = useState<Set<number>>(() => new Set());
  const [queue, setQueue] = useState<number[]>([]);

  // ожидание показа правильного ответа после 3-й ошибки
  const [isRevealing, setIsRevealing] = useState(false);
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const correctTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answerInputRef = useRef<HTMLInputElement | null>(null);
  const recentWordIndicesRef = useRef<number[]>([]);
  const recentWordKeysRef = useRef<string[]>([]);

  // ИЗБРАННЫЕ СЛОВА (по грузинскому слову)
  const [favoriteWords, setFavoriteWords] = useState<Set<string>>(
    () => new Set(),
  );
  const [isNarrowLayout, setIsNarrowLayout] = useState(false);

  useEffect(() => {
    try { setAnswerMode(window.localStorage.getItem(ANSWER_MODE_KEY) === 'input' ? 'input' : 'choice'); } catch {}
  }, []);

  useEffect(() => { setRejectedChoices([]); }, [question, direction]);

  const answerChoices = useMemo(() => question
    ? buildGameAnswerChoices(question, words, direction, isSameAnswer, roundId)
    : [], [question, words, direction, roundId]);
  const useChoices = answerMode === 'choice' && answerChoices.length === 4;

  function changeAnswerMode(next: AnswerMode) {
    if (correctTimeoutRef.current || isRevealing || mode !== 'question') return;
    setAnswerMode(next);
    setAnswer(showCorrect && question ? (direction === 'ge-ru' ? question.ru : question.ge) : '');
    setError(false);
    setAnswerState('idle');
    setIsAnswerFocused(false);
    try { window.localStorage.setItem(ANSWER_MODE_KEY, next); } catch {}
    trackEvent('change_answer_mode', { episode_id: episodeId ?? null, answer_mode: next });
  }


  // рекорд уровня (тот же, что на карте)
  const [bestScore, setBestScore] = useState(initialBest);
  useEffect(() => {
    setBestScore(initialBest);
  }, [initialBest]);

  // helper: очистить таймер показа правильного ответа
  const clearRevealTimer = () => {
    if (revealTimeoutRef.current) {
      clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
    setIsRevealing(false);
  };

  const clearCorrectTimer = () => {
    if (correctTimeoutRef.current) {
      clearTimeout(correctTimeoutRef.current);
      correctTimeoutRef.current = null;
    }
  };

  // очистка таймера при размонтировании
  useEffect(() => {
    return () => {
      clearRevealTimer();
      clearCorrectTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // загрузка избранных слов из localStorage (мерджим старый и новый ключ)
  useEffect(() => {
    try {
      const rawNew = window.localStorage.getItem(FAVORITES_KEY);
      const rawOld = window.localStorage.getItem(OLD_FAVORITES_KEY);

      const merged = new Set<string>();

      if (rawNew) {
        const arr: string[] = JSON.parse(rawNew);
        arr.forEach(ge => merged.add(ge));
      }

      if (rawOld) {
        const arrOld: string[] = JSON.parse(rawOld);
        arrOld.forEach(ge => merged.add(ge));
      }

      if (merged.size > 0) {
        setFavoriteWords(merged);
        // сразу сохраняем в новый ключ и можно забыть про старый
        window.localStorage.setItem(
          FAVORITES_KEY,
          JSON.stringify(Array.from(merged)),
        );
        window.localStorage.removeItem(OLD_FAVORITES_KEY);
      }
    } catch (e) {
      console.error('Failed to load favorites', e);
    }
  }, []);

  useEffect(() => {
    const syncDirectionFromSettings = () => {
      const next = getSettings().translationDirection;
      setDirection(prev => (prev === next ? prev : next));
    };

    syncDirectionFromSettings();
    window.addEventListener('deda:settings-updated', syncDirectionFromSettings as EventListener);
    return () => {
      window.removeEventListener('deda:settings-updated', syncDirectionFromSettings as EventListener);
    };
  }, []);

  useEffect(() => {
    const updateLayout = () => {
      setIsNarrowLayout(window.innerWidth < 900);
    };
    updateLayout();
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, []);

  useEffect(() => {
    setAnswer('');
    setError(false);
    setAnswerState('idle');
    setAttempts(0);
    setShowCorrect(false);
    clearRevealTimer();
    if (mode === 'question' && hasWords) {
      gotoNextFromQueue(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direction]);

  // переключение избранного для конкретного грузинского слова
  const toggleFavorite = (ge: string) => {
    setFavoriteWords(prev => {
      const next = new Set(prev);
      const action = next.has(ge) ? 'remove' : 'add';
      if (next.has(ge)) {
        next.delete(ge);
      } else {
        next.add(ge);
      }
      try {
        window.localStorage.setItem(
          FAVORITES_KEY,
          JSON.stringify(Array.from(next)),
        );
      } catch (e) {
        console.error('Failed to save favorites', e);
      }
      trackEvent('toggle_favorite', {
        episode_id: episodeId ?? null,
        word: ge,
        source: 'play',
        action,
      });
      return next;
    });
  };

  const rememberRecentWord = (idx: number) => {
    const w = words[idx];
    if (!w) return;
    const key = wordKey(w);
    const maxRecent = Math.max(3, RECENT_WORD_GAP * 2);

    recentWordIndicesRef.current = [...recentWordIndicesRef.current, idx].slice(
      -maxRecent,
    );
    recentWordKeysRef.current = [...recentWordKeysRef.current, key].slice(
      -maxRecent,
    );
  };

  const gotoNextFromQueue = (markHard: boolean) => {
    if (!hasWords) {
      setQuestion(null);
      setCurrentWordIndex(null);
      setQueue([]);
      return;
    }

    setHardSet(prevHard => {
      const newHard = new Set(prevHard);

      if (markHard && currentWordIndex !== null) {
        newHard.add(currentWordIndex);
      }

      setQueue(prevQueue => {
        let q = prevQueue;

        if (!q.length) {
          q = buildCycle(words.length, newHard);
        }

        if (!q.length) {
          setQuestion(null);
          setCurrentWordIndex(null);
          return [];
        }

        const picked = pickNextIndexFromQueue(
          q,
          words,
          recentWordIndicesRef.current,
          recentWordKeysRef.current,
        );
        if (!picked) {
          setQuestion(null);
          setCurrentWordIndex(null);
          return [];
        }
        const { nextIdx, rest } = picked;
        const w = words[nextIdx];

        setCurrentWordIndex(nextIdx);
        rememberRecentWord(nextIdx);
        setQuestion({ ge: w.ge, ru: w.ru });
        setAnswer('');
        setError(false);
        setAnswerState('idle');
        setAttempts(0);
        setShowCorrect(false);
        clearRevealTimer();

        return rest;
      });

      return newHard;
    });
  };

  useEffect(() => {
    if (hasWords) {
      recentWordIndicesRef.current = [];
      recentWordKeysRef.current = [];
      const newHard = new Set<number>();
      const cycle = buildCycle(words.length, newHard);

      if (!cycle.length) {
        setQuestion(null);
        setQueue([]);
        setCurrentWordIndex(null);
        setHardSet(newHard);
        return;
      }

      const picked = pickNextIndexFromQueue(
        cycle,
        words,
        recentWordIndicesRef.current,
        recentWordKeysRef.current,
      );
      if (!picked) {
        setQuestion(null);
        setQueue([]);
        setCurrentWordIndex(null);
        setHardSet(newHard);
        return;
      }

      const { nextIdx: firstIdx, rest } = picked;
      const w = words[firstIdx];

      setCurrentWordIndex(firstIdx);
      rememberRecentWord(firstIdx);
      setQuestion({ ge: w.ge, ru: w.ru });
      setQueue(rest);
      setHardSet(newHard);

      setAnswer('');
      setError(false);
      setAnswerState('idle');
      setAttempts(0);
      setShowCorrect(false);
      clearRevealTimer();

      setHardGameOver(false);
      setMode('question');
      setRoundId(0);
      gameStartTrackedRef.current = false;
    } else {
      setQuestion(null);
      setQueue([]);
      setCurrentWordIndex(null);
      setHardSet(new Set());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasWords, words]);

  useEffect(() => {
    if (!hasWords || gameStartTrackedRef.current) return;
    gameStartTrackedRef.current = true;
    trackEvent('start_play_session', {
      episode_id: episodeId ?? null,
      words_total: words.length,
    });
  }, [episodeId, hasWords, words.length]);

  useEffect(() => {
    if (mode === 'pieces') {
      const t = setTimeout(() => setShowPalette(true), 400);
      return () => clearTimeout(t);
    }
    setShowPalette(false);
  }, [mode]);

  const isCurrentAnswerCorrect = useMemo(() => {
    if (!question) return false;
    const correctAnswer = direction === 'ge-ru' ? question.ru : question.ge;
    return isSameAnswer(answer, correctAnswer);
  }, [answer, question, direction]);

  const submitAnswer = (value: string) => {
    if (mode !== 'question' || !question || hardGameOver) return;

    // если уже ждём автопоказ правильного ответа — игнорируем ввод
    if (isRevealing || correctTimeoutRef.current) return;

    if (showCorrect) {
      gotoNextFromQueue(true);
      return;
    }

    if (!normalizeRu(value)) return;

    const correctAnswer = direction === 'ge-ru' ? question.ru : question.ge;
    const isCorrect = isSameAnswer(value, correctAnswer);
    trackEvent('submit_game_answer', { episode_id: episodeId ?? null, answer_mode: useChoices ? 'choice' : 'input', correct: isCorrect });

    if (isCorrect) {
      clearRevealTimer();
      clearCorrectTimer();
      setError(false);
      setAnswerState('correct');
      setAttempts(0);
      setShowCorrect(false);
      correctTimeoutRef.current = setTimeout(() => {
        setAnswer('');
        setAnswerState('idle');
        setMode('pieces');
        setRoundId(prev => (prev > 0 ? prev + 1 : 1));
        correctTimeoutRef.current = null;
      }, 180);
    } else {
      if (useChoices) setRejectedChoices(previous => [...previous, value]);
      if (currentWordIndex !== null) {
        setHardSet(prev => {
          const next = new Set(prev);
          next.add(currentWordIndex);
          return next;
        });
      }
      setAnswerState('wrong');
      setAttempts(prev => {
        const next = prev + 1;

        if (next >= 3) {
          // третья ошибка — поле остаётся красным 4 секунды,
          // затем автоматически показываем правильный ответ
          if (!isRevealing && !showCorrect) {
            setError(true);
            setIsRevealing(true);

            revealTimeoutRef.current = setTimeout(() => {
              setShowCorrect(true);
              if (question) {
                setAnswer(correctAnswer);
              }
              setError(false);
              setAnswerState('idle');
              setIsRevealing(false);
              revealTimeoutRef.current = null;
            }, 2000);
          }
        } else {
          setError(true);
        }

        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitAnswer(answer);
  };

  const handleSkipQuestion = () => {
    if (!hasWords || hardGameOver) return;
    gotoNextFromQueue(true);
  };

  // Показать перевод текущего слова (без начисления фигур).
  const handleRevealTranslation = () => {
    if (!hasWords || hardGameOver || !question) return;
    if (showCorrect || isRevealing) return;
    clearRevealTimer();
    clearCorrectTimer();
    const correctAnswer = direction === 'ge-ru' ? question.ru : question.ge;
    setError(false);
    setAnswerState('idle');
    setAttempts(0);
    setShowCorrect(true);
    setAnswer(correctAnswer);
    if (currentWordIndex !== null) {
      setHardSet(prev => {
        const next = new Set(prev);
        next.add(currentWordIndex);
        return next;
      });
    }
  };

  const handleRoundFinished = () => {
    if (!hasWords) return;
    if (hardGameOver) return;

    setMode('question');
    setAnswerState('idle');
    gotoNextFromQueue(false);
  };

  const handleGameOver = () => {
    trackEvent('finish_play_session', {
      episode_id: episodeId ?? null,
      best_score: bestScore,
      words_total: words.length,
    });
    setMode('gameOver');
    setHardGameOver(true);
    // прогресс уже сохранён при обновлении рекорда
  };

  const handleRestartRequested = () => {
    trackEvent('restart_play_session', {
      episode_id: episodeId ?? null,
    });
    setHardGameOver(false);
    setMode('question');
    setAnswerState('idle');
    setRoundId(0);
    gotoNextFromQueue(false);
  };

  // когда из BlocksGrid приходит новый рекорд — обновляем прогресс и карту
  const handleBestScoreChange = (newBest: number) => {
    setBestScore(newBest);
    if (!episodeId) return;
    upsertProgress(episodeId, newBest).catch(console.error);
  };

  const isQuestionVisible = mode === 'question';
  const isGameOver = mode === 'gameOver';
  const shouldRenderQuestionPanel = !isGameOver && !hardGameOver;
  const showQuestionStage = !isNarrowLayout || (shouldRenderQuestionPanel && isQuestionVisible);
  const showBoardStage = !isNarrowLayout || !isQuestionVisible;
  const paletteSlotId = isNarrowLayout ? 'blocks-palette-slot-mobile' : 'blocks-palette-slot';
  const sidePaletteSlotStyle = isNarrowLayout
    ? undefined
    : {
        top: '50%',
        height: 'min(64dvh, 620px)',
        transform: 'translateY(-50%)',
      } as const;

  // текущий флаг избранности для показываемого слова
  const currentGe = question?.ge ?? null;
  const isCurrentFavorite =
    currentGe != null ? favoriteWords.has(currentGe) : false;
  const promptText = question
    ? (direction === 'ge-ru' ? question.ge : question.ru)
    : '';
  const inputPlaceholder = 'Введите перевод';
  const isAnswerRowActive =
    mode === 'question' &&
    !showCorrect &&
    (isAnswerFocused || normalizeRu(answer).length > 0);
  const currentCorrectAnswer = question
    ? (direction === 'ge-ru' ? question.ru : question.ge)
    : '';
  const answerCells = useMemo(() => {
    if (!question || !normalizeRu(answer) || showCorrect) return [];
    return evaluateLetterCells(answer, currentCorrectAnswer);
  }, [answer, currentCorrectAnswer, question, showCorrect]);

  return (
    <div className={`flex w-full justify-center lg:justify-start mt-1 md:mt-2 ${useChoices ? 'blocks-choice-mode' : ''}`}>
      <div
        className={
          'relative flex w-full max-w-5xl rounded-[28px] bg-transparent px-1 sm:px-3 md:px-6 py-2 md:py-4 lg:py-5 ' +
          (isNarrowLayout
            ? 'flex-col items-center gap-2'
            : 'flex-row items-start gap-1 sm:gap-1.5 md:gap-2 lg:gap-2 xl:gap-2')
        }
      >
        {/* ЛЕВАЯ ОБЛАСТЬ: задание / фигуры */}
        <div
          className={
            (isNarrowLayout
              ? 'w-full max-w-[420px] shrink-0 ml-0 px-2'
              : 'w-[clamp(200px,30vw,340px)] shrink-0 ml-0 md:ml-[-10px] lg:ml-[-18px] -mt-2 md:-mt-4 lg:-mt-6') +
            (showQuestionStage ? '' : ' hidden')
          }
        >
          <div
            className="relative mt-0"
            style={{ height: isNarrowLayout ? 'auto' : 'min(67dvh, 620px)' }}
          >
            {shouldRenderQuestionPanel && (
              <div
                className={
                  (isNarrowLayout ? 'relative' : 'absolute inset-0 ') +
                  'transition-all duration-700 ' +
                  (isQuestionVisible
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-16 pointer-events-none')
                }
              >
                <div className="blocks-question-content flex flex-col items-start justify-start h-full px-2 pt-[clamp(28px,12vh,112px)]">
                  {hasWords && question && (
                    <div
                      className="w-full lg:translate-x-3 rounded-3xl bg-transparent p-2.5 sm:p-3 md:p-4"
                      style={{
                        ['--input-size' as any]: 'clamp(16px,1.8vw,22px)',
                        ['--prompt-size' as any]: 'clamp(22px,2.5vw,31px)',
                      }}
                    >
                      <div className="game-answer-modes" role="group" aria-label="Способ ответа">
                        <button type="button" aria-pressed={answerMode === 'choice'} disabled={isRevealing || !!correctTimeoutRef.current} onClick={() => changeAnswerMode('choice')}>4 варианта</button>
                        <button type="button" aria-pressed={answerMode === 'input'} disabled={isRevealing || !!correctTimeoutRef.current} onClick={() => changeAnswerMode('input')}>Ввести ответ</button>
                      </div>
                      {answerMode === 'choice' && !useChoices && <p className="game-choice-note">В этой колоде меньше четырёх разных ответов. Пока можно ввести перевод.</p>}
                      {useChoices && <p className="game-choice-note">{direction === 'ge-ru' ? 'Прочитай слово и выбери перевод.' : 'Выбери слово по-грузински.'}</p>}
                      {/* строка с грузинским словом и кнопкой избранного */}
                      <div className="labelRow mb-2 sm:mb-3 md:mb-4 flex items-center gap-2">
                        <div
                          className="blocks-prompt-text max-w-full break-words overflow-visible text-[var(--text-primary)] font-semibold tracking-[0.2px] leading-[1.16]"
                          style={{
                            overflowWrap: 'break-word',
                            wordBreak: 'normal',
                            fontSize: 'var(--prompt-size)',
                          }}
                        >
                          {promptText}
                        </div>
                      </div>

                      <div className="-mt-1 mb-1 w-full rounded-2xl bg-transparent transition-all duration-200">
                        {useChoices ? (
                          <div className="game-answer-choices" role="group" aria-label="Четыре варианта ответа">
                            {answerChoices.map((choice, index) => {
                              const correctShown = (showCorrect || answerState === 'correct') && isSameAnswer(choice, currentCorrectAnswer);
                              const rejected = rejectedChoices.includes(choice);
                              return <button key={choice} type="button" disabled={mode !== 'question' || showCorrect || isRevealing || answerState === 'correct' || rejected} className={`${correctShown ? 'is-correct' : ''} ${rejected ? 'is-rejected' : ''}`} onClick={() => { setAnswer(choice); submitAnswer(choice); }}><span aria-hidden="true">{correctShown ? '✓' : rejected ? '×' : index + 1}</span><span>{choice}</span></button>;
                            })}
                          </div>
                        ) : (
                        <form onSubmit={handleSubmit} className="w-full md:-mt-0.5">
                          <div className="blocks-answer-stack">
                            <input
                              type="text"
                              ref={answerInputRef}
                              value={answer}
                              onChange={e => {
                                const nextValue = e.target.value;
                                setAnswer(nextValue);
                                if (error) setError(false);
                                if (!question || showCorrect) {
                                  if (answerState !== 'idle') setAnswerState('idle');
                                  return;
                                }
                                if (!normalizeRu(nextValue)) {
                                  if (answerState !== 'idle') setAnswerState('idle');
                                  return;
                                }
                                const correctAnswer = direction === 'ge-ru' ? question.ru : question.ge;
                                const liveCorrect = isSameAnswer(nextValue, correctAnswer);
                                setAnswerState(liveCorrect ? 'correct' : 'idle');
                              }}
                              onFocus={() => setIsAnswerFocused(true)}
                              onBlur={() => setIsAnswerFocused(false)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  e.currentTarget.form?.requestSubmit();
                                }
                              }}
                              placeholder={inputPlaceholder}
                              readOnly={showCorrect}
                              autoComplete="off"
                              spellCheck={false}
                              className={
                                'blocks-answer-input w-full rounded-2xl border-2 border-transparent outline-none tracking-[-0.01em] resize-none overflow-hidden transition-all duration-200 focus:ring-0 focus:shadow-none ' +
                                (answerState === 'wrong' && !showCorrect
                                  ? 'animate-input-shake bg-red-50/85 text-slate-800'
                                  : answerState === 'correct'
                                    ? 'bg-white/70 text-slate-800 shadow-none'
                                    : 'bg-white/70 text-slate-800 shadow-none')
                              }
                            />
                          </div>
                        </form>
                        )}
                      </div>

                      <div className="mt-1 inline-flex w-full items-center gap-[clamp(6px,1.1vw,12px)] flex-wrap">
                        <button
                          type="button"
                          onClick={showCorrect ? handleSkipQuestion : handleRevealTranslation}
                          className="blocks-refresh-btn inline-flex h-[clamp(28px,4vh,36px)] items-center gap-1.5 rounded-lg border border-transparent bg-transparent px-[clamp(4px,0.8vw,7px)] text-[clamp(11px,1.05vw,13px)] font-normal transition-all duration-150 focus:outline-none [-webkit-tap-highlight-color:transparent]"
                        >
                          {showCorrect ? (
                            <>
                              <span className="leading-none">Новое слово</span>
                              <span className="inline-block text-[clamp(15px,1.6vw,19px)] leading-none">→</span>
                            </>
                          ) : (
                            <>
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="-translate-y-[1px]"
                                aria-hidden="true"
                              >
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                              <span className="leading-none">Перевод</span>
                            </>
                          )}
                        </button>
                        {!isFavoritesEpisode && (
                          <button
                            type="button"
                            onClick={() => toggleFavorite(question.ge)}
                            className={
                              'h-[clamp(29px,4vh,38px)] w-[clamp(29px,4vh,38px)] inline-flex shrink-0 items-center justify-center rounded-xl border-0 bg-transparent text-[clamp(18px,2.24vw,24px)] transition-all duration-150 ' +
                              (isCurrentFavorite
                                ? 'text-amber-500 hover:text-amber-600'
                                : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]')
                            }
                            title={
                              isCurrentFavorite
                                ? 'Убрать из избранного'
                                : 'Добавить в избранное'
                            }
                          >
                            {isCurrentFavorite ? '★' : '☆'}
                          </button>
                        )}
                      </div>

                      {error && !showCorrect && (
                        <div role="status" className="mt-2 text-[13px] text-red-500">
                          {attempts >= 3
                            ? 'Неверно, сейчас покажем верный ответ.'
                            : 'Неверно, попробуй ещё раз.'}
                        </div>
                      )}
                    </div>
                  )}

                  {!hasWords && (
                    <div className="text-sm text-slate-500">
                      В этом эпизоде пока нет слов.
                    </div>
                  )}
                </div>
              </div>
            )}

            <div
              id="blocks-palette-slot"
              className={
                'absolute left-0 right-0 flex items-center justify-end pr-4 md:pr-5 lg:pr-6 transition-opacity duration-300 ' +
                (showPalette ? 'opacity-100' : 'opacity-0 pointer-events-none')
              }
              style={sidePaletteSlotStyle}
            />
          </div>
        </div>

        {/* ПРАВАЯ ОБЛАСТЬ: игровое поле */}
        <div
          className={
            'min-w-0 flex flex-col items-center ' +
            (isNarrowLayout
              ? 'w-full max-w-[540px] px-2'
              : 'flex-1 justify-center lg:justify-start ml-0 lg:ml-0 xl:ml-0 -mt-2 md:-mt-4 lg:-mt-6') +
            (showBoardStage ? '' : ' hidden')
          }
        >
          <BlocksGrid
            roundId={roundId}
            onRoundFinished={handleRoundFinished}
            onRestartRequested={handleRestartRequested}
            onGameOver={handleGameOver}
            initialBestScore={bestScore}
            onBestScoreChange={handleBestScoreChange}
            topActions={topActions}
            answerState={answerState}
            paletteSlotId={paletteSlotId}
            palettePlacement={isNarrowLayout ? 'bottom' : 'side'}
          />
          <div
            id="blocks-palette-slot-mobile"
            className={
              (isNarrowLayout ? 'flex' : 'hidden') +
              ' w-full min-h-[clamp(82px,15vh,140px)] items-center justify-center'
            }
          />
          {isGameOver && (
            <div className="ui-surface-card mt-4 w-full max-w-[388px] overflow-hidden border border-[color-mix(in_srgb,var(--accent)_12%,rgba(148,163,184,0.24))] bg-[linear-gradient(180deg,rgba(255,255,255,0.84)_0%,rgba(255,255,255,0.62)_100%)] px-4 py-4 text-center shadow-[0_12px_30px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur-[18px]">
              <div className="mx-auto inline-flex rounded-full border border-[color-mix(in_srgb,var(--accent)_16%,rgba(148,163,184,0.18))] bg-[color-mix(in_srgb,var(--accent)_8%,white_92%)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:color-mix(in_srgb,var(--accent)_78%,var(--text-primary)_22%)]">
                Что дальше
              </div>
              <div className="mt-3 text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Продолжить
              </div>
              <div className="mx-auto mt-2 max-w-[240px] text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Еще немного практики, и слова начнут узнаваться сами.
              </div>
              <div className="mt-4 grid w-full gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(132px,1fr))]">
                <Link
                  href={`/study/${episodeId ?? 'favorites'}` as Route}
                  className="inline-flex min-h-[40px] min-w-0 items-center justify-center rounded-full border border-[rgba(148,163,184,0.2)] bg-white/68 px-4 text-xs font-semibold text-[var(--text-primary)] shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-[1px] hover:bg-white/82"
                  onClick={() =>
                    trackEvent('open_study', {
                      episode_id: episodeId ?? null,
                      source: 'play_game_over',
                    })}
                >
                  Карточки
                </Link>
                {nextStudyHref && (
                  <Link
                    href={nextStudyHref}
                    className="inline-flex min-h-[40px] min-w-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fb923c_0%,#f97316_100%)] px-4 text-xs font-semibold text-white shadow-[0_14px_32px_rgba(249,115,22,0.24)] transition-all duration-200 hover:-translate-y-[1px] hover:brightness-[1.03]"
                    onClick={() =>
                      trackEvent('start_study_click', {
                        episode_id: nextStudyHref.split('/').pop() ?? null,
                        source: 'play_game_over_next',
                      })}
                  >
                    {nextStudyLabel ?? 'Следующий урок'}
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
