/**
 * Configuración de la landing pública (marketing + portal de solicitudes).
 * Todos los valores son editables sin tocar componentes.
 */

/** ID del video de YouTube para la sección de demo (sin https://, solo el ID). */
export const VIDEO_YOUTUBE_ID = 'qqtdhMxlkLs?si=G1orx6rU5GY8p3A2'

/** Título de la sección de video cuando aún no hay ID configurado. */
export const VIDEO_TITULO_FALLBACK = 'Conoce LoanSoft, primeros pasos'

/**
 * Números de marketing usados cuando el backend no tiene datos aún
 * (estadísticas en 0 o endpoint no disponible).
 */
export const ESTADISTICAS_FALLBACK = {
  prestamos_gestionados: 12500,
  clientes_registrados: 3400,
  pagos_procesados: 48000,
  monto_total_prestado: 950_000_000
} as const

/** Contacto y redes del footer. */
export const CONTACTO = {
  email: 'camilojara0000@gmail.app',
  telefono: '+57 302 744 0719',
  ciudad: 'Palmira, Colombia'
} as const

export const REDES_SOCIALES = [
  { nombre: 'Twitter', icono: 'i-simple-icons-x', url: 'https://x.com' },
  { nombre: 'LinkedIn', icono: 'i-simple-icons-linkedin', url: 'https://linkedin.com' },
  { nombre: 'Instagram', icono: 'i-simple-icons-instagram', url: 'https://instagram.com' },
  { nombre: 'YouTube', icono: 'i-simple-icons-youtube', url: 'https://youtube.com' }
] as const

/** Secciones ancla de la navegación de la landing. */
export const NAV_SECCIONES = [
  { etiqueta: 'Beneficios', href: '#beneficios' },
  { etiqueta: 'Cómo funciona', href: '#como-funciona' },
  { etiqueta: 'Módulos', href: '#modulos' },
  { etiqueta: 'Demo', href: '#demo' },
  { etiqueta: 'FAQ', href: '#faq' }
] as const
