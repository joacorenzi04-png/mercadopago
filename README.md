# Plan de contenido de 30 días — checkout real con Mercado Pago

Esto reemplaza el checkout simulado (donde el comprador "declaraba" haber
pagado) por uno real: el pago se hace en Mercado Pago, y la descarga se
habilita recién cuando **tu servidor** le pregunta a Mercado Pago si ese
pago está aprobado. El comprador nunca puede forzar la descarga sin pagar.

## Qué hay en esta carpeta

```
public/
  index.html        → tu landing (mismo diseño, botón de compra real)
  success.html       → página a la que vuelve el comprador después de pagar
api/
  create-preference.js → crea el link de pago en Mercado Pago
  verify-payment.js    → confirma el pago consultando directo a Mercado Pago
  download.js           → entrega el PDF solo si hay un token válido y vigente
  webhook.js            → registro de cada notificación de pago (opcional pero recomendado)
private/
  plan-contenido-30-dias.pdf → tu PDF real. Nunca tiene una URL pública.
```

## Paso 1 — Cuenta y credenciales de Mercado Pago

1. Entrá a https://www.mercadopago.com.ar/developers/panel/app y creá una aplicación (si no tenés una).
2. Andá a **"Credenciales de producción"** y copiá el **Access Token**. Empieza con `APP_USR-...`.
   - Mientras estés probando, podés usar las **credenciales de prueba** (empiezan con `TEST-`) y pagar con los usuarios/tarjetas de prueba de Mercado Pago. Cuando quieras cobrar de verdad, cambiás a las de producción.

## Paso 2 — Subir el proyecto a Vercel (gratis, sin tarjeta)

La forma más simple sin usar la terminal:

1. Creá una cuenta en https://vercel.com (podés entrar con GitHub, GitLab o email).
2. Subí esta carpeta a un repositorio de GitHub (podés arrastrar los archivos desde la web de GitHub si nunca usaste git — "Add file → Upload files").
3. En Vercel: **Add New → Project**, elegí ese repositorio, y hacé clic en **Deploy**. No hace falta tocar ninguna configuración de build: Vercel detecta automáticamente `/api` como funciones y `/public` como sitio estático.

Al terminar te va a dar una URL tipo `https://plan-contenido-30-dias.vercel.app`. Esa es tu `SITE_URL`.

## Paso 3 — Variables de entorno en Vercel

En tu proyecto de Vercel: **Settings → Environment Variables**, y cargá estas cuatro:

| Nombre | Valor |
|---|---|
| `MP_ACCESS_TOKEN` | El access token del Paso 1 |
| `SITE_URL` | La URL que te dio Vercel, **sin barra al final** |
| `PRICE_ARS` | `20000` (o el precio que quieras, solo el número) |
| `DOWNLOAD_SECRET` | Una cadena larga y aleatoria (ver `.env.example` para cómo generarla) |

Después de cargarlas, hacé un **Redeploy** (Vercel → Deployments → los tres puntos → Redeploy) para que las tome.

## Paso 4 — Probar

1. Abrí tu `SITE_URL`, apretá "Comprar".
2. Te tiene que mandar a una pantalla real de Mercado Pago.
3. Pagá (con credenciales de prueba si todavía no pasaste a producción).
4. Mercado Pago te devuelve a `success.html`, que va a mostrar "Confirmando tu pago…" un par de segundos y después el botón de descarga real.
5. Probá también qué pasa si cancelás el pago a mitad de camino: no tiene que aparecer ningún botón de descarga.

## Cómo funciona la seguridad, en criollo

- El precio y el link de pago los genera **tu servidor**, no el navegador del comprador — así nadie puede editar el precio desde el HTML.
- Cuando el comprador vuelve de pagar, tu servidor **no confía en la URL** (`?status=approved` se puede escribir a mano). En cambio, vuelve a preguntarle a Mercado Pago con tu Access Token privado: "¿este payment_id está aprobado?".
- Solo si Mercado Pago confirma `approved`, se genera un link de descarga firmado (con una clave que solo tenés vos) que vence a los 15 minutos.
- El PDF no está en ninguna carpeta pública: vive en `/private`, y solo `api/download.js` puede leerlo, y solo si el token es válido.

## Si en algún momento cambiás de PDF

Reemplazá el archivo `private/plan-contenido-30-dias.pdf` por el nuevo (mismo nombre) y volvé a desplegar. No hace falta tocar nada más.

## Si querés mandar el PDF también por mail

Ahora mismo `api/webhook.js` solo deja un registro en los logs de Vercel.
Es el lugar donde, más adelante, se podría agregar el envío automático de
un mail con el documento adjunto (por ejemplo con Resend o SendGrid). Avisame si querés que lo sume.
