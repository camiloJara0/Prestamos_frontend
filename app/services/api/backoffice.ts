import type { RespuestaPaginada } from '#shared/types/paginacion'
import type { Auditoria } from '#shared/types/auditoria'
import type {
  ConfigItem,
  ErrorActualizar,
  ErrorApp,
  ErrorDetalle,
  EjecucionProceso,
  Infraestructura,
  Proceso,
  RespaldosRespuesta,
  ResumenDashboard,
  SerieMetricas,
  SesionInfo,
  UsuarioDetalle,
  UsuarioGlobal
} from '#shared/types/backoffice'

type Consulta = Record<string, string | number | boolean | null | undefined>

const api = () => useApi()

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export const getDashboard = () =>
  api().apiGet<ResumenDashboard>('/backoffice/dashboard')

export const getSerie = (query: Consulta) =>
  api().apiGet<SerieMetricas>('/backoffice/dashboard/serie', { query })

export const getInfraestructura = () =>
  api().apiGet<Infraestructura>('/backoffice/dashboard/infraestructura')

// ---------------------------------------------------------------------------
// Usuarios
// ---------------------------------------------------------------------------
export const getUsuariosGlobales = (query: Consulta) =>
  api().apiGet<RespuestaPaginada<UsuarioGlobal>>('/backoffice/usuarios', { query })

export const getUsuarioGlobal = (id: number) =>
  api().apiGet<UsuarioDetalle>(`/backoffice/usuarios/${id}`)

export const getSesionesUsuario = (id: number) =>
  api().apiGet<SesionInfo[]>(`/backoffice/usuarios/${id}/sesiones`)

export const revocarSesion = (usuarioId: number, tokenId: number) =>
  api().apiDelete<{ revocadas: number }>(
    `/backoffice/usuarios/${usuarioId}/sesiones/${tokenId}`
  )

export const suspenderUsuario = (id: number, motivo: string) =>
  api().apiPost<{ revocadas: number }>(`/backoffice/usuarios/${id}/suspender`, { motivo })

export const reactivarUsuario = (id: number) =>
  api().apiPost<{ revocadas: number }>(`/backoffice/usuarios/${id}/reactivar`)

export const restablecerAcceso = (id: number) =>
  api().apiPost<{ message: string }>(`/backoffice/usuarios/${id}/restablecer-acceso`)

// ---------------------------------------------------------------------------
// Errores
// ---------------------------------------------------------------------------
export const getErrores = (query: Consulta) =>
  api().apiGet<RespuestaPaginada<ErrorApp>>('/backoffice/errores', { query })

export const getErrorDetalle = (id: number) =>
  api().apiGet<ErrorDetalle>(`/backoffice/errores/${id}`)

export const actualizarError = (id: number, datos: ErrorActualizar) =>
  api().request<ErrorApp>(`/backoffice/errores/${id}`, {
    method: 'PATCH',
    body: datos
  })

// ---------------------------------------------------------------------------
// Procesos
// ---------------------------------------------------------------------------
export const getProcesos = () =>
  api().apiGet<Proceso[]>('/backoffice/procesos')

export const getEjecuciones = (query: Consulta) =>
  api().apiGet<RespuestaPaginada<EjecucionProceso>>('/backoffice/procesos/ejecuciones', { query })

export const ejecutarProceso = (jobId: string) =>
  api().apiPost<{ ejecucion_id: number, estado: string }>(
    `/backoffice/procesos/${jobId}/ejecutar`
  )

export const reintentarEjecucion = (ejecucionId: number) =>
  api().apiPost<{ ejecucion_id: number, estado: string, intentos: number }>(
    `/backoffice/procesos/ejecuciones/${ejecucionId}/reintentar`
  )

export const cancelarProceso = (jobId: string) =>
  api().apiPost<{ id: string, estado: string }>(
    `/backoffice/procesos/${jobId}/cancelar`
  )

// ---------------------------------------------------------------------------
// Seguridad
// ---------------------------------------------------------------------------
export const getAuditoriaBackoffice = (query: Consulta) =>
  api().apiGet<RespuestaPaginada<Auditoria>>('/backoffice/seguridad/auditoria', { query })

export const getEventosSeguridad = () =>
  api().apiGet<Record<string, number>>('/backoffice/seguridad/eventos')

export const getAccesosUsuario = (usuarioId: number, query: Consulta) =>
  api().apiGet<RespuestaPaginada<SesionInfo>>(
    `/backoffice/seguridad/accesos/${usuarioId}`,
    { query }
  )

// ---------------------------------------------------------------------------
// Respaldos
// ---------------------------------------------------------------------------
export const getRespaldos = () =>
  api().apiGet<RespaldosRespuesta>('/backoffice/respaldos')

export const crearRespaldo = () =>
  api().apiPost<{ ejecucion_id: number, estado: string }>(
    '/backoffice/respaldos'
  )

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------
export const getConfiguracionBackoffice = () =>
  api().apiGet<ConfigItem[]>('/backoffice/configuracion')

export const actualizarConfiguracionBackoffice = (clave: string, valor: string) =>
  api().apiPut<ConfigItem>(`/backoffice/configuracion/${encodeURIComponent(clave)}`, {
    valor
  })

// ---------------------------------------------------------------------------
// Reporte de errores (público, usado por el plugin error-reporter)
// ---------------------------------------------------------------------------
export interface ReporteError {
  origen?: 'backend' | 'frontend'
  nivel?: 'error' | 'critico'
  tipo_exception: string
  mensaje: string
  stack_trace?: string | null
  endpoint?: string | null
  componente?: string | null
  metodo_http?: string | null
  status_code?: number | null
  usuario_id?: number | null
}

export const reportarError = (datos: ReporteError) =>
  api().apiPost<ErrorApp>('/backoffice/errores/report', datos)
