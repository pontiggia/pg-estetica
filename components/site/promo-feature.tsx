import { formatPrice } from '@/lib/catalog';
import { promoDatesLabel } from '@/lib/pricing';
import type { Promotion } from '@/lib/types';
import { TrackedLink } from './tracked-link';

/** "Promoción Semana de Navidad" -> "Promoción" + emphasised rest */
function splitTitle(title: string): [string, string] {
  const space = title.indexOf(' ');
  return space === -1 ? [title, ''] : [title.slice(0, space), title.slice(space + 1)];
}

function promoOffer(promo: Promotion): { figure: string; text: string } {
  const scope = promo.applies_to_all
    ? 'en todos los tratamientos'
    : 'en tratamientos seleccionados';
  if (promo.kind === 'fixed_price') {
    return {
      figure: formatPrice(promo.value),
      text: promo.applies_to_all ? 'cada tratamiento' : 'cada tratamiento seleccionado',
    };
  }
  if (promo.kind === 'percent') return { figure: `${promo.value}% off`, text: scope };
  return { figure: `${formatPrice(promo.value)} off`, text: scope };
}

/** A promotion on the landing page (styles in app/landing.css) */
export function PromoFeature({ promo }: { promo: Promotion }) {
  const [first, rest] = splitTitle(promo.title);
  const offer = promoOffer(promo);
  const dates = promoDatesLabel(promo);
  const titleId = `promo-${promo.id}`;

  return (
    <section className="promo-feature" aria-labelledby={titleId}>
      <div className="promo-ornament" aria-hidden="true">
        <span>✦</span>
        <span>✦</span>
        <span>✦</span>
      </div>
      <div className="promo-copy">
        <p className="eyebrow">Edición especial</p>
        <h2 id={titleId}>
          {first} {rest && <em>{rest}</em>}
        </h2>
        {promo.description && <p>{promo.description}</p>}
      </div>
      <div className="promo-action">
        <p className="promo-offer">
          <strong>{offer.figure}</strong>
          <span>{offer.text}</span>
        </p>
        <p>
          {dates ? `${dates}. ` : ''}
          El precio promocional se aplica solo al reservar.
        </p>
        <TrackedLink
          className="button promo-button"
          href={`/reservar?promo=${promo.id}`}
          prefetch={false}
          event="promo_click"
          params={{ promo: promo.title, placement: 'landing' }}
        >
          Reservar promoción <span aria-hidden="true">→</span>
        </TrackedLink>
      </div>
    </section>
  );
}
