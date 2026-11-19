import type { Prestamo } from './prestamo'

export type EstadoTipoPrestamo = 'activo' | 'inactivo'

export type IntervaloPago = 'mensual' | 'quincenal' | 'bimestral' | 'personalizado'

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
  aplicacion_interes?: AplicacionInteres
  estado: EstadoTipoPrestamo
  prestamos?: Prestamo[]
}

export type TipoPrestamoCreate = {
  nombre: string
  descripcion: string
  interes_mensual: number
  max_cuotas: number
  intervalo_pago?: IntervaloPago
  intervalo_dias?: number | null
  aplicacion_interes?: AplicacionInteres
  estado?: EstadoTipoPrestamo
}
