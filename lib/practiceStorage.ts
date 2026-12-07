'use client';

import { emptyPractice, parsePractice, type PracticeState } from './practice';

const STORAGE_KEY = 'deda_reading_practice_v1';
export const PRACTICE_UPDATED = 'deda:practice-updated';

export function readPractice(): PracticeState {
  try { return parsePractice(window.localStorage.getItem(STORAGE_KEY)); }
  catch { return emptyPractice(); }
}

export function savePractice(state: PracticeState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(PRACTICE_UPDATED));
    return true;
  } catch { return false; }
}
