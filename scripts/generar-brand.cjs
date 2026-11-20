/**
 * Generador de la familia de marca LoanSoft (Fase Branding).
 * Rasteriza el isotipo "L ascendente" a PNG/ICO con un codificador PNG
 * puro de Node (zlib) — sin dependencias externas.
 *
 * Uso:  node scripts/generar-brand.cjs
 *
 * Salidas:
 *   public/icons/pwa-192x192.png
 *   public/icons/pwa-512x512.png
 *   public/icons/pwa-maskable-512x512.png
 *   public/favicon.ico  (16/32/48)
 */

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

// ---------------------------------------------------------------------------
// Identidad
// ---------------------------------------------------------------------------
const C_GRAD_INICIO = [0.486, 0.227, 0.929] // #7C3AED (primary de la app)
const C_GRAD_FIN = [0.357, 0.176, 0.557] // #5B2D8E (morado oscuro de reportes/PDF)
const BLANCO = [1, 1, 1]

// Isotipo "L ascendente" en malla 512: monograma L con base escalonada
// (3 peldaños ascendentes = crecimiento del negocio prestamista).
const GLYPH = [
  { x: 112, y: 128, w: 72, h: 256, r: 36 },  // palo vertical
  { x: 112, y: 322, w: 92, h: 62, r: 14 },   // peldaño 1 (une la L)
  { x: 204, y: 266, w: 96, h: 118, r: 14 },  // peldaño 2
  { x: 300, y: 210, w: 104, h: 174, r: 14 }  // peldaño 3
]

// ---------------------------------------------------------------------------
// Geometría (cobertura anti-aliased por submuestreo 3x3)
// ---------------------------------------------------------------------------
function dentroRectRedondeado(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r)
  const dy = Math.abs(py - cy) - (hh - r)
  const fx = Math.max(dx, 0)
  const fy = Math.max(dy, 0)
  const dist = Math.hypot(fx, fy) + Math.min(Math.max(dx, dy), 0) - r
  return dist <= 0
}

function coberturaGlyph(px, py, escala, centroX, centroY, simplificado) {
  // Normaliza la malla 512 → escala/centro para variantes (maskable, favicon)
  const formas = simplificado ? GLYPH.slice(0, 2) : GLYPH
  const nx = (px - centroX) / escala + 256
  const ny = (py - centroY) / escala + 256
  for (const f of formas) {
    if (dentroRectRedondeado(nx, ny, f.x + f.w / 2, f.y + f.h / 2, f.w / 2, f.h / 2, f.r)) {
      return true
    }
  }
  return false
}

/** Renderiza un icono cuadrado: fondo degradado + glifo blanco. */
function renderIcono(tam, { esquinasRedondeadas = false, escalaGlifo = 1, simplificado = false } = {}) {
  const data = Buffer.alloc(tam * tam * 4)
  const sub = 3 // submuestreo 3x3
  const paso = 1 / sub
  const rEsquinas = tam * 0.225

  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      let alphaFondo = 0
      let covGlifo = 0
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const px = x + (sx + 0.5) * paso
          const py = y + (sy + 0.5) * paso
          let hayFondo = true
          if (esquinasRedondeadas) {
            hayFondo = dentroRectRedondeado(
              px, py, tam / 2, tam / 2, tam / 2, tam / 2, rEsquinas
            )
          }
          if (!hayFondo) continue
          alphaFondo++
          const hayGlifo = coberturaGlyph(
            px, py, (tam / 512) * escalaGlifo, tam / 2, tam / 2, simplificado
          )
          if (hayGlifo) covGlifo++
        }
      }
      alphaFondo /= sub * sub
      covGlifo /= sub * sub

      const t = (x + y) / (2 * (tam - 1))
      const idx = (y * tam + x) * 4
      // Composición "over": fondo degradado, luego glifo blanco encima
      for (let c = 0; c < 3; c++) {
        const fondo = C_GRAD_INICIO[c] + (C_GRAD_FIN[c] - C_GRAD_INICIO[c]) * t
        data[idx + c] = Math.round((fondo * (1 - covGlifo) + BLANCO[c] * covGlifo) * 255)
      }
      data[idx + 3] = Math.round(alphaFondo * 255)
    }
  }
  return data
}

