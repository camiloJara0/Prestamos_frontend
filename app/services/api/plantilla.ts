import type {
  CanalMensaje,
  EnvioHistorial,
  FiltroEnvios,
  GrupoVariables,
  MetricaEnvios,
  Plantilla,
  PlantillaCreate,
  PlantillaPreview,
  PlantillaPreviewOut,
  PlantillaUpdate
} from '#shared/types/plantilla'

export const getPlantillas = async (canal?: CanalMensaje | '') => {
  return useApi().apiGet<Plantilla[]>('/plantillas/', { query: canal ? { canal } : {} })
}

export const createPlantilla = async (data: PlantillaCreate) => {
  return useApi().apiPost<Plantilla>('/plantillas/', data)
}

export const updatePlantilla = async (id: number, data: PlantillaUpdate) => {
  return useApi().apiPut<Plantilla>(`/plantillas/${id}`, data)
}

export const deletePlantilla = async (id: number) => {
  return useApi().apiDelete<{ message: string }>(`/plantillas/${id}`)
}

export const previsualizarPlantilla = async (data: PlantillaPreview) => {
  return useApi().apiPost<PlantillaPreviewOut>('/plantillas/previsualizar', data)
}

export const getMetricasEnvios = async (params: { desde?: string, hasta?: string } = {}) => {
  return useApi().apiGet<MetricaEnvios>('/plantillas/metricas', { query: { ...params } })
}

export const getHistorialEnvios = async (params: FiltroEnvios = {}) => {
  return useApi().apiGet<EnvioHistorial[]>('/plantillas/envios', { query: { ...params } })
}

/** Catálogo de variables dinámicas agrupadas por categoría. */
export const getVariablesPlantillas = async () => {
  return useApi().apiGet<GrupoVariables[]>('/plantillas/variables')
}
