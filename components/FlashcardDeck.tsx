// components/FlashcardDeck.tsx
'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Route } from 'next';
import { pickImageForCard } from '@/lib/imageMap';
import { getSettings } from '@/lib/settings';
import { geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { getEpisodesDataSync } from '@/lib/clientContentCache';
import { trackEvent } from '@/lib/analytics';

type Card = {
  id?: string;
  ge_text: string;
  translit?: string;
  ru_meaning?: string;
  image_url?: string;
  type?: 'word' | 'letter';
  level?: number; // 1–3 сложность (используем, если нет topic)
  topic?: string; // тема фразы (location_movement, questions и т.п.)
};

const LS_FAV = 'deda_fav_ge';
const LS_FIRST_LESSON_HINT = 'deda_ep1_flip_hint_seen';
// конфиг для тем (подписи и описания)
const TOPIC_CONFIG: Record<string, { label: string; description: string }> = {
  location_movement: {
    label: 'Где / Куда',
    description: 'Фразы про местоположение и движение: здесь, там, идём, остановка.',
  },
  questions: {
    label: 'Вопросы',
    description: 'Кто? Что? Где? Когда? Почему? — базовые вопросительные фразы.',
  },
  time: {
    label: 'Время',
    description: 'Сегодня, завтра, вчера, позже — ориентация во времени.',
  },
  daily_actions: {
    label: 'Дело/быт',
    description: 'Повседневные действия: работаю, читаю, готовлю, пользуюсь чем-то.',
  },
  needs_offers: {
    label: 'Хочу / можно',
    description: 'Хочу, могу, можно, помочь, подождать — выражение потребностей.',
  },
  shopping_places: {
    label: 'Магазин / кафе',
    description: 'Цена, открыто ли, очередь, варианты — всё про сервис и покупки.',
  },
  feelings_reactions: {
    label: 'Чувства / реакция',
    description: 'Нравится, помню, понимаю, забыла, правда? супер! — эмоции и мнение.',
  },
  politeness: {
    label: 'Вежливость',
    description: 'Спасибо, пожалуйста, извините, до свидания — вежливые формулы.',
  },
};

function shuffleArr<T>(arr: T[]) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function splitDialogLines(text: string): string[] {
  return String(text || '')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);
}

function insertSoftHyphens(text: string, chunkSize: number) {
  const trimmed = String(text || '').trim();
  if (!trimmed || /\s/.test(trimmed) || trimmed.length <= chunkSize + 2) {
    return trimmed;
  }

  const chars = Array.from(trimmed);
  const parts: string[] = [];

  for (let i = 0; i < chars.length; i += chunkSize) {
    parts.push(chars.slice(i, i + chunkSize).join(''));
  }

  return parts.join('\u00AD');
}

function getMobileTextSizeClass(text: string, kind: 'ge' | 'ru') {
  const trimmed = String(text || '').trim();
  const length = Array.from(trimmed).length;
  const words = trimmed.split(/\s+/).filter(Boolean);
  const maxWordLength = words.reduce(
    (max, word) => Math.max(max, Array.from(word).length),
    0,
  );

  if (kind === 'ge') {
    if (words.length >= 2 && words.length <= 3 && maxWordLength <= 8) {
      return 'max-[640px]:text-[clamp(22px,7.4vw,34px)]';
    }
    if (length >= 34) return 'max-[640px]:text-[clamp(12px,4.1vw,18px)]';
    if (length >= 28) return 'max-[640px]:text-[clamp(14px,4.8vw,22px)]';
    if (length >= 20) return 'max-[640px]:text-[clamp(17px,5.5vw,26px)]';
    if (length >= 14) return 'max-[640px]:text-[clamp(16px,5.1vw,24px)]';
    if (length >= 10) return 'max-[640px]:text-[clamp(15px,4.8vw,22px)]';
    return 'max-[640px]:text-[clamp(22px,7.4vw,34px)]';
  }

  if (length >= 34) return 'max-[640px]:text-[clamp(13px,4.4vw,20px)]';
  if (length >= 24) return 'max-[640px]:text-[clamp(16px,5.1vw,24px)]';
  if (length >= 16) return 'max-[640px]:text-[clamp(19px,6.1vw,28px)]';
  return 'max-[640px]:text-[clamp(20px,6.6vw,30px)]';
}

