'use client';

import { useEffect, useState } from 'react';
import { TrackedLink } from './tracked-link';

/**
 * Booking button fixed to the bottom of the screen on phones.
 *
 * It steps aside while another booking button is on screen (anything marked
 * with data-booking-cta), so there is always exactly one within reach.
 */
export function StickyBookingBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const targets = document.querySelectorAll('[data-booking-cta]');
    const onScreen = new Set<Element>();

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      }
      setVisible(onScreen.size === 0);
    });

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="booking-bar" data-visible={visible} inert={!visible}>
      <TrackedLink
        className="button"
        href="/reservar"
        prefetch={false}
        event="booking_start"
        params={{ placement: 'sticky_bar' }}
      >
        Reservar turno <span aria-hidden="true">→</span>
      </TrackedLink>
    </div>
  );
}
