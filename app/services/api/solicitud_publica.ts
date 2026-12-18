import type { PlanPublico, Simulacion, SolicitudPublicaCreate, SolicitudPublicaOut } from '#shared/types/solicitud'

export const getPlanesPublicos = async (prestamista?: number | null) => {
  return useApi().apiGet<PlanPublico[]>('/planes-prestamo/', {
    query: prestamista ? { prestamista } : undefined
  })
}

export const simularPrestamo = async (params: { tipo_id: number, capital: number, cuotas: number }) => {
  return useApi().apiGet<Simulacion>('/solicitudes/simular', { query: { ...params } })
}

export const crearSolicitudPublica = async (data: SolicitudPublicaCreate) => {
  return useApi().apiPost<SolicitudPublicaOut>('/solicitud-publica/', data)
}
