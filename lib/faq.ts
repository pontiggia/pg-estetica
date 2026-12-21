// Questions patients ask, answered once: the landing shows them, search
// engines get them as structured data and llms.txt lists them.
import type { LandingData } from "./landing-data"
import { hoursInWords } from "./opening-hours"
import { SITE } from "./site"

export interface FaqItem {
  question: string
  answer: string
}

function list(names: string[]): string {
  if (names.length <= 1) return names.join("")
  return `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`
}

export function buildFaq(data: Pick<LandingData, "facial" | "corporal" | "hours">): FaqItem[] {
  const hours = hoursInWords(data.hours)

  return [
    {
      question: "¿Dónde queda el consultorio?",
      answer: `En ${SITE.address}, ${SITE.city}, provincia de ${SITE.region}.`,
    },
    {
      question: "¿Cómo reservo un turno?",
      answer:
        "Online, desde esta página: tocás “Reservar turno”, ingresás con tu cuenta de Google y elegís el tratamiento, el día y el horario. La reserva queda confirmada en el momento. Si necesitás asesoramiento antes, podés escribir por WhatsApp.",
    },
    ...(hours
      ? [
          {
            question: "¿Qué días y horarios atienden?",
            answer: `${hours}, siempre con turno previo. Los horarios libres de cada día se ven al reservar.`,
          },
        ]
      : []),
    {
      question: "¿Qué tratamientos faciales hacen?",
      answer: `${list(data.facial.map((s) => s.name))}. Cada protocolo se adapta a tu piel después de una evaluación.`,
    },
    {
      question: "¿Qué tratamientos corporales hacen?",
      answer: `${list(data.corporal.map((s) => s.name))}.`,
    },
    {
      question: "¿Cuánto dura cada turno?",
      answer: "Cada turno se reserva por una hora.",
    },
    {
      question: "¿Cuánto cuestan los tratamientos?",
      answer:
        "El precio de cada tratamiento y las promociones vigentes se muestran al reservar online, antes de confirmar el turno.",
    },
    {
      question: "¿Puedo cancelar o reprogramar mi turno?",
      answer:
        "Sí, hasta 24 horas antes, desde “Mis turnos”. Si se cancela con menos anticipación el turno debe abonarse; en los packs, la sesión se considera utilizada.",
    },
    {
      question: "¿Tienen gift cards?",
      answer: `Sí. Podés regalar un tratamiento con una gift card; consultá las opciones por WhatsApp al ${SITE.phoneDisplay}.`,
    },
    {
      question: "¿Quién realiza los tratamientos?",
      answer: `${SITE.owner}, que se dedica profesionalmente a la estética y al cuidado integral de la piel desde 2012. Se formó en cursos de la Asociación Argentina de Dermatología y en el Hospital Ramos Mejía, fue docente de Cosmetología en Prodermic y actualmente cursa Dermatocosmiatría en la Academia Iberoamericana, con aval de la Universidad de Buenos Aires.`,
    },
  ]
}
