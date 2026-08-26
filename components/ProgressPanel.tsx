// components/ProgressPanel.tsx
'use client';

import { useEffect, useState } from 'react';
import { resetProgress } from '@/lib/supabase';
import { loadProgressMapCached } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { getEpisodesDataCached } from '@/lib/clientContentCache';

export default function ProgressPanel({
  onClose,
  onBack,
}: {
  onClose: () => void;
  onBack?: () => void;
}) {
  const [resetting, setResetting] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [masteredCount, setMasteredCount] = useState(0);
  const [totalLessons, setTotalLessons] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadSummary = async () => {
      try {
        const [episodesData, progressMap] = await Promise.all([
          getEpisodesDataCached(),
          loadProgressMapCached(),
        ]);
        if (cancelled) return;

        const episodes = episodesData.episodes;
        const normalEpisodes = episodes.filter((ep: any) => /^ep\d+$/i.test(String(ep?.id ?? '')));
        const target = getSettings().lessonTargetScore;
        const mastered = normalEpisodes.filter((ep: any) => (progressMap[ep.id] ?? 0) >= target).length;

        setTotalLessons(normalEpisodes.length);
        setMasteredCount(mastered);
      } catch {
        // ignore summary errors in UI
      }
    };

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, []);

  const progressPercent = totalLessons > 0 ? Math.round((masteredCount / totalLessons) * 100) : 0;

  const handleResetProgress = async () => {
    setResetting(true);
    try {
      await resetProgress();
      setConfirmResetOpen(false);
      onClose();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="menu-floating-anchor">
      <div className="menu-panel-shell menu-panel-size animate-modal-in overflow-y-auto rounded-2xl border border-[var(--menu-border)] bg-[var(--menu-bg)] p-[clamp(8px,1.5vw,10px)] space-y-2 text-[clamp(11px,1.8vw,12px)] text-[var(--menu-text)] shadow-[var(--menu-shadow)]">
        <div
          className="relative flex h-7 items-center justify-center border-b px-0.5 pb-0"
          style={{ borderColor: 'color-mix(in srgb, var(--menu-divider) 68%, transparent 32%)' }}
        >
          {onBack && (
            <button
              aria-label="Назад в меню"
              className="absolute left-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-md text-[var(--menu-text-muted)] opacity-85 transition hover:bg-transparent hover:text-[var(--menu-text)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
              onClick={onBack}
            >
              <svg viewBox="0 0 20 20" className="mx-auto h-[11px] w-[11px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12.5 4.5L7 10l5.5 5.5" />
              </svg>
            </button>
          )}
          <div className="whitespace-nowrap px-7 text-center text-[clamp(9px,1.55vw,13px)] font-semibold text-[var(--menu-text)]">Прогресс</div>
          <button
            type="button"
            aria-label="Закрыть"
            className="home-alphabet-close absolute right-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-md text-[11px] transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="space-y-1 pt-0.5">
          <div className="text-[clamp(10px,1.65vw,11px)] text-[var(--menu-text-muted)]">
            Освоено: {masteredCount} из {totalLessons || 0} уроков
          </div>
          <div className="h-1.5 rounded-full bg-[var(--progress-bg)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--menu-segment-active)] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="pt-0.5 text-[clamp(9px,1.5vw,10px)] leading-relaxed text-[var(--menu-text-muted)]">
            Прогресс сохраняется в этом браузере автоматически.
          </p>
        </div>

        <div className="mx-auto w-full max-w-full space-y-1.5">
          <div className="text-[clamp(9px,1.55vw,10px)] uppercase tracking-[0.08em] text-[var(--menu-text-muted)]">
            Статусы уроков
          </div>
          <div className="space-y-0 text-[clamp(10px,1.65vw,12px)] leading-[1.15] text-[var(--menu-text)]">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-5 rounded-full bg-[var(--progress-good)]" />
                <span>Пройдено</span>
                <span className="text-[clamp(9px,1.45vw,11px)] leading-none text-[var(--progress-good)]">✓</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-5 rounded-full bg-[var(--progress-low)]" />
              <span>Открыт</span>
              <span className="text-[clamp(9px,1.45vw,11px)] leading-none text-[var(--progress-low)]">○</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-5 rounded-full bg-[var(--progress-current)]" />
                <span>Сейчас</span>
                <span className="text-[clamp(9px,1.45vw,11px)] leading-none text-[var(--progress-current)]">▶</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-5 rounded-full bg-[var(--text-tertiary)]" />
              <span className="flex items-center gap-1.5">
                <span>Закрыто</span>
                <span className="text-[clamp(9px,1.45vw,11px)] leading-none text-[var(--menu-text-muted)]">🔒</span>
              </span>
            </div>
          </div>
        </div>

        <div className="-mx-2.5 border-t border-[var(--menu-divider)]" />
        <div className="space-y-3 pt-0.5">
          <p className="mx-auto max-w-full text-center text-[clamp(10px,1.65vw,11px)] leading-relaxed text-[var(--menu-text-muted)]">
            <span className="inline-flex items-center gap-1 text-[var(--menu-text)]">⚠ <span>Внимание</span></span>
            <br />
            Все набранные очки будут удалены.
            <br />
            Это действие нельзя отменить.
          </p>

          <button
            className="mx-auto mt-1 w-full max-w-full rounded-xl px-3 py-1.5 text-[clamp(10px,1.65vw,11px)] leading-none font-semibold border border-red-300/70 text-red-500 hover:bg-red-500/10 active:scale-[0.99] transition disabled:opacity-60 focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
            onClick={() => setConfirmResetOpen(true)}
            disabled={resetting}
          >
            Сбросить прогресс
          </button>
        </div>

      </div>

      {confirmResetOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/45 rounded-2xl">
          <div className="w-[clamp(156px,31vw,220px)] max-w-[calc(100vw-16px)] max-h-[calc(100dvh-102px)] overflow-y-auto rounded-xl border border-[var(--menu-border)] bg-[var(--menu-bg)] p-[clamp(8px,1.6vw,10px)] space-y-2.5 text-[var(--menu-text)]">
            <div className="text-[clamp(11px,2vw,14px)] font-semibold text-[var(--menu-text)]">Сбросить весь прогресс?</div>
            <div className="text-[clamp(10px,1.65vw,12px)] text-[var(--menu-text-muted)]">
              Это удалит набранные очки во всех уроках.
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                className="flex-1 rounded-lg px-3 py-1.5 text-[clamp(10px,1.65vw,12px)] border border-[var(--menu-segment-border)] text-[var(--menu-text)] hover:bg-[var(--menu-hover)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
                onClick={() => setConfirmResetOpen(false)}
                disabled={resetting}
              >
                Отмена
              </button>
              <button
                className="flex-1 rounded-lg px-3 py-1.5 text-[clamp(10px,1.65vw,12px)] border border-red-300/70 text-red-500 hover:bg-red-500/10 disabled:opacity-60 focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--menu-focus)] focus-visible:outline-offset-2"
                onClick={handleResetProgress}
                disabled={resetting}
              >
                {resetting ? 'Сброс…' : 'Сбросить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
