'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import LandingAlphabet, { AlphabetTransliterationSwitch, AlphabetPronunciationNote } from './LandingAlphabet';
import SoundIcon from './SoundIcon';
import { stopLetterAudioPlayback } from '@/lib/playLetterAudio';

export default function GlobalAlphabetOverlay() {
  const pathname = usePathname();
  const [open,setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const toggle = () => setOpen(value => !value);
    const close = () => setOpen(false);
    window.addEventListener('deda:toggle-alphabet',toggle);
    window.addEventListener('deda:profile-menu-opened',close);
    return () => { window.removeEventListener('deda:toggle-alphabet',toggle); window.removeEventListener('deda:profile-menu-opened',close); stopLetterAudioPlayback(); };
  },[]);
  useEffect(() => setOpen(false),[pathname]);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('deda:alphabet-overlay-state',{detail:{open}}));
    if (!open) { stopLetterAudioPlayback(); return; }
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const outside = (event: MouseEvent) => { const target=event.target as HTMLElement; if (!panel.current?.contains(target) && !target.closest('[data-alphabet-trigger]')) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if(event.key==='Escape') { setOpen(false); document.querySelector<HTMLButtonElement>('[data-alphabet-trigger]')?.focus(); } };
    document.addEventListener('mousedown',outside);
    document.addEventListener('keydown',escape);
    return () => {document.removeEventListener('mousedown',outside);document.removeEventListener('keydown',escape);};
  },[open]);
  if (!open || !pathname.startsWith('/play/')) return null;
  return <div ref={panel} id="game-alphabet" className="simple-alphabet-popover" role="dialog" aria-label="Алфавит со звуком"><div className="simple-popover-heading"><h2>Грузинский алфавит</h2><button type="button" onClick={()=>setOpen(false)} aria-label="Скрыть алфавит">×</button></div><p className="alphabet-popover-hint"><SoundIcon/>Нажми на букву — услышишь произношение</p><AlphabetTransliterationSwitch/><LandingAlphabet/><AlphabetPronunciationNote/></div>;
}
