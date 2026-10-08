export interface ItemConciliacion {
  fila_o_pagina: number
  referencia_encontrada: string | null
  referencia_coincidente: string | null
  monto_extraido: number
  monto_cuota: number | null
  cliente_nombre: string | null
  cuota_id: number | null
  estado_conciliacion: 'MATCH_EXACTO' | 'MONTO_DIFERENTE' | 'NO_ENCONTRADO'
  mensaje: string
}

export interface ResultadoImportacion {
  total_procesados: number
  total_conciliados: number
  total_con_diferencia: number
  total_no_encontrados: number
  detalles: ItemConciliacion[]
}

export type FormatoExtracto = 'csv' | 'xlsx' | 'xls' | 'pdf'
