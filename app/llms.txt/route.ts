// A plain-text summary of the business for AI assistants (llmstxt.org).
// Built from the same data as the landing, so it never says something else.
import { buildFaq } from '@/lib/faq';
import { loadLandingData, type ServiceItem } from '@/lib/landing-data';
import { hoursInWords } from '@/lib/opening-hours';
import { SITE } from '@/lib/site';

export const revalidate = 300;

function serviceLines(items: ServiceItem[]): string {
  return items
    .map((s) => `- ${s.name}${s.description ? `: ${s.description}` : ''}`)
    .join('\n');
}

export async function GET() {
  const data = await loadLandingData();
  const hours = hoursInWords(data.hours);
  const faq = buildFaq(data);

  const body = `# ${SITE.name}

> Consultorio de estética integral en ${SITE.city}, Argentina, atendido por ${SITE.owner}. Tratamientos faciales y corporales personalizados, con turnos que se reservan online.

## Datos

- Dirección: ${SITE.address}, ${SITE.city}, ${SITE.region}, Argentina
- WhatsApp y teléfono: ${SITE.phoneDisplay}
- Instagram: ${SITE.instagramHandle} (${SITE.instagramHref})
- Sitio: ${SITE.url}
${hours ? `- Horarios: ${hours}, con turno previo\n` : ''}- Reserva de turnos: ${SITE.url}/reservar (se ingresa con una cuenta de Google)

## Tratamientos faciales

${serviceLines(data.facial)}

## Tratamientos corporales

${serviceLines(data.corporal)}

## Sobre ${SITE.owner}

Es dermatocosmiatra y se dedica profesionalmente a la estética y al cuidado integral de la piel desde 2012. Realizó cursos de actualización en la Asociación Argentina de Dermatología y capacitaciones intensivas en el Hospital Ramos Mejía de Buenos Aires. Fue docente del curso de Cosmetología de Prodermic. Completó su formación en Dermatocosmiatría en la Academia Iberoamericana y aprobó el examen final con una calificación de 9.

## Preguntas frecuentes

${faq.map((item) => `### ${item.question}\n\n${item.answer}`).join('\n\n')}

## Enlaces

- [Inicio](${SITE.url}): tratamientos, promociones vigentes, política de turnos y contacto
- [Reservar turno](${SITE.url}/reservar): elegir tratamiento, día y horario
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
