import type { Prestamo } from './prestamo'

export type EstadoTipoPrestamo = 'activo' | 'inactivo'

export type IntervaloPago = 'mensual' | 'quincenal' | 'bimestral' | 'personalizado'

export type TipoPrestamo = {
  id: number
  nombre: string
  descripcion?: string | null
  interes_mensual?: number | null
  max_cuotas?: number | null
  intervalo_pago?: IntervaloPago
  intervalo_dias?: number | null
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
  estado?: EstadoTipoPrestamo
}
