import { encolar } from './outbox'
import { registrarSyncLog, tipoEntidad } from './sync'

export interface ResultadoGuardado<T> {
  data?: T
  offline: boolean
}

/**
 * Ejecuta la operación contra la API si hay conexión; si no, la encola en
 * el outbox de IndexedDB para sincronizarla al reconectar (Fase 3).
 * Devuelve `data` cuando fue directa; `offline: true` con toast al usuario.
 */
export async function guardarOEncolar<T>(
  tipo: string,
  accion: () => Promise<T>,
  payload: unknown
): Promise<ResultadoGuardado<T>> {
  if (navigator.onLine) {
    const data = await accion()
    return { data, offline: false }
  }

  await encolar(tipo, payload)
  const toast = useToast()
  toast.add({
    title: 'Sin conexión: guardado en cola',
    description: 'Se enviará automáticamente al recuperar internet.',
    color: 'info',
    icon: 'i-lucide-cloud-upload'
  })
  await registrarSyncLog({
    fecha: new Date().toISOString(),
    operacion: tipo,
    entidad: tipoEntidad(tipo),
    resultado: 'pendiente',
    mensaje: 'Guardado en cola sin conexión',
    intentos: 0
  })
  return { offline: true }
}
