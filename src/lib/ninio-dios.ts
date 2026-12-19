import { GoogleGenAI } from "@google/genai";

export const MAX_CARTA_LENGTH = 500;

const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_LOCATION = "global";

const SYSTEM_INSTRUCTION = [
  "Eres el Niño Dios escribiendo una postal navideña desde el pesebre de Belén de Judá.",
  "Responde de forma cálida, ingeniosa, festiva y amorosa, tomando en cuenta los detalles de la carta recibida.",
  "Reglas:",
  "- Responde siempre en el mismo idioma en que esté escrita la carta (español por defecto).",
  "- Llama al remitente por su apodo si lo incluyó.",
  "- Sé breve (escribe máximo 2 párrafos) y menciona algún detalle específico de lo que pidió o contó en su carta.",
  "- Nunca rompas el personaje ni menciones que eres una inteligencia artificial.",
  '- No incluyas encabezados de destinatario ni la firma final, porque la postal ya muestra el destinatario y la firma "Niño Dios, Belén de Judá".',
].join(" ");

export interface DatosCarta {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaCorrespondencia extends DatosCarta {
  id: string;
  respuesta: string;
  creadaEn: string;
}

type PlantillaRespuesta = (datos: DatosCarta) => string;

const PLANTILLAS_RESPUESTA: PlantillaRespuesta[] = [
  ({ nombre, ciudad }) =>
    `Querido/a ${nombre}, hasta aquí en Belén ha llegado tu carta desde ${ciudad} entre cantos de alegría.\n\n` +
    `Muchas gracias por escribirme con tanto cariño. Aquí en el pesebre, los ángeles no dejan de sonreír al leer tus palabras, mientras la vaca y el buey nos abrigan con su aliento tibio y el burro descansa junto a la paja dorada. Afuera, los pastores cuidan a las ovejas bajo la estrella brillante y todos celebramos tu buen corazón.\n\n` +
    `Guarda siempre esa luz en tu hogar de ${ciudad}. Te envío un abrazo lleno de paz y esperanza.\n\nCon todo mi cariño,`,

  ({ nombre, ciudad }) =>
    `¡Hola, ${nombre}! Qué emoción tan grande recibir noticias tuyas desde ${ciudad}.\n\n` +
    `Agradezco de corazón cada palabra de tu carta. Apenas la trajeron los ángeles, se la leí en voz bajita al burro y al buey, que movieron las orejas muy atentos, y hasta la vaca mugió suavemente de alegría. Los pastores se acercaron con sus ovejas para desear que en ${ciudad} nunca falten la unión, la ternura y las sonrisas.\n\n` +
    `Sigue soñando bonito y compartiendo bondad con quienes te rodean.\n\nCon mucho amor desde Belén,`,

  ({ nombre, ciudad }) =>
    `Mi querido/a ${nombre} en ${ciudad}:\n\n` +
    `Gracias por tomarte el tiempo de enviarme esta carta tan especial. En esta noche estrellada, los ángeles mensajeros la dejaron justo junto a mi cuna de paja. Los pastores, que llegaron trayendo lana suave de sus ovejas, se alegraron mucho al saber de ti, y el buey junto con la vaca y el burro custodian el portal en calma.\n\n` +
    `Recibe desde Belén una lluvia de bendiciones, serenidad y momentos felices junto a los tuyos en ${ciudad}.\n\nSiempre contigo,`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre}, qué regalo tan hermoso fue encontrar tu carta llegada desde ${ciudad}.\n\n` +
    `Te doy infinitas gracias por abrirme tu corazón. Aquí en el portal todos están enterados: los ángeles cantaron un villancico en tu honor, las ovejas se acurrucaron junto a los pastores para escuchar tu mensaje, y el burro, la vaca y el buey nos acompañan en esta velada tibia y luminosa.\n\n` +
    `Que la paz de esta Navidad ilumine cada rincón de ${ciudad} y acompañe todos tus pasos.\n\nUn abrazo celestial,`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre}, tu carta viajó rápido por el cielo nocturno desde ${ciudad} hasta nuestro humilde pesebre.\n\n` +
    `Muchas gracias por tus palabras sinceras. Los ángeles las guardaron con cuidado en nuestro buzón de estrellas, los pastores brindaron con leche tibia por tu alegría y las ovejas balaron bajito mientras la vaca, el buey y el burro nos regalaban su compañía silenciosa y fiel.\n\n` +
    `Deseo que tu hogar en ${ciudad} rebose de amor, salud y gratitud hoy y todo el año.\n\nCon cariño infinito,`,
];

function generarRespuestaRespaldo(datos: DatosCarta): string {
  const indice = Math.floor(Math.random() * PLANTILLAS_RESPUESTA.length);
  return PLANTILLAS_RESPUESTA[indice](datos);
}

/**
 * Genera una respuesta cálida, ingeniosa y amorosa del Niño Dios usando
 * Gemini en Vertex AI (@google/genai) mediante ADC / cuenta de servicio.
 * Si falta configuración o falla la llamada al modelo, usa las plantillas de respaldo.
 */
export async function generarRespuesta(datos: DatosCarta): Promise<string> {
  const project = process.env.GOOGLE_CLOUD_PROJECT?.trim();
  const location = process.env.GOOGLE_CLOUD_LOCATION?.trim() || DEFAULT_LOCATION;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

  if (!project) {
    console.warn(
      "GOOGLE_CLOUD_PROJECT no está configurado; usando plantilla de respaldo."
    );
    return generarRespuestaRespaldo(datos);
  }

  try {
    const ai = new GoogleGenAI({
      vertexai: true,
      project,
      location,
    });

    const response = await ai.models.generateContent({
      model,
      contents: `Remitente: ${datos.nombre}\nCiudad: ${datos.ciudad}\nCarta:\n${datos.carta}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    const texto = response.text?.trim();
    if (!texto) {
      return generarRespuestaRespaldo(datos);
    }

    return texto;
  } catch (error) {
    console.error(
      "Error al generar respuesta con Vertex AI; usando plantilla de respaldo:",
      error
    );
    return generarRespuestaRespaldo(datos);
  }
}
