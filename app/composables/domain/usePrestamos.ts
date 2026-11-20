import type { Prestamo, PrestamoCreate, PrestamoDetalle, PrestamoFiltros, RenovacionCreate, ReestructuracionCreate, ReestructuracionOut } from '#shared/types/prestamo'
import type { RespuestaPaginada } from '#shared/types/paginacion'
import { ajustarCapitalPrestamo, createPrestamo, getPrestamoById, getPrestamos, marcarPrestamoPerdido, reestructurarPrestamo, renovarPrestamo } from '~/services/api/prestamo'
import { guardarOEncolar } from '~/services/db/escritura'
import { fetchAndCache } from '~/services/db/repository'

type RespuestaPrestamos = RespuestaPaginada<Prestamo>

export function usePrestamos() {
  const prestamos = ref<Prestamo[]>([])
  const detalle = ref<PrestamoDetalle | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filtros = ref<PrestamoFiltros>({ estado: 'activo', page: 1, limit: 50 })
  const paginacion = ref()

  async function fetch(f = filtros.value, opciones: { anexar?: boolean } = {}) {
    loading.value = true
    error.value = null
    try {
      const { data, stale } = await fetchAndCache<RespuestaPrestamos>(
        'prestamos',
        `lista:${JSON.stringify(f)}`,
        () => getPrestamos(f)
      )
      prestamos.value = opciones.anexar
        ? [...prestamos.value, ...data.items]
        : data.items
      paginacion.value = {
        page: data.page,
        pages: data.pages,
        total: data.total
      }
      error.value = stale ? 'Sin conexión: mostrando datos guardados.' : null
    } catch {
      error.value = 'No se pudieron cargar los préstamos.'
    } finally {
      loading.value = false
    }
  }

  async function byId(id: number) {
    loading.value = true
    error.value = null
    try {
      detalle.value = await getPrestamoById(id)
    } catch (e) {
      error.value = 'No se pudo cargar el préstamo.'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function crear(data: PrestamoCreate) {
    const { data: prestamo } = await guardarOEncolar('crear_prestamo', () => createPrestamo(data), data)
    return prestamo
  }

  async function renovar(id: number, data: RenovacionCreate) {
    const prestamo = await renovarPrestamo(id, data)
    await byId(id)
    return prestamo
  }

  async function marcarPerdido(id: number, datos: { motivo?: string | null, fecha: string }) {
    const respuesta = await marcarPrestamoPerdido(id, datos)
    await byId(id)
    return respuesta
  }

  async function ajustarCapital(id: number, nuevoCapital: number) {
    const respuesta = await ajustarCapitalPrestamo(id, nuevoCapital)
    await byId(id)
    return respuesta
  }

  async function reestructurar(id: number, datos: ReestructuracionCreate): Promise<ReestructuracionOut> {
    const respuesta = await reestructurarPrestamo(id, datos)
    await byId(id)
    return respuesta
  }

  function setFiltros(f: PrestamoFiltros) {
    filtros.value = { ...filtros.value, ...f }
  }

  return { prestamos, detalle, loading, error, filtros, fetch, byId, crear, renovar, marcarPerdido, ajustarCapital, reestructurar, setFiltros }
}
