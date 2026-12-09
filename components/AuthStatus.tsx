'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getSettings, setSettings, type Settings } from '@/lib/settings';
import { AlphabetTransliterationSwitch } from './LandingAlphabet';

export default function AuthStatus() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [theme, setTheme] = useState<Settings['theme']>('light');
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    const closeMenu = () => {
        setOpen(false);
        triggerRef.current?.focus();
    };

    useEffect(() => setOpen(false), [pathname]);

    useEffect(() => {
        if (!open) return;
        closeRef.current?.focus();
        const outside = (event: MouseEvent) => {
            if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeMenu();
        };
        document.addEventListener('mousedown', outside);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('mousedown', outside);
            document.removeEventListener('keydown', escape);
        };
    }, [open]);

    useEffect(() => {
        const syncSettings = () => setTheme(getSettings().theme);
        syncSettings();
        window.addEventListener('deda:settings-updated', syncSettings);
        const close = () => setOpen(false);
        window.addEventListener('deda:toggle-alphabet', close);
        return () => {
            window.removeEventListener('deda:settings-updated', syncSettings);
            window.removeEventListener('deda:toggle-alphabet', close);
        };
    }, []);

    return (
        <div className="relative max-w-full" ref={menuRef}>
            <button
                ref={triggerRef}
                type="button"
                aria-label="Настройки"
                aria-expanded={open}
                aria-controls="deda-settings"
                className="header-control-btn header-control-btn--menu inline-flex items-center justify-center"
                onClick={() => {
                    if (!open) window.dispatchEvent(new CustomEvent('deda:profile-menu-opened'));
                    setOpen(!open);
                }}
            >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m9.5 3-.6 2.4-2 .9-2.3-.7-2.4 4.1 1.7 1.7v2.3l-1.7 1.7 2.4 4.1 2.3-.7 2 .9.6 2.3h5l.6-2.3 2-.9 2.3.7 2.4-4.1-1.7-1.7v-2.3l1.7-1.7-2.4-4.1-2.3.7-2-.9L14.5 3z"/>
                    <circle cx="12" cy="12" r="3.2"/>
                </svg>
            </button>
            {open && (
                <div id="deda-settings" className="settings-popover" role="dialog" aria-labelledby="settings-heading">
                    <div className="simple-popover-heading">
                        <h2 id="settings-heading">Настройки</h2>
                        <button ref={closeRef} type="button" onClick={closeMenu} aria-label="Закрыть настройки">×</button>
                    </div>
                    <section className="settings-section" aria-labelledby="theme-heading">
                        <h3 id="theme-heading">Тема</h3>
                        <div className="alphabet-transliteration settings-theme" role="group" aria-label="Тема">
                            <button type="button" aria-pressed={theme === 'light'} onClick={() => setSettings({ theme: 'light' })}>Светлая</button>
                            <button type="button" aria-pressed={theme === 'dark'} onClick={() => setSettings({ theme: 'dark' })}>Тёмная</button>
                        </div>
                    </section>
                    <section className="settings-section" aria-labelledby="transcription-heading">
                        <h3 id="transcription-heading">Транскрипция</h3>
                        <AlphabetTransliterationSwitch/>
                    </section>
                    {(pathname.startsWith('/study/') || pathname.startsWith('/play/')) && <nav className="settings-work-links" aria-label="Информация о сайте"><Link href="/privacy">Конфиденциальность</Link><Link href="/terms">Условия</Link><Link href="/contact">Контакты</Link></nav>}
                </div>
            )}
        </div>
    );
}
