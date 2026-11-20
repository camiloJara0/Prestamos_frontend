import type { RegistroSyncLog, ResultadoSync } from './db'
import { getDB } from './db'
import {
  contarRecuperables,
  getRecuperables,
  incrementarIntentos,
  limpiarSynced,
  marcarConflict,
  marcarFailed,
  marcarSynced,
  marcarSyncing
} from './outbox'
import { createCliente } from '~/services/api/clientes'
import { createPrestamo } from '~/services/api/prestamo'
import { createPago } from '~/services/api/pago'
import type { ApiError } from '#shared/types/api'

const MAX_INTENTOS = 5

export type { RegistroSyncLog, ResultadoSync }

export interface ResumenSync {
  procesados: number
  exitosos: number
  fallidos: number
  conflictos: number
}

// ---------------------------------------------------------------------------
// Trazabilidad (syncLog): fecha, operación, resultado, mensaje e intentos
// ---------------------------------------------------------------------------
export async function registrarSyncLog(registro: Omit<RegistroSyncLog, 'id'>): Promise<void> {
  const db = getDB()
  if (!db) return
  await db.syncLog.add(registro)
}

export async function obtenerSyncLog(limite = 50): Promise<RegistroSyncLog[]> {
  const db = getDB()
  if (!db) return []
  const filas = await db.syncLog.orderBy('fecha').reverse().limit(limite).toArray()
  return filas
}

export async function limpiarSyncLog(dias = 30): Promise<void> {
  const db = getDB()
  if (!db) return
  if (dias <= 0) {
    await db.syncLog.clear()
    return
  }
  const limite = Date.now() - dias * 24 * 60 * 60 * 1000
  await db.syncLog.where('fecha').below(new Date(limite).toISOString()).delete()
}

// ---------------------------------------------------------------------------
// Dispatcher: tipo de operación encolada → acción real contra la API
// ---------------------------------------------------------------------------
export function tipoEntidad(tipo: string): string {
  switch (tipo) {
    case 'crear_cliente': return 'cliente'
    case 'crear_prestamo': return 'prestamo'
    case 'crear_pago': return 'pago'
    default: return tipo.replace(/^crear_/, '')
  }
}

type AccionSync = (payload: unknown) => Promise<unknown>

const ACCIONES: Record<string, AccionSync> = {
  crear_cliente: p => createCliente(p as Parameters<typeof createCliente>[0]),
  crear_prestamo: p => createPrestamo(p as Parameters<typeof createPrestamo>[0]),
  crear_pago: p => createPago(p as Parameters<typeof createPago>[0])
}

/** Un 4xx (salvo sesión/rate-limit) no mejora reintentando: es conflicto de datos. */
export function esErrorDeDatos(status: number): boolean {
  return status >= 400 && status < 500 && status !== 401 && status !== 429
}

export type EstadoProcesado = 'synced' | 'failed' | 'conflict'

async function procesarItem(item: import('./db').OutboxItem): Promise<EstadoProcesado> {
  const accion = ACCIONES[item.tipo]
  if (!accion) {
    const mensaje = `Operación '${item.tipo}' sin acción de sincronización registrada`
    await marcarConflict(item.id, mensaje)
    await registrarSyncLog({
      fecha: new Date().toISOString(),
      operacion: item.tipo,
      entidad: tipoEntidad(item.tipo),
      resultado: 'error',
      mensaje,
      intentos: item.intentos
    })
    return 'conflict'
  }

  await marcarSyncing(item.id)
  try {
    await accion(item.payload)
    await marcarSynced(item.id)
    await registrarSyncLog({
      fecha: new Date().toISOString(),
      operacion: item.tipo,
      entidad: tipoEntidad(item.tipo),
      resultado: 'exitoso',
      mensaje: null,
      intentos: item.intentos + 1
    })
    return 'synced'
  } catch (e) {
    const apiError = e as ApiError
    const mensaje = apiError?.detail || 'Error de red durante la sincronización'
    const intentos = item.intentos + 1
    await incrementarIntentos(item.id)

    if (esErrorDeDatos(apiError?.status ?? 0)) {
      await marcarConflict(item.id, mensaje)
      await registrarSyncLog({
        fecha: new Date().toISOString(),
        operacion: item.tipo,
        entidad: tipoEntidad(item.tipo),
        resultado: 'error',
        mensaje,
        intentos
      })
      return 'conflict'
    }

    const agotado = intentos >= MAX_INTENTOS
    const detalle = agotado ? `Máximo de intentos alcanzado: ${mensaje}` : mensaje
    await marcarFailed(item.id, detalle)
    await registrarSyncLog({
      fecha: new Date().toISOString(),
      operacion: item.tipo,
      entidad: tipoEntidad(item.tipo),
      resultado: 'error',
      mensaje: detalle,
      intentos
    })
    return 'failed'
  }
}

/** Procesa la cola de operaciones pendientes (pendientes + fallidos de red). */
export async function procesarOutbox(): Promise<ResumenSync> {
  const pendientes = await getRecuperables()
  const resumen: ResumenSync = { procesados: 0, exitosos: 0, fallidos: 0, conflictos: 0 }

  for (const item of pendientes) {
    resumen.procesados++
    const estado = await procesarItem(item)
    if (estado === 'synced') resumen.exitosos++
    else if (estado === 'conflict') resumen.conflictos++
    else resumen.fallidos++
  }

  await limpiarSynced()
  return resumen
}

export { contarRecuperables }