// ---------------------------------------------------------------------------
// Codificador PNG (RGBA 8-bit, filtro 0) — sin dependencias
// ---------------------------------------------------------------------------
const TABLA_CRC = (() => {
  const tabla = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    tabla[n] = c
  }
  return tabla
})()

function crc32(buf) {
  let crc = -1
  for (let i = 0; i < buf.length; i++) crc = TABLA_CRC[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

function chunkPNG(tipo, datos) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(datos.length)
  const tipoBuf = Buffer.from(tipo, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([tipoBuf, datos])))
  return Buffer.concat([len, tipoBuf, datos, crcBuf])
}

function codificarPNG(data, tam) {
  const firma = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(tam, 0)
  ihdr.writeUInt32BE(tam, 4)
  ihdr[8] = 8 // profundidad
  ihdr[9] = 6 // RGBA
  const cruda = Buffer.alloc(tam * (tam * 4 + 1))
  for (let y = 0; y < tam; y++) {
    cruda[y * (tam * 4 + 1)] = 0 // filtro 0
    data.copy(cruda, y * (tam * 4 + 1) + 1, y * tam * 4, (y + 1) * tam * 4)
  }
  const idat = zlib.deflateSync(cruda, { level: 9 })
  return Buffer.concat([
    firma,
    chunkPNG('IHDR', ihdr),
    chunkPNG('IDAT', idat),
    chunkPNG('IEND', Buffer.alloc(0))
  ])
}

// ---------------------------------------------------------------------------
// Contenedor ICO (entradas PNG comprimidas)
// ---------------------------------------------------------------------------
function codificarICO(pngs) {
  const cabecera = Buffer.alloc(6)
  cabecera.writeUInt16LE(0, 0)
  cabecera.writeUInt16LE(1, 2) // tipo icono
  cabecera.writeUInt16LE(pngs.length, 4)
  const entradas = []
  let offset = 6 + pngs.length * 16
  for (const { tam, png } of pngs) {
    const e = Buffer.alloc(16)
    e[0] = tam === 256 ? 0 : tam
    e[1] = tam === 256 ? 0 : tam
    e[4] = 1 // planos
    e[6] = 32 // bits por pixel
    e.writeUInt32LE(png.length, 8)
    e.writeUInt32LE(offset, 12)
    entradas.push(e)
    offset += png.length
  }
  return Buffer.concat([cabecera, ...entradas, ...pngs.map(p => p.png)])
}

// ---------------------------------------------------------------------------
// Generación
// ---------------------------------------------------------------------------
const raiz = path.join(__dirname, '..')
const dirIconos = path.join(raiz, 'public', 'icons')
if (!fs.existsSync(dirIconos)) fs.mkdirSync(dirIconos, { recursive: true })

console.log('Generando PWA 512...')
fs.writeFileSync(
  path.join(dirIconos, 'pwa-512x512.png'),
  codificarPNG(renderIcono(512), 512)
)

console.log('Generando PWA 192...')
fs.writeFileSync(
  path.join(dirIconos, 'pwa-192x192.png'),
  codificarPNG(renderIcono(192), 192)
)

console.log('Generando PWA maskable 512...')
fs.writeFileSync(
  path.join(dirIconos, 'pwa-maskable-512x512.png'),
  codificarPNG(
    renderIcono(512, { escalaGlifo: 0.72 }), // zona segura Android (~66%)
    512
  )
)

console.log('Generando favicon.ico (16/32/48)...')
const ico = codificarICO([16, 32, 48].map(tam => ({
  tam,
  png: codificarPNG(renderIcono(tam, { esquinasRedondeadas: true }), tam)
})))
fs.writeFileSync(path.join(raiz, 'public', 'favicon.ico'), ico)

console.log('Marca generada: familia LoanSoft "L ascendente" OK')
