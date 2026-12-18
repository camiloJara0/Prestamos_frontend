import type {
  ConvertirCreate,
  DecisionCreate,
  EstadoSolicitud,
  ScoringResultado,
  Solicitud,
  SolicitudCreate,
  SolicitudDetalle
} from '#shared/types/solicitud'
import type { PaginacionParams, RespuestaPaginada } from '#shared/types/paginacion'
import type { Contrato, ContratoFirmar } from '#shared/types/contrato'

export type FiltrosSolicitudes = PaginacionParams & {
  estado?: EstadoSolicitud | ''
  cliente_id?: number
}

export const getSolicitudes = async (params: FiltrosSolicitudes = {}) => {
  return useApi().apiGet<RespuestaPaginada<Solicitud>>('/solicitudes/', { query: { ...params } })
}

export const getSolicitudById = async (id: number) => {
  return useApi().apiGet<SolicitudDetalle>(`/solicitudes/${id}`)
}

export const createSolicitud = async (data: SolicitudCreate) => {
  return useApi().apiPost<SolicitudDetalle>('/solicitudes/', data)
}

export const decidirSolicitud = async (id: number, data: DecisionCreate) => {
  return useApi().apiPost<SolicitudDetalle>(`/solicitudes/${id}/decision`, data)
}

export const convertirSolicitud = async (id: number, data: ConvertirCreate = {}) => {
  return useApi().apiPost<{ solicitud: Solicitud, prestamo_id: number, mensaje: string }>(
    `/solicitudes/${id}/convertir`,
    data
  )
}

export const consultarScoring = async (id: number) => {
  return useApi().apiPost<ScoringResultado>(`/solicitudes/${id}/scoring`)
}

export const getContratoBySolicitud = async (solicitudId: number) => {
  return useApi().apiGet<Contrato>(`/solicitudes/${solicitudId}/contrato`)
}

export const firmarContrato = async (contratoId: number, data: ContratoFirmar) => {
  return useApi().apiPost<Contrato>(`/contratos/${contratoId}/firmar`, data)
}

export const descargarContrato = async (contratoId: number) => {
  return useApi().apiDownload(`/contratos/${contratoId}/documento`, `contrato-${contratoId}.pdf`)
}
