export type EstadoTransaccion = 'pendiente' | 'confirmada' | 'fallida' | 'expirada'

export interface TransaccionPasarela {
  id: number
  cuota_id: number
  monto: number
  pasarela: string
  estado: EstadoTransaccion
  referencia_externa: string | null
  url_pago: string | null
  motivo_falla: string | null
  pago_id: number | null
  fecha_creacion: string | null
  fecha_confirmacion: string | null
}
