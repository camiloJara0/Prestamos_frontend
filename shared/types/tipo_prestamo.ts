import type { Prestamo } from './prestamo'

export type EstadoTipoPrestamo = 'activo' | 'inactivo'

export type IntervaloPago = 'mensual' | 'quincenal' | 'bimestral' | 'personalizado' | 'dias_fijos'

// Cómo se aplica el interés: 'mensual' (% por mes cubierto; 4 cuotas
// quincenales = 2 meses) o 'por_pago' (% por cada cuota/pago).
export type AplicacionInteres = 'mensual' | 'por_pago'

export type TipoPrestamo = {
  id: number
  nombre: string
  descripcion?: string | null
  interes_mensual?: number | null
  max_cuotas?: number | null
  intervalo_pago?: IntervaloPago
  intervalo_dias?: string | null
  dias_cobro?: number[] | null
  aplicacion_interes?: AplicacionInteres
  estado: EstadoTipoPrestamo
  /** Política de pago parcial del tipo (JSON string; cascada usuario→tipo→global). */
  politica_pago?: string | null
  /** Prioridad/base_mora/multi_cuota/sobrante del tipo (JSON string). */
  configuracion_pago?: string | null
  prestamos?: Prestamo[]
}

export type TipoPrestamoCreate = {
  nombre: string
  descripcion: string
  interes_mensual: number
  max_cuotas: number
  intervalo_pago?: IntervaloPago
  intervalo_dias?: number | null
  dias_cobro?: number[] | null
  aplicacion_interes?: AplicacionInteres
  estado?: EstadoTipoPrestamo
  politica_pago?: string | null
  configuracion_pago?: string | null
}
