// components/FlashcardDeck.tsx
'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import DiscoverySignal from './DiscoverySignal';
import type { Route } from 'next';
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
  const [translationVisible, setTranslationVisible] = useState(false);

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
    setTranslationVisible(false);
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
  const onPrev = useCallback(() => {
    if (!visible.length) return;
    setIdx(i => {
      const wrapped = i <= 0;
      const nextIdx = wrapped ? visible.length - 1 : i - 1;
      setProgressStep(wrapped ? visible.length : nextIdx + 1);
      return nextIdx;
    });
    setTranslationVisible(false);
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
    setTranslationVisible(false);
    setShowTranslit(false);
    setRevealCount(0);
  }, [visible.length]);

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
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); onPrev(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); onNext(); }
      else if (e.key === ' ') {
        e.preventDefault();
        if (hasCard) {
          trackEvent('toggle_card_translation', {
            episode_id: episodeId ?? null,
            source: 'keyboard',
          });
          setTranslationVisible(f => !f);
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
      setTranslationVisible(false);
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
  const speedOptions = [
    { value: 1500, label: '1,5 с' },
    { value: 2500, label: '2,5 с' },
    { value: 4000, label: '4 с' },
  ] as const;
  const currentSpeedLabel = speedOptions.find(o => o.value === autoSpeedMs)?.label ?? '1,5 с';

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
  }, []);

  return (
    <div className="flashcard-screen-root relative w-full min-w-0" onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'ArrowLeft') onPrev(); else onNext();
      } else if (event.key.toLowerCase() === 's' && hasCard) {
        event.preventDefault();
        event.stopPropagation();
        toggleFav(card.ge_text);
      }
    }}>
      {/* Верх: счётчик и заголовок */}
      <div className="mb-1 flex w-full flex-col items-center justify-center gap-1.5">
        <div className="w-full max-w-[860px] px-3 sm:px-4 md:px-0">
          <div className="flashcard-counter text-center text-xs max-[900px]:text-[11px] tracking-wide text-[var(--text-secondary)] opacity-70">
            {counter}
          </div>
          <div className="flashcard-progress" role="progressbar" aria-label="Просмотр карточек" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(sessionProgressPercent)}>
            <div
              className="flashcard-progress-fill"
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

      <div className="paired-study-stage">
        {hasCard && (
          <div className="paired-study-toolbar" role="group" aria-label="Помощь с карточкой">
            <button type="button" onClick={() => setShowTranslit(value => !value)} aria-pressed={showTranslit} aria-label="Показать чтение">Aa <span>Чтение</span></button>
            <button type="button" onClick={() => {
              const meaning = (card.ru_meaning || '').trim();
              if (!meaning) return;
              trackEvent('open_hint', { episode_id: episodeId ?? null, word: card.ge_text, source: 'flashcards' });
              const letters = Array.from(meaning).filter(ch => /[A-Za-zА-Яа-яЁёІіЇїЄєҐґ\u0400-\u04FF]/.test(ch)).length;
              setRevealCount(count => Math.min(letters, count + 1));
            }} onContextMenu={event => { event.preventDefault(); setRevealCount(0); }} aria-label="Открыть букву перевода" disabled={translationVisible}>Подсказка</button>
            <button type="button" className="paired-study-favorite" onClick={() => toggleFav(card.ge_text)} aria-label={isFav ? 'Убрать из избранного' : 'В избранное'} aria-pressed={isFav}><span aria-hidden="true">{isFav ? '★' : '☆'}</span></button>
            <button type="button" onClick={() => setShowFlipHint(value => !value)} aria-label="Как пользоваться" aria-expanded={showFlipHint}>?</button>
          </div>
        )}

        {hasCard ? (
          <div className="paired-study-cards" role="group" aria-label="Слово и перевод">
            <section className="paired-study-face paired-study-source" aria-label="Грузинский текст">
              <span className="paired-study-caption">По-грузински</span>
              <div className="paired-study-face-content">
                <div lang="ka" className={`paired-study-ge ${geLength >= 24 ? 'is-long' : ''}`}>
                  {isGeDialog ? geDialogLines.map((line, lineIndex) => <p key={lineIndex}>{renderLessonLetterHighlight(line)}</p>) : renderCardText(card.ge_text, 'ge')}
                </div>
                {showTranslit && <div className="paired-study-translit">{isGeDialog && translitDialogLines.length > 1 ? translitDialogLines.map((line, lineIndex) => <p key={lineIndex}>{line}</p>) : cardTranslit}</div>}
              </div>
              <span className="paired-study-face-note">Прочитай вслух</span>
            </section>
            <button type="button" className={`paired-study-face paired-study-translation ${translationVisible ? 'is-revealed' : ''}`} aria-label={`${translationVisible ? 'Скрыть' : 'Показать'} перевод: ${card.ge_text}`} aria-expanded={translationVisible} onClick={() => {
              trackEvent('toggle_card_translation', { episode_id: episodeId ?? null, source: 'card_click', revealed: !translationVisible });
              setTranslationVisible(value => !value);
            }}>
              <span className="paired-study-caption">{translationVisible ? <DiscoverySignal/> : 'Перевод'}</span>
              <span className="paired-study-face-content">
                {translationVisible ? <span className={`paired-study-ru ${ruLength >= 30 ? 'is-long' : ''}`}>{isRuDialog ? ruDialogLines.map((line, lineIndex) => <span className="paired-study-dialog-line" key={lineIndex}>{line}</span>) : renderCardText(card.ru_meaning || '—', 'ru')}</span> : <>
                  {revealCount > 0 ? <span className="paired-study-hint">{hintText}</span> : <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>}
                  <span className="paired-study-reveal-label">Показать перевод</span>
                </>}
              </span>
              <span className="paired-study-face-note">{translationVisible ? 'Нажми, чтобы скрыть' : 'Сначала попробуй прочитать'}</span>
            </button>
          </div>
        ) : (
          <div className="paired-study-empty flashcard-empty">
            <h2>{isFavoritesPage ? 'В избранном пока пусто.' : 'В этом наборе пока нет карточек.'}</h2>
            <p>Нажми на звёздочку в карточке урока, чтобы вернуться к ней здесь.</p>
            <Link className="ui-button ui-button-secondary" href="/lessons">Выбрать урок →</Link>
          </div>
        )}

        {showFlipHint && hasCard && <div className="paired-study-help">
          <p>Прочитай текст слева. Нажми на карточку справа, чтобы открыть перевод. «Aa» покажет чтение, а «Подсказка» откроет перевод по буквам.</p>
          <button type="button" onClick={dismissFlipHint}>Понятно</button>
        </div>}

        {hasCard && <div className="paired-study-footer">
          <button type="button" className="paired-study-nav" onClick={onPrev} disabled={!canPrev} aria-label="Назад"><span aria-hidden="true">←</span> Назад</button>
          <div className="paired-study-playback" role="group" aria-label="Порядок и скорость карточек">
            <button type="button" onClick={() => {
              const next = !shuffled;
              setShuffled(next);
              setOrder(next ? shuffleArr(order) : visible.map((_, index) => index));
              setIdx(0);
              setProgressStep(total ? 1 : 0);
              setTranslationVisible(false);
              setShowTranslit(false);
              setRevealCount(0);
            }} aria-label="Перемешать" aria-pressed={shuffled}>⇄</button>
            <button type="button" onClick={() => setAuto(value => !value)} aria-label={auto ? 'Остановить автопрокрутку' : 'Автопрокрутка'} aria-pressed={auto}>{auto ? <span aria-hidden="true">Ⅱ</span> : <span className="flashcard-play-triangle" aria-hidden="true"/>}</button>
            <div className="paired-study-speed" ref={speedMenuRef}>
              <button type="button" onClick={() => setSpeedMenuOpen(value => !value)} aria-label="Интервал автопрокрутки" aria-expanded={speedMenuOpen}>{currentSpeedLabel}</button>
              {speedMenuOpen && <div className="paired-study-speed-menu">
                {speedOptions.map(option => <button type="button" key={option.value} onClick={() => { setAutoSpeedMs(option.value); setSpeedMenuOpen(false); }} aria-pressed={autoSpeedMs === option.value}>{option.label}</button>)}
              </div>}
            </div>
          </div>
          <button type="button" className="paired-study-nav" onClick={onNext} disabled={!canNext} aria-label="Вперёд">Дальше <span aria-hidden="true">→</span></button>
        </div>}
        {hasCard && <p className="paired-study-keyboard">← → — карточки · Пробел — перевод · S — в избранное</p>}

        {total > 0 && cardsRemaining === 0 && (
          <div className="learning-completion ui-surface-card mt-5 w-full max-w-[440px] overflow-hidden px-4 py-4 text-center">
            <div className="mx-auto inline-flex rounded-full border border-[color-mix(in_srgb,var(--accent)_16%,rgba(148,163,184,0.18))] bg-[color-mix(in_srgb,var(--accent)_8%,white_92%)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:color-mix(in_srgb,var(--accent)_78%,var(--text-primary)_22%)]">
              Сессия завершена
            </div>
            <div className="mt-3 text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Карточки просмотрены
            </div>
            <div className="mx-auto mt-2 max-w-[280px] text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {nextStudyHref
                ? 'Сделай еще шаг, и чтение станет проще.'
                : 'Повтори сейчас, чтобы запомнилось лучше.'}
            </div>
            <div className="mt-4 grid w-full gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(132px,1fr))]">
              <button
                type="button"
                onClick={() => {
                  setIdx(0);
                  setProgressStep(total ? 1 : 0);
                  setTranslationVisible(false);
                  setShowTranslit(false);
                  setRevealCount(0);
                }}
                className="ui-button ui-button-secondary"
              >
                Повторить сначала
              </button>
              {nextStudyHref && (
                <Link
                  href={nextStudyHref}
                  className="ui-button ui-button-secondary"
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
                  className="ui-button ui-button-primary"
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
          </div>
        )}
      </div>
    </div>
  );
}
