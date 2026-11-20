export type EntidadImportacion = 'clientes' | 'prestamos' | 'pagos' | 'cuotas'

export interface ColumnaDetectada {
  nombre: string
  valores_unicos: string[]
}

export interface ColumnasOut {
  columnas: ColumnaDetectada[]
  total_filas: number
}

export interface ImportacionItemVista {
  fila: number
  datos: Record<string, string | number | null>
  valido: boolean
  errores: string[]
  homologaciones: Record<string, number | null>
}

export interface ImportacionErrorItem {
  fila: number
  campo: string | null
  mensaje: string
}

export interface ImportacionResultado {
  entidad: string
  total_filas: number
  validas: number
  con_error: number
  vista_previa: ImportacionItemVista[]
  errores: ImportacionErrorItem[]
  bitacora_id: number | null
  mensaje: string | null
}

export interface ImportacionBitacora {
  id: number
  entidad: string
  archivo_nombre: string | null
  total_filas: number
  exitosos: number
  errores: number
  created_at: string
}

/** campo del sistema → nombre de columna del archivo */
export interface MapeoColumnas {
  [campo: string]: string
}

/** campo del catálogo → { valor externo → id del catálogo } */
export interface MapeoCatalogos {
  [campo: string]: Record<string, number>
}
