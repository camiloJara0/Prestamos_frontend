export type FrecuenciaCampana = 'diario' | 'semanal' | 'mensual'
export type FiltroCampana = 'proximos' | 'vencidos'
export type EstadoCampana = 'activo' | 'inactivo'

export interface Campana {
  id: number
  nombre: string
  plantilla_id: number
  plantilla_nombre: string | null
  hora_ejecucion: string
  frecuencia: FrecuenciaCampana
  dia_semana: number | null
  dia_mes: number | null
  filtro_tipo: FiltroCampana
  filtro_dias: number
  estado: EstadoCampana
  ultima_ejecucion: string | null
}

export interface CampanaIn {
  nombre: string
  plantilla_id: number
  hora_ejecucion: string
  frecuencia: FrecuenciaCampana
  dia_semana?: number | null
  dia_mes?: number | null
  filtro_tipo: FiltroCampana
  filtro_dias: number
  estado?: EstadoCampana
}

export interface EjecucionCampanaOut {
  message: string
  ultima_ejecucion: string | null
}
