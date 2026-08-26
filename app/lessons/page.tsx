'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, type TransliterationMode } from '@/lib/transliteration';
import { getEpisodesDataCached, getEpisodesDataSync } from '@/lib/clientContentCache';
import { playLetterAudio } from '@/lib/playLetterAudio';
import { trackEvent } from '@/lib/analytics';
import {
  loadProgressMapCached,
  getLocalProgress,
  type ProgressMap,
} from '@/lib/supabase';

type Ep = { id: string; title: string; best?: number };
type LessonStatus = 'mastered' | 'almost' | 'current' | 'locked';
type AlphabetLetterStatus = LessonStatus | 'unknown';
const ALPHABET_STATUS_CACHE_KEY = 'deda:alphabet-letter-status-cache:v1';
const LOCKED_LESSON_TOOLTIP_DELAY_MS = 240;
const FAVORITES_KEY = 'deda_fav_ge';
const OLD_FAVORITES_KEY = 'deda_favorite_words';

function pluralizeRu(count: number, forms: [string, string, string]) {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 14) return forms[2];
  if (last === 1) return forms[0];
  if (last >= 2 && last <= 4) return forms[1];
  return forms[2];
}

function formatRuCount(count: number, forms: [string, string, string]) {
  return `${count} ${pluralizeRu(count, forms)}`;
}

const GEORGIAN_ALPHABET = [
  'ა', 'ბ', 'გ', 'დ', 'ე', 'ვ', 'ზ', 'თ', 'ი', 'კ', 'ლ',
  'მ', 'ნ', 'ო', 'პ', 'ჟ', 'რ', 'ს', 'ტ', 'უ', 'ფ', 'ქ',
  'ღ', 'ყ', 'შ', 'ჩ', 'ც', 'ძ', 'წ', 'ჭ', 'ხ', 'ჯ', 'ჰ',
];

const GEORGIAN_ALPHABET_ROWS = [
  GEORGIAN_ALPHABET.slice(0, 6),
  GEORGIAN_ALPHABET.slice(6, 12),
  GEORGIAN_ALPHABET.slice(12, 18),
  GEORGIAN_ALPHABET.slice(18, 24),
  GEORGIAN_ALPHABET.slice(24, 30),
  GEORGIAN_ALPHABET.slice(30),
];

const geLetterName: Record<string, string> = {
  'ა': 'ანი',
  'ბ': 'ბანი',
  'გ': 'განი',
  'დ': 'დონი',
  'ე': 'ენი',
  'ვ': 'ვინი',
  'ზ': 'ზენი',
  'თ': 'თანი',
  'ი': 'ინი',
  'კ': 'კანი',
  'ლ': 'ლასი',
  'მ': 'მანი',
  'ნ': 'ნარი',
  'ო': 'ონი',
  'პ': 'პარი',
  'ჟ': 'ჟანი',
  'რ': 'რაე',
  'ს': 'სანი',
  'ტ': 'ტარი',
  'უ': 'უნი',
  'ფ': 'ფარი',
  'ქ': 'ქანი',
  'ღ': 'ღანი',
  'ყ': 'ყარი',
  'შ': 'შინი',
  'ჩ': 'ჩინი',
  'ც': 'ცანი',
  'ძ': 'ძილი',
  'წ': 'წილი',
  'ჭ': 'ჭარი',
  'ხ': 'ხანი',
  'ჯ': 'ჯანი',
  'ჰ': 'ჰაე',
};

const alphabetLetterColorByStatus: Record<AlphabetLetterStatus, string> = {
  mastered: 'text-[var(--progress-good)]',
  almost: 'text-[var(--progress-low)]',
  current: 'text-[var(--progress-current)]',
  locked: 'text-[var(--text-tertiary)]',
  unknown: 'text-[var(--ui-accent)]',
};

const geLetterAudioMap: Record<string, string> = {
  'ა': '/audio/letters/01-ani.mp3',
  'ბ': '/audio/letters/02-bani.mp3',
  'გ': '/audio/letters/03-gani.mp3',
  'დ': '/audio/letters/04-doni.mp3',
  'ე': '/audio/letters/05-eni.mp3',
  'ვ': '/audio/letters/06-vini.mp3',
  'ზ': '/audio/letters/07-zeni.mp3',
  'თ': '/audio/letters/08-tani.mp3',
  'ი': '/audio/letters/09-ini.mp3',
  'კ': '/audio/letters/10-kani.mp3',
  'ლ': '/audio/letters/11-lasi.mp3',
  'მ': '/audio/letters/12-mani.mp3',
  'ნ': '/audio/letters/13-nari.mp3',
  'ო': '/audio/letters/14-oni.mp3',
  'პ': '/audio/letters/15-pari.mp3',
  'ჟ': '/audio/letters/16-jhani.mp3',
  'რ': '/audio/letters/17-rae.mp3',
  'ს': '/audio/letters/18-sani.mp3',
  'ტ': '/audio/letters/19-tari.mp3',
  'უ': '/audio/letters/20-uni.mp3',
  'ფ': '/audio/letters/21-phari.mp3',
  'ქ': '/audio/letters/22-khani-q.mp3',
  'ღ': '/audio/letters/23-ghani.mp3',
  'ყ': '/audio/letters/24-qari.mp3',
  'შ': '/audio/letters/25-shini.mp3',
  'ჩ': '/audio/letters/26-chini.mp3',
  'ც': '/audio/letters/27-tsani.mp3',
  'ძ': '/audio/letters/28-dzili.mp3',
  'წ': '/audio/letters/29-tsili.mp3',
  'ჭ': '/audio/letters/30-chari.mp3',
  'ხ': '/audio/letters/31-khani-x.mp3',
  'ჯ': '/audio/letters/32-jani.mp3',
  'ჰ': '/audio/letters/33-hae.mp3',
};

