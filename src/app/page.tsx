"use client";

import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import type { CartaCorrespondencia } from "@/lib/ninio-dios";
import type { CartaReciente } from "@/lib/firestore";

const MAX_CARACTERES = 500;

interface SugerenciaRapida {
  etiqueta: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: SugerenciaRapida[] = [
  {
    etiqueta: "Agradecer por el año",
    texto:
      "Querido Niño Dios, este año quiero darte las gracias por mi familia, por los momentos felices y por acompañarnos siempre.",
  },
  {
    etiqueta: "Pedir paz y salud",
    texto:
      "Niño Dios, te pido que regales mucha salud, paz y unión a mi hogar y a todas las personas que lo necesitan.",
  },
  {
    etiqueta: "Saludar al pesebre",
    texto:
      "Hola Niño Dios, te mando un abrazo enorme hasta Belén. ¡Salúdame mucho a los ángeles, a los pastores y a todos los animalitos del pesebre!",
  },
  {
    etiqueta: "Un deseo navideño",
    texto:
      "Querido Niño Dios, mi mayor deseo para esta Navidad es compartir más tiempo con quienes quiero y nunca perder la ilusión.",
  },
];

type PestanaBuzon = "postal" | "recientes";

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-CO", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [pestanaActiva, setPestanaActiva] = useState<PestanaBuzon>("postal");
  const [postalActual, setPostalActual] = useState<CartaReciente | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);

  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarCartasRecientes = useCallback(async () => {
    try {
      setCargandoRecientes(true);
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaReciente[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Silencioso en carga inicial para no interrumpir la experiencia
    } finally {
      setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    void cargarCartasRecientes();
  }, [cargarCartasRecientes]);

  function aplicarSugerencia(texto: string) {
    setError(null);
    setCarta(texto.slice(0, MAX_CARACTERES));
  }

  const mostrandoPostal = pestanaActiva === "postal" && postalActual !== null;

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (mostrandoPostal) return;
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError(
        "Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARACTERES) {
      setError(`Tu carta no puede superar los ${MAX_CARACTERES} caracteres.`);
      return;
    }

    setEnviando(true);
    setPestanaActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        carta?: CartaCorrespondencia;
        error?: string;
      };

      if (!res.ok || !data.carta) {
        setError(
          data.error ?? "No pudimos enviar tu carta a Belén. Inténtalo de nuevo."
        );
        return;
      }

      const nuevaPostal: CartaReciente = {
        id: data.carta.id,
        nombre: data.carta.nombre,
        ciudad: data.carta.ciudad,
        carta: data.carta.carta,
        respuesta: data.carta.respuesta,
        createdAt: data.carta.creadaEn,
      };

      setPostalActual(nuevaPostal);
      setCartasRecientes((prev) =>
        [
          nuevaPostal,
          ...prev.filter((item) => item.id !== nuevaPostal.id),
        ].slice(0, 20)
      );
    } catch {
      setError(
        "Ocurrió un problema de conexión con el correo celestial. Intenta nuevamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  function limpiarFormulario() {
    setError(null);
    setNombre("");
    setCiudad("");
    setCarta("");
    setPostalActual(null);
    if (mostrandoPostal) {
      setPestanaActiva("recientes");
    }
  }

  function abrirPestanaRecientes() {
    if (nombre || ciudad || carta) {
      setError(null);
      setNombre("");
      setCiudad("");
      setCarta("");
      setPostalActual(null);
    }
    setPestanaActiva("recientes");
  }

  function abrirPostalDeReciente(item: CartaReciente) {
    setError(null);
    setNombre(item.nombre);
    setCiudad(item.ciudad);
    setCarta(item.carta);
    setPostalActual(item);
    setPestanaActiva("postal");
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff8ec_0%,_#f7ebd7_55%,_#efe0c6_100%)] text-stone-900">
      {/* Franja superior festiva */}
      <div className="h-2 w-full postcard-border" aria-hidden="true" />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Encabezado */}
        <header className="mb-8 flex flex-col items-center gap-6 md:flex-row md:items-center md:justify-between lg:mb-10">
          <div className="text-center md:flex-1 md:text-left">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-700/25 bg-amber-100/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-950 uppercase shadow-xs">
              <span aria-hidden="true">✦</span>
              <span>Correo Celestial · Belén de Judá</span>
              <span aria-hidden="true">✦</span>
            </div>
            <h1 className="font-editorial text-3xl font-bold tracking-tight text-red-950 sm:text-4xl lg:text-5xl">
              La Correspondencia del Niño Dios
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base text-stone-700 md:mx-0 sm:text-lg">
              Escribe tu carta con cariño, envíala hasta el pesebre y recibe una
              postal navideña escrita especialmente para ti.
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border border-amber-900/15 bg-white/85 p-1.5 shadow-lg shadow-amber-950/10">
            <Image
              src="/images/tanrica-nativity-scene-10020052_1920.png"
              alt="Pesebre navideño de Belén"
              width={208}
              height={208}
              priority
              unoptimized
              className="h-36 w-36 rounded-xl object-cover sm:h-44 sm:w-44 lg:h-52 lg:w-52"
            />
          </div>
        </header>

        {/* Diseño principal en dos paneles */}
        <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Panel Izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border border-amber-900/15 bg-white/95 p-5 shadow-lg shadow-amber-950/5 sm:p-7">
              <div className="mb-5 border-b border-amber-900/10 pb-4">
                <h2
                  id="titulo-formulario"
                  className="font-editorial text-xl font-bold text-emerald-950 sm:text-2xl"
                >
                  Escribe tu carta
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Completa tus datos para que los ángeles sepan a qué ciudad
                  enviar la respuesta.
                </p>
              </div>

              <form onSubmit={manejarEnvio} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="nombre"
                    className="mb-1.5 block text-sm font-semibold text-stone-800"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="nombre"
                    name="nombre"
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Sofía Martínez"
                    className="w-full rounded-xl border border-stone-300 bg-amber-50/40 px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-400 transition focus:border-red-800 focus:bg-white focus:ring-2 focus:ring-red-800/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ciudad"
                    className="mb-1.5 block text-sm font-semibold text-stone-800"
                  >
                    Tu ciudad
                  </label>
                  <input
                    id="ciudad"
                    name="ciudad"
                    type="text"
                    required
                    value={ciudad}
                    onChange={(e) => setCiudad(e.target.value)}
                    placeholder="Ej. Medellín"
                    className="w-full rounded-xl border border-stone-300 bg-amber-50/40 px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-400 transition focus:border-red-800 focus:bg-white focus:ring-2 focus:ring-red-800/20 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="carta"
                      className="block text-sm font-semibold text-stone-800"
                    >
                      Tu carta para el Niño Dios
                    </label>
                    <span
                      className={`text-xs font-medium ${
                        carta.length >= MAX_CARACTERES
                          ? "text-red-700"
                          : "text-stone-500"
                      }`}
                    >
                      {carta.length} / {MAX_CARACTERES}
                    </span>
                  </div>
                  <textarea
                    id="carta"
                    name="carta"
                    rows={5}
                    required
                    maxLength={MAX_CARACTERES}
                    value={carta}
                    onChange={(e) => setCarta(e.target.value)}
                    placeholder="Cuéntale al Niño Dios cómo estuvo tu año, qué agradeces o qué deseas para esta Navidad..."
                    className="w-full resize-y rounded-xl border border-stone-300 bg-amber-50/40 px-3.5 py-2.5 text-base leading-relaxed text-stone-900 placeholder:text-stone-400 transition focus:border-red-800 focus:bg-white focus:ring-2 focus:ring-red-800/20 focus:outline-none"
                  />
                </div>

                {/* Chips de sugerencias rápidas */}
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-stone-600 uppercase">
                    Sugerencias rápidas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                      <button
                        key={sugerencia.etiqueta}
                        type="button"
                        onClick={() => aplicarSugerencia(sugerencia.texto)}
                        className="rounded-full border border-emerald-900/20 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-950 transition hover:border-emerald-800 hover:bg-emerald-100 active:scale-[0.98]"
                      >
                        + {sugerencia.etiqueta}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
                  >
                    {error}
                  </div>
                )}

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="submit"
                    disabled={enviando || mostrandoPostal}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-800 px-5 py-3.5 text-base font-semibold text-white shadow-md shadow-red-950/20 transition hover:bg-red-900 focus:ring-2 focus:ring-red-800 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
                  >
                    {enviando ? (
                      <>
                        <span
                          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                          aria-hidden="true"
                        />
                        <span>Enviando a Belén...</span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">✉</span>
                        <span>Enviar carta a Belén</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={limpiarFormulario}
                    disabled={enviando || (!nombre && !ciudad && !carta)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3.5 text-base font-semibold text-white shadow-md shadow-emerald-950/20 transition hover:bg-emerald-900 focus:ring-2 focus:ring-emerald-800 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span aria-hidden="true">🧹</span>
                    <span>Limpiar formulario</span>
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Panel Derecho: Buzón Postal Navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="lg:col-span-7"
          >
            <div className="overflow-hidden rounded-2xl border border-amber-900/15 bg-[#fffcf6] shadow-lg shadow-amber-950/5">
              {/* Cabecera del buzón con pestañas */}
              <div className="border-b border-amber-900/10 bg-emerald-950 px-5 pt-5 text-white sm:px-7">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div>
                    <h2
                      id="titulo-buzon"
                      className="font-editorial text-xl font-bold text-amber-100 sm:text-2xl"
                    >
                      Buzón Postal Navideño
                    </h2>
                    <p className="text-xs text-emerald-100/80 sm:text-sm">
                      Estafeta oficial del pesebre de Belén
                    </p>
                  </div>
                  <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200">
                    ★ Servicio Aéreo Celestial
                  </span>
                </div>

                {/* Pestañas */}
                <div
                  role="tablist"
                  aria-label="Opciones del buzón postal"
                  className="flex gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pestanaActiva === "postal"}
                    onClick={() => setPestanaActiva("postal")}
                    className={`rounded-t-xl px-4 py-2.5 text-sm font-semibold transition ${
                      pestanaActiva === "postal"
                        ? "bg-[#fffcf6] text-red-900"
                        : "text-emerald-100/85 hover:bg-emerald-900/60 hover:text-white"
                    }`}
                  >
                    Postal del Niño Dios
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pestanaActiva === "recientes"}
                    onClick={abrirPestanaRecientes}
                    className={`flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-sm font-semibold transition ${
                      pestanaActiva === "recientes"
                        ? "bg-[#fffcf6] text-red-900"
                        : "text-emerald-100/85 hover:bg-emerald-900/60 hover:text-white"
                    }`}
                  >
                    <span>Cartas recientes</span>
                    {cartasRecientes.length > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          pestanaActiva === "recientes"
                            ? "bg-red-100 text-red-900"
                            : "bg-emerald-800 text-amber-100"
                        }`}
                      >
                        {cartasRecientes.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Contenido del buzón */}
              <div className="p-5 sm:p-7">
                {enviando ? (
                  <div
                    aria-live="polite"
                    className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-800/25 bg-amber-50/60 p-8 text-center"
                  >
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl text-amber-700 shadow-inner animate-pulse">
                      ✦
                    </div>
                    <p className="font-editorial text-xl font-semibold text-red-950">
                      Los ángeles están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-stone-600">
                      Tu mensaje va cruzando el cielo estrellado rumbo al
                      pesebre de Belén.
                    </p>
                  </div>
                ) : pestanaActiva === "postal" ? (
                  postalActual ? (
                    <article
                      aria-label="Postal de respuesta del Niño Dios"
                      className="postcard-stamp-frame"
                    >
                      <div className="border border-amber-900/20 bg-[#fffdf8]">
                        {/* Borde superior estilo correo aéreo navideño */}
                        <div className="h-2.5 w-full postcard-border" />

                        <div className="p-5 sm:p-7">
                          {/* Cabecera de la postal: Destinatario + Sello */}
                          <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-amber-900/15 pb-4">
                            <div>
                              <p className="text-xs font-bold tracking-widest text-red-800 uppercase">
                                Postal Oficial de Belén
                              </p>
                              <p className="mt-1 text-base font-semibold text-stone-900">
                                Para: {postalActual.nombre}
                              </p>
                              <p className="text-sm text-stone-600">
                                Destino: {postalActual.ciudad}
                              </p>
                            </div>

                            {/* Sello y matasellos */}
                            <div className="flex items-center gap-3">
                              <div className="hidden rounded-full border-2 border-dashed border-red-800/40 px-3 py-1.5 text-center text-[10px] font-bold tracking-wider text-red-900/70 uppercase sm:block">
                                Belén · Estafeta
                                <br />
                                {formatearFecha(postalActual.createdAt)}
                              </div>
                              <div
                                aria-hidden="true"
                                className="flex h-16 w-14 flex-col items-center justify-center rounded-sm border-2 border-dotted border-amber-200/70 bg-red-900 p-1 text-center text-amber-200 shadow-xs"
                              >
                                <span className="text-xl leading-none">★</span>
                                <span className="mt-1 text-[9px] font-bold tracking-wider uppercase">
                                  Belén
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Cuerpo de la respuesta con tipografía manuscrita */}
                          <div className="font-handwriting whitespace-pre-line text-xl leading-relaxed text-stone-800 sm:text-[23px]">
                            {postalActual.respuesta.replace(/\nEl Niño Dios\s*$/, "")}
                          </div>

                          {/* Firma manuscrita */}
                          <div className="mt-4 border-t border-amber-900/10 pt-3 text-right">
                            <p className="font-handwriting text-2xl font-bold text-red-900 sm:text-3xl">
                              Niño Dios, Belén de Judá
                            </p>
                          </div>

                          {/* Recordatorio de la carta enviada */}
                          {postalActual.carta ? (
                            <div className="mt-6 rounded-xl border border-amber-900/10 bg-amber-50/70 p-4">
                              <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                                Tu carta enviada
                              </p>
                              <p className="mt-1 text-sm italic text-stone-700">
                                &ldquo;{postalActual.carta}&rdquo;
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  ) : (
                    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/20 bg-amber-50/40 p-8 text-center">
                      <div
                        aria-hidden="true"
                        className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl text-red-800"
                      >
                        ✉
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-stone-900">
                        Tu buzón está esperando tu primera carta
                      </h3>
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-600">
                        Completa el formulario de la izquierda o elige una de las
                        sugerencias rápidas y presiona{" "}
                        <strong className="font-semibold text-red-900">
                          Enviar carta a Belén
                        </strong>{" "}
                        para recibir aquí tu postal navideña.
                      </p>
                    </div>
                  )
                ) : cargandoRecientes ? (
                  <div className="flex min-h-[260px] items-center justify-center text-sm text-stone-600">
                    Cargando cartas recientes del buzón...
                  </div>
                ) : cartasRecientes.length === 0 ? (
                  <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/20 bg-amber-50/40 p-8 text-center">
                    <p className="font-editorial text-lg font-semibold text-stone-800">
                      Aún no hay cartas recientes en el buzón
                    </p>
                    <p className="mt-1 text-sm text-stone-600">
                      Sé la primera persona en enviar una carta a Belén hoy.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {cartasRecientes.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => abrirPostalDeReciente(item)}
                          className="w-full rounded-xl border border-amber-900/15 bg-white p-4 text-left transition hover:border-red-800/40 hover:bg-amber-50/50 hover:shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-stone-900">
                              {item.nombre}{" "}
                              <span className="font-normal text-stone-600">
                                · {item.ciudad}
                              </span>
                            </p>
                            <span className="text-xs text-stone-500">
                              {formatearFecha(item.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-sm text-stone-700">
                            {item.carta || item.respuesta}
                          </p>
                          <p className="mt-2 text-xs font-semibold text-red-800">
                            Ver postal de respuesta →
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
