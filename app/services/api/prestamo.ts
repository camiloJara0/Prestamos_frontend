import type { AjusteCapitalPreview, Prestamo, PrestamoCreate, PrestamoDetalle, PrestamoFiltros, ReestructuracionCreate, ReestructuracionOut, ReestructuracionPreview, RenovacionCreate, RenovacionPreview, RespuestaMarcarPerdido } from '#shared/types/prestamo'
import type { GeneracionEventosAgenda } from '#shared/types/agenda'
import type { RespuestaPaginada } from '#shared/types/paginacion'

export const getPrestamos = async (filtros: PrestamoFiltros = {}): Promise<RespuestaPaginada<Prestamo>> => {
  return useApi().apiGet<RespuestaPaginada<Prestamo>>('/prestamos/', { query: filtros })
}

export const getPrestamoById = async (id: number) => {
  return useApi().apiGet<PrestamoDetalle>(`/prestamos/${id}`)
}

export const createPrestamo = async (data: PrestamoCreate) => {
  return useApi().apiPost<Prestamo>('/prestamos/', data)
}

export const renovarPrestamo = async (id: number, data: RenovacionCreate) => {
  return useApi().apiPost<Prestamo>(`/prestamos/${id}/renovar`, data)
}

export const previsualizarRenovacion = async (id: number, data: RenovacionCreate) => {
  return useApi().apiPost<RenovacionPreview>(`/prestamos/${id}/renovar/preview`, data)
}

export const marcarPrestamoPerdido = async (id: number, data: { motivo?: string | null, fecha: string }) => {
  return useApi().apiPost<RespuestaMarcarPerdido>(`/prestamos/${id}/marcar_perdido`, data)
}

export const ajustarCapitalPrestamo = async (id: number, nuevoCapital: number) => {
  return useApi().apiPut<{ mensaje: string, prestamo_id: number, capital_nuevo: number, monto_total: number, valor_cuota: number }>(
    `/prestamos/${id}/ajustar-capital`,
    undefined,
    { query: { nuevo_capital: nuevoCapital } }
  )
}

export const previsualizarAjusteCapital = async (id: number, nuevoCapital: number) => {
  return useApi().apiGet<AjusteCapitalPreview>(`/prestamos/${id}/ajustar-capital/preview`, {
    query: { nuevo_capital: nuevoCapital }
  })
}

export const reestructurarPrestamo = async (id: number, data: ReestructuracionCreate) => {
  return useApi().apiPost<ReestructuracionOut>(`/prestamos/${id}/reestructurar`, data)
}

export const previsualizarReestructuracion = async (id: number, data: ReestructuracionCreate) => {
  return useApi().apiPost<ReestructuracionPreview>(`/prestamos/${id}/reestructurar/preview`, data)
}

export const generarEventosAgenda = async (prestamoId: number): Promise<GeneracionEventosAgenda> => {
  return useApi().apiPost<GeneracionEventosAgenda>(`/prestamos/${prestamoId}/generar-eventos-agenda`, {})
}
