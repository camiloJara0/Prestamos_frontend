import type { Pago, PagoCreate, FiltrosHistorialPagos } from '#shared/types/pago'
import type { RespuestaPaginada } from '#shared/types/paginacion'
import type { EnvioWhatsappRespuesta } from '~/services/api/pago'
import { getPagos, createPago, devolverPago, descargarComprobantePago, enviarComprobanteWhatsapp } from '~/services/api/pago'
import { fetchAndCache } from '~/services/db/repository'
import { guardarOEncolar } from '~/services/db/escritura'

export function usePagos() {
  const pagos = ref<Pago[]>([])
  const paginacion = ref<{ page: number, pages: number, total: number }>()
  const loading = ref(false)
  const error = ref<string | null>(null)
  let filtrosActuales: FiltrosHistorialPagos = {}

  async function fetch(params: FiltrosHistorialPagos = {}) {
    filtrosActuales = { page: 1, limit: 50, ...params }
    loading.value = true
    error.value = null
    try {
      const clave = `lista:${JSON.stringify(filtrosActuales)}`
      const { data, stale } = await fetchAndCache<RespuestaPaginada<Pago>>(
        'pagos',
        clave,
        () => getPagos(filtrosActuales)
      )
      pagos.value = data.items
      paginacion.value = {
        page: data.page,
        pages: data.pages,
        total: data.total
      }
      error.value = stale ? 'Sin conexión: mostrando datos guardados.' : null
    } catch {
      error.value = 'No se pudieron cargar los pagos.'
    } finally {
      loading.value = false
    }
  }

  async function cambiarPagina(page: number) {
    await fetch({ ...filtrosActuales, page })
  }

  async function recargar() {
    await fetch(filtrosActuales)
  }

  async function crear(data: PagoCreate) {
    const { data: pago, offline } = await guardarOEncolar('crear_pago', () => createPago(data), data)
    if (!offline) await recargar()
    return pago
  }

  async function devolver(id: number, motivo: string) {
    const pago = await devolverPago(id, motivo)
    await recargar()
    return pago
  }

  async function descargarComprobante(id: number) {
    await descargarComprobantePago(id)
  }

  async function enviarWhatsapp(id: number): Promise<EnvioWhatsappRespuesta> {
    return enviarComprobanteWhatsapp(id)
  }

  return { pagos, paginacion, loading, error, fetch, cambiarPagina, recargar, crear, devolver, descargarComprobante, enviarWhatsapp }
}