export default function FlashcardDeck({
  cards,
  lessonTitle,
  episodeId,
  onTopicChange,
  playHref,
  nextStudyHref,
  nextStudyLabel,
}: {
  cards: Card[];
  lessonTitle?: string;
  episodeId?: string;
  onTopicChange?: (topic: string | null) => void;
  playHref?: Route;
  nextStudyHref?: Route | null;
  nextStudyLabel?: string;
}) {
  const [isFavoritesPage, setIsFavoritesPage] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsFavoritesPage(/\/study\/favorites\/?$/.test(window.location.pathname));
  }, []);

  const [idx, setIdx] = useState(0);
  const [progressStep, setProgressStep] = useState(0);
  const [order, setOrder] = useState<number[]>([]);
  const [flipped, setFlipped] = useState(false);

  // фильтр по сложности (используем только если нет topic)
  const [levelFilter, setLevelFilter] = useState<number | null>(null);
  const [levelInfo, setLevelInfo] = useState<number | null>(null);

  // фильтр по теме
  const [topicFilter, setTopicFilter] = useState<string | null>(null);

  const [favMap, setFavMap] = useState<Record<string, true>>({});

  const [showTranslit, setShowTranslit] = useState(false);
  const [transliterationMode, setTransliterationMode] = useState<TransliterationMode>('ru');
  const [revealCount, setRevealCount] = useState(0);
  const [auto, setAuto] = useState(false);
  const [autoSpeedMs, setAutoSpeedMs] = useState(1500);
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [shuffled, setShuffled] = useState(false);
  const [showFlipHint, setShowFlipHint] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || episodeId !== 'ep1') return;
    try {
      if (!localStorage.getItem(LS_FIRST_LESSON_HINT)) {
        setShowFlipHint(true);
      }
    } catch {
      setShowFlipHint(true);
    }
  }, [episodeId]);

  const [brokenImages, setBrokenImages] = useState<Record<string, true>>({});
  const [imageLoadState, setImageLoadState] = useState<Record<string, 'loaded' | 'error'>>({});

  const autoRef = useRef<number | null>(null);
  const speedMenuRef = useRef<HTMLDivElement | null>(null);
  const completionTrackedRef = useRef(false);

  const chipBase = 'ui-pill-chip px-3 text-xs md:text-sm';
  const chipPassive = '';
  const chipActive = '';

  const hasTopics = useMemo(
    () => cards.some(c => !!c.topic),
    [cards],
  );

  const currentLessonLetters = useMemo(() => {
    if (!episodeId || episodeId === 'ep1') return new Set<string>();
    const { lettersByEpisode } = getEpisodesDataSync();
    return new Set(lettersByEpisode[episodeId] ?? []);
  }, [episodeId]);

  const renderLessonLetterHighlight = useCallback(
    (text: string) => {
      if (!text || currentLessonLetters.size === 0) return text;
      return Array.from(text).map((ch, idx) =>
        ch === '\u00AD' ? (
          <span key={`${idx}-shy`}>{ch}</span>
        ) : currentLessonLetters.has(ch) ? (
          <span
            key={`${ch}-${idx}`}
            className="text-[var(--accent)]"
          >
            {ch}
          </span>
        ) : (
          <span key={`${ch}-${idx}`}>{ch}</span>
        ),
      );
    },
    [currentLessonLetters],
  );

  const renderCardText = useCallback(
    (text: string, kind: 'ge' | 'ru') => {
      const prepared =
        kind === 'ge'
          ? insertSoftHyphens(text, 6)
          : insertSoftHyphens(text, 7);

      if (kind === 'ge') {
        return renderLessonLetterHighlight(prepared);
      }

      return prepared;
    },
    [renderLessonLetterHighlight],
  );

  const hasLevels = useMemo(
    () => !hasTopics && cards.some(c => typeof c.level === 'number'),
    [cards, hasTopics],
  );

  const topics = useMemo(() => {
    if (!hasTopics) return [] as string[];
    const set = new Set<string>();
    cards.forEach(c => {
      if (c.topic) set.add(c.topic);
    });
    return Array.from(set);
  }, [cards, hasTopics]);

  // говорим наружу, какая тема выбрана (или null)
  useEffect(() => {
    if (!onTopicChange) return;
    if (!hasTopics) {
      onTopicChange(null);
    } else {
      onTopicChange(topicFilter);
    }
  }, [topicFilter, hasTopics, onTopicChange]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_FAV);
      if (raw) {
        const arr = JSON.parse(raw) as string[];
        const map: Record<string, true> = {};
        arr.forEach(ge => (map[ge] = true));
        setFavMap(map);
      }
    } catch { }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSettings = () => {
      setTransliterationMode(getSettings().transliterationMode);
    };
    syncSettings();
    window.addEventListener('deda:settings-updated', syncSettings as EventListener);
    return () => window.removeEventListener('deda:settings-updated', syncSettings as EventListener);
  }, []);

  const visible = useMemo(() => {
    let base = isFavoritesPage ? cards.filter(c => !!favMap[c.ge_text]) : cards;

    if (hasTopics && topicFilter) {
      base = base.filter(c => c.topic === topicFilter);
    } else if (!hasTopics && hasLevels && levelFilter !== null) {
      base = base.filter(c => (c.level ?? 1) === levelFilter);
    }

    return base;
  }, [cards, favMap, isFavoritesPage, hasTopics, topicFilter, hasLevels, levelFilter]);

  useEffect(() => {
    setOrder(visible.map((_, i) => i));
    setIdx(0);
    setProgressStep(visible.length ? 1 : 0);
    setFlipped(false);
    setShowTranslit(false);
    setRevealCount(0);
    setShuffled(false);
  }, [visible]);

  const card = visible[order[idx]];
  const hasCard = !!card;
  const geDialogLines = splitDialogLines(card?.ge_text || '');
  const ruDialogLines = splitDialogLines(card?.ru_meaning || '');
  const isGeDialog = geDialogLines.length > 1;
  const isRuDialog = ruDialogLines.length > 1;
  const geLength = Array.from(String(card?.ge_text || '').trim()).length;
  const ruLength = Array.from(String(card?.ru_meaning || '').trim()).length;
  const geMobileLayoutClass =
    !isGeDialog && geLength >= 10 && !/\s/.test(card?.ge_text || '')
      ? 'max-[640px]:px-[34px] max-[420px]:px-[38px] max-[640px]:[hyphens:manual] max-[640px]:break-normal'
      : 'max-[640px]:px-[26px]';
  const ruMobileLayoutClass =
    !isRuDialog && ruLength >= 18 && !/\s/.test(card?.ru_meaning || '')
      ? 'max-[640px]:px-[34px] max-[420px]:px-[38px] max-[640px]:[hyphens:manual] max-[640px]:break-normal'
      : 'max-[640px]:px-[26px]';
  const geMobileTextClass = useMemo(
    () => getMobileTextSizeClass(card?.ge_text || '', 'ge'),
    [card?.ge_text],
  );
  const ruMobileTextClass = useMemo(
    () => getMobileTextSizeClass(card?.ru_meaning || '', 'ru'),
    [card?.ru_meaning],
  );
  const cardTranslit = useMemo(() => {
    if (!card) return '';
    if (transliterationMode === 'latin' && card.translit && card.translit.trim()) {
      return card.translit;
    }
    return geTextToHint(card.ge_text, transliterationMode);
  }, [card, transliterationMode]);

  const translitDialogLines = splitDialogLines(
    cardTranslit,
  );
  const cardImageSrc = useMemo(() => {
    if (!card) return null;
    return pickImageForCard(card);
  }, [card]);
  const imageKey = card?.id || card?.ge_text || '';
  const imageStateKey = cardImageSrc && imageKey ? `${imageKey}::${cardImageSrc}` : '';
  const imageState = imageStateKey ? imageLoadState[imageStateKey] : undefined;
  const canAttemptCardImage = !!cardImageSrc && !!imageKey && !brokenImages[imageKey];
  const showCardImage = canAttemptCardImage && imageState === 'loaded';

  const onPrev = useCallback(() => {
    if (!visible.length) return;
    setIdx(i => {
      const wrapped = i <= 0;
      const nextIdx = wrapped ? visible.length - 1 : i - 1;
      setProgressStep(wrapped ? visible.length : nextIdx + 1);
      return nextIdx;
    });
    setFlipped(false);
    setShowTranslit(false);
    setRevealCount(0);
  }, [visible.length]);

  const onNext = useCallback(() => {
    if (!visible.length) return;
    setIdx(i => {
      if (i >= visible.length - 1) {
        setProgressStep(0);
        return 0;
      }
      const nextIdx = i + 1;
      setProgressStep(nextIdx + 1);
      return nextIdx;
    });
    setFlipped(false);
    setShowTranslit(false);
    setRevealCount(0);
  }, [visible.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        if (!hasCard) return;
        e.preventDefault();
        trackEvent('flip_card', {
          episode_id: episodeId ?? null,
          source: 'keyboard',
        });
        setFlipped(f => !f);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext();
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasCard, onNext, onPrev]);

  const persistFav = useCallback((map: Record<string, true>) => {
    try {
      localStorage.setItem(LS_FAV, JSON.stringify(Object.keys(map)));
    } catch { }
  }, []);

  const toggleFav = useCallback(
    (ge: string) => {
      setFavMap(prev => {
        const next = { ...prev };
        const action = next[ge] ? 'remove' : 'add';
        if (next[ge]) delete next[ge];
        else next[ge] = true;
        persistFav(next);
        trackEvent('toggle_favorite', {
          episode_id: episodeId ?? null,
          word: ge,
          source: 'flashcards',
          action,
        });
        return next;
      });
    },
    [episodeId, persistFav],
  );

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
      else if (e.key === ' ') {
        e.preventDefault();
        if (hasCard) {
          trackEvent('flip_card', {
            episode_id: episodeId ?? null,
            source: 'keyboard',
          });
          setFlipped(f => !f);
        }
      } else if (e.key.toLowerCase() === 's' && hasCard && card) {
        toggleFav(card.ge_text);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onPrev, onNext, hasCard, card, toggleFav]);

  useEffect(() => {
    if (!auto || !visible.length) {
      if (autoRef.current !== null) {
        clearInterval(autoRef.current);
        autoRef.current = null;
      }
      return;
    }
    autoRef.current = window.setInterval(() => {
      setIdx(i => {
        const wrapped = i + 1 >= visible.length;
        const nextIdx = wrapped ? 0 : i + 1;
        setProgressStep(wrapped ? 0 : nextIdx + 1);
        return nextIdx;
      });
      setFlipped(false);
      setShowTranslit(false);
      setRevealCount(0);
    }, autoSpeedMs);
    return () => {
      if (autoRef.current !== null) {
        clearInterval(autoRef.current);
        autoRef.current = null;
      }
    };
  }, [auto, visible.length, autoSpeedMs]);

  useEffect(() => {
    try {
      const autoRaw = localStorage.getItem('deda_auto_play');
      setAuto(autoRaw === '1');

      const speedRaw = localStorage.getItem('deda_auto_speed_ms');
      const speedParsed = Number(speedRaw);
      if (speedParsed === 1500 || speedParsed === 2500 || speedParsed === 4000) {
        setAutoSpeedMs(speedParsed);
      }
    } catch { }
    setPrefsHydrated(true);
  }, []);

  useEffect(() => {
    if (!prefsHydrated) return;
    try {
      localStorage.setItem('deda_auto_play', auto ? '1' : '0');
    } catch { }
  }, [auto, prefsHydrated]);

  useEffect(() => {
    if (!prefsHydrated) return;
    try {
      localStorage.setItem('deda_auto_speed_ms', String(autoSpeedMs));
    } catch { }
  }, [autoSpeedMs, prefsHydrated]);

  useEffect(() => {
    if (!prefsHydrated) return;
    setSpeedMenuOpen(false);
  }, [prefsHydrated]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!speedMenuRef.current) return;
      if (!speedMenuRef.current.contains(e.target as Node)) {
        setSpeedMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const hintText = useMemo(() => {
    if (!card) return '';
    const t = (card.ru_meaning || '').trim();
    if (!t) return '';
    const chars = Array.from(t);
    const shownLetters = Math.min(
      revealCount,
      chars.filter(ch => /[A-Za-zА-Яа-яЁёІіЇїЄєҐґ\u0400-\u04FF]/.test(ch)).length,
    );
    let revealedLetters = 0;
    return chars
      .map(ch => {
        const isLetter =
          /[A-Za-zА-Яа-яЁёІіЇїЄєҐґ\u0400-\u04FF]/.test(ch);
        if (!isLetter) return ch;
        if (revealedLetters < shownLetters) {
          revealedLetters += 1;
          return ch;
        }
        return '_';
      })
      .join('');
  }, [card, revealCount]);

  const total = visible.length;
  const counter = total ? `${idx + 1} / ${total}` : '0 / 0';
  const viewedCards = total ? Math.max(progressStep, idx + 1) : 0;
  const sessionProgressPercent = total ? Math.min(100, Math.round((viewedCards / total) * 100)) : 0;
  const cardsRemaining = total ? Math.max(total - viewedCards, 0) : 0;
  useEffect(() => {
    if (cardsRemaining === 0 && total > 0 && !completionTrackedRef.current) {
      completionTrackedRef.current = true;
      trackEvent('complete_study_session', {
        episode_id: episodeId ?? null,
        cards_total: total,
      });
    }
    if (cardsRemaining > 0) {
      completionTrackedRef.current = false;
    }
  }, [cardsRemaining, episodeId, total]);

  const isFav = !!(card && favMap[card.ge_text]);
  const canPrev = hasCard && total > 1;
  const canNext = hasCard && total > 1;
  const playControl =
    'ui-surface-card h-[clamp(32px,9vw,44px)] w-[clamp(32px,9vw,44px)] rounded-full border-0 bg-transparent text-current opacity-100 transition-all duration-200 ease-out hover:scale-[1.05] active:scale-[0.97] flex items-center justify-center text-[clamp(18px,4.8vw,29px)] font-light leading-none';
  const shuffleControl =
    'ui-surface-card h-[clamp(32px,9vw,44px)] w-[clamp(32px,9vw,44px)] rounded-full border-0 bg-transparent text-current opacity-100 transition-all duration-200 ease-out hover:scale-[1.05] active:scale-[0.97] flex items-center justify-center text-[clamp(20px,5.1vw,31px)] font-light leading-none';
  const navLikeMiniControl =
    'ui-ghost-icon inline-flex items-center justify-center border-0 bg-transparent text-[var(--text-primary)] shadow-none transition-all duration-200 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';
  const speedOptions = [
    { value: 1500, label: '1.5x' },
    { value: 2500, label: '2.5x' },
    { value: 4000, label: '4x' },
  ] as const;
  const currentSpeedLabel = speedOptions.find(o => o.value === autoSpeedMs)?.label ?? '1.5x';

  const renderLevelDescription = (lvl: number | null) => {
    if (lvl === 1) {
      return 'L1 — супербазовые фразы: короткие, без сложной грамматики.';
    }
    if (lvl === 2) {
      return 'L2 — простые фразы: полные предложения с объектами и обстоятельствами.';
    }
    if (lvl === 3) {
      return 'L3 — фразы посложнее: обобщения, эмоции, более длинные конструкции.';
    }
    return '';
  };

  const dismissFlipHint = useCallback(() => {
    setShowFlipHint(false);
    if (typeof window === 'undefined' || episodeId !== 'ep1') return;
    try {
      localStorage.setItem(LS_FIRST_LESSON_HINT, '1');
    } catch { }
  }, [episodeId]);

  return (
    <div className="flashcard-screen-root relative w-full min-w-0">
      {/* Верх: счётчик и заголовок */}
      <div className="mb-1 flex w-full flex-col items-center justify-center gap-1.5">
        <div className="w-full max-w-[860px] px-3 sm:px-4 md:px-0">
          <div className="flashcard-counter text-center text-xs max-[900px]:text-[11px] tracking-wide text-[var(--text-secondary)] opacity-70">
            {counter}
          </div>
          <div className="mx-auto mt-2 h-1.5 w-full max-w-[320px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--button-hover)_76%,transparent)] max-[640px]:w-[80%]">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent),#f6ad55)] transition-all duration-300"
              style={{ width: `${sessionProgressPercent}%` }}
            />
          </div>
        </div>

        {/* Фильтр по темам, если есть topic */}
        {hasTopics && (
          <>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <button
                className={`${chipBase} ${topicFilter === null ? chipActive : chipPassive}`}
                data-active={topicFilter === null}
                onClick={() => {
                  setTopicFilter(null);
                  setLevelFilter(null);
                  setLevelInfo(null);
                }}
              >
                Все
              </button>
              {topics.map(topic => {
                const cfg = TOPIC_CONFIG[topic];
                return (
                  <button
                    key={topic}
                    className={`${chipBase} ${topicFilter === topic ? chipActive : chipPassive}`}
                    data-active={topicFilter === topic}
                    onClick={() => {
                      setTopicFilter(prev => (prev === topic ? null : topic));
                      setLevelFilter(null);
                      setLevelInfo(null);
                    }}
                  >
                    {cfg?.label ?? topic}
                  </button>
                );
              })}
            </div>
            {topicFilter && (
              <div className="mt-1 max-w-xl text-center text-[11px] md:text-xs text-[var(--text-secondary)]">
                {TOPIC_CONFIG[topicFilter]?.description ?? 'Фразы по выбранной теме.'}
              </div>
            )}
          </>
        )}

        {/* Фильтр по уровню сложности — только если нет тем, но есть level */}
        {!hasTopics && hasLevels && (
          <>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <button
                className={`${chipBase} ${levelFilter === null ? chipActive : chipPassive}`}
                data-active={levelFilter === null}
                onClick={() => {
                  setLevelFilter(null);
                  setLevelInfo(null);
                }}
              >
                Все
              </button>
              {[1, 2, 3].map(lvl => (
                <button
                  key={lvl}
                  className={`${chipBase} ${levelFilter === lvl ? chipActive : chipPassive}`}
                  data-active={levelFilter === lvl}
                  onClick={() => {
                    setLevelFilter(prev => (prev === lvl ? null : lvl));
                    setLevelInfo(prev => (prev === lvl ? null : lvl));
                  }}
                >
                  L{lvl}
                </button>
              ))}
            </div>
            {levelInfo !== null && (
              <div className="mt-1 max-w-xl text-center text-[11px] md:text-xs text-[var(--text-secondary)]">
                {renderLevelDescription(levelInfo)}
              </div>
            )}
          </>
        )}
      </div>

      {/* Карточка */}
      <div className="flashcard-stage relative mx-auto flex w-full max-w-[900px] flex-col items-center justify-center px-[clamp(14px,3.6vw,40px)] pt-[clamp(8px,1.4vh,18px)] pb-[clamp(24px,4vh,44px)]">
        <div className="flashcard-card-shell relative mx-auto">
          {canPrev && (
            <button
              onClick={e => {
                e.stopPropagation();
                onPrev();
              }}
              className="flashcard-nav-arrow flashcard-nav-arrow--outside absolute top-1/2 z-20 hidden -translate-y-1/2 min-[1201px]:inline-flex items-center justify-center h-13 w-13 rounded-full border-0 bg-transparent text-[var(--text-secondary)] shadow-none transition-all duration-150 ease-out hover:scale-[1.04] active:scale-[0.98]"
              style={{ left: '-54px' }}
              title="Назад"
              aria-label="Назад"
            >
              <svg className="block -scale-x-100 mx-auto" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {canNext && (
            <button
              onClick={e => {
                e.stopPropagation();
                onNext();
              }}
              className="flashcard-next-btn flashcard-nav-arrow flashcard-nav-arrow--outside absolute top-1/2 z-20 hidden -translate-y-1/2 min-[1201px]:inline-flex items-center justify-center h-13 w-13 rounded-full border-0 bg-transparent text-[var(--text-secondary)] shadow-none transition-all duration-150 ease-out hover:scale-[1.04] active:scale-[0.98]"
              style={{ right: '-54px' }}
              title="Вперёд"
              aria-label="Вперёд"
            >
              <svg className="block mx-auto" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          <div
            className={`flashcard-main-card group relative z-10 mx-auto cursor-pointer rounded-[30px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] ${
              flipped ? 'flashcard-main-card--flipped' : ''
            }`}
            onClick={() => {
              if (!hasCard) return;
              trackEvent('flip_card', {
                episode_id: episodeId ?? null,
                source: 'card_click',
              });
              setFlipped(f => !f);
            }}
            role="button"
            tabIndex={0}
            aria-pressed={flipped}
            aria-label={
              flipped
                ? 'Показан перевод. Нажми, чтобы вернуться к слову.'
                : 'Карточка со словом. Нажми, чтобы увидеть перевод.'
            }
            onKeyDown={e => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                if (hasCard) {
                  trackEvent('flip_card', {
                    episode_id: episodeId ?? null,
                    source: 'card_keydown',
                  });
                  setFlipped(f => !f);
                }
              }
            }}
          >
          {canPrev && (
            <button
              onClick={e => {
                e.stopPropagation();
                onPrev();
              }}
              className="flashcard-nav-arrow flashcard-nav-arrow--inside absolute left-[-52px] top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-[var(--text-secondary)] shadow-none transition-all duration-150 ease-out hover:scale-[1.04] active:scale-[0.98] max-[640px]:left-2 max-[640px]:h-10 max-[640px]:w-10 max-[640px]:bg-white/92 max-[640px]:text-[var(--text-primary)] max-[640px]:shadow-[0_8px_18px_rgba(15,23,42,0.12)] min-[1201px]:hidden"
              title="Назад"
              aria-label="Назад"
            >
              <svg className="block -scale-x-100 mx-auto" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {canNext && (
            <button
              onClick={e => {
                e.stopPropagation();
                onNext();
              }}
              className="flashcard-next-btn flashcard-nav-arrow flashcard-nav-arrow--inside absolute right-[-52px] top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-[var(--text-secondary)] shadow-none transition-all duration-150 ease-out hover:scale-[1.04] active:scale-[0.98] max-[640px]:right-2 max-[640px]:h-10 max-[640px]:w-10 max-[640px]:bg-white/92 max-[640px]:text-[var(--text-primary)] max-[640px]:shadow-[0_8px_18px_rgba(15,23,42,0.12)] min-[1201px]:hidden"
              title="Вперёд"
              aria-label="Вперёд"
            >
              <svg className="block mx-auto" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {hasCard && (
            <>
              {/* Подсказка */}
              <button
                className={`flashcard-hint-btn flashcard-secondary-label flashcard-top-muted flashcard-mini-btn group absolute left-[clamp(20px,2vw,26px)] top-[clamp(12px,1.4vw,16px)] z-10 h-8 px-2 text-[11px] md:text-xs ${navLikeMiniControl}`}
                onClick={e => {
                  e.stopPropagation();
                  const t = (card?.ru_meaning || '').trim();
                  if (!t) return;
                  trackEvent('open_hint', {
                    episode_id: episodeId ?? null,
                    word: card?.ge_text ?? null,
                    source: 'flashcards',
                  });
                  const lettersTotal = Array.from(t).filter(ch =>
                    /[A-Za-zА-Яа-яЁёІіЇїЄєҐґ\u0400-\u04FF]/.test(ch),
                  ).length;
                  setRevealCount(c => Math.min(lettersTotal, c + 1));
                }}
                onContextMenu={e => {
                  e.preventDefault();
                  setRevealCount(0);
                }}
                title="Показать перевод"
                aria-label={revealCount > 0 ? `Подсказка: ${hintText}` : 'Открыть подсказку к переводу'}
                aria-pressed={revealCount > 0}
              >
                <span className="text-[13px] leading-none">💡</span>
                {revealCount === 0 ? (
                  <span className="flashcard-hint-label ml-1 max-[640px]:hidden">подсказка</span>
                ) : (
                  <span className="flashcard-hint-value ml-1 max-[640px]:hidden">{hintText}</span>
                )}
              </button>

              {/* Справа сверху: избранное, транслит */}
              <div className="absolute right-[clamp(20px,2vw,26px)] top-[clamp(12px,1.4vw,16px)] z-10 flex items-center gap-2">
                <button
                  className={`flashcard-top-muted flashcard-mini-btn h-8 w-8 text-[12px] ${navLikeMiniControl}`}
                  onClick={e => {
                    e.stopPropagation();
                    setShowFlipHint(v => !v);
                  }}
                  title="Как пользоваться"
                  aria-label={showFlipHint ? 'Скрыть инструкцию по карточке' : 'Показать инструкцию по карточке'}
                  aria-pressed={showFlipHint}
                >
                  ?
                </button>
                <button
                  className={`flashcard-favorite-btn flashcard-top-muted flashcard-mini-btn h-8 w-8 text-[13px] ${navLikeMiniControl}`}
                  onClick={e => {
                    e.stopPropagation();
                    toggleFav(card.ge_text);
                  }}
                  title={isFav ? 'Убрать из избранного' : 'В избранное'}
                  aria-label={isFav ? 'Убрать слово из избранного' : 'Добавить слово в избранное'}
                  aria-pressed={isFav}
                >
                  {isFav ? '⭐' : '☆'}
                </button>
                <button
                  className={`flashcard-top-muted flashcard-mini-btn flashcard-translit-btn h-8 min-w-8 px-2 text-[10px] md:text-[11px] ${navLikeMiniControl}`}
                  onClick={e => {
                    e.stopPropagation();
                    setShowTranslit(v => !v);
                  }}
                  title="Показать чтение"
                  aria-label={showTranslit ? 'Скрыть произношение слова' : 'Показать произношение слова'}
                  aria-pressed={showTranslit}
                >
                  Aa
                </button>
              </div>

            </>
          )}

          {/* Контент */}
          <div className="flashcard-content grid h-full w-full select-none place-items-center text-center">
            {!hasCard ? (
              <div className="text-[var(--text-secondary)]">
                {isFavoritesPage
                  ? 'Нет отмеченных карточек'
                  : 'Нет карточек'}
              </div>
            ) : !flipped ? (
              <div key={`front-${idx}`} className="flex -translate-y-[14px] flex-col items-center justify-center gap-3">
                <div
                  className={`flashcard-ge-text mx-auto w-full max-w-[20ch] max-[640px]:max-w-full whitespace-normal break-normal text-[clamp(34px,5vw,56px)] ${geMobileTextClass} ${geMobileLayoutClass} leading-[1.12] text-slate-800`}
                  style={{
                    fontFamily:
                      "'Noto Sans Georgian','DejaVu Sans',system-ui,sans-serif",
                  }}
                >
                  {isGeDialog ? (
                    <div className="flex flex-col items-center gap-2">
                      {geDialogLines.map((line, lineIdx) => (
                        <div
                          key={`${line}-${lineIdx}`}
                          className={`flashcard-dialog-line ${
                            lineIdx === 0 ? 'flashcard-dialog-line--question' : 'flashcard-dialog-line--answer'
                          }`}
                        >
                          {renderLessonLetterHighlight(line)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    renderCardText(card.ge_text, 'ge')
                  )}
                </div>
                {showTranslit && (
                  <div className="mb-2 max-[640px]:mb-4 max-[460px]:mb-5 text-[clamp(16px,2vw,22px)] text-emerald-600/90">
                    {isGeDialog && translitDialogLines.length > 1 ? (
                      <div className="flex flex-col items-center gap-1.5">
                        {translitDialogLines.map((line, lineIdx) => (
                          <div
                            key={`${line}-${lineIdx}`}
                            className={`flashcard-dialog-line ${
                              lineIdx === 0 ? 'flashcard-dialog-line--question' : 'flashcard-dialog-line--answer'
                            }`}
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    ) : (
                      cardTranslit
            )}
          </div>
        )}
      </div>
    ) : (
      <div key={`back-${idx}`} className="flex -translate-y-[14px] flex-col items-center justify:center gap-3">
        <div className={`flashcard-ru-text mx-auto w-full max-w-[20ch] max-[640px]:max-w-full whitespace-normal break-normal text-[clamp(30px,5vw,48px)] ${ruMobileTextClass} ${ruMobileLayoutClass} leading-tight text-[var(--text-primary)]`}>
          {isRuDialog ? (
            <div className="flex flex-col items-center gap-1.5">
              {ruDialogLines.map((line, lineIdx) => (
                <div
                          key={`${line}-${lineIdx}`}
                          className={`flashcard-dialog-line ${
                            lineIdx === 0 ? 'flashcard-dialog-line--question' : 'flashcard-dialog-line--answer'
                          }`}
                        >
                          {line}
                        </div>
                      ))}
                    </div>
                  ) : (
                    renderCardText(card.ru_meaning || '—', 'ru')
                  )}
                </div>
              </div>
            )}
          </div>

            <div
              className="flashcard-corner-fold pointer-events-none absolute bottom-[clamp(12px,1.8vw,18px)] right-[clamp(16px,1.8vw,22px)] z-10"
              aria-hidden="true"
            />

          </div>
        </div>

        {showFlipHint && hasCard && (
          <div className="ui-surface-card mt-3 flex w-full max-w-[420px] items-center justify-between gap-3 px-3.5 py-3 text-left text-[11px] text-[var(--text-secondary)] [@media(max-width:640px)]:mt-2.5 [@media(max-width:640px)]:flex-col [@media(max-width:640px)]:items-stretch [@media(max-width:640px)]:gap-2">
            <span className="leading-relaxed">
              Попробуй прочитать слово. Нажми на карточку, чтобы проверить себя. <strong>Aa</strong> показывает произношение, <strong>☆</strong> сохраняет слово, а <strong>💡</strong> открывает подсказку.
            </span>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                dismissFlipHint();
              }}
              className="inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white/88 px-4 text-[11px] font-semibold text-[var(--text-primary)] shadow-[0_6px_14px_rgba(15,23,42,0.06)] transition-all duration-200 hover:bg-white hover:shadow-[0_10px_22px_rgba(15,23,42,0.08)] [@media(max-width:640px)]:w-full"
            >
              Понятно
            </button>
          </div>
        )}

        {/* Controls: below card, centered by the card wrapper */}
        <div className="flashcard-controls-wrap relative h-[clamp(31px,7.2vw,56px)] min-w-0">
          <div className="flashcard-cat-inline pointer-events-none absolute z-[20] select-none max-[640px]:hidden">
            <Image
              src="/images/deda-cat_2.png"
              alt="Deda cat"
              width={160}
              height={107}
              priority
              className="flashcard-cat drop-shadow-[0_2px_8px_rgba(15,23,42,0.06)]"
              style={{ filter: 'saturate(0.9) brightness(1)' }}
            />
          </div>

          <div className="flashcard-controls-compact absolute left-1/2 top-1/2 inline-flex h-[clamp(31px,7.2vw,56px)] -translate-x-1/2 -translate-y-1/2 items-center gap-[clamp(22px,6vw,40px)] max-[640px]:rounded-full max-[640px]:bg-white/72 max-[640px]:px-4 max-[640px]:shadow-[0_10px_24px_rgba(15,23,42,0.08)]">
            <button
              onClick={() => {
                setShuffled(s => {
                  const next = !s;
                  setOrder(next ? shuffleArr(order) : visible.map((_, i) => i));
                  return next;
                });
              }}
              className={`flashcard-shuffle-btn ${shuffleControl}`}
              title="Перемешать"
              aria-pressed={shuffled}
            >
              <span className="relative inline-flex h-full w-full items-center justify-center">
                <span>⇄</span>
              </span>
            </button>

            <button
              onClick={() => setAuto(a => !a)}
              className={`flashcard-play-btn ${playControl}`}
              title="Автопрокрутка"
              aria-pressed={auto}
            >
              {auto ? (
                <span className="inline-flex h-[0.54em] items-center gap-[4px]" aria-hidden="true">
                  <span className="block h-full w-[4px] rounded-full bg-current" />
                  <span className="block h-full w-[4px] rounded-full bg-current" />
                </span>
              ) : (
                <span
                  className="flashcard-play-triangle inline-block translate-x-[1px]"
                  aria-hidden="true"
                />
              )}
            </button>

            <div className="relative flex items-center justify-center max-[640px]:hidden" ref={speedMenuRef}>
              <button
                type="button"
                onClick={() => setSpeedMenuOpen(v => !v)}
                className="flashcard-speed-btn ui-ghost-icon h-[clamp(32px,9vw,44px)] min-w-0 rounded-full border-0 bg-transparent px-[clamp(8px,1.4vw,12px)] text-[clamp(11px,2.5vw,13px)] leading-none font-medium text-current outline-none transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] focus:outline-none"
                aria-label="Скорость автопрокрутки"
                title={`Скорость: ${currentSpeedLabel}`}
                aria-haspopup="menu"
                aria-expanded={speedMenuOpen}
              >
                {currentSpeedLabel}
              </button>
              {speedMenuOpen && (
                <div className="ui-surface-card absolute left-1/2 top-full mt-2 z-30 flex min-w-[84px] -translate-x-1/2 flex-col items-stretch gap-1 p-1.5">
                  {speedOptions.map(option => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setAutoSpeedMs(option.value);
                        setSpeedMenuOpen(false);
                      }}
                      title={`Установить скорость ${option.label}`}
                      className={`flashcard-speed-option rounded-full min-w-0 px-2.5 py-1 text-center text-[11px] leading-none transition-all duration-150 active:scale-[0.99] ${
                        autoSpeedMs === option.value
                          ? 'bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] font-semibold text-[color:color-mix(in_srgb,var(--accent)_78%,var(--text-primary)_22%)]'
                          : 'text-current hover:bg-[color-mix(in_srgb,var(--button-hover)_72%,transparent)]'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {total > 0 && cardsRemaining === 0 && (
          <div className="ui-surface-card mt-5 w-full max-w-[440px] overflow-hidden border border-[color-mix(in_srgb,var(--accent)_12%,rgba(148,163,184,0.24))] bg-[linear-gradient(180deg,rgba(255,255,255,0.82)_0%,rgba(255,255,255,0.62)_100%)] px-4 py-4 text-center shadow-[0_20px_44px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.65)] backdrop-blur-[18px] [@media(max-width:640px)]:mt-4 [@media(max-width:640px)]:px-3.5">
            <div className="mx-auto inline-flex rounded-full border border-[color-mix(in_srgb,var(--accent)_16%,rgba(148,163,184,0.18))] bg-[color-mix(in_srgb,var(--accent)_8%,white_92%)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:color-mix(in_srgb,var(--accent)_78%,var(--text-primary)_22%)]">
              Урок завершён
            </div>
            <div className="mt-3 text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Все карточки просмотрены
            </div>
            <div className="mx-auto mt-2 max-w-[280px] text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {nextStudyHref
                ? 'Можно закрепить слова в игре, повторить карточки или перейти дальше.'
                : 'Можно закрепить слова в игре или повторить карточки в удобном темпе.'}
            </div>
            <div className="mt-4 grid w-full gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(132px,1fr))]">
              <button
                type="button"
                onClick={() => {
                  setIdx(0);
                  setProgressStep(total ? 1 : 0);
                  setFlipped(false);
                  setShowTranslit(false);
                  setRevealCount(0);
                }}
                className="inline-flex min-h-[40px] min-w-[142px] items-center justify-center rounded-full border border-[rgba(148,163,184,0.2)] bg-white/68 px-4 text-xs font-semibold text-[var(--text-primary)] shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-[1px] hover:bg-white/82"
              >
                Повторить карточки
              </button>
              {nextStudyHref && (
                <Link
                  href={nextStudyHref}
                  className="inline-flex min-h-[40px] min-w-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--accent)_18%,rgba(148,163,184,0.18))] bg-[color-mix(in_srgb,var(--accent)_10%,white_90%)] px-4 text-xs font-semibold text-[color:color-mix(in_srgb,var(--accent)_78%,var(--text-primary)_22%)] shadow-[0_12px_28px_rgba(249,115,22,0.08)] transition-all duration-200 hover:-translate-y-[1px] hover:bg-[color-mix(in_srgb,var(--accent)_14%,white_86%)]"
                  onClick={() =>
                    trackEvent('start_study_click', {
                      episode_id: nextStudyHref.split('/').pop() ?? null,
                      source: 'study_complete_next',
                    })}
                >
                  {nextStudyLabel ?? 'Следующий урок'}
                </Link>
              )}
              {playHref && (
                <Link
                  href={playHref}
                  className="inline-flex min-h-[40px] min-w-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fb923c_0%,#f97316_100%)] px-4 text-xs font-semibold text-white shadow-[0_14px_32px_rgba(249,115,22,0.24)] transition-all duration-200 hover:-translate-y-[1px] hover:brightness-[1.03]"
                  onClick={() =>
                    trackEvent('start_play_click', {
                      episode_id: episodeId ?? null,
                      source: 'study_complete',
                    })}
                >
                  Перейти в игру
                </Link>
              )}
            </div>
            <Link
              href="/lessons"
              className="mt-3 inline-flex min-h-[36px] items-center justify-center px-3 text-xs font-medium text-[var(--text-secondary)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:decoration-current"
            >
              Вернуться к урокам
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
