import type {
  EventoAgenda,
  EventoAgendaCreate,
  EventoAgendaUpdate,
  FiltrosEventosAgenda,
  ResumenAgenda,
  TipoCita,
  TipoCitaCreate
} from '#shared/types/agenda'

export const getEventosAgenda = async (params: FiltrosEventosAgenda = {}): Promise<EventoAgenda[]> => {
  return useApi().apiGet<EventoAgenda[]>('/agenda/eventos', { query: params })
}

export const crearEventoAgenda = async (data: EventoAgendaCreate): Promise<EventoAgenda> => {
  return useApi().apiPost<EventoAgenda>('/agenda/eventos', data)
}

export const actualizarEventoAgenda = async (id: number, data: EventoAgendaUpdate): Promise<EventoAgenda> => {
  return useApi().apiPut<EventoAgenda>(`/agenda/eventos/${id}`, data)
}

export const eliminarEventoAgenda = async (id: number): Promise<{ message: string }> => {
  return useApi().apiDelete<{ message: string }>(`/agenda/eventos/${id}`)
}

const cambiarEstadoEvento = async (id: number, accion: 'completar' | 'cancelar'): Promise<EventoAgenda> => {
  return useApi().request<EventoAgenda>(`/agenda/eventos/${id}/${accion}`, { method: 'PATCH' })
}

export const completarEventoAgenda = (id: number) => cambiarEstadoEvento(id, 'completar')

export const cancelarEventoAgenda = (id: number) => cambiarEstadoEvento(id, 'cancelar')

export const getResumenAgenda = async (params: { fecha?: string, mes?: string } = {}): Promise<ResumenAgenda> => {
  return useApi().apiGet<ResumenAgenda>('/agenda/resumen', { query: params })
}

export const getTiposCita = async (estado?: 'activo' | 'inactivo'): Promise<TipoCita[]> => {
  return useApi().apiGet<TipoCita[]>('/agenda/tipos-cita', { query: { estado } })
}

export const crearTipoCita = async (data: TipoCitaCreate): Promise<TipoCita> => {
  return useApi().apiPost<TipoCita>('/agenda/tipos-cita', data)
}

export const actualizarTipoCita = async (id: number, data: Partial<TipoCitaCreate> & { estado?: string }): Promise<TipoCita> => {
  return useApi().apiPut<TipoCita>(`/agenda/tipos-cita/${id}`, data)
}

export const eliminarTipoCita = async (id: number): Promise<{ message: string }> => {
  return useApi().apiDelete<{ message: string }>(`/agenda/tipos-cita/${id}`)
}
