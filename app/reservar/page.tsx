import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ClientLayout } from '@/components/client-layout';
import { BookingWizard } from '@/components/booking/booking-wizard';

export const metadata: Metadata = {
  title: 'Reservar turno',
  description:
    'Elegí tu tratamiento, el día y el horario, y reservá tu turno online.',
  // Needs a login, so there is nothing to index
  robots: { index: false, follow: false },
};

export default function ReservarPage() {
  return (
    <ClientLayout>
      {/* The wizard reads ?promo= and ?categoria= from the URL */}
      <Suspense fallback={null}>
        <BookingWizard />
      </Suspense>
    </ClientLayout>
  );
}
