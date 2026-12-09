'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export default function LandingPracticeStart() {
  const primary = useRef<HTMLAnchorElement>(null);
  const [showDock, setShowDock] = useState(false);

  useEffect(() => {
    const button = primary.current;
    const footer = document.querySelector('.site-footer');
    if (!button || !footer) return;
    const mobile = window.matchMedia('(max-width: 760px)');
    let buttonObserver: IntersectionObserver | undefined;
    let footerObserver: IntersectionObserver | undefined;

    const watch = () => {
      buttonObserver?.disconnect();
      footerObserver?.disconnect();
      if (!mobile.matches) { setShowDock(false); return; }
      const headerHeight = document.querySelector('.app-header')?.getBoundingClientRect().height ?? 62;
      let passedButton = button.getBoundingClientRect().bottom <= headerHeight;
      let nearFooter = footer.getBoundingClientRect().top <= window.innerHeight + 24;
      const update = () => setShowDock(passedButton && !nearFooter);
      buttonObserver = new IntersectionObserver(([entry]) => {
        passedButton = entry.boundingClientRect.bottom <= headerHeight;
        update();
      }, { rootMargin: `-${headerHeight}px 0px 0px 0px` });
      footerObserver = new IntersectionObserver(([entry]) => {
        nearFooter = entry.isIntersecting;
        update();
      }, { rootMargin: '0px 0px 24px 0px' });
      buttonObserver.observe(button);
      footerObserver.observe(footer);
      update();
    };

    watch();
    mobile.addEventListener('change', watch);
    window.addEventListener('resize', watch);
    return () => {
      buttonObserver?.disconnect();
      footerObserver?.disconnect();
      mobile.removeEventListener('change', watch);
      window.removeEventListener('resize', watch);
    };
  }, []);

  return <>
    <Link ref={primary} href="/study/all" className="ui-button ui-button-primary home-primary-read">Читать</Link>
    {showDock && <div className="home-reading-dock"><Link href="/study/all" className="ui-button ui-button-primary" aria-label="Продолжить чтение">Читать</Link></div>}
  </>;
}
