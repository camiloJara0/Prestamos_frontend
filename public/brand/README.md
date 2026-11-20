# LoanSoft — Guía de Identidad Visual (Brand Family)

> Familia de marca generada: isotipo "L ascendente". Elementos 100 % originales,
> sin semejanza con marcas existentes. Re-generar rasters con
> `node scripts/generar-brand.cjs` (sin dependencias externas).

## 1. Análisis de marca

| Aspecto | Definición |
|---|---|
| Problema que resuelve | Gestión informal y en papel de préstamos: mora sin control, cobranza manual, cartera opaca |
| Público objetivo | Prestamistas independientes y pymes de crédito en LATAM (es-CO) |
| Conceptos clave | Crecimiento, control, orden, confianza, rapidez |
| Beneficios | Cartera clara, mora automatizada, cobranza por WhatsApp, reportes |
| Sensación | Profesionalidad · Confianza · Tecnología · Eficiencia · Seguridad · Innovación |

## 2. El símbolo — "L ascendente"

Monograma **L** (palabra inicial de la marca) cuya base se transforma en
**3 peldaños ascendentes** (mini-gráfico de barras):

- **L** → LoanSoft, lo personal y reconocible.
- **Peldaños** → crecimiento del negocio del prestamista y cartera que sube.
- **Cápsula vertical** → solidez y estabilidad (confianza).
- **Esquinas redondeadas** → modernidad, accesibilidad, facilidad de uso.

Funciona a 16 px (favicon) y a 512 px (PWA), en fondos claros y oscuros
(escala de morados propia + glifo blanco).

## 3. Paleta

| Rol | Color | Hex |
|---|---|---|
| Gradiente isotipo (inicio) | Violeta primario de la app | `#7C3AED` |
| Gradiente isotipo (fin) | Morado oscuro de reportes/PDF | `#5B2D8E` |
| Glifo / texto claro | Blanco | `#FFFFFF` |
| Texto (fondo claro) | Slate-900 | `#0F172A` |
| Texto secundario | Slate-500 | `#64748B` |
| Acento del wordmark | Violeta primario | `#7C3AED` |
| Tinte claro (landing) | Morado muy claro | `#F5F0FF` |

## 4. Entregables

| Archivo | Uso |
|---|---|
| `public/brand/isotipo.svg` | Símbolo solo (avatares, splash, header) |
| `public/brand/logo-horizontal.svg` | Logo completo sobre fondo claro |
| `public/brand/logo-horizontal-blanco.svg` | Logo completo sobre fondo oscuro |
| `public/favicon.svg` | Navegadores modernos |
| `public/favicon.ico` | 16/32/48 px (compatibilidad) |
| `public/icons/pwa-192x192.png` | PWA Android (instalación) |
| `public/icons/pwa-512x512.png` | PWA escritorio/móvil (máx. calidad) |
| `public/icons/pwa-maskable-512x512.png` | Android recorta (glifo al 72 %, zona segura) |

## 5. Uso correcto

- No deformar, rotar ni cambiar el gradiente del isotipo.
- Área de protección: 25 % del ancho del símbolo a cada lado.
- Tamaño mínimo: 16 px (favicon) / 24 px (UI).
- Sobre imágenes complejas usar la versión con contenedor (isotipo), nunca el glifo desnudo.
- Wordmark: contornear tipografías (Poppins/Inter) antes de uso editorial o impresión.
