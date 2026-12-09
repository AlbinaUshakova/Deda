'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import LandingAlphabet, { AlphabetTransliterationSwitch, AlphabetPronunciationNote } from './LandingAlphabet';
import SoundIcon from './SoundIcon';
import { stopLetterAudioPlayback } from '@/lib/playLetterAudio';

export default function GlobalAlphabetOverlay() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const panel = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ y: number; time: number } | null>(null);
  const close = useCallback(() => { setOpen(false); setOffset(0); }, []);

  useEffect(() => {
    const toggle = () => setOpen(value => !value);
    window.addEventListener('deda:toggle-alphabet', toggle);
    window.addEventListener('deda:profile-menu-opened', close);
    return () => {
      window.removeEventListener('deda:toggle-alphabet', toggle);
      window.removeEventListener('deda:profile-menu-opened', close);
    };
  }, [close]);
  useEffect(() => close(), [pathname, close]);

  useEffect(() => {
    const dialog = panel.current;
    if (!open || !dialog || !pathname.startsWith('/play/')) return;
    const trigger = document.querySelector<HTMLButtonElement>('[data-alphabet-trigger]');
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('button')?.focus();
    document.body.style.overflow = 'hidden';
    window.dispatchEvent(new CustomEvent('deda:alphabet-overlay-state', { detail: { open: true } }));
    const blockGameKeys = (event: KeyboardEvent) => {
      if (/^[1-4]$/.test(event.key)) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', blockGameKeys, true);
    return () => {
      window.removeEventListener('keydown', blockGameKeys, true);
      dialog.close();
      document.body.style.overflow = previousOverflow;
      stopLetterAudioPlayback();
      window.dispatchEvent(new CustomEvent('deda:alphabet-overlay-state', { detail: { open: false } }));
      trigger?.focus({ preventScroll: true });
    };
  }, [open, pathname]);

  if (!pathname.startsWith('/play/')) return null;
  return <dialog ref={panel} id="game-alphabet" className="simple-alphabet-popover" aria-modal="true" aria-label="Алфавит со звуком"
    style={offset ? { transform: `translateY(${offset}px)` } : undefined}
    onKeyDown={event => {
      if (event.key !== 'Tab') return;
      const controls = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(control => control.getClientRects().length > 0);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const box = event.currentTarget.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
    }}>
    <div className="alphabet-sheet-grab" aria-hidden="true"
      onPointerDown={event => {
        swipe.current = { y: event.clientY, time: performance.now() };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => { if (swipe.current) setOffset(Math.max(0, event.clientY - swipe.current.y)); }}
      onPointerUp={event => {
        const start = swipe.current;
        swipe.current = null;
        if (start && (event.clientY - start.y >= 80 || (event.clientY - start.y >= 40 && performance.now() - start.time < 300))) close();
        else setOffset(0);
      }}
      onPointerCancel={() => { swipe.current = null; setOffset(0); }}><span/></div>
    <div className="simple-popover-heading alphabet-popover-toolbar"><p className="alphabet-popover-hint"><SoundIcon/>Нажми на букву — услышишь произношение</p><button type="button" onClick={close} aria-label="Скрыть алфавит">×</button></div>
    <div className="alphabet-dialog-body"><AlphabetTransliterationSwitch/><LandingAlphabet/><AlphabetPronunciationNote/></div>
  </dialog>;
}
