import { CartaCorrespondencia } from "./ninio-dios";

const MAX_CARTAS_EN_MEMORIA = 50;

const globalForCartas = globalThis as typeof globalThis & {
  __cartasNinioDios?: CartaCorrespondencia[];
};

function getAlmacen(): CartaCorrespondencia[] {
  if (!globalForCartas.__cartasNinioDios) {
    globalForCartas.__cartasNinioDios = [];
  }
  return globalForCartas.__cartasNinioDios;
}

export function obtenerCartasRecientes(limite = 20): CartaCorrespondencia[] {
  return getAlmacen().slice(0, limite);
}

export function guardarCarta(carta: CartaCorrespondencia): void {
  const almacen = getAlmacen();
  almacen.unshift(carta);
  if (almacen.length > MAX_CARTAS_EN_MEMORIA) {
    almacen.length = MAX_CARTAS_EN_MEMORIA;
  }
}
