import type { GrupoVariables } from '#shared/types/plantilla'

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
