import { NextRequest, NextResponse } from "next/server";
import {
  CartaCorrespondencia,
  MAX_CARTA_LENGTH,
  generarRespuesta,
} from "@/lib/ninio-dios";
import { guardarCartaEnFirestore } from "@/lib/firestore";
import { obtenerCartasRecientes } from "@/lib/cartas-store";

export async function GET() {
  const cartas = obtenerCartasRecientes();
  return NextResponse.json({ cartas }, { status: 200 });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser un JSON válido." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Formato de datos inválido." },
      { status: 400 }
    );
  }

  const { nombre, ciudad, carta } = body as Record<string, unknown>;

  if (
    typeof nombre !== "string" ||
    typeof ciudad !== "string" ||
    typeof carta !== "string"
  ) {
    return NextResponse.json(
      { error: "Los campos nombre, ciudad y carta deben ser texto." },
      { status: 400 }
    );
  }

  const nombreLimpio = nombre.trim();
  const ciudadLimpia = ciudad.trim();
  const cartaLimpia = carta.trim();

  if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
    return NextResponse.json(
      {
        error:
          "Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla a Belén.",
      },
      { status: 400 }
    );
  }

  if (cartaLimpia.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actualmente tiene ${cartaLimpia.length}).`,
      },
      { status: 400 }
    );
  }

  const respuesta = await generarRespuesta({
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: cartaLimpia,
  });

  let idGenerado: string = crypto.randomUUID();
  try {
    idGenerado = await guardarCartaEnFirestore({
      nombre: nombreLimpio,
      ciudad: ciudadLimpia,
      carta: cartaLimpia,
      respuesta,
    });
  } catch (error) {
    console.error(
      "Error al guardar la carta en Firestore; se entregará igualmente la respuesta al usuario:",
      error
    );
  }

  const registro: CartaCorrespondencia = {
    id: idGenerado,
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: cartaLimpia,
    respuesta,
    creadaEn: new Date().toISOString(),
  };

  return NextResponse.json(
    {
      carta: registro,
      respuesta,
    },
    { status: 201 }
  );
}
