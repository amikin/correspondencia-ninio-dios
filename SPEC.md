# Especificación Técnica — La Correspondencia del Niño Dios

## 1. Objetivo

**La Correspondencia del Niño Dios** es una aplicación web interactiva con temática navideña en la que las personas pueden escribir y enviar una carta al Niño Dios indicando su nombre y ciudad, y recibir de vuelta una postal navideña personalizada. Está diseñada para ejecutarse en contenedor y desplegarse de forma sencilla en **Google Cloud Run**.

---

## 2. Stack técnico

- **Framework:** Next.js `15.5.x` (App Router, `output: "standalone"`)
- **Lenguaje:** TypeScript (`strict: true`)
- **Estilos y tipografía:** Tailwind CSS v4 (`@tailwindcss/postcss`), Google Fonts (`Lora`, `Plus Jakarta Sans` y `Caveat`)
- **IA y SDK:** `@google/genai` configurado para **Vertex AI** (autenticación mediante ADC / cuenta de servicio, sin API keys; modelo por defecto `gemini-4-hydrogen`)
- **Base de datos:** Cloud Firestore mediante `@google-cloud/firestore` en servidor (autenticación con ADC, sin API keys ni archivos JSON de credenciales)
- **Runtime:** Node.js 20 (`node:20-alpine` en producción)
- **Contenedor y despliegue:** Docker multi-etapa y Google Cloud Run (puerto `8080`, host `0.0.0.0`)

---

## 3. Funcionalidades

### Encabezado principal
- Presenta la insignia *"Correo Celestial · Belén de Judá"*, el título, el texto explicativo a la izquierda y la ilustración del pesebre (`/images/tanrica-nativity-scene-10020052_1920.png`) en un marco redondeado en la parte superior derecha (apilados en pantallas pequeñas).

### Formulario de envío (panel izquierdo)
- Tres campos obligatorios: **"Tu nombre"**, **"Tu ciudad"** y **"Tu carta para el Niño Dios"**.
- Límite máximo de **500 caracteres** en el texto de la carta, con contador en tiempo real (`0 / 500`) tanto en cliente como en servidor.
- **Chips de sugerencias rápidas** que rellenan el área de texto con ideas navideñas predefinidas (*Agradecer por el año*, *Pedir paz y salud*, *Saludar al pesebre*, *Un deseo navideño*).
- Botón **"Enviar carta a Belén"** con validación previa y manejo de errores en pantalla (conserva `nombre`, `ciudad` y `carta` en el formulario tras enviar, y se deshabilita mientras se muestra una postal en la pestaña **"Postal del Niño Dios"**).
- Botón **"Limpiar formulario"** para vaciar `nombre`, `ciudad`, `carta`, limpiar la postal activa y errores cuando se desee redactar una nueva carta desde cero; si se está mostrando una postal en particular, cambia el foco a la pestaña **"Cartas recientes"**.

### Postal del Niño Dios (panel derecho, pestaña 1)
- Al enviar una carta, se muestra un estado de carga animado con el mensaje *"Los ángeles están entregando tu carta..."*.
- Al recibir la respuesta de `POST /api/carta`, se despliega una **postal navideña** con borde troquelado tipo sello postal (`.postcard-stamp-frame`), franja superior de correo aéreo, sello y matasellos de Belén, destinatario (`nombre` y `ciudad`), el mensaje de respuesta del Niño Dios en **tipografía manuscrita** (`Caveat`), la firma **"Niño Dios, Belén de Judá"** y un recordatorio de la carta enviada.

### Cartas recientes (panel derecho, pestaña 2)
- Consulta `GET /api/cartas` (`force-dynamic`) al cargar la página y se actualiza automáticamente al enviar nuevas cartas.
- Al abrir esta pestaña, si el formulario del panel izquierdo tiene algún campo diligenciado (`nombre`, `ciudad` o `carta`), se limpia automáticamente.
- Lista las 20 cartas más recientes almacenadas en Cloud Firestore ordenadas por `createdAt` descendente, mostrando remitente, ciudad, fecha/hora y extracto de la carta enviada (el endpoint devuelve `id`, `nombre`, `ciudad`, `carta`, `respuesta` y `createdAt`).
- Al seleccionar **"Ver postal de respuesta"** en cualquier elemento de la lista, se abre su postal completa en la pestaña **"Postal del Niño Dios"** y se carga la información completa (`nombre`, `ciudad` y `carta`) en el formulario del panel izquierdo.

---

## 4. Estructura de archivos

