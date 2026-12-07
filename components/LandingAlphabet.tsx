'use client';

import { useEffect, useState } from 'react';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio } from '@/lib/playLetterAudio';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, type TransliterationMode } from '@/lib/transliteration';

const GEORGIAN_ALPHABET = [
  'ა', 'ბ', 'გ', 'დ', 'ე', 'ვ', 'ზ', 'თ', 'ი', 'კ', 'ლ',
  'მ', 'ნ', 'ო', 'პ', 'ჟ', 'რ', 'ს', 'ტ', 'უ', 'ფ', 'ქ',
  'ღ', 'ყ', 'შ', 'ჩ', 'ც', 'ძ', 'წ', 'ჭ', 'ხ', 'ჯ', 'ჰ',
];

const GEORGIAN_ALPHABET_ROWS = [
  GEORGIAN_ALPHABET.slice(0, 7),
  GEORGIAN_ALPHABET.slice(7, 14),
  GEORGIAN_ALPHABET.slice(14, 21),
  GEORGIAN_ALPHABET.slice(21, 28),
  GEORGIAN_ALPHABET.slice(28),
];



export default function LandingAlphabet() {
  const [transliterationMode, setTransliterationMode] = useState<TransliterationMode>('ru');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSettings = () => {
      setTransliterationMode(getSettings().transliterationMode);
    };
    syncSettings();
    window.addEventListener('deda:settings-updated', syncSettings as EventListener);
    return () => window.removeEventListener('deda:settings-updated', syncSettings as EventListener);
  }, []);

  const speakLetter = (letter: string) => {
    void playLetterAudio({
      audioSrc: geLetterAudioMap[letter],
      fallbackText: letter,
    });
  };

  return (
    <div className="landing-alphabet-shell rounded-[clamp(10px,1.3vw,15px)] border border-white/70 bg-white/55 p-[clamp(2px,0.45vw,5px)] shadow-[0_10px_24px_rgba(15,23,42,0.06)] backdrop-blur-[6px]">
      <div className="landing-alphabet-rows flex flex-col gap-[clamp(1px,0.34vw,4px)]">
        {GEORGIAN_ALPHABET_ROWS.map((row, rowIdx) => (
          <div
            key={`landing-alphabet-row-${rowIdx}`}
            className={row.length === 7 ? 'landing-alphabet-grid grid grid-cols-7 gap-[clamp(1px,0.34vw,4px)]' : 'landing-alphabet-grid--short grid grid-cols-5 gap-[clamp(1px,0.34vw,4px)] mx-auto w-[calc(71.428%-2px)]'}
          >
            {row.map((ch, index) => (
              <button
                key={ch}
                type="button"
                onClick={() => speakLetter(ch)}
                className={`landing-alphabet-key home-alphabet-key aspect-square rounded-lg border border-slate-200/75 bg-white/90 py-[3px] text-center shadow-sm transition-all hover:border-[rgba(249,115,22,0.35)] hover:bg-slate-50${rowIdx === 0 && index === 0 ? ' home-alphabet-key--active' : ''}`}
                title={`Озвучить букву ${ch}`}
                aria-label={`Озвучить букву ${ch}`}
              >
                <div className="landing-alphabet-letter home-alphabet-letter translate-y-[-1px] text-[clamp(14px,2.7vw,19px)] leading-none text-black">{ch}</div>
                <div className="landing-alphabet-translit home-alphabet-translit mt-[2px] text-[clamp(6px,1.2vw,8px)] leading-none text-slate-400">{geLetterToHint(ch, transliterationMode)}</div>
              </button>
            ))}
          </div>
        ))}
      </div>
      <style jsx>{`
        :global(html[data-theme='dark']) .landing-alphabet-shell {
          border-color: rgba(148, 163, 184, 0.16);
          background: linear-gradient(180deg, rgba(47, 45, 49, 0.58), rgba(31, 32, 36, 0.7));
          box-shadow: 0 12px 24px rgba(2, 6, 23, 0.14);
          backdrop-filter: blur(10px);
        }

        :global(html[data-theme='dark']) .landing-alphabet-key {
          border-color: rgba(148, 163, 184, 0.16) !important;
          background: rgba(58, 56, 62, 0.68) !important;
          box-shadow: 0 1px 4px rgba(2, 6, 23, 0.14) !important;
        }

        :global(html[data-theme='dark']) .landing-alphabet-key.home-alphabet-key--active {
          border-color: rgba(108, 139, 255, 0.33) !important;
          background: rgba(108, 139, 255, 0.055) !important;
          box-shadow:
            0 0 0 1px rgba(108, 139, 255, 0.14),
            0 3px 8px rgba(108, 139, 255, 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
        }

        :global(html[data-theme='dark']) .landing-alphabet-key:hover {
          border-color: rgba(249, 115, 22, 0.22) !important;
          background: rgba(64, 62, 70, 0.88) !important;
        }

        :global(html[data-theme='dark']) .landing-alphabet-letter {
          color: #f8fafc !important;
        }

        :global(html[data-theme='dark']) .landing-alphabet-translit {
          color: rgba(203, 213, 225, 0.72) !important;
        }

        @media (max-width: 767px) {
          .landing-alphabet-shell {
            width: 86%;
            margin-inline: auto;
            padding: 2px;
          }

          .landing-alphabet-grid {
            gap: 2px;
          }

          .landing-alphabet-grid--short {
            width: 71.428%;
          }

          .landing-alphabet-key {
            border-radius: 8px;
            padding-top: 2px;
            padding-bottom: 2px;
          }

          .landing-alphabet-letter {
            font-size: clamp(13px, 4.4vw, 18px);
          }

          .landing-alphabet-translit {
            font-size: clamp(6px, 2vw, 8px);
          }
        }
      `}</style>
    </div>
  );
}
