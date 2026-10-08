export type EstadoContrato = 'emitido' | 'en_firma' | 'firmado' | 'rechazado'

export interface Contrato {
  id: number
  solicitud_id: number | null
  prestamo_id: number | null
  estado: EstadoContrato
  hash_documento: string
  firmante_nombre: string | null
  firmante_documento: string | null
  fecha_emision: string | null
  fecha_firma: string | null
}

export interface ContratoFirmar {
  firmante_nombre: string
  firmante_documento: string
}
