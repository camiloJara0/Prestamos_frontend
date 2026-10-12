import type {
  EstadoEvento,
  EventoAgenda,
  EventoAgendaCreate,
  EventoAgendaUpdate,
  ResumenAgenda,
  TipoCita,
  TipoCitaCreate,
  TipoEvento,
  VistaCalendario
} from '#shared/types/agenda'
import {
  actualizarEventoAgenda,
  actualizarTipoCita as actualizarTipoCitaApi,
  cancelarEventoAgenda,
  completarEventoAgenda,
  crearEventoAgenda,
  crearTipoCita as crearTipoCitaApi,
  eliminarEventoAgenda,
  eliminarTipoCita as eliminarTipoCitaApi,
  getEventosAgenda,
  getResumenAgenda,
  getTiposCita
} from '~/services/api/agenda'

export const ETIQUETAS_EVENTO: Record<TipoEvento, string> = {
  cuota_vence: 'Cuota vence',
  recogida: 'Recogida',
  cita: 'Cita',
  seguimiento: 'Seguimiento',
  otro: 'Otro'
}

export const COLORES_EVENTO: Record<TipoEvento, string> = {
  cuota_vence: '#3b82f6',
  recogida: '#22c55e',
  cita: '#a855f7',
  seguimiento: '#f97316',
  otro: '#6b7280'
}

export const ETIQUETAS_ESTADO: Record<EstadoEvento, string> = {
  pendiente: 'Pendiente',
  completado: 'Completado',
  cancelado: 'Cancelado',
  vencido: 'Vencido'
}

export function colorDeEvento(evento: Pick<EventoAgenda, 'tipo' | 'tipo_cita_id'>, tiposCita: TipoCita[]): string {
  if (evento.tipo === 'cita' && evento.tipo_cita_id) {
    const tipo = tiposCita.find(t => t.id === evento.tipo_cita_id)
    if (tipo) return tipo.color
  }
  return COLORES_EVENTO[evento.tipo]
}

export function useAgenda() {
  const eventos = ref<EventoAgenda[]>([])
  const tiposCita = ref<TipoCita[]>([])
  const resumen = ref<ResumenAgenda | null>(null)
  const loading = ref(false)
  const vista = ref<VistaCalendario>('semana')
  const fechaSeleccionada = ref(new Date().toISOString().slice(0, 10))
  const filtros = ref<{ tipo?: TipoEvento, estado?: EstadoEvento }>({})

  const eventosDelDia = computed(() =>
    eventos.value.filter(e => e.fecha === fechaSeleccionada.value)
  )

  const eventosPorFecha = computed(() => {
    const map = new Map<string, EventoAgenda[]>()
    for (const evento of eventos.value) {
      const existentes = map.get(evento.fecha) ?? []
      existentes.push(evento)
      map.set(evento.fecha, existentes)
    }
    return map
  })

  async function fetchEventos(fechaDesde?: string, fechaHasta?: string) {
    loading.value = true
    try {
      eventos.value = await getEventosAgenda({
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        tipo: filtros.value.tipo,
        estado: filtros.value.estado
      })
    } catch {
      eventos.value = []
    } finally {
      loading.value = false
    }
  }

  async function fetchResumen(fecha?: string) {
    resumen.value = await getResumenAgenda({ fecha: fecha ?? fechaSeleccionada.value })
  }

  async function crear(data: EventoAgendaCreate) {
    const evento = await crearEventoAgenda(data)
    await Promise.all([fetchEventos(), fetchResumen()])
    return evento
  }

  async function actualizar(id: number, data: EventoAgendaUpdate) {
    const evento = await actualizarEventoAgenda(id, data)
    await Promise.all([fetchEventos(), fetchResumen()])
    return evento
  }

  async function eliminar(id: number) {
    await eliminarEventoAgenda(id)
    await Promise.all([fetchEventos(), fetchResumen()])
  }

  async function completar(id: number) {
    const evento = await completarEventoAgenda(id)
    await fetchEventos()
    return evento
  }

  async function cancelar(id: number) {
    const evento = await cancelarEventoAgenda(id)
    await fetchEventos()
    return evento
  }

  async function fetchTiposCita(estado?: 'activo' | 'inactivo') {
    tiposCita.value = await getTiposCita(estado)
  }

  async function crearTipoCita(data: TipoCitaCreate) {
    const tipo = await crearTipoCitaApi(data)
    await fetchTiposCita()
    return tipo
  }

  async function actualizarTipoCita(id: number, data: Partial<TipoCitaCreate> & { estado?: string }) {
    const tipo = await actualizarTipoCitaApi(id, data)
    await fetchTiposCita()
    return tipo
  }

  async function eliminarTipoCita(id: number) {
    await eliminarTipoCitaApi(id)
    await fetchTiposCita()
  }

  return {
    eventos,
    tiposCita,
    resumen,
    loading,
    vista,
    fechaSeleccionada,
    filtros,
    eventosDelDia,
    eventosPorFecha,
    fetchEventos,
    fetchResumen,
    crear,
    actualizar,
    eliminar,
    completar,
    cancelar,
    fetchTiposCita,
    crearTipoCita,
    actualizarTipoCita,
    eliminarTipoCita
  }
}
