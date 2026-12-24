import type { Pago, PagoCreate, FiltrosHistorialPagos, ResumenDeudaCuota, AbonoCreate, AbonoPreview } from '#shared/types/pago'
import type { RespuestaPaginada } from '#shared/types/paginacion'

export const getPagos = async (params: FiltrosHistorialPagos = {}) => {
  return useApi().apiGet<RespuestaPaginada<Pago>>('/pagos/', { query: { ...params } })
}

/** Deuda al día de la cuota: capital, interés, mora en vivo y total a pagar. */
export const getDeudaCuota = async (cuotaId: number) => {
  return useApi().apiGet<ResumenDeudaCuota>('/pagos/deuda', { query: { cuota_id: cuotaId } })
}

export const createPago = async (data: PagoCreate) => {
  return useApi().apiPost<Pago>('/pagos/', data)
}

/** Abono extraordinario (amortiza desde la última cuota hacia atrás). */
export const crearAbono = async (data: AbonoCreate) => {
  return useApi().apiPost<Pago>('/pagos/abono', data)
}

/** Proyección del abono: cuotas resultantes y saldo, sin registrarlo. */
export const previsualizarAbono = async (data: AbonoCreate) => {
  return useApi().apiPost<AbonoPreview>('/pagos/abono/preview', data)
}

export const getPagoById = async (id: number) => {
  return useApi().apiGet<Pago>(`/pagos/${id}`)
}

export const devolverPago = async (id: number, motivo: string) => {
  return useApi().apiPost<Pago>(`/pagos/${id}/devolver`, { motivo_devolucion: motivo })
}

export const descargarComprobantePago = async (id: number) => {
  await useApi().apiDownload(`/pagos/${id}/comprobante`, `comprobante-pago-${id}.pdf`)
}

/** Descarga el recibo PDF de una cuota pagada. */
export const descargarReciboCuota = async (cuotaId: number) => {
  await useApi().apiDownload(`/pagos/cuota/${cuotaId}/recibo-pdf`, `recibo-cuota-${cuotaId}.pdf`)
}

export interface EnvioWhatsappRespuesta {
  estado: 'enviado' | 'omitido' | 'fallido'
  motivo: string | null
  whatsapp_url: string
  destinatario: string
}

export interface EnvioWhatsappHistorial {
  id: number
  fecha: string
  destinatario: string
  estado: string
  motivo: string | null
}

/** Envía el comprobante PDF del pago por WhatsApp al cliente. */
export const enviarComprobanteWhatsapp = async (id: number) => {
  return useApi().apiPost<EnvioWhatsappRespuesta>(`/pagos/${id}/enviar-whatsapp`)
}

/** Historial de envíos de WhatsApp del comprobante (reenvíos). */
export const getEnviosWhatsappComprobante = async (id: number) => {
  return useApi().apiGet<EnvioWhatsappHistorial[]>(`/pagos/${id}/envios-whatsapp`)
}
