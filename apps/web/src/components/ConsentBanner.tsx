'use client';

import { useEffect, useState } from 'react';

const CONSENT_COOKIE = 'jobcity_consent_v1';

interface ConsentState {
  analytics: boolean;
  ads: boolean;
}

function readConsentCookie(): ConsentState | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`));
  if (!match) return null;
  try {
    const val = decodeURIComponent(match.split('=')[1] ?? '');
    const parsed = JSON.parse(val) as Partial<ConsentState>;
    return { analytics: Boolean(parsed.analytics), ads: Boolean(parsed.ads) };
  } catch {
    return null;
  }
}

function writeConsentCookie(state: ConsentState): void {
  const maxAge = 60 * 60 * 24 * 180; // 180 days
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(state))}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: state.analytics ? 'granted' : 'denied',
      ad_storage: state.ads ? 'granted' : 'denied',
      ad_user_data: state.ads ? 'granted' : 'denied',
      ad_personalization: state.ads ? 'granted' : 'denied',
    });
  }
}

/**
 * Privacy-conscious Cookie & Consent Mode v2 banner (fixed bottom overlay -> zero CLS).
 */
export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = readConsentCookie();
    if (!existing) setVisible(true);
  }, []);

  if (!visible) return null;

  const choose = (state: ConsentState) => {
    writeConsentCookie(state);
    setVisible(false);
  };

  return (
    <aside
      aria-label="Cookie and privacy preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-4 shadow-lg sm:flex sm:items-center sm:justify-between sm:gap-4"
    >
      <p className="text-xs leading-5 text-slate-600">
        JobCity.com.lk uses essential cookies for site functionality and optional cookies for
        privacy-conscious analytics and advertising. Read our{' '}
        <a href="/privacy-policy" className="font-medium text-brand-600 underline">
          Privacy Policy
        </a>
        .
      </p>
      <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
        <button
          type="button"
          onClick={() => choose({ analytics: false, ads: false })}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => choose({ analytics: true, ads: true })}
          className="rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
        >
          Accept All
        </button>
      </div>
    </aside>
  );
}
