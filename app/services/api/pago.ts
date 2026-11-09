import type { Pago, PagoCreate, FiltrosHistorialPagos, ResumenDeudaCuota } from '#shared/types/pago'
import type { RespuestaPaginada } from '#shared/types/paginacion'

export const getPagos = async (params: FiltrosHistorialPagos = {}) => {
  return useApi().apiGet<RespuestaPaginada<Pago>>('/pagos', { query: { ...params } })
}

/** Deuda al día de la cuota: capital, interés, mora en vivo y total a pagar. */
export const getDeudaCuota = async (cuotaId: number) => {
  return useApi().apiGet<ResumenDeudaCuota>('/pagos/deuda', { query: { cuota_id: cuotaId } })
}

export const createPago = async (data: PagoCreate) => {
  return useApi().apiPost<Pago>('/pagos', data)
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
