import type { Notificacion } from '#shared/types/notificacion'
import { getNoLeidasCount, getNotificaciones, marcarLeida } from '~/services/api/notificacion'

export function useNotificaciones() {
  const notificaciones = ref<Notificacion[]>([])
  const noLeidas = ref(0)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function refrescarNoLeidas() {
    try {
      const { no_leidas } = await getNoLeidasCount()
      noLeidas.value = no_leidas
    } catch {
      noLeidas.value = 0
    }
  }

  async function fetch(params: { page?: number, limit?: number } = { page: 1, limit: 50 }) {
    loading.value = true
    error.value = null
    try {
      const respuesta = await getNotificaciones(params)
      notificaciones.value = respuesta.items
      await refrescarNoLeidas()
    } catch {
      error.value = 'No se pudieron cargar las notificaciones.'
    } finally {
      loading.value = false
    }
  }

  async function marcarComoLeida(id: number) {
    await marcarLeida(id)
    const notificacion = notificaciones.value.find(n => n.id === id)
    if (notificacion && !notificacion.leida) notificacion.leida = true
    await refrescarNoLeidas()
  }

  return { notificaciones, noLeidas, loading, error, fetch, marcarComoLeida, refrescarNoLeidas }
}
