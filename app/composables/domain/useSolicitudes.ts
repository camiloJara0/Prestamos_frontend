import type { Solicitud, SolicitudCreate, DecisionCreate } from '#shared/types/solicitud'
import type { FiltrosSolicitudes } from '~/services/api/solicitudes'
import {
  consultarScoring,
  convertirSolicitud,
  createSolicitud,
  decidirSolicitud,
  getSolicitudById,
  getSolicitudes
} from '~/services/api/solicitudes'

export function useSolicitudes() {
  const solicitudes = ref<Solicitud[]>([])
  const total = ref(0)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetch(params: FiltrosSolicitudes = { page: 1, limit: 20 }) {
    loading.value = true
    error.value = null
    try {
      const respuesta = await getSolicitudes(params)
      solicitudes.value = respuesta.items
      total.value = respuesta.total
    } catch {
      error.value = 'No se pudieron cargar las solicitudes.'
    } finally {
      loading.value = false
    }
  }

  async function obtener(id: number) {
    error.value = null
    try {
      return await getSolicitudById(id)
    } catch (e) {
      error.value = (e as { detail?: string }).detail ?? 'No se pudo cargar la solicitud.'
      return null
    }
  }

  async function crear(data: SolicitudCreate) {
    return createSolicitud(data)
  }

  async function decidir(id: number, data: DecisionCreate) {
    return decidirSolicitud(id, data)
  }

  async function convertir(id: number, data: { porcentaje_interes?: number, numero_cuotas?: number, observaciones?: string } = {}) {
    return convertirSolicitud(id, data)
  }

  async function evaluarScoring(id: number) {
    return consultarScoring(id)
  }

  return { solicitudes, total, loading, error, fetch, obtener, crear, decidir, convertir, evaluarScoring }
}
