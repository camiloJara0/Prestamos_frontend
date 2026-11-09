import type { PrestamoCuota } from './prestamo_cuota'

export type Pago = {
  id: number
  prestamo_id: number
  cliente_id: number
  cuota_id: number
  tipo_pago_id: number
  fecha_pago: string
  valor_pagado: number
  capital_pagado: number
  interes_pagado: number
  mora_pagada: number
  observaciones?: string | null
  referencia_recibo?: string | null
  estado_pago?: string
  fecha_devolucion?: string | null
  motivo_devolucion?: string | null
  created_at?: string
  updated_at?: string
  // Nombres resueltos solo en el historial global (RF-041)
  cliente_nombre?: string | null
  tipo_pago_nombre?: string | null
}

export type FiltrosHistorialPagos = {
  page?: number
  limit?: number
  cliente_id?: number
  tipo_pago_id?: number
  fecha_desde?: string
  fecha_hasta?: string
}

export type PagoCreate = {
  prestamo_id: number
  cliente_id: number
  cuota_id: number
  tipo_pago_id: number
  fecha_pago: string
  valor_pagado: number
  capital_pagado: number
  interes_pagado: number
  mora_pagada: number
  observaciones?: string | null
}

export type DesgloseCuota = Pick<
  PrestamoCuota,
  'capital' | 'interes' | 'mora' | 'valor_cuota'
>

/** Deuda vigente de una cuota calculada por el backend (tiempo real). */
export type ResumenDeudaCuota = {
  cuota_id: number
  prestamo_id: number
  numero_cuota: number
  estado: string
  fecha_vencimiento: string
  valor_cuota: number
  capital: number
  interes: number
  capital_pendiente: number
  interes_pendiente: number
  mora_acumulada: number
  mora_pendiente: number
  mora_diaria: number
  dias_atraso: number
  dias_mora: number
  dias_gracia: number
  en_gracia: boolean
  total_a_pagar: number
  abonado: {
    capital: number
    interes: number
    mora: number
    total: number
    cantidad: number
  }
  parametros_mora: {
    modo: string
    tipo: string
    tasa_diaria_pct: number
    valor_fijo: number
    dias_gracia: number
  }
  calculado_en: string
}
