import type { TransaccionPasarela } from '#shared/types/pasarela'
import type { PaginacionParams, RespuestaPaginada } from '#shared/types/paginacion'

export const getTransacciones = async (params: PaginacionParams & { estado?: string } = {}) => {
  return useApi().apiGet<RespuestaPaginada<TransaccionPasarela>>('/pagos-online/', {
    query: { ...params }
  })
}

export const crearIntencionPago = async (cuotaId: number) => {
  return useApi().apiPost<TransaccionPasarela>('/pagos-online/', { cuota_id: cuotaId })
}

export const getTransaccion = async (transaccionId: number) => {
  return useApi().apiGet<TransaccionPasarela>(`/pagos-online/${transaccionId}`)
}

export const confirmarPago = async (transaccionId: number, exito = true, referenciaExterna?: string) => {
  return useApi().apiPost<TransaccionPasarela>(`/pagos-online/${transaccionId}/confirmar`, {
    exito,
    referencia_externa: referenciaExterna
  })
}
