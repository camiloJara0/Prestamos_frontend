import type { Notificacion, NotificacionCount } from '#shared/types/notificacion'
import type { PaginacionParams, RespuestaPaginada } from '#shared/types/paginacion'

export const getNotificaciones = async (params: PaginacionParams = {}) => {
  return useApi().apiGet<RespuestaPaginada<Notificacion>>('/notificacion/', { query: { ...params } })
}

export const getNoLeidasCount = async () => {
  return useApi().apiGet<NotificacionCount>('/notificacion/no-leidas')
}

export const marcarLeida = async (id: number) => {
  return useApi().apiPost<Notificacion>(`/notificacion/${id}/leer`)
}
