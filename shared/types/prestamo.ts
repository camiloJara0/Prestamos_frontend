import type { Cliente } from './clientes'
import type { PrestamoCuota } from './prestamo_cuota'
import type { TipoPrestamo } from './tipo_prestamo'
import type { Pago, PoliticaPagoInteres } from './pago'

export type EstadoPrestamo = 'activo' | 'pagado' | 'perdido' | 'renovado'

export type Prestamo = {
  id: number
  cliente_id: number
  tipo_prestamo_id: number
  fecha_prestamo: string
  capital_prestado: number
  porcentaje_interes: number
  interes_total: number
  monto_total: number
  numero_cuotas: number
  valor_cuota: number
  saldo_pendiente: number
  estado: EstadoPrestamo
  observaciones?: string | null
  /** Snapshot de políticas congelado al desembolso (JSON por dominio). */
  politica_json?: string | null
}

export type PrestamoDetalle = Prestamo & {
  cliente: Cliente | null
  tipo_prestamo: TipoPrestamo | null
  cuotas: PrestamoCuota[]
  pagos: Pago[]
  /** Mor acumulada al día de hoy sobre las cuotas del préstamo (tiempo real). */
  mora_vigente?: number
}

export type PrestamoCreate = {
  cliente_id: number
  tipo_prestamo_id: number
  fecha_prestamo: string
  capital_prestado: number
  porcentaje_interes: number
  numero_cuotas: number
  observaciones?: string | null
  /** Excepciones de política para este préstamo (se congelan al desembolsar). */
  politica_especifica?: { pagos?: Partial<PoliticaPagoInteres> } | null
}

export type RenovacionCreate = {
  porcentaje_interes: number
  numero_cuotas: number
  abono?: number
  fecha_renovacion: string
  observaciones?: string | null
}

export type PrestamoFiltros = {
  estado?: EstadoPrestamo | 'todos'
  cliente_id?: number
  fecha_desde?: string
  fecha_hasta?: string
  busqueda?: string
  page?: number
  limit?: number
}

export type RespuestaMarcarPerdido = {
  prestamo: Prestamo & { created_at?: string, updated_at?: string }
  valor_perdido: number
  motivo: string | null
  fecha: string
}

export type ReestructuracionCreate = {
  numero_cuotas: number
  porcentaje_interes: number
  fecha_inicio: string
  motivo: string
}

export type ReestructuracionOut = {
  id: number
  prestamo_id: number
  fecha: string
  motivo: string | null
  saldo_anterior: number
  numero_cuotas: number
  porcentaje_interes: number
  valor_cuota: number
  monto_plan: number
  estado: 'activa' | 'cerrada'
}
