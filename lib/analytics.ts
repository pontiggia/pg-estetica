// Google Analytics 4. Set NEXT_PUBLIC_GA_ID (e.g. "G-XXXXXXXXXX") to turn it
// on; without it nothing is loaded and every call below does nothing.
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || '';

export type AnalyticsEvent =
  | 'login_start'
  | 'booking_start'
  | 'promo_click'
  | 'treatment_select'
  | 'date_select'
  | 'time_select'
  | 'booking_complete'
  | 'booking_error'
  | 'booking_cancel'
  | 'whatsapp_click';

type Params = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Sends an event to GA4. Safe to call anywhere on the client. */
export function track(event: AnalyticsEvent, params: Params = {}): void {
  if (typeof window === 'undefined' || !GA_ID) return;
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', event, params);
}
