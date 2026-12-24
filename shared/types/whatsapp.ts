export interface Ventana24h {
  abierta: boolean
  telefono: string
  ultimo_entrante: string | null
  expira_en: string | null
  restante_segundos: number
}

export interface ConversacionResumen {
  usuario_id: number | null
  usuario_nombre: string | null
  telefono: string
  cliente_id: number | null
  cliente_nombre: string | null
  ultimo_mensaje: string
  ultima_fecha: string
  ultimo_estado: string
  ultima_direccion: string
  total: number
  recibidos: number
  no_leidos: number
  ventana_24h: Ventana24h
}

export interface ConversacionMensaje {
  id: number
  fecha: string
  direccion: 'entrante' | 'saliente'
  estado: string
  revisado: boolean
  asunto: string | null
  cuerpo: string | null
  cliente_id: number | null
  whatsapp_message_id: string | null
  responde_a_id: number | null
  error_detalle: string
}

export interface ConversacionCliente {
  id: number
  nombre: string
  telefono?: string | null
  cedula?: string | null
}

export interface ConversacionDetalle {
  telefono: string
  usuario_id: number | null
  cliente: ConversacionCliente | null
  ventana_24h: Ventana24h
  no_leidos: number
  mensajes: ConversacionMensaje[]
}

export interface PlantillaMeta {
  id: number
  meta_template_id: string | null
  name: string
  language: string
  category: string | null
  status: string | null
  rejected_reason: string | null
  parametros: number
  quality_score: string | null
  plantilla_id: number | null
  fija: boolean
  header_formato?: string | null
  adjunto_documento?: boolean
  ultima_sincronizacion: string | null
}

export interface EnvioPlantillaRespuesta {
  estado: 'enviado' | 'omitido' | 'fallido'
  motivo: string | null
  modo: string
  destinatario: string
  plantilla: string
  meta_template_id: string | null
  whatsapp_message_id?: string | null
  simulado?: boolean
}
