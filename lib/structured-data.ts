// schema.org description of the business, read by Google, Bing and AI
// assistants. Everything here must also be true on the visible page.
import type { FaqItem } from "./faq"
import type { LandingData, ServiceItem } from "./landing-data"
import { hoursForSchema } from "./opening-hours"
import { SITE } from "./site"

const BUSINESS_ID = `${SITE.url}/#negocio`
const PERSON_ID = `${SITE.url}/#paula`
const WEBSITE_ID = `${SITE.url}/#sitio`

function offers(items: ServiceItem[], category: string) {
  return items.map((item) => ({
    "@type": "Offer",
    itemOffered: {
      "@type": "Service",
      name: item.name,
      ...(item.description ? { description: item.description } : {}),
      serviceType: category,
      provider: { "@id": BUSINESS_ID },
      areaServed: { "@type": "City", name: SITE.city },
    },
  }))
}

export function buildStructuredData(
  data: Pick<LandingData, "facial" | "corporal" | "hours">,
  faq: FaqItem[],
) {
  const hours = hoursForSchema(data.hours)

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BeautySalon",
        "@id": BUSINESS_ID,
        name: SITE.name,
        alternateName: [SITE.shortName, "Paula Guerendiain Estética"],
        description: SITE.description,
        url: SITE.url,
        telephone: SITE.phoneE164,
        image: [
          `${SITE.url}/images/paula-retrato-sin-reflejos.png`,
          `${SITE.url}/opengraph-image.png`,
        ],
        logo: `${SITE.url}/icons/icon-512.png`,
        address: {
          "@type": "PostalAddress",
          streetAddress: SITE.address,
          addressLocality: SITE.city,
          addressRegion: SITE.region,
          postalCode: SITE.postalCode,
          addressCountry: SITE.country,
        },
        hasMap: SITE.mapsHref,
        areaServed: { "@type": "City", name: SITE.city },
        currenciesAccepted: "ARS",
        knowsLanguage: "es",
        sameAs: [SITE.instagramHref],
        founder: { "@id": PERSON_ID },
        ...(hours.length ? { openingHoursSpecification: hours } : {}),
        contactPoint: {
          "@type": "ContactPoint",
          telephone: SITE.phoneE164,
          contactType: "reservas",
          availableLanguage: "Spanish",
          areaServed: "AR",
        },
        potentialAction: {
          "@type": "ReserveAction",
          name: "Reservar turno online",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE.url}/reservar`,
            inLanguage: "es-AR",
            actionPlatform: [
              "https://schema.org/DesktopWebPlatform",
              "https://schema.org/MobileWebPlatform",
            ],
          },
          result: { "@type": "Reservation", name: "Turno de estética" },
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Tratamientos",
          itemListElement: [
            {
              "@type": "OfferCatalog",
              name: "Tratamientos faciales",
              itemListElement: offers(data.facial, "Tratamiento facial"),
            },
            {
              "@type": "OfferCatalog",
              name: "Tratamientos corporales",
              itemListElement: offers(data.corporal, "Tratamiento corporal"),
            },
          ],
        },
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: SITE.owner,
        jobTitle: "Especialista en estética y cuidado de la piel",
        description:
          "Se dedica profesionalmente a la estética y al cuidado integral de la piel desde 2012.",
        image: `${SITE.url}/images/paula-retrato-sin-reflejos.png`,
        url: SITE.url,
        worksFor: { "@id": BUSINESS_ID },
        workLocation: { "@id": BUSINESS_ID },
        knowsAbout: [
          "Cosmetología",
          "Dermatocosmiatría",
          "Tratamientos faciales",
          "Tratamientos corporales",
        ],
        sameAs: [SITE.instagramHref],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE.url,
        name: SITE.name,
        inLanguage: "es-AR",
        publisher: { "@id": BUSINESS_ID },
      },
      {
        "@type": "WebPage",
        "@id": `${SITE.url}/#pagina`,
        url: SITE.url,
        name: "Paula Guerendiain | Estética Integral en Bahía Blanca",
        description: SITE.description,
        inLanguage: "es-AR",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": BUSINESS_ID },
        primaryImageOfPage: `${SITE.url}/opengraph-image.png`,
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE.url}/#preguntas`,
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  }
}

/** Safe to put inside a <script> tag: "<" cannot close it */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c")
}
