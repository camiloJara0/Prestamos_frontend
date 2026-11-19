import type { RolUsuario } from '#shared/types/usuario'

// Espejo exacto de app/core/permisos.py (PERMISOS_POR_ROL). Si el backend
// agrega un permiso, agregarlo también aquí y en `PERMISOS_BACKOFFICE`.

export const PERMISOS_BACKOFFICE = [
  'backoffice.acceso',
  'backoffice.dashboard.ver',
  'backoffice.usuarios.ver',
  'backoffice.usuarios.gestionar',
  'backoffice.usuarios.sesiones',
  'backoffice.errores.ver',
  'backoffice.errores.gestionar',
  'backoffice.procesos.ver',
  'backoffice.procesos.gestionar',
  'backoffice.seguridad.ver',
  'backoffice.respaldos.ver',
  'backoffice.respaldos.gestionar',
  'backoffice.config.ver',
  'backoffice.config.editar'
] as const

export type PermisoBackoffice = (typeof PERMISOS_BACKOFFICE)[number]

/** El rol `admin` posee todos los permisos; nadie más entra al Backoffice. */
export const PERMISOS_POR_ROL: Record<RolUsuario, readonly PermisoBackoffice[]> = {
  admin: PERMISOS_BACKOFFICE,
  prestamista: [],
  usuario: []
}

export function permisosDe(rol: RolUsuario | null | undefined): readonly PermisoBackoffice[] {
  if (!rol) return []
  return PERMISOS_POR_ROL[rol] ?? []
}

export function tienePermiso(
  rol: RolUsuario | null | undefined,
  permiso: PermisoBackoffice
): boolean {
  return permisosDe(rol).includes(permiso)
}

/** Acceso global al módulo (equivalente a `backoffice.acceso`). */
export function puedeAccederBackoffice(rol: RolUsuario | null | undefined): boolean {
  return tienePermiso(rol, 'backoffice.acceso')
}
