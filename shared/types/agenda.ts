export type TipoEvento = 'cuota_vence' | 'recogida' | 'cita' | 'seguimiento' | 'otro'

export type EstadoEvento = 'pendiente' | 'completado' | 'cancelado' | 'vencido'

/** Sentinelas de UI para "sin filtro" en los selects de la agenda. */
export type FiltroAgenda = 'all'

export type EstadoTipoCita = 'activo' | 'inactivo'

export type VistaCalendario = 'dia' | 'semana' | 'mes'

export type TipoCita = {
  id: number
  nombre: string
  descripcion: string | null
  color: string
  duracion_minutos: number
  estado: EstadoTipoCita
}

export type TipoCitaCreate = {
  nombre: string
  descripcion?: string | null
  color?: string
  duracion_minutos?: number
}

export type EventoAgenda = {
  id: number
  tipo: TipoEvento
  titulo: string
  descripcion: string | null
  fecha: string
  hora_inicio: string | null
  hora_fin: string | null
  prestamo_id: number | null
  cliente_id: number | null
  cliente_nombre: string | null
  tipo_cita_id: number | null
  estado: EstadoEvento
  observaciones: string | null
  created_at: string | null
}

export type EventoAgendaCreate = {
  tipo: TipoEvento
  titulo: string
  descripcion?: string | null
  fecha: string
  hora_inicio?: string | null
  hora_fin?: string | null
  prestamo_id?: number | null
  cliente_id?: number | null
  tipo_cita_id?: number | null
  observaciones?: string | null
}

export type EventoAgendaUpdate = Partial<EventoAgendaCreate> & {
  estado?: EstadoEvento
}

export type FiltrosEventosAgenda = {
  fecha_desde?: string
  fecha_hasta?: string
  tipo?: TipoEvento
  estado?: EstadoEvento
}

export type ResumenAgenda = {
  fecha: string
  mes: string
  total_dia: number
  total_mes: number
  eventos_dia: EventoAgenda[]
}

export type GeneracionEventosAgenda = {
  prestamo_id: number
  creados: number
  total_cuotas: number
}
