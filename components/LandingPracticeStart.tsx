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
  return <Link href={returning ? '/lessons' : '/practice'} className="landing-cta-btn inline-flex h-[54px] items-center justify-center rounded-2xl border border-[var(--accent)] bg-[var(--accent)] px-[18px] text-[18px] font-semibold text-white transition-opacity hover:opacity-90" onClick={() => trackEvent('open_reading_practice_click', { source: 'landing', returning })}>{returning ? 'Продолжить →' : 'Начать читать →'}</Link>;
}