export default function HomePage() {
  const [eps, setEps] = useState<Ep[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(true);
  const [episodesLoadError, setEpisodesLoadError] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);
  const [showAlphabet, setShowAlphabet] = useState(false);
  const [alphabetOverlapsLessons, setAlphabetOverlapsLessons] = useState(false);
  const alphabetRef = useRef<HTMLElement | null>(null);
  const lessonsWrapRef = useRef<HTMLDivElement | null>(null);
  const [ttsVoices, setTtsVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [audioError, setAudioError] = useState('');
  const [progress, setProgress] = useState<ProgressMap>({});
  const [lettersByEp, setLettersByEp] = useState<Record<string, string[]>>({});
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [lessonTargetScore, setLessonTargetScore] = useState(25);
  const [transliterationMode, setTransliterationMode] = useState<TransliterationMode>('ru');
  const [lockedLessonTooltipEpId, setLockedLessonTooltipEpId] = useState<string | null>(null);
  const [cachedLetterStatusByChar, setCachedLetterStatusByChar] = useState<Record<string, AlphabetLetterStatus>>({});
  const alphabetUserToggledRef = useRef(false);
  const lockedTooltipTimerRef = useRef<number | null>(null);
  const recommendedLessonRef = useRef<HTMLAnchorElement | null>(null);
  const lessonsCarouselRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLessonsBack, setCanScrollLessonsBack] = useState(false);
  const [canScrollLessonsForward, setCanScrollLessonsForward] = useState(false);
  const mobileRecommendedScrolledRef = useRef(false);

  useEffect(() => {
    const init = async () => {
      // 1) Быстрый клиентский prefill из local cache (после монтирования, без hydration mismatch)
      const cachedEpisodes = getEpisodesDataSync();
      setEps(cachedEpisodes.episodes as Ep[]);
      setLettersByEp(cachedEpisodes.lettersByEpisode);
      const hasCachedEpisodes = cachedEpisodes.episodes.length > 0;
      if (hasCachedEpisodes) {
        setEpisodesLoading(false);
      }

      const local = getLocalProgress();
      const localMap: ProgressMap = {};
      for (const row of local) {
        localMap[row.episodeId] = Math.max(localMap[row.episodeId] ?? 0, row.best);
      }
      setProgress(localMap);

      const settings = getSettings();
      setLessonTargetScore(settings.lessonTargetScore);
      setTransliterationMode(settings.transliterationMode);
      try {
        const raw = window.localStorage.getItem(ALPHABET_STATUS_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, AlphabetLetterStatus>;
          if (parsed && typeof parsed === 'object') {
            setCachedLetterStatusByChar(parsed);
          }
        }
      } catch {}

      // 2) Актуализация с API
      try {
        const { episodes, lettersByEpisode } = await getEpisodesDataCached();
        setEps(episodes as Ep[]);
        setLettersByEp(lettersByEpisode);
        setEpisodesLoadError(false);
      } catch (e) {
        console.error('Failed to load episodes API, fallback to local storage', e);
        if (!hasCachedEpisodes) {
          setEpisodesLoadError(true);
        }
      } finally {
        setEpisodesLoading(false);
      }

      // тянем merged-прогресс (локалка+сервер) и мёрджим поверх текущего
      try {
        const merged = await loadProgressMapCached();
        setProgress(merged);
      } catch (e) {
        console.error('Failed to load progress map', e);
      }
    };

    init();

    const onUpd = async () => {
      try {
        const merged = await loadProgressMapCached(true);
        setProgress(merged);
      } catch (e) {
        console.error('Failed to refresh progress map', e);
      }
    };

    if (typeof window !== 'undefined') {
      const onSettingsUpd = () => {
        const settings = getSettings();
        setLessonTargetScore(settings.lessonTargetScore);
        setTransliterationMode(settings.transliterationMode);
      };
      window.addEventListener('deda:progress-updated' as any, onUpd);
      window.addEventListener('deda:settings-updated' as any, onSettingsUpd);
      return () =>
      {
        window.removeEventListener('deda:progress-updated' as any, onUpd);
        window.removeEventListener('deda:settings-updated' as any, onSettingsUpd);
      };
    }
  }, []);

  useEffect(() => {
    return () => {
      if (lockedTooltipTimerRef.current !== null) {
        window.clearTimeout(lockedTooltipTimerRef.current);
        lockedTooltipTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFavoritesCount = () => {
      try {
        const merged = new Set<string>();
        const rawNew = window.localStorage.getItem(FAVORITES_KEY);
        const rawOld = window.localStorage.getItem(OLD_FAVORITES_KEY);

        if (rawNew) {
          const arr: unknown = JSON.parse(rawNew);
          if (Array.isArray(arr)) {
            arr.forEach(value => {
              if (typeof value === 'string' && value.trim()) merged.add(value);
            });
          }
        }

        if (rawOld) {
          const arr: unknown = JSON.parse(rawOld);
          if (Array.isArray(arr)) {
            arr.forEach(value => {
              if (typeof value === 'string' && value.trim()) merged.add(value);
            });
          }
        }

        setFavoritesCount(merged.size);
      } catch {
        setFavoritesCount(0);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === FAVORITES_KEY ||
        event.key === OLD_FAVORITES_KEY
      ) {
        syncFavoritesCount();
      }
    };

    syncFavoritesCount();
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', syncFavoritesCount);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', syncFavoritesCount);
    };
  }, []);

  const hideLockedLessonTooltip = () => {
    if (lockedTooltipTimerRef.current !== null) {
      window.clearTimeout(lockedTooltipTimerRef.current);
      lockedTooltipTimerRef.current = null;
    }
    setLockedLessonTooltipEpId(null);
  };

  const scheduleLockedLessonTooltip = (episodeId: string) => {
    if (lockedTooltipTimerRef.current !== null) {
      window.clearTimeout(lockedTooltipTimerRef.current);
      lockedTooltipTimerRef.current = null;
    }
    lockedTooltipTimerRef.current = window.setTimeout(() => {
      setLockedLessonTooltipEpId(episodeId);
      lockedTooltipTimerRef.current = null;
    }, LOCKED_LESSON_TOOLTIP_DELAY_MS);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewportWidth = () => setViewportWidth(window.innerWidth);
    updateViewportWidth();
    window.addEventListener('resize', updateViewportWidth);
    return () => window.removeEventListener('resize', updateViewportWidth);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateAlphabetLayoutMode = () => {
      const alphabetRect = alphabetRef.current?.getBoundingClientRect();
      const lessonsRect = lessonsWrapRef.current?.getBoundingClientRect();
      const canFitWithoutOverlap =
        !!alphabetRect &&
        !!lessonsRect &&
        alphabetRect.right + 16 <= lessonsRect.left;
      setAlphabetOverlapsLessons(!canFitWithoutOverlap);
      if (!alphabetUserToggledRef.current) {
        setShowAlphabet(canFitWithoutOverlap);
      }
    };

    updateAlphabetLayoutMode();
    window.addEventListener('resize', updateAlphabetLayoutMode);
    return () => window.removeEventListener('resize', updateAlphabetLayoutMode);
  }, [eps.length, Object.keys(lettersByEp).length]);

  useEffect(() => {
    const onToggleAlphabet = () => {
      alphabetUserToggledRef.current = true;
      setShowAlphabet(v => !v);
    };
    window.addEventListener('deda:toggle-alphabet', onToggleAlphabet as EventListener);
    return () => window.removeEventListener('deda:toggle-alphabet', onToggleAlphabet as EventListener);
  }, []);

  useEffect(() => {
    const onProfileMenuOpened = () => {
      setShowAlphabet(false);
    };
    window.addEventListener(
      'deda:profile-menu-opened',
      onProfileMenuOpened as EventListener,
    );
    return () =>
      window.removeEventListener(
        'deda:profile-menu-opened',
        onProfileMenuOpened as EventListener,
      );
  }, []);

  useEffect(() => {
    if (!showAlphabet) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (alphabetRef.current && !alphabetRef.current.contains(e.target as Node)) {
        setShowAlphabet(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAlphabet(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showAlphabet]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('deda:alphabet-overlay-state', {
        detail: { open: showAlphabet },
      }),
    );
  }, [showAlphabet]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const refreshVoices = () => setTtsVoices(synth.getVoices());
    refreshVoices();
    synth.onvoiceschanged = refreshVoices;
    return () => {
      synth.onvoiceschanged = null;
    };
  }, []);

  const speakLetter = (letter: string) => {
    if (typeof window === 'undefined') return;
    setAudioError('');

    void playLetterAudio({
      audioSrc: geLetterAudioMap[letter],
      fallbackText: geLetterName[letter] ?? letter,
      preferredVoices: ttsVoices,
      onStart: () => setAudioError(''),
      onError: () => {
        const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
        setAudioError(
          hasSpeech
            ? 'Озвучка недоступна на этом устройстве'
            : 'Грузинская озвучка недоступна в этом браузере',
        );
      },
    });
  };

  const normalEpisodes = eps.filter(ep => /^ep\d+$/.test(ep.id));
  const specials = eps.filter(ep => !/^ep\d+$/.test(ep.id));
  const allLessonsSpecial = specials.find(ep => ep.id === 'all');
  const favoritesSpecial = specials.find(ep => ep.id === 'favorites');
  const allLessonsReady = normalEpisodes.length > 0 && normalEpisodes.every(ep => (progress[ep.id] ?? 0) > 0);
  const unlockedById: Record<string, boolean> = {};
  for (let i = 0; i < normalEpisodes.length; i += 1) {
    const ep = normalEpisodes[i];
    if (i === 0) {
      unlockedById[ep.id] = true;
      continue;
    }
    const prevId = normalEpisodes[i - 1].id;
    const prevBest = progress[prevId] ?? 0;
    unlockedById[ep.id] = prevBest > 0;
  }
  const recommendedEpId = normalEpisodes
    .filter(ep => unlockedById[ep.id] && (progress[ep.id] ?? 0) < lessonTargetScore)
    .sort((a, b) => {
      const aBest = progress[a.id] ?? 0;
      const bBest = progress[b.id] ?? 0;
      if (aBest !== bBest) return aBest - bBest;
      const aNum = Number(a.id.replace('ep', ''));
      const bNum = Number(b.id.replace('ep', ''));
      return aNum - bNum;
    })[0]?.id;
  const recommendedEpisodeIndex = recommendedEpId
    ? normalEpisodes.findIndex(ep => ep.id === recommendedEpId)
    : -1;
  const recommendedEpisode = recommendedEpisodeIndex >= 0 ? normalEpisodes[recommendedEpisodeIndex] : null;
  const recommendedLessonNumber = recommendedEpisodeIndex >= 0 ? recommendedEpisodeIndex + 1 : null;
  const recommendedLessonScore = recommendedEpisode ? progress[recommendedEpisode.id] ?? 0 : 0;
  const recommendedLetters = recommendedEpisode ? (lettersByEp[recommendedEpisode.id] ?? []) : [];
  const recommendedProgressPercent = lessonTargetScore > 0
    ? Math.min(100, Math.round((recommendedLessonScore / lessonTargetScore) * 100))
    : 0;
  const unlockedLessonsCount = normalEpisodes.filter(ep => unlockedById[ep.id]).length;
  const completedLessonsCount = normalEpisodes.filter(ep => (progress[ep.id] ?? 0) >= lessonTargetScore).length;
  useEffect(() => {
    if (eps.length === 0) return;
    trackEvent('open_lessons', {
      lessons_total: normalEpisodes.length,
      unlocked_lessons: unlockedLessonsCount,
      completed_lessons: completedLessonsCount,
      favorites_count: favoritesCount,
      recommended_episode_id: recommendedEpId ?? null,
    });
  }, [
    completedLessonsCount,
    eps.length,
    favoritesCount,
    normalEpisodes.length,
    recommendedEpId,
    unlockedLessonsCount,
  ]);
  const lessonsJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Уроки грузинского алфавита и чтения',
    inLanguage: 'ru',
    description:
      'Подборка уроков по грузинскому алфавиту и чтению: буквы, карточки, избранное и игровые режимы.',
    about: [
      'грузинский алфавит',
      'чтение по-грузински',
      'грузинский язык для начинающих',
    ],
    numberOfItems: normalEpisodes.length,
  };

  const lessonLetterSizePx =
    viewportWidth === null
      ? 24
      : Math.round(Math.max(18, Math.min(30, viewportWidth * 0.028)));
  const statusById: Record<string, LessonStatus> = {};
  for (const ep of normalEpisodes) {
    const best = progress[ep.id] ?? 0;
    const unlocked = unlockedById[ep.id];
    if (!unlocked) {
      statusById[ep.id] = 'locked';
      continue;
    }
    if (best >= lessonTargetScore) {
      statusById[ep.id] = 'mastered';
      continue;
    }
    statusById[ep.id] = ep.id === recommendedEpId ? 'current' : 'almost';
  }
  const letterStatusByChar: Record<string, AlphabetLetterStatus> = { ...cachedLetterStatusByChar };
  for (const ep of normalEpisodes) {
    const epStatus = statusById[ep.id] ?? 'locked';
    const letters = lettersByEp[ep.id] ?? [];
    for (const ch of letters) {
      if (!letterStatusByChar[ch]) {
        letterStatusByChar[ch] = epStatus;
      }
    }
  }
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(ALPHABET_STATUS_CACHE_KEY, JSON.stringify(letterStatusByChar));
      setCachedLetterStatusByChar(letterStatusByChar);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lettersByEp, lessonTargetScore, progress]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth > 700) return;
    mobileRecommendedScrolledRef.current = true;
  }, [recommendedEpId, eps.length, progress]);

  useEffect(() => {
    const carousel = lessonsCarouselRef.current;
    if (!carousel) return;

    const updateCarouselControls = () => {
      const maxScrollLeft = carousel.scrollWidth - carousel.clientWidth;
      setCanScrollLessonsBack(carousel.scrollLeft > 4);
      setCanScrollLessonsForward(carousel.scrollLeft < maxScrollLeft - 4);
    };

    updateCarouselControls();
    carousel.addEventListener('scroll', updateCarouselControls, { passive: true });
    window.addEventListener('resize', updateCarouselControls);
    return () => {
      carousel.removeEventListener('scroll', updateCarouselControls);
      window.removeEventListener('resize', updateCarouselControls);
    };
  }, [episodesLoading, normalEpisodes.length]);

  const scrollLessons = (direction: -1 | 1) => {
    const carousel = lessonsCarouselRef.current;
    if (!carousel) return;
    const firstCard = carousel.querySelector<HTMLElement>('[data-lesson-slide]');
    const gap = 20;
    const distance = firstCard ? firstCard.offsetWidth + gap : carousel.clientWidth * 0.85;
    carousel.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <main
      className="min-h-screen min-h-[100dvh] [@media(max-width:700px)]:min-h-[auto] bg-[var(--app-bg)] px-[clamp(20px,4.8vw,36px)] [@media(max-width:900px)]:px-[clamp(28px,8vw,44px)] [@media(max-width:700px)]:px-[clamp(24px,9vw,40px)] pt-3 pb-1 [@media(max-width:700px)]:pb-0 min-[1920px]:pt-6 min-[1920px]:pb-2 [@media(max-height:980px)]:pt-2 [@media(max-height:980px)]:pb-1 relative overflow-x-hidden flex flex-col"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(lessonsJsonLd) }}
      />
      <div className="relative mx-auto w-full flex-1 [@media(max-width:700px)]:flex-none flex flex-col justify-start pb-[clamp(32px,4.5vh,40px)] [@media(max-width:700px)]:pb-3">
      {/* алфавит + сетка эпизодов */}
      <section className="mt-16 [@media(max-width:900px)]:mt-3 [@media(max-width:700px)]:mt-0 min-[1512px]:mt-16 min-[1700px]:mt-20 min-[1700px]:pl-10 min-[2200px]:pl-12 [@media(max-height:980px)]:mt-10">
        <div className="relative mx-auto w-full">
          <aside ref={alphabetRef} className={`block fixed left-2 sm:left-3 md:left-4 top-[68px] ${alphabetOverlapsLessons ? 'z-[220]' : 'z-[140]'} h-fit w-[clamp(202px,31vw,244px)] pointer-events-none`}>
            <div
              className={`home-alphabet-panel ui-surface-panel max-h-[calc(100dvh-102px)] overflow-y-auto px-[clamp(7px,1.2vw,10px)] pt-[clamp(5px,0.8vw,7px)] pb-[clamp(4px,0.7vw,6px)] transition-all duration-200 ${showAlphabet ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-1 pointer-events-none select-none'}`}
              aria-hidden={!showAlphabet}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="home-alphabet-title text-sm font-medium tracking-[-0.01em] text-slate-700">ანბანი</h3>
                <button
                  type="button"
                  onClick={() => {
                    alphabetUserToggledRef.current = true;
                    setShowAlphabet(v => !v);
                  }}
                  className="home-alphabet-close relative top-px h-6 w-6 rounded-md text-[11px] transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
                  aria-label="Скрыть алфавит"
                  title="Скрыть алфавит"
                >
                  ✕
                </button>
              </div>
              <div className="mt-px flex items-center gap-1.5 text-[clamp(9px,1.55vw,11px)] text-slate-500">
                <span className="relative inline-flex h-1.5 w-1.5" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#aab8ff] opacity-45" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#97a6ff]" />
                </span>
                <span>Нажми на букву</span>
              </div>
              <div className="mt-1 space-y-[clamp(1px,0.45vw,4px)]">
                {GEORGIAN_ALPHABET_ROWS.map((row, rowIdx) => (
                  <div
                    key={`home-alpha-row-${rowIdx}`}
                    className={`grid gap-x-[clamp(3px,0.8vw,7px)] gap-y-[clamp(3px,0.8vw,6px)] ${
                      row.length < 6 ? 'mx-auto w-[calc(50%-4px)] grid-cols-3' : 'grid-cols-6'
                    }`}
                  >
                    {row.map(ch => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => speakLetter(ch)}
                        className="home-alphabet-key cursor-pointer rounded-xl border border-slate-200/75 bg-white/90 py-[3px] text-center shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition-all hover:-translate-y-[1px] hover:bg-slate-50 hover:shadow-[0_8px_18px_rgba(15,23,42,0.08)]"
                        title={`Озвучить букву ${ch}`}
                        aria-label={`Озвучить букву ${ch}`}
                      >
                        <div className="home-alphabet-letter translate-y-[-1px] text-[clamp(14px,2.7vw,19px)] leading-none text-black">{ch}</div>
                        <div className="home-alphabet-translit mt-[2px] text-[clamp(6px,1.2vw,8px)] leading-none text-slate-400">
                          {geLetterToHint(ch, transliterationMode)}
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              {audioError && (
                <div className="mt-2 text-[11px] text-red-500">
                  {audioError}
                </div>
              )}
            </div>
          </aside>
          <div ref={lessonsWrapRef} className="relative z-[150] mx-auto w-full max-w-[980px] [@media(max-height:980px)]:max-w-[900px]">
            <div className="mb-4 [@media(max-width:700px)]:mb-3">
              <div className="home-recommended-card ui-surface-panel mx-auto w-full max-w-[620px] overflow-hidden px-4 py-4 [@media(max-width:700px)]:max-w-[292px] [@media(max-width:700px)]:px-3 [@media(max-width:700px)]:py-2.5">
                {episodesLoading ? (
                  <div className="min-w-0 animate-pulse" aria-live="polite">
                    <div className="home-recommended-kicker">Сейчас</div>
                    <div className="mt-3 h-10 w-40 rounded-xl bg-[var(--button-hover)]" />
                    <div className="mt-3 h-4 w-72 max-w-full rounded-full bg-[var(--button-hover)]" />
                    <div className="mt-4 h-12 w-44 rounded-full bg-[var(--button-hover)]" />
                    <span className="sr-only">Загружаем уроки</span>
                  </div>
                ) : episodesLoadError && normalEpisodes.length === 0 ? (
                  <div className="min-w-0" role="status">
                    <div className="home-recommended-kicker">Уроки</div>
                    <div className="mt-2 text-[clamp(24px,4vw,36px)] font-semibold leading-tight tracking-[-0.03em] text-[var(--text-primary)]">
                      Не удалось загрузить уроки
                    </div>
                    <div className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)] [@media(max-width:700px)]:text-[13px]">
                      Проверь соединение и обнови страницу.
                    </div>
                  </div>
                ) : recommendedEpisode ? (
                  <div className="home-recommended-layout grid gap-3">
                    <div className="min-w-0">
                      <div className="home-recommended-kicker">
                        Сейчас
                      </div>
                      <div className="mt-1 text-[clamp(26px,4vw,48px)] font-semibold leading-[0.98] tracking-[-0.035em] text-[var(--text-primary)] [@media(max-width:700px)]:text-[38px]">
                        Урок {recommendedLessonNumber}
                      </div>
                      <div className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)] [@media(max-width:700px)]:text-[11px]">
                        Новые буквы, карточки и игра для закрепления.
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 [@media(max-width:700px)]:items-start">
                        <Link href={`/study/${recommendedEpisode.id}`} legacyBehavior>
                          <a
                            className="home-recommended-cta inline-flex min-h-[48px] items-center justify-center rounded-full px-5 text-base font-semibold text-white [@media(max-width:700px)]:min-h-[42px] [@media(max-width:700px)]:w-full [@media(max-width:700px)]:text-[14px]"
                            onClick={() =>
                              trackEvent('start_study_click', {
                                episode_id: recommendedEpisode.id,
                                source: 'recommended',
                              })}
                          >
                            <span className="mr-2.5 text-[0.86em]" aria-hidden="true">▶</span>
                            Начать урок
                          </a>
                        </Link>
                        <div className="text-[14px] font-medium text-[var(--text-secondary)] [@media(max-width:700px)]:w-full [@media(max-width:700px)]:text-[11px]">
                          {viewportWidth !== null && viewportWidth > 700 ? '≈ 8 мин · ' : ''}
                          {formatRuCount(recommendedLetters.length, ['новая буква', 'новые буквы', 'новых букв'])} · 9 карточек + игра
                        </div>
                      </div>

                      {recommendedLetters.length > 0 && (
                        <div className="home-recommended-letters mt-2.5 flex flex-wrap gap-2.5 [@media(max-width:700px)]:grid [@media(max-width:700px)]:grid-cols-4 [@media(max-width:700px)]:gap-1.5">
                          {recommendedLetters.map(ch => (
                            <button
                              key={`recommended-${ch}`}
                              type="button"
                              className="home-recommended-letter-chip"
                              onClick={() => speakLetter(ch)}
                              title={`Озвучить букву ${ch}`}
                              aria-label={`Озвучить букву ${ch}`}
                            >
                              <span
                                className="text-[28px] leading-none [@media(max-width:700px)]:text-[20px]"
                                style={{
                                  fontFamily:
                                    "'Noto Sans Georgian','DejaVu Sans',system-ui,sans-serif",
                                }}
                              >
                                {ch}
                              </span>
                              <span className="mt-0.5 text-[13px] leading-none text-[var(--text-tertiary)] [@media(max-width:700px)]:text-[9px]">
                                {geLetterToHint(ch, transliterationMode)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                ) : (
                  <div className="min-w-0">
                    <div className="home-recommended-kicker">
                      Сейчас
                    </div>
                    <div className="mt-2 text-[clamp(28px,4vw,44px)] font-semibold leading-[1] tracking-[-0.03em] text-[var(--text-primary)]">
                      Все уроки пройдены
                    </div>
                    <div className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)] [@media(max-width:700px)]:text-[13px]">
                      Можно повторять избранное или пройти все уроки подряд.
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="home-lessons-section-head mb-4 flex flex-wrap items-end justify-between gap-3 [@media(max-width:700px)]:mb-3 [@media(max-width:700px)]:gap-2.5">
              <div className="min-w-0">
                <div className="home-section-eyebrow">Уроки</div>
                <div className="home-section-subtitle mt-1">
                  {episodesLoading
                    ? 'Загружаем уроки…'
                    : `${completedLessonsCount} из ${normalEpisodes.length} завершено, ${unlockedLessonsCount} уже открыто.`}
                </div>
              </div>
              {!episodesLoading && normalEpisodes.length > 0 && (
                <div className="flex items-center gap-2 [@media(max-width:700px)]:hidden" aria-label="Навигация по урокам">
                  <button
                    type="button"
                    onClick={() => scrollLessons(-1)}
                    disabled={!canScrollLessonsBack}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-xl text-[var(--text-primary)] shadow-sm transition hover:-translate-y-px hover:shadow-md disabled:pointer-events-none disabled:opacity-35 focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
                    aria-label="Предыдущие уроки"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollLessons(1)}
                    disabled={!canScrollLessonsForward}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-xl text-[var(--text-primary)] shadow-sm transition hover:-translate-y-px hover:shadow-md disabled:pointer-events-none disabled:opacity-35 focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
                    aria-label="Следующие уроки"
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
            <div
              ref={lessonsCarouselRef}
              className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(max-width:700px)]:-mx-[clamp(24px,9vw,40px)] [@media(max-width:700px)]:gap-3 [@media(max-width:700px)]:px-[clamp(24px,9vw,40px)]"
              aria-label="Карусель уроков"
            >
              {episodesLoading && Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`lesson-skeleton-${index}`}
                  className="h-[150px] w-[calc((100%-40px)/3)] min-w-[calc((100%-40px)/3)] animate-pulse rounded-[24px] bg-[var(--button-hover)] [@media(max-width:700px)]:w-[82vw] [@media(max-width:700px)]:min-w-[min(82vw,296px)]"
                  aria-hidden="true"
                />
              ))}
              {!episodesLoading && normalEpisodes.map((ep, i) => {
                const best = progress[ep.id] ?? 0;
                const letters = lettersByEp[ep.id] ?? [];
                const progressRatio = Math.min(best / lessonTargetScore, 1);
                const progressPercent = Math.round(progressRatio * 100);
                const status = statusById[ep.id];
                const isRecommended = status === 'current';
                const progressTone = `home-progress-fill--${status ?? 'unknown'}`;

                return (
                  <div
                    key={ep.id}
                    data-lesson-slide
                    className="relative w-[calc((100%-40px)/3)] min-w-[calc((100%-40px)/3)] snap-start [@media(max-width:700px)]:w-[82vw] [@media(max-width:700px)]:min-w-[min(82vw,296px)]"
                  >
                    <Link href={`/study/${ep.id}`} legacyBehavior>
                      <a
                        ref={ep.id === recommendedEpId ? recommendedLessonRef : null}
                        className={`lesson-card home-lesson-card ${best >= lessonTargetScore ? 'home-lesson-card--complete' : ''} ${status === 'locked' ? 'home-lesson-card--locked' : ''} relative grid w-full aspect-[2/1] [@media(max-width:560px)]:aspect-[2.1/0.92] grid-rows-[auto_1fr_auto] overflow-hidden rounded-[24px] px-[clamp(10px,1.4vw,18px)] [@media(max-width:560px)]:px-[7px] pt-[clamp(6px,0.8vw,10px)] [@media(max-width:560px)]:pt-[4px] pb-[clamp(10px,1.2vw,14px)] [@media(max-width:560px)]:pb-[7px] transition-all duration-200 ease-out ${status !== 'locked' ? 'lesson-card--interactive hover:z-30' : 'cursor-not-allowed'}`}
                        onMouseEnter={() => {
                          if (status !== 'locked') return;
                          scheduleLockedLessonTooltip(ep.id);
                        }}
                        onMouseLeave={() => {
                          if (status !== 'locked') return;
                          hideLockedLessonTooltip();
                        }}
                        onFocus={() => {
                          if (status !== 'locked') return;
                          scheduleLockedLessonTooltip(ep.id);
                        }}
                        onBlur={() => {
                          if (status !== 'locked') return;
                          hideLockedLessonTooltip();
                        }}
                        onClick={e => {
                          if (status === 'locked') {
                            e.preventDefault();
                            if (lockedTooltipTimerRef.current !== null) {
                              window.clearTimeout(lockedTooltipTimerRef.current);
                              lockedTooltipTimerRef.current = null;
                            }
                            setLockedLessonTooltipEpId(ep.id);
                            return;
                          }
                          trackEvent('start_study_click', {
                            episode_id: ep.id,
                            source: 'lesson_card',
                            lesson_status: status,
                            best_score: best,
                          });
                        }}
                        aria-disabled={status === 'locked'}
                      >
                        <div className="z-10 row-start-1 justify-self-start self-start pl-3 -mt-[1px] text-left">
                          <div className="flex items-center gap-2">
                            <span className="home-lesson-title text-[13px] [@media(max-width:900px)]:text-[11px] [@media(max-width:560px)]:text-[10px] font-medium tracking-[-0.01em] text-slate-700">Урок {i + 1}</span>
                          </div>
                        </div>
                        <div className="home-lesson-status-icon" aria-hidden="true">
                          {status === 'mastered' && (
                            <span className="home-lesson-status home-lesson-status--mastered home-lesson-status--mastered-compact">
                              <span className="[@media(max-width:560px)]:hidden">Пройдено</span>
                              <span className="hidden [@media(max-width:560px)]:inline">✓</span>
                            </span>
                          )}
                          {status === 'current' && (
                            <span className="home-lesson-status home-lesson-status--current">
                              <span className="[@media(max-width:560px)]:hidden">Сейчас</span>
                              <span className="hidden [@media(max-width:560px)]:inline">▶</span>
                            </span>
                          )}
                          {status === 'almost' && (
                            <span className="home-lesson-status home-lesson-status--almost">
                              <span className="[@media(max-width:560px)]:hidden">Открыт</span>
                              <span className="hidden [@media(max-width:560px)]:inline">○</span>
                            </span>
                          )}
                          {status === 'locked' && (
                            <span
                              className={`home-lesson-status home-lesson-status--locked transition-all duration-150 ${
                                lockedLessonTooltipEpId === ep.id ? 'opacity-100' : 'opacity-90'
                              }`}
                            >
                              🔒
                            </span>
                          )}
                        </div>

                        <div className="row-start-2 mx-auto flex h-full min-h-0 w-full -translate-y-[8px] [@media(max-width:1200px)]:-translate-y-[4px] [@media(max-width:900px)]:translate-y-0 flex-wrap content-center justify-center gap-0.5 sm:gap-1 overflow-visible px-2 [@media(max-width:560px)]:px-1 py-1.5 [@media(max-width:560px)]:py-1 text-center">
                          {letters.map(ch => {
                            return (
                              <div
                                key={ch}
                                className={`home-lesson-letter home-lesson-letter--${status ?? 'unknown'} flex flex-col items-center`}
                              >
                                <span
                                  className="block leading-[1.05] tracking-[0.015em] pb-[3px]"
                                  style={{
                                    fontSize: `${lessonLetterSizePx}px`,
                                    fontFamily:
                                      "'Noto Sans Georgian','DejaVu Sans',system-ui,sans-serif",
                                  }}
                                >
                                  {ch}
                                </span>
                              </div>
                            );
                          })}
                          {!letters.length && (
                            <span className="text-xs text-slate-400">
                              без новых букв
                            </span>
                          )}
                        </div>

                        <div className="z-10 row-start-3 justify-self-start self-end w-[40%] max-w-[144px] min-w-[96px] [@media(max-width:480px)]:w-[34%] [@media(max-width:480px)]:max-w-[108px] [@media(max-width:480px)]:min-w-[72px] translate-y-[6px] [@media(max-width:480px)]:translate-y-[4px]">
                          <div className="flex items-center gap-2 [@media(max-width:480px)]:gap-1">
                            <div className="home-progress-bg h-[4px] [@media(max-width:480px)]:h-[3px] flex-1 rounded-[4px] bg-slate-200 overflow-hidden">
                              <div
                                className={`home-progress-fill h-full rounded-full transition-all ${progressTone}`}
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                            <span className="home-progress-score text-[clamp(10px,1vw,12px)] text-slate-500 whitespace-nowrap">{best}/{lessonTargetScore}</span>
                          </div>
                        </div>
                        {isRecommended && <span className="sr-only">Рекомендуемый урок</span>}
                      </a>
                    </Link>
                    {status === 'locked' && lockedLessonTooltipEpId === ep.id && (
                      <div
                        className="locked-lesson-tooltip pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-40 -translate-y-1/2 text-center"
                      >
                        <span
                          aria-hidden="true"
                          className="locked-lesson-tooltip-arrow absolute left-0 top-1/2 h-0 w-0 -translate-x-[5px] -translate-y-1/2 border-t-[5px] border-b-[5px] border-r-[5px] border-t-transparent border-b-transparent"
                        />
                        <span>
                          Наберите <span className="font-semibold text-[var(--progress-current)]">1 очко</span>
                          <br />
                          в предыдущем уроке,
                          <br />
                          чтобы открыть этот.
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {(allLessonsSpecial || favoritesSpecial) && (
        <section className="relative z-[170] mt-6 min-[1512px]:mt-11 min-[1700px]:mt-12 [@media(max-height:980px)]:mt-8">
          <div className="mx-auto w-full max-w-[980px] [@media(max-height:980px)]:max-w-[900px]">
            <div className="mb-3 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
              Режимы
            </div>
            <div className="grid grid-cols-3 [@media(max-width:700px)]:grid-cols-2 [@media(max-width:520px)]:grid-cols-1 gap-x-[clamp(10px,1.35vw,20px)] [@media(max-width:700px)]:gap-x-3 gap-y-[clamp(8px,1vw,15px)] [@media(max-width:700px)]:gap-y-4 [@media(max-height:980px)]:gap-y-3 justify-center">
            {allLessonsSpecial && (
              <div className="relative w-full min-w-0 [@media(max-width:700px)]:mx-auto [@media(max-width:700px)]:max-w-[296px]">
                <Link href={`/study/${allLessonsSpecial.id}`} legacyBehavior>
                  <a
                    className={`lesson-card home-lesson-card relative grid w-full aspect-[2.35/1] [@media(max-width:560px)]:aspect-[2.15/1] grid-rows-[auto_1fr_auto] overflow-hidden rounded-[24px] px-[clamp(10px,1.2vw,16px)] [@media(max-width:560px)]:px-[8px] pt-[clamp(7px,0.8vw,10px)] [@media(max-width:560px)]:pt-[5px] pb-[clamp(8px,1vw,12px)] [@media(max-width:560px)]:pb-[7px] transition-all duration-200 ease-out ${
                      allLessonsReady
                        ? 'lesson-card--interactive hover:z-30'
                        : 'cursor-not-allowed opacity-60'
                    }`}
                    onClick={e => {
                      if (!allLessonsReady) e.preventDefault();
                      if (allLessonsReady) {
                        trackEvent('open_special_mode', {
                          episode_id: allLessonsSpecial.id,
                          source: 'lessons_modes',
                        });
                      }
                    }}
                    aria-disabled={!allLessonsReady}
                    title={!allLessonsReady ? 'Сначала набери минимум 1 очко в каждом уроке' : undefined}
                  >
                    <div className="home-lesson-status-icon" aria-hidden="true">
                      {!allLessonsReady ? (
                        <span className="home-lesson-status home-lesson-status--locked opacity-90">🔒</span>
                      ) : (
                        <span className="home-lesson-status home-lesson-status--current">∞</span>
                      )}
                    </div>
                    <div className="row-start-2 mx-auto flex h-full min-h-0 w-full items-center justify-center px-2 [@media(max-width:560px)]:px-1 py-0.5 text-center">
                      <span className="text-[clamp(15px,1.45vw,19px)] [@media(max-width:560px)]:text-[14px] font-medium leading-[1.12] tracking-[-0.01em]">
                        {allLessonsSpecial.title.replace(/^⭐\s*/, '')}
                      </span>
                    </div>
                    <div className="z-10 row-start-3 justify-self-start self-end w-full">
                      <div className="flex items-center justify-end gap-2">
                        <span className="home-progress-score text-[clamp(10px,1vw,12px)] text-slate-500 whitespace-nowrap">
                          {unlockedLessonsCount}/{normalEpisodes.length}
                        </span>
                      </div>
                    </div>
                  </a>
                </Link>
              </div>
            )}
            {favoritesSpecial && (
              <div className="relative w-full min-w-0 [@media(max-width:700px)]:mx-auto [@media(max-width:700px)]:max-w-[296px]">
                <Link href={`/study/${favoritesSpecial.id}`} legacyBehavior>
                  <a
                    className="lesson-card home-lesson-card lesson-card--interactive relative grid w-full aspect-[2.35/1] [@media(max-width:560px)]:aspect-[2.15/1] grid-rows-[auto_1fr_auto] overflow-hidden rounded-[24px] px-[clamp(10px,1.2vw,16px)] [@media(max-width:560px)]:px-[8px] pt-[clamp(7px,0.8vw,10px)] [@media(max-width:560px)]:pt-[5px] pb-[clamp(8px,1vw,12px)] [@media(max-width:560px)]:pb-[7px] transition-all duration-200 ease-out hover:z-30"
                    onClick={() =>
                      trackEvent('open_special_mode', {
                        episode_id: favoritesSpecial.id,
                        source: 'lessons_modes',
                        favorites_count: favoritesCount,
                      })}
                  >
                    <div className="home-lesson-status-icon" aria-hidden="true">
                      <span className="home-lesson-status home-lesson-status--current">⭐</span>
                    </div>
                    <div className="row-start-2 mx-auto flex h-full min-h-0 w-full items-center justify-center px-2 [@media(max-width:560px)]:px-1 py-0.5 text-center">
                      <span className="text-[clamp(15px,1.45vw,19px)] [@media(max-width:560px)]:text-[14px] font-medium leading-[1.12] tracking-[-0.01em]">
                        {favoritesSpecial.title.replace(/^⭐\s*/, '')}
                      </span>
                    </div>
                    <div className="z-10 row-start-3 justify-self-start self-end w-full">
                      <div className="flex items-center justify-end gap-2">
                        <span className="home-progress-score text-[clamp(10px,1vw,12px)] text-slate-500 whitespace-nowrap">
                          {formatRuCount(favoritesCount, ['слово', 'слова', 'слов'])}
                        </span>
                      </div>
                    </div>
                  </a>
                </Link>
              </div>
            )}
          </div>
          </div>
        </section>
      )}

      </div>
    </main>
  );
}
