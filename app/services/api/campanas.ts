import type { Campana, CampanaIn, EjecucionCampanaOut } from '#shared/types/campana'

export const getCampanas = () =>
  useApi().apiGet<Campana[]>('/campanas/')

export const crearCampana = (data: CampanaIn) =>
  useApi().apiPost<Campana>('/campanas/', data)

export const actualizarCampana = (id: number, data: Partial<CampanaIn>) =>
  useApi().apiPut<Campana>(`/campanas/${id}`, data)

export const eliminarCampana = (id: number) =>
  useApi().apiDelete<{ message: string }>(`/campanas/${id}`)

/** Ejecución manual trazada en ejecuciones_proceso (origen manual). */
export const ejecutarCampana = (id: number) =>
  useApi().apiPost<EjecucionCampanaOut>(`/campanas/${id}/ejecutar`)
