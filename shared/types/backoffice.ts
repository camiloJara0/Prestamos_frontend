import type { RolUsuario } from '#shared/types/usuario'

// ---------------------------------------------------------------------------
// Tipos del módulo Backoffice (espejo de app/schemas/backoffice.py)
// ---------------------------------------------------------------------------

export type EstadoError = 'abierto' | 'en_seguimiento' | 'resuelto' | 'ignorado'
export type OrigenError = 'backend' | 'frontend'
export type NivelError = 'error' | 'critico'
export type EstadoEjecucion
  = 'pendiente' | 'en_ejecucion' | 'completado' | 'fallido' | 'cancelado'

export type ResumenDashboard = {
  usuarios_total: number
  usuarios_activos: number
  usuarios_inactivos: number
  empresas: number
  clientes: number
  errores_abiertos: number
  errores_7d: number
  procesos: Record<string, number>
  ultimo_respaldo: string | null
  ultima_actividad: {
    id: number
    usuario_id: number | null
    tipo_operacion: string
    tabla_afectada: string
    descripcion: string | null
    resultado: string | null
    fecha: string | null
  }[]
  uptime_segundos: number
  latencia_promedio_ms: number | null
  peticiones_hoy: number
  version: string
}

export type PuntoSerie = {
  fecha: string
  valor: number
}

export type SerieMetricas = {
  metrica: string
  granularidad: string
  puntos: PuntoSerie[]
}

export type ServicioEstado = {
  nombre: string
  estado: 'ok' | 'degradado' | 'desconocido'
  detalle: string | null
}

export type Infraestructura = {
  version: string
  uptime_segundos: number
  disco_total_bytes: number
  disco_libre_bytes: number
  base_datos_bytes: number | null
  respaldos_directorio: string
  respaldos_cantidad: number
  retencion: number
  servicios: ServicioEstado[]
}

export type SesionInfo = {
  id: number
  activo: boolean
  created_at: string
  expires_at: string
  ultimo_uso_at: string | null
  ip_address: string | null
  user_agent: string | null
}

export type UsuarioGlobal = {
  id: number
  nombre: string
  email: string
  rol: RolUsuario
  estado: 'activo' | 'inactivo'
  created_at: string | null
  ultima_actividad: string | null
  sesiones_activas: number
  clientes: number
}

export type UsuarioDetalle = UsuarioGlobal & {
  permisos: string[]
  accesos: SesionInfo[]
  ultimos_eventos: {
    id: number
    tipo_operacion: string
    descripcion: string | null
    fecha: string
  }[]
}

export type ErrorApp = {
  id: number
  origen: OrigenError
  nivel: NivelError
  tipo_exception: string
  mensaje: string
  endpoint: string | null
  componente: string | null
  metodo_http: string | null
  status_code: number | null
  usuario_id: number | null
  request_id: string | null
  version: string | null
  fingerprint: string
  ocurrencias: number
  primera_ocurrencia: string
  ultima_ocurrencia: string
  estado: EstadoError
  responsable_id: number | null
  resolucion: string | null
  fecha_resolucion: string | null
}

export type ErrorDetalle = ErrorApp & {
  stack_trace: string | null
  ip_address: string | null
  user_agent: string | null
}

export type ErrorActualizar = {
  estado?: EstadoError
  responsable_id?: number
  resolucion?: string
}

export type Proceso = {
  id: string
  descripcion: string
  trigger: string
  proxima_ejecucion: string | null
  estado: 'activo' | 'pausado' | 'desconocido'
  administrable: boolean
  en_ejecucion: boolean
  ultima_ejecucion: EstadoEjecucion | null
}

export type EjecucionProceso = {
  id: number
  tarea: string
  origen: string
  estado: EstadoEjecucion
  solicitado_por: number | null
  fecha_solicitud: string
  inicio: string | null
  fin: string | null
  duracion_ms: number | null
  intentos: number
  resultado: string | null
  error_mensaje: string | null
}

export type RespaldoArchivo = {
  nombre: string
  tamano_bytes: number
  fecha: string
}

export type RespaldosRespuesta = {
  items: RespaldoArchivo[]
  retencion_dias: number
  directorio: string
  ultimo_estado: string | null
  ultimo_resultado: string | null
  ultimo_fin: string | null
}

export type ConfigItem = {
  id: number
  clave: string
  valor: string
  descripcion: string | null
  tipo_valor: string
  activo: boolean
}
