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
  /** Capital total del nuevo préstamo (si se omite, solo el capital pendiente). */
  monto_nuevo?: number | null
  aprobada?: boolean
}

export type CuotaProyeccion = {
  numero_cuota: number
  fecha_vencimiento: string
  valor_cuota: number
  capital: number
  interes: number
  mora?: number
  estado?: string
  saldo?: number | null
  aplicado?: number | null
  nota?: string | null
}

export type RenovacionPreview = {
  prestamo_id: number
  saldo_pendiente_actual: number
  capital_pendiente: number
  interes_pendiente: number
  mora_pendiente: number
  total_pendiente: number
  abono: number
  abono_aplicado_mora: number
  abono_aplicado_interes: number
  abono_aplicado_capital: number
  capital_absorbido: number
  capital_adicional: number
  monto_nuevo: number
  porcentaje_interes: number
  numero_cuotas: number
  fecha_renovacion: string
  interes_anterior: number
  interes_nuevo: number
  interes_total: number
  monto_total: number
  valor_cuota: number
  capital_requerido: number
  capital_disponible: number
  capital_suficiente: boolean
  cuotas: CuotaProyeccion[]
}

export type ReestructuracionPreview = {
  prestamo_id: number
  saldo_anterior: number
  residuales: number
  base: number
  interes_nuevo: number
  plan_total: number
  numero_cuotas: number
  porcentaje_interes: number
  valor_cuota: number
  fecha_inicio: string
  cuotas_reemplazadas: number
  cuotas: CuotaProyeccion[]
}

export type AjusteCapitalPreview = {
  prestamo_id: number
  capital_anterior: number
  nuevo_capital: number
  interes_total: number
  monto_total: number
  valor_cuota: number
  saldo_pendiente: number
  capital_requerido: number
  capital_disponible: number
  capital_suficiente: boolean
  cuotas: CuotaProyeccion[]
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
