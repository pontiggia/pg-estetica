import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BookingStep } from './booking-types';

const STEPS: { id: BookingStep; label: string }[] = [
  { id: 'treatments', label: 'Tratamiento' },
  { id: 'schedule', label: 'Día y horario' },
  { id: 'confirm', label: 'Confirmar' },
];

/** "1 Tratamiento — 2 Día y horario — 3 Confirmar"; done steps can be reopened */
export function StepIndicator({
  current,
  onGoTo,
}: {
  current: BookingStep;
  onGoTo: (step: BookingStep) => void;
}) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <ol className="flex items-center gap-2 text-[13px]" aria-label="Pasos de la reserva">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        const marker = (
          <span
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs',
              done && 'border-blue-text bg-blue-text text-white',
              active && 'border-primary bg-primary text-primary-foreground',
              !done && !active && 'border-input text-muted-foreground',
            )}
          >
            {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
          </span>
        );
        const label = (
          <span
            className={cn(
              active ? 'text-foreground' : 'text-muted-foreground',
              !active && 'hidden sm:inline',
            )}
          >
            {step.label}
          </span>
        );

        return (
          <li
            key={step.id}
            aria-current={active ? 'step' : undefined}
            className="flex items-center gap-2"
          >
            {index > 0 && (
              <span aria-hidden="true" className="h-px w-5 bg-input sm:w-8" />
            )}
            {done ? (
              <button
                type="button"
                onClick={() => onGoTo(step.id)}
                className="flex items-center gap-2 rounded-full pr-1 hover:[&>span:last-child]:text-foreground"
              >
                {marker}
                {label}
                <span className="sr-only"> (volver a este paso)</span>
              </button>
            ) : (
              <span className="flex items-center gap-2">
                {marker}
                {label}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
