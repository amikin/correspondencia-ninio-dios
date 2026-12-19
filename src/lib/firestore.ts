import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";

const COLECCION_CARTAS = "cartas";
const LIMITE_CARTAS_DEFAULT = 20;

export interface NuevaCartaFirestore {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
}

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  createdAt: string;
}

const globalForFirestore = globalThis as typeof globalThis & {
  __firestoreNinioDios?: Firestore;
};

function getFirestoreClient(): Firestore {
  if (!globalForFirestore.__firestoreNinioDios) {
    const projectId = process.env.GOOGLE_CLOUD_PROJECT?.trim();
    globalForFirestore.__firestoreNinioDios = projectId
      ? new Firestore({ projectId })
      : new Firestore();
  }
  return globalForFirestore.__firestoreNinioDios;
}

function normalizarTimestamp(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (typeof valor === "string") {
    return valor;
  }
  return new Date().toISOString();
}

/**
 * Guarda una carta y su respuesta en la colección `cartas` de Cloud Firestore
 * usando Application Default Credentials (ADC) y timestamp del servidor.
 */
export async function guardarCartaEnFirestore(
  datos: NuevaCartaFirestore
): Promise<string> {
  const db = getFirestoreClient();
  const docRef = await db.collection(COLECCION_CARTAS).add({
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    carta: datos.carta,
    respuesta: datos.respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Obtiene las cartas más recientes ordenadas por `createdAt` descendente,
 * incluyendo `id`, `nombre`, `ciudad`, `carta`, `respuesta` y `createdAt`.
 */
export async function obtenerCartasRecientesFirestore(
  limite = LIMITE_CARTAS_DEFAULT
): Promise<CartaReciente[]> {
  const db = getFirestoreClient();
  const snapshot = await db
    .collection(COLECCION_CARTAS)
    .orderBy("createdAt", "desc")
    .limit(limite)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      carta: typeof data.carta === "string" ? data.carta : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: normalizarTimestamp(data.createdAt),
    };
  });
}
