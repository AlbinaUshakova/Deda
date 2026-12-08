'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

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
      <Link href={pathname === '/' ? '/' : '/lessons'} className="header-brand-label" aria-label={pathname === '/' ? 'Deda — главная' : 'Deda — к урокам'}>
        <span className="deda-brand-mark" lang="ka" aria-hidden="true">დ</span><span>Deda<span className="deda-brand-period">.</span></span>
      </Link>
      <button
        type="button"
        className={`header-control-btn header-control-btn--alphabet header-control-btn--alphabet-secondary inline-flex items-center justify-center px-2.5 ${
          alphabetOpen ? 'header-control-btn--active' : ''
        }`}
        onClick={() => {
          if (pathname === '/') {
            document.getElementById('landing-alphabet')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
          window.dispatchEvent(new CustomEvent('deda:toggle-alphabet'));
        }}
        aria-label="Показать или скрыть грузинский алфавит"
        title="Показать/скрыть алфавит"
      >
        Алфавит
      </button>
    </div>
  );
}
