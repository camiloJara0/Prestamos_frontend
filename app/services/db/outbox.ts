import { getDB, type OutboxItem } from './db'

function crearId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

export function createOutboxItem(tipo: string, payload: unknown): OutboxItem {
  return {
    id: crearId(),
    tipo,
    payload,
    idempotencyKey: crearId(),
    estado: 'pending',
    intentos: 0,
    lastError: null,
    createdAt: new Date().toISOString()
  }
}

export async function encolar(tipo: string, payload: unknown): Promise<OutboxItem> {
  const db = getDB()
  if (!db) throw new Error('IndexedDB no disponible')
  const item = createOutboxItem(tipo, payload)
  await db.outbox.add(item)
  return item
}

export async function getPendientes(): Promise<OutboxItem[]> {
  const db = getDB()
  if (!db) return []
  return db.outbox.where('estado').equals('pending').sortBy('createdAt')
}

/** Elementos por procesar al sincronizar: pendientes y fallidos de red. */
export async function getRecuperables(): Promise<OutboxItem[]> {
  const db = getDB()
  if (!db) return []
  return db.outbox.where('estado').anyOf(['pending', 'failed']).sortBy('createdAt')
}

export async function marcarSynced(id: string): Promise<void> {
  const db = getDB()
  if (!db) return
  await db.outbox.update(id, { estado: 'synced' })
}

export async function marcarSyncing(id: string): Promise<void> {
  const db = getDB()
  if (!db) return
  await db.outbox.update(id, { estado: 'syncing' })
}

export async function marcarConflict(id: string, error: string): Promise<void> {
  const db = getDB()
  if (!db) return
  await db.outbox.update(id, { estado: 'conflict', lastError: error })
}

export async function marcarFailed(id: string, error: string): Promise<void> {
  const db = getDB()
  if (!db) return
  await db.outbox.update(id, { estado: 'failed', lastError: error })
}

export async function incrementarIntentos(id: string): Promise<void> {
  const db = getDB()
  if (!db) return
  const item = await db.outbox.get(id)
  if (item) {
    await db.outbox.update(id, { intentos: item.intentos + 1 })
  }
}

export async function limpiarSynced(): Promise<void> {
  const db = getDB()
  if (!db) return
  await db.outbox.where('estado').equals('synced').delete()
}

export async function contarPendientes(): Promise<number> {
  const db = getDB()
  if (!db) return 0
  return db.outbox.where('estado').equals('pending').count()
}

/** Pendientes + fallidos de red (reintentables automáticamente). */
export async function contarRecuperables(): Promise<number> {
  const db = getDB()
  if (!db) return 0
  return db.outbox.where('estado').anyOf(['pending', 'failed']).count()
}

export async function contarConflicto(): Promise<number> {
  const db = getDB()
  if (!db) return 0
  return db.outbox.where('estado').equals('conflict').count()
}
