import { defineStore } from 'pinia'
import { contarRecuperables, procesarOutbox, type ResumenSync } from '~/services/db/sync'

export const useSyncStore = defineStore('sync', {
  state: () => ({
    isOnline: true,
    lastSyncAt: null as string | null,
    pendingCount: 0,
    syncing: false
  }),

  getters: {
    syncStatus: (state): 'ok' | 'pending' | 'syncing' | 'offline' => {
      if (!state.isOnline) return 'offline'
      if (state.syncing) return 'syncing'
      if (state.pendingCount > 0) return 'pending'
      return 'ok'
    }
  },

  actions: {
    setOnline(online: boolean) {
      this.isOnline = online
    },
    setSyncing(syncing: boolean) {
      this.syncing = syncing
    },
    setPendingCount(count: number) {
      this.pendingCount = count
    },
    markSynced() {
      this.lastSyncAt = new Date().toISOString()
      this.pendingCount = 0
      this.syncing = false
    },
    incrementPending() {
      this.pendingCount++
    },
    decrementPending() {
      if (this.pendingCount > 0) this.pendingCount--
    },

    /** Recuenta la cola (pendientes + fallidos de red) desde IndexedDB. */
    async refrescarPendientes() {
      this.pendingCount = await contarRecuperables()
    },

    /** Procesa la cola de operaciones pendientes contra la API. */
    async sincronizar(): Promise<ResumenSync | null> {
      if (!this.isOnline || this.syncing) return null
      this.setSyncing(true)
      try {
        const resumen = await procesarOutbox()
        this.lastSyncAt = new Date().toISOString()
        await this.refrescarPendientes()
        return resumen
      } finally {
        this.setSyncing(false)
      }
    }
  }
})
