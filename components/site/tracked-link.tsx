'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { track, type AnalyticsEvent } from '@/lib/analytics';

type Params = Record<string, string | number | boolean | undefined>;

interface TrackedProps {
  event: AnalyticsEvent;
  params?: Params;
}

/** Internal link that reports a GA4 event when it is followed */
export function TrackedLink({
  event,
  params,
  onClick,
  ...props
}: ComponentProps<typeof Link> & TrackedProps) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        track(event, params);
        onClick?.(e);
      }}
    />
  );
}

/** External link (WhatsApp, Instagram) that reports a GA4 event */
export function TrackedAnchor({
  event,
  params,
  onClick,
  ...props
}: ComponentProps<'a'> & TrackedProps) {
  return (
    <a
      {...props}
      onClick={(e) => {
        track(event, params);
        onClick?.(e);
      }}
    />
  );
}
