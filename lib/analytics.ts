'use client';

const GA_STORAGE_EXCLUDE_KEY = 'deda_exclude_from_analytics';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

type AnalyticsValue = string | number | boolean | null | undefined;

function sanitizeParams(params?: Record<string, AnalyticsValue>) {
  if (!params) return undefined;

  const sanitized = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  );

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

export function analyticsAllowed() {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(GA_STORAGE_EXCLUDE_KEY) !== '1';
}

export function trackEvent(
  eventName: string,
  params?: Record<string, AnalyticsValue>,
) {
  if (!analyticsAllowed()) return;
  if (typeof window.gtag !== 'function') return;

  window.gtag('event', eventName, sanitizeParams(params));
}
