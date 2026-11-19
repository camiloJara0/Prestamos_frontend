// Reporta errores no capturados (Vue, promises, window) al Backoffice.
// Endpoint público con rate-limit en el backend; aquí aplicamos un throttle
// adicional por mensaje para no saturar el monitor con loops de errores.

import { reportarError } from '~/services/api/backoffice'

const THROTTLE_MS = 30_000
const MAX_MENSAJES = 50

interface ReportePendiente {
  tipo_exception: string
  mensaje: string
  stack_trace?: string | null
  endpoint?: string | null
  componente?: string | null
  origen?: 'backend' | 'frontend'
  nivel?: 'error' | 'critico'
}

export default defineNuxtPlugin((nuxtApp) => {
  const vistos = new Map<string, number>()

  function normalizar(err: unknown): { tipo: string, mensaje: string, stack: string | null } {
    if (err instanceof Error) {
      return {
        tipo: err.name || 'Error',
        mensaje: (err.message || String(err)).slice(0, 2000),
        stack: (err.stack || null)?.slice(0, 8000) ?? null
      }
    }
    return {
      tipo: 'Error',
      mensaje: String(err).slice(0, 2000),
      stack: null
    }
  }

  function enviar(datos: ReportePendiente) {
    if (import.meta.server) return

    const clave = `${datos.tipo_exception}|${(datos.mensaje ?? '').slice(0, 80)}|${datos.componente ?? ''}`
    const ahora = Date.now()
    if (ahora - (vistos.get(clave) ?? 0) < THROTTLE_MS) return
    if (vistos.size >= MAX_MENSAJES) vistos.clear()
    vistos.set(clave, ahora)

    void reportarError({
      origen: datos.origen ?? 'frontend',
      nivel: datos.nivel ?? 'error',
      tipo_exception: datos.tipo_exception.slice(0, 150),
      mensaje: datos.mensaje,
      stack_trace: datos.stack_trace ?? null,
      endpoint: datos.endpoint ?? window.location.pathname,
      componente: datos.componente ?? null,
      metodo_http: null,
      status_code: null,
      usuario_id: null
    }).catch(() => {
      // Best-effort: un fallo al reportar nunca debe generar otro error.
    })
  }

  nuxtApp.vueApp.config.errorHandler = (err, instance, info) => {
    const { tipo, mensaje, stack } = normalizar(err)
    const componente
      = (instance?.$?.type as { name?: string } | undefined)?.name
        ?? (typeof instance?.$options?.name === 'string' ? instance.$options.name : null)

    enviar({
      tipo_exception: tipo,
      mensaje: `${mensaje} [${info ?? ''}]`,
      stack_trace: stack,
      componente,
      nivel: tipo === 'TypeError' || mensaje.includes('ChunkLoadError') ? 'critico' : 'error'
    })
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('unhandledrejection', (evento) => {
      const { tipo, mensaje, stack } = normalizar(evento.reason)
      enviar({
        tipo_exception: `PromiseRejection · ${tipo}`,
        mensaje,
        stack_trace: stack
      })
    })

    window.addEventListener('error', (evento) => {
      // Solo errores de scripts/recursos no manejados por el handler de Vue.
      if (evento.error) return
      if (!evento.message) return
      enviar({
        tipo_exception: 'WindowError',
        mensaje: String(evento.message),
        stack_trace: null
      })
    }, true)
  }
})
