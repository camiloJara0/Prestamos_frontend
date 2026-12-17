export type TipoRecordatorio = 'proximos' | 'vencidos'

export interface Destinatario {
  cuota_id: number
  prestamo_id: number
  cliente_id: number
  cliente_nombre: string
  telefono: string
  email: string
  numero_cuota: number
  monto: number
  fecha_vencimiento: string
  dias: number
  referencia: string
}

export interface DestinatariosOut {
  tipo: string
  dias: number
  total: number
  destinatarios: Destinatario[]
}

export interface RecordatorioPreview {
  plantilla: string
  canal: string
  asunto: string
  cuerpo: string
  variables: string[]
  destinatarios_total: number
}

export interface RecordatorioEnvioIn {
  tipo: TipoRecordatorio
  dias: number
  plantilla_id: number
  forzar?: boolean
}

export interface RecordatorioEnvioOut {
  destinatarios: number
  enviados: number
  omitidos: number
  fallidos: number
}
