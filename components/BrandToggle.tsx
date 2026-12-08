'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import DedaSymbol from './DedaSymbol';
import SoundIcon from './SoundIcon';

export default function BrandToggle() {
  const pathname = usePathname();
  const [alphabetOpen, setAlphabetOpen] = useState(false);

  useEffect(() => {
    const onAlphabetOverlayState = (event: Event) => {
      const custom = event as CustomEvent<{ open?: boolean }>;
      setAlphabetOpen(Boolean(custom.detail?.open));
    };
    window.addEventListener('deda:alphabet-overlay-state', onAlphabetOverlayState as EventListener);
    return () => {
      window.removeEventListener('deda:alphabet-overlay-state', onAlphabetOverlayState as EventListener);
    };
  }, []);

  return (
    <div className="header-brand-wrap inline-flex items-center gap-4">
      <Link href="/" className="header-brand-label" aria-label="Deda — главная">
        <span className="deda-brand-mark" aria-hidden="true"><DedaSymbol/></span><span>Deda<span className="deda-brand-period">.</span></span>
      </Link>
      {pathname.startsWith('/play/') && <button
        type="button"
        data-alphabet-trigger
        className={`header-control-btn header-control-btn--alphabet header-control-btn--alphabet-secondary inline-flex items-center justify-center px-2.5 ${
          alphabetOpen ? 'header-control-btn--active' : ''
        }`}
        onClick={() => {
          window.dispatchEvent(new CustomEvent('deda:toggle-alphabet'));
        }}
        aria-label="Показать или скрыть грузинский алфавит"
        aria-expanded={alphabetOpen}
        aria-controls="game-alphabet"
      >
        <SoundIcon size={16}/> <span>Алфавит</span>
      </button>}
    </div>
  );
}
