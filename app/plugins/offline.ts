import { useSyncStore } from '~/stores/sync'
import { contarRecuperables } from '~/services/db/sync'

export default defineNuxtPlugin(() => {
  if (typeof window === 'undefined') return

  const syncStore = useSyncStore()
  const toast = useToast()

  function sincronizarPendientes() {
    if (!syncStore.isOnline || syncStore.syncing) return
    syncStore
      .sincronizar()
      .then((resumen) => {
        if (resumen && resumen.procesados > 0) {
          toast.add({
            title: 'Sincronización completada',
            description: `${resumen.exitosos} enviados · ${resumen.fallidos} fallidos · ${resumen.conflictos} conflictos`,
            color: resumen.fallidos + resumen.conflictos > 0 ? 'warning' : 'success',
            icon: 'i-lucide-cloud-check'
          })
        }
      })
      .catch(() => {})
  }

  function updateOnlineStatus() {
    const wasOnline = syncStore.isOnline
    syncStore.setOnline(navigator.onLine)

    if (wasOnline && !navigator.onLine) {
      toast.add({ title: 'Sin conexión', color: 'warning', icon: 'i-lucide-wifi-off' })
    } else if (!wasOnline && navigator.onLine) {
      toast.add({ title: 'Conexión restablecida', color: 'success', icon: 'i-lucide-wifi' })
      sincronizarPendientes()
    }
  }

  window.addEventListener('online', updateOnlineStatus)
  window.addEventListener('offline', updateOnlineStatus)
  syncStore.setOnline(navigator.onLine)

  // Cola pendiente al arrancar: cuenta y sincroniza si hace falta (Fase 3)
  contarRecuperables()
    .then((n) => {
      syncStore.setPendingCount(n)
      if (n > 0) sincronizarPendientes()
    })
    .catch(() => {})
})
