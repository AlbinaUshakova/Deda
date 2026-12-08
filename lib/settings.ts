'use client';

export type Settings = { theme: 'light' | 'dark'; transliterationMode: 'ru' | 'latin' };
const KEY = 'deda_settings_v1';
const DEFAULT_SETTINGS: Settings = { theme:'light',transliterationMode:'ru' };
const normalize = (value: Partial<Settings>): Settings => ({theme:value.theme==='dark'?'dark':'light',transliterationMode:value.transliterationMode==='latin'?'latin':'ru'});
export function applyThemeToDocument(theme: Settings['theme']) {
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme',theme==='dark'?'dark':'light');
}
export function getSettings(): Settings {
  if (typeof window==='undefined') return DEFAULT_SETTINGS;
  try {return normalize(JSON.parse(localStorage.getItem(KEY)||'{}')||{});} catch {return DEFAULT_SETTINGS;}
}
export function setSettings(value: Partial<Settings>) {
  if(typeof window==='undefined') return;
  const next=normalize({...getSettings(),...value});
  localStorage.setItem(KEY,JSON.stringify(next)); applyThemeToDocument(next.theme);
  window.dispatchEvent(new CustomEvent('deda:settings-updated'));
}
