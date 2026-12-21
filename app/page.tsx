import Image from 'next/image';
import Link from 'next/link';
import { PromoFeature } from '@/components/site/promo-feature';
import { StickyBookingBar } from '@/components/site/sticky-booking-bar';
import { TrackedAnchor, TrackedLink } from '@/components/site/tracked-link';
import { buildFaq } from '@/lib/faq';
import { loadLandingData, type ServiceItem } from '@/lib/landing-data';
import { hoursInWords } from '@/lib/opening-hours';
import { SITE } from '@/lib/site';
import { buildStructuredData, serializeJsonLd } from '@/lib/structured-data';

import './landing.css';

// The page is rebuilt at most every 5 minutes, and right away when Paula
// changes a promo or a treatment (the admin API calls revalidatePath('/')).
export const revalidate = 300;

// The site's default title and description already describe this page
export const metadata = { alternates: { canonical: '/' } };

function ServiceList({ items }: { items: ServiceItem[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.name}>{item.name}</li>
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const data = await loadLandingData();
  const { promos, facial, corporal } = data;
  const faq = buildFaq(data);
  const hours = hoursInWords(data.hours);

  return (
    <main className="landing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildStructuredData(data, faq)),
        }}
      />
      <header className="site-header">
        <a
          className="brand"
          href="#inicio"
          aria-label="Paula Guerendiain Estética Integral — ir al inicio"
        >
          <Image
            src="/images/isotipo-paula-celeste.png"
            alt="Paula Guerendiain Estética Integral"
            width={46}
            height={55}
            priority
          />
        </a>
        <nav className="site-nav" aria-label="Navegación principal">
          <a href="#tratamientos">Tratamientos</a>
          <a href="#sobre-mi">Sobre mí</a>
          <a href="#contacto">Contacto</a>
          <Link className="nav-secondary" href="/mis-turnos" prefetch={false}>
            Mis turnos
          </Link>
        </nav>
        <TrackedLink
          className="button button-small"
          href="/reservar"
          prefetch={false}
          event="booking_start"
          params={{ placement: 'header' }}
        >
          Reservar turno
        </TrackedLink>
        <Link className="header-secondary" href="/mis-turnos" prefetch={false}>
          Mis turnos
        </Link>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <h1>
            <span className="eyebrow">Estética integral en Bahía Blanca</span>
            Tu piel, tu momento, tu bienestar.
          </h1>
          <p className="hero-text">
            Tratamientos faciales y corporales personalizados, pensados para
            cuidar tu piel con una mirada profesional y cercana.
          </p>
          <div className="hero-actions">
            <TrackedLink
              className="button"
              href="/reservar"
              prefetch={false}
              event="booking_start"
              params={{ placement: 'hero' }}
              data-booking-cta
            >
              Quiero reservar mi turno <span aria-hidden="true">→</span>
            </TrackedLink>
            <a className="text-link" href="#tratamientos">
              Ver tratamientos
            </a>
          </div>
          <div className="trust-line">
            <span>Atención personalizada</span>
            <span>Protocolos profesionales</span>
          </div>
        </div>
        <div className="hero-visual">
          <Image
            className="hero-portrait"
            src="/images/paula-retrato-sin-reflejos.png"
            alt="Paula Guerendiain, estética integral en Bahía Blanca"
            width={1254}
            height={1254}
            sizes="(max-width: 900px) 100vw, 55vw"
            priority
          />
          <div className="floating-note">Belleza que se siente bien</div>
        </div>
      </section>

      {promos.map((promo) => (
        <PromoFeature key={promo.id} promo={promo} />
      ))}

      <section className="korean-teaser" aria-labelledby="korean-teaser-title">
        <div className="korean-teaser-art" aria-hidden="true">
          <span>✧</span>
          <span>✦</span>
          <span>✧</span>
        </div>
        <div className="korean-teaser-copy">
          <p className="eyebrow">Próximamente · Nuevo tratamiento</p>
          <h2 id="korean-teaser-title">
            Korean <em>Skin Ritual</em>
          </h2>
          <p className="korean-subtitle">
            Una nueva experiencia de cuidado facial.
          </p>
          <p>
            Inspirado en el skincare coreano, un ritual pensado para mimar tu
            piel, favorecer su hidratación y acompañar su luminosidad natural.
          </p>
          <p className="korean-closing">
            Muy pronto en el consultorio. ¡No te lo pierdas!
          </p>
        </div>
      </section>

      <section className="intro" aria-label="Nuestra filosofía">
        <p>Un espacio para vos</p>
        <h2>Cuidar tu piel también es una forma de cuidarte.</h2>
        <p className="intro-copy">
          Cada piel y cada cuerpo tienen necesidades distintas. Por eso, cada
          encuentro comienza con una evaluación y continúa con un protocolo
          diseñado especialmente para vos.
        </p>
      </section>

      <section className="services-section" id="tratamientos">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Tratamientos</p>
            <h2>Elegí cómo querés cuidarte</h2>
          </div>
          <p>
            Combinamos experiencia, aparatología y cosmética profesional para
            acompañar tus objetivos de manera responsable.
          </p>
        </div>
        <div className="service-grid">
          <article className="service-card">
            <span className="service-number">01</span>
            <h3>Tratamientos faciales</h3>
            <p>
              Protocolos personalizados para limpiar, renovar, equilibrar y
              devolver luminosidad a tu piel.
            </p>
            <ServiceList items={facial} />
            <TrackedLink
              href="/reservar?categoria=facial"
              prefetch={false}
              event="booking_start"
              params={{ placement: 'services_facial' }}
            >
              Reservar un facial <span aria-hidden="true">→</span>
            </TrackedLink>
          </article>
          <article className="service-card">
            <span className="service-number">02</span>
            <h3>Tratamientos corporales</h3>
            <p>
              Un abordaje integral que combina cuidado de la piel, bienestar y
              aparatología.
            </p>
            <ServiceList items={corporal} />
            <TrackedLink
              href="/reservar?categoria=corporal"
              prefetch={false}
              event="booking_start"
              params={{ placement: 'services_corporal' }}
            >
              Reservar un corporal <span aria-hidden="true">→</span>
            </TrackedLink>
          </article>
          <article className="service-card gift-card-feature">
            <span className="service-number">03</span>
            <h3>Gift cards</h3>
            <p>
              Regalá un momento de cuidado y bienestar. Consultame por las
              diferentes opciones disponibles.
            </p>
            <div
              className="gift-card-gallery"
              aria-label="Modelos de gift cards disponibles"
            >
              <Image
                src="/images/gift-card-celeste.webp"
                alt="Gift card celeste de Paula Guerendiain Estética Integral"
                width={1536}
                height={1024}
                sizes="(max-width: 560px) 100vw, 50vw"
              />
              <Image
                src="/images/gift-card-beige.webp"
                alt="Gift card beige de Paula Guerendiain Estética Integral"
                width={1536}
                height={1024}
                sizes="(max-width: 560px) 100vw, 50vw"
              />
            </div>
            <TrackedAnchor
              href={SITE.whatsappHref}
              target="_blank"
              rel="noreferrer"
              event="whatsapp_click"
              params={{ placement: 'gift_cards' }}
            >
              Consultar gift cards <span aria-hidden="true">→</span>
            </TrackedAnchor>
          </article>
        </div>
      </section>

      <section className="about" id="sobre-mi">
        <div className="about-mark" aria-hidden="true">
          PG
        </div>
        <div className="about-copy">
          <p className="eyebrow">Sobre mí</p>
          <h2>Experiencia, formación y dedicación en cada sesión.</h2>
          <p>
            Soy Paula Guerendiain, dermatocosmiatra. Desde 2012 me dedico
            profesionalmente a la estética y al cuidado integral de la piel.
          </p>
          <p>
            A lo largo de estos años construí mi experiencia combinando la
            práctica diaria en consultorio con una formación continua. Realicé
            cursos de actualización en la Asociación Argentina de Dermatología
            y capacitaciones intensivas, con clases teóricas y prácticas, en el
            Hospital Ramos Mejía de Buenos Aires.
          </p>
          <p>
            También formé parte del equipo docente de Prodermic, dictando
            clases en el curso de Cosmetología y acompañando la formación de
            nuevas profesionales.
          </p>
          <p>
            Completé mi formación en Dermatocosmiatría en la Academia
            Iberoamericana y aprobé el examen final con una calificación de 9.
            Continúo capacitándome para ofrecer una estética responsable,
            personalizada y en permanente evolución.
          </p>
          <p>
            Mi objetivo es que cada persona que llegue a mi espacio se sienta
            escuchada, cuidada y acompañada con profesionalismo, calidez y
            dedicación.
          </p>
          <p className="signature">Paula</p>
        </div>
      </section>

      <section className="booking-policy" id="politica-de-turnos">
        <div className="policy-intro">
          <p className="eyebrow">Información importante</p>
          <h2>Política de turnos y cancelaciones</h2>
          <p>
            Para cuidar la organización de la agenda y respetar el tiempo de
            cada paciente.
          </p>
        </div>
        <div className="policy-card">
          <div className="policy-time">
            <strong>24</strong>
            <span>
              horas de
              <br />
              anticipación
            </span>
          </div>
          <div className="policy-details">
            <p>
              Las cancelaciones o reprogramaciones deben realizarse con un
              mínimo de <strong>24 horas de anticipación.</strong>
            </p>
            <p>
              Si se cancela fuera de ese plazo,{' '}
              <strong>el turno deberá ser abonado.</strong>
            </p>
            <p>
              En sesiones incluidas en un pack, si la cancelación se realiza
              fuera del plazo establecido,{' '}
              <strong>la sesión se considerará utilizada.</strong>
            </p>
          </div>
          <p className="policy-note">
            Gracias por comprender y valorar nuestro tiempo.
          </p>
        </div>
      </section>

      <section className="faq" id="preguntas" aria-labelledby="faq-title">
        <div className="faq-heading">
          <p className="eyebrow">Preguntas frecuentes</p>
          <h2 id="faq-title">Lo que conviene saber antes de venir</h2>
        </div>
        <div className="faq-list">
          {faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="contact" id="contacto" data-booking-cta>
        <div>
          <p className="eyebrow">Tu momento empieza acá</p>
          <h2>¿Coordinamos tu próxima sesión?</h2>
          <p>
            Elegí el horario disponible que mejor se adapte a vos. Si
            necesitás asesoramiento, también podés escribirme por WhatsApp.
          </p>
          <div className="contact-actions">
            <TrackedLink
              className="button button-light"
              href="/reservar"
              prefetch={false}
              event="booking_start"
              params={{ placement: 'contact' }}
            >
              Reservar turno online <span aria-hidden="true">→</span>
            </TrackedLink>
            <TrackedAnchor
              className="contact-link"
              href={SITE.whatsappHref}
              target="_blank"
              rel="noreferrer"
              event="whatsapp_click"
              params={{ placement: 'contact' }}
            >
              Consultar por WhatsApp
            </TrackedAnchor>
          </div>
        </div>
        <address>
          <div>
            <span>Consultorio</span>
            <a href={SITE.mapsHref} target="_blank" rel="noreferrer">
              {SITE.address}
              <br />
              {SITE.city}, {SITE.region}
            </a>
          </div>
          {hours ? (
            <div>
              <span>Horarios</span>
              {hours}
              <br />
              Con turno previo
            </div>
          ) : null}
          <div>
            <span>WhatsApp</span>
            <a href={SITE.phoneHref}>{SITE.phoneDisplay}</a>
          </div>
          <div>
            <span>Instagram</span>
            <a href={SITE.instagramHref} target="_blank" rel="noreferrer">
              {SITE.instagramHandle}
            </a>
          </div>
        </address>
      </section>

      <footer className="site-footer" data-booking-cta>
        <a className="brand footer-brand" href="#inicio">
          <Image
            src="/images/logo-paula-celeste.png"
            alt="Paula Guerendiain Estética Integral"
            width={264}
            height={152}
          />
        </a>
        <p className="footer-links">
          <Link href="/mis-turnos" prefetch={false}>
            Mis turnos
          </Link>
          <span>Bahía Blanca · Buenos Aires</span>
        </p>
        <p>© {new Date().getFullYear()} Paula Guerendiain</p>
      </footer>

      <StickyBookingBar />
    </main>
  );
}
