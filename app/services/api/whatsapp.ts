import type { GrupoVariables } from '#shared/types/plantilla'
import type {
  ConversacionDetalle,
  ConversacionResumen,
  EnvioPlantillaRespuesta,
  PlantillaMeta
} from '#shared/types/whatsapp'

export interface CredencialesEstado {
  configurado: boolean
  modo: 'corporativo' | 'propio'
  webhook_url?: string
  credenciales: {
    proveedor: string
    phone_number_id: string
    business_account_id: string | null
    access_token_mascara: string
    api_key_definida: boolean
    estado_conexion: string
    ultima_validacion: string | null
    detalle_validacion: string | null
  } | null
}

export interface CredencialesIn {
  proveedor: string
  access_token: string
  phone_number_id: string
  business_account_id?: string | null
  api_key?: string | null
}

export interface ResultadoPrueba {
  ok: boolean
  estado: string
  detalle: string
}

export interface EnvioWhatsappRespuesta {
  estado: 'enviado' | 'omitido' | 'fallido'
  motivo: string | null
  modo: string
  destinatario?: string
}

export interface EnvioWhatsappRegistro {
  id: number
  fecha: string
  canal: string
  destinatario: string
  cliente_id: number | null
  asunto: string | null
  plantilla_id: number | null
  estado: string
  motivo: string | null
  respuesta_proveedor: string
  error_detalle: string
  whatsapp_message_id: string | null
}

export const getCredencialesWhatsapp = () =>
  useApi().apiGet<CredencialesEstado>('/whatsapp/credenciales')

export const guardarCredencialesWhatsapp = (data: CredencialesIn) =>
  useApi().apiPut<{ configurado: boolean, modo: string, credenciales: CredencialesEstado['credenciales'] }>(
    '/whatsapp/credenciales', data
  )

export const eliminarCredencialesWhatsapp = () =>
  useApi().apiDelete<{ message: string }>('/whatsapp/credenciales')

export const probarConexionWhatsapp = (datos: { access_token?: string | null, phone_number_id?: string | null } = {}) =>
  useApi().apiPost<ResultadoPrueba>('/whatsapp/probar-conexion', datos)

/** Envío manual desde la ficha del cliente (admite variables {{...}}). */
export const enviarWhatsappCliente = (clienteId: number, cuerpo: string, plantillaId?: number) =>
  useApi().apiPost<EnvioWhatsappRespuesta>('/whatsapp/enviar', {
    cliente_id: clienteId,
    cuerpo,
    plantilla_id: plantillaId ?? null
  })

/** Envío masivo de recordatorios por WhatsApp (segmento). */
export const enviarWhatsappMasivo = (data: { plantilla_id: number, tipo: 'proximos' | 'vencidos', dias: number }) =>
  useApi().apiPost<{ plantilla: string, canal: string, destinatarios: number, enviados: number, omitidos: number, fallidos: number }>(
    '/whatsapp/enviar-masivo', data
  )

/** Historial de envíos con trazabilidad (aislado por usuario). */
export const getEnviosWhatsapp = (params: { page?: number, limit?: number, canal?: string, estado?: string, cliente_id?: number } = {}) =>
  useApi().apiGet<EnvioWhatsappRegistro[]>('/whatsapp/envios', { query: { ...params } })

export const getVariablesWhatsapp = () =>
  useApi().apiGet<GrupoVariables[]>('/whatsapp/variables')

/** Hilos de WhatsApp agrupados por (usuario_id, teléfono), más recientes primero. */
export const getConversaciones = (params: { limit?: number } = {}) =>
  useApi().apiGet<ConversacionResumen[]>('/whatsapp/conversaciones', { query: { ...params } })

export const getNoLeidosWhatsapp = () =>
  useApi().apiGet<{ no_leidos: number }>('/whatsapp/no-leidos')

/** Mensajes entrantes y salientes de un hilo (orden cronológico). */
export const getConversacion = (
  telefono: string,
  params: { limit?: number, usuario_id?: number, sin_usuario?: boolean } = {}
) =>
  useApi().apiGet<ConversacionDetalle>(
    `/whatsapp/conversaciones/${encodeURIComponent(telefono)}`,
    { query: { ...params } }
  )

/** Hilo de WhatsApp del cliente (o hilo vacío si aún no hay historial). */
export const getConversacionPorCliente = (
  clienteId: number,
  params: { limit?: number } = {}
) =>
  useApi().apiGet<ConversacionDetalle>(
    `/whatsapp/conversaciones/por-cliente/${clienteId}`,
    { query: { ...params } }
  )

export const marcarConversacionLeida = (
  telefono: string,
  params: { usuario_id?: number, sin_usuario?: boolean } = {}
) =>
  useApi().apiPost<{ telefono: string, usuario_id: number | null, actualizados: number }>(
    `/whatsapp/conversaciones/${encodeURIComponent(telefono)}/leer`,
    undefined,
    { query: { ...params } }
  )

/** Plantillas oficiales sincronizadas desde Meta (filtrar APPROVED en UI). */
export const getPlantillasMeta = () =>
  useApi().apiGet<PlantillaMeta[]>('/whatsapp/plantillas')

export const enviarPlantillaMeta = (
  metaTemplateId: string,
  data: { cliente_id: number, cuota_id?: number | null, parametros?: string[] | null, forzar?: boolean }
) =>
  useApi().apiPost<EnvioPlantillaRespuesta>(
    `/whatsapp/plantillas/${encodeURIComponent(metaTemplateId)}/enviar`,
    data
  )
