export type PrestamoRenovacion = {
  id: number
  prestamo_anterior_id: number
  prestamo_nuevo_id: number
  fecha: string
  observaciones?: string | null
  capital_anterior?: number | null
  interes_anterior?: number | null
  mora_anterior?: number | null
  abono?: number | null
  monto_nuevo?: number | null
  interes_nuevo?: number | null
  created_at?: string
}
