'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readPractice } from '@/lib/practiceStorage';
import { trackEvent } from '@/lib/analytics';

export default function LandingPracticeStart() {
  const [returning, setReturning] = useState(false);
  useEffect(() => {
    const state = readPractice();
    setReturning(!!state.active || Object.keys(state.days).length > 0);
  }, []);
  return <Link href={returning ? '/lessons' : {pathname:'/practice',query:{lesson:'ep1'}}} className="ui-button ui-button-primary" onClick={() => trackEvent('open_reading_practice_click', { source: 'landing', returning })}>{returning ? 'Продолжить мой урок' : 'Начать первый урок'} <span aria-hidden="true">↗</span></Link>;
}
