import type { LandingEstadisticas, PrestamistaPublico } from '#shared/types/landing'

export const getEstadisticasLanding = async () => {
  return useApi().apiGet<LandingEstadisticas>('/landing/estadisticas')
}

export const getPrestamistaPublico = async (id: number) => {
  return useApi().apiGet<PrestamistaPublico>(`/landing/prestamista/${id}`)
}
