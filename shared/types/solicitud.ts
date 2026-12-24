export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada' | 'convertida' | 'expirada'

export interface Solicitud {
  id: number
  cliente_id: number
  tipo_prestamo_id: number
  monto_solicitado: number
  plazo_cuotas: number
  porcentaje_interes: number
  motivo: string
  estado: EstadoSolicitud
  usuario_creador_id: number | null
  evaluador_id: number | null
  fecha_decision: string | null
  motivo_decision: string | null
  fecha_expiracion: string | null
  prestamo_id: number | null
  puntaje_scoring: number | null
  scoring_detalle: string | null
  created_at: string | null
}

export interface SolicitudDetalle extends Solicitud {
  cliente?: { id: number, nombre: string, cedula: string, telefono?: string | null, estado?: string } | null
  tipo_prestamo?: { id: number, nombre: string, interes_mensual?: number | null, max_cuotas?: number | null } | null
  nombre_creador?: string | null
  nombre_evaluador?: string | null
}

export interface SolicitudCreate {
  cliente_id: number
  tipo_prestamo_id: number
  monto_solicitado: number
  plazo_cuotas: number
  motivo: string
  porcentaje_interes?: number
}

export interface DecisionCreate {
  accion: 'aprobar' | 'rechazar'
  motivo: string
}

export interface ConvertirCreate {
  porcentaje_interes?: number
  numero_cuotas?: number
  observaciones?: string
}

export interface ScoringResultado {
  solicitud_id: number
  puntaje: number | null
  detalle: string | null
  advertencia: string | null
}

export type IntervaloPagoPublico = 'mensual' | 'quincenal' | 'bimestral' | 'personalizado' | 'dias_fijos'

export interface PlanPublico {
  id: number
  nombre: string
  descripcion: string | null
  interes_mensual: number
  max_cuotas: number
  intervalo_pago: IntervaloPagoPublico
  intervalo_dias: number | null
  dias_cobro?: number[] | null
  frecuencia: string
}

export interface CalendarioItem {
  numero_cuota: number
  fecha_vencimiento: string
  valor_cuota: number
}

export interface Simulacion {
  tipo_prestamo_id: number
  tipo_nombre: string
  capital: number
  porcentaje_interes: number
  numero_cuotas: number
  interes_total: number
  monto_total: number
  valor_cuota: number
  fecha_primera_cuota: string
  frecuencia: string
  calendario: CalendarioItem[]
}

export interface SolicitudPublicaCreate {
  nombre: string
  cedula: string
  telefono: string
  email?: string
  tipo_prestamo_id: number
  monto_solicitado: number
  plazo_cuotas: number
  motivo: string
}

export interface SolicitudPublicaOut {
  solicitud_id: number
  mensaje: string
  resumen: {
    tipo_nombre: string
    monto_solicitado: number
    plazo_cuotas: number
    porcentaje_interes: number
  }
}