```text
correspondencia-ninio-dios/
├── public/
│   ├── images/
│   │   └── tanrica-nativity-scene-10020052_1920.png  # Ilustración del pesebre para el encabezado
│   └── favicon.svg                 # Ícono de estrella navideña
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── carta/
│   │   │   │   └── route.ts        # Endpoint POST /api/carta con validación, Gemini y guardado en Firestore
│   │   │   └── cartas/
│   │   │       └── route.ts        # Endpoint GET /api/cartas (force-dynamic) con las 20 cartas más recientes
│   │   ├── globals.css             # Estilos base, variables de fuentes y borde postal
│   │   ├── layout.tsx              # Layout raíz, metadatos y carga de fuentes
│   │   └── page.tsx                # Interfaz principal de dos paneles
│   └── lib/
│       ├── cartas-store.ts         # Almacén legado en memoria (sin uso en flujo principal)
│       ├── firestore.ts            # Cliente y operaciones de Cloud Firestore (ADC, colección `cartas`)
│       └── ninio-dios.ts           # Tipos y generarRespuesta() con Vertex AI (@google/genai) y respaldo por plantillas
├── .dockerignore                   # Exclusiones para build de Docker
├── .gcloudignore                   # Exclusiones para despliegue en Google Cloud
├── .gitignore                      # Exclusiones estándar de Next.js y archivos .env*
├── Dockerfile                      # Build multi-etapa para Cloud Run (puerto 8080)
├── next.config.ts                  # Configuración Next.js con output: "standalone"
├── package.json                    # Dependencias y scripts (dev, build, start, lint)
├── postcss.config.mjs              # Configuración de @tailwindcss/postcss
├── SPEC.md                         # Este documento de especificación
└── tsconfig.json                   # Configuración de TypeScript
```

---

## 5. Cómo correr en local

1. Instalar las dependencias:
   ```bash
   npm install
   ```

2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   La aplicación quedará disponible en `http://localhost:3000`.

3. Para probar la compilación de producción (`standalone`) en el puerto `8080`:
   ```bash
   npm run build
   npm run start
   ```
   O ejecutando directamente el servidor standalone:
   ```bash
   PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
   ```

---

## 6. Cómo desplegar en Cloud Run

El proyecto incluye `output: "standalone"`, `Dockerfile`, `.dockerignore` y `.gcloudignore` listos para desplegar desde el código fuente o mediante imagen de contenedor:

```bash
gcloud run deploy correspondencia-ninio-dios \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

> **Nota:** `Dockerfile` expone el puerto `8080` y define `HOSTNAME="0.0.0.0"` y `PORT=8080` con usuario no-root (`nextjs`), cumpliendo los requisitos estándar de Google Cloud Run. Para usar Vertex AI en Cloud Run o en local con ADC, configura las variables de entorno `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` (por defecto `us-central1`) y opcionalmente `GEMINI_MODEL` (por defecto `gemini-4-hydrogen`).

---

## 7. Decisiones tomadas

- **Generación de respuestas con Gemini en Vertex AI y respaldo por plantillas:** `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/ninio-dios.ts` utiliza el SDK oficial `@google/genai` (`new GoogleGenAI({ vertexai: true, project, location })`) autenticado mediante Application Default Credentials (ADC) o cuenta de servicio de Google Cloud (sin API keys). Lee proyecto (`GOOGLE_CLOUD_PROJECT`), ubicación (`GOOGLE_CLOUD_LOCATION`, por defecto `us-central1`) y modelo (`GEMINI_MODEL`, por defecto `gemini-4-hydrogen`) desde variables de entorno, usando un `systemInstruction` para que el Niño Dios responda de forma cálida, ingeniosa, festiva y amorosa, en el mismo idioma de la carta y en máximo 2 párrafos. Si la llamada al modelo falla o falta la configuración, utiliza las 5 plantillas en español como respaldo automático.
- **Persistencia en Cloud Firestore con tolerancia a fallos:** Cada carta enviada en `POST /api/carta` se guarda únicamente desde el servidor en la colección `cartas` de Cloud Firestore (`src/lib/firestore.ts`) mediante `@google-cloud/firestore` con ADC (sin API keys ni archivos JSON de credenciales), incluyendo `nombre`, `ciudad`, `carta`, `respuesta` y `createdAt` (`FieldValue.serverTimestamp()`). Si el guardado en Firestore falla, el error se registra en los logs del servidor y la respuesta del Niño Dios se entrega igualmente al usuario.
- **Endpoint dinámico de cartas recientes:** `GET /api/cartas` (`src/app/api/cartas/route.ts`) define `export const dynamic = "force-dynamic"` y consulta las 20 cartas más recientes ordenadas por `createdAt` descendente, devolviendo `id`, `nombre`, `ciudad`, `carta`, `respuesta` y `createdAt`.
- **Next.js en modo `standalone`:** Reduce significativamente el tamaño de la imagen Docker final al empaquetar únicamente las dependencias necesarias para ejecutar `server.js`.
- **Validación en cliente y servidor:** Tanto `src/app/page.tsx` como `src/app/api/carta/route.ts` validan campos no vacíos y el límite de 500 caracteres.
- **Carga directa de la imagen del encabezado:** El componente `<Image>` del pesebre utiliza `unoptimized` para servir el archivo estático directamente desde `public/images/` sin latencia de procesamiento en `/_next/image`.
- **Estética de postal real:** El borde troquelado de sello postal se implementa en CSS puro con `border-image` SVG (`.postcard-stamp-frame`), combinado con la fuente manuscrita `Caveat` (`.font-handwriting`) y la firma dedicada `"Niño Dios, Belén de Judá"`.

---

## 8. Pendientes

- **Mejoras opcionales:** Moderación de contenido en entradas de usuario, paginación en **"Cartas recientes"** y pruebas automatizadas de interfaz.
