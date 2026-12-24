import type { PrestamoCuota } from './prestamo_cuota'

/** Comportamiento ante un pago que cubre solo el interés de la cuota. */
export type ComportamientoPolitica
  = | 'mantener_parcial'
    | 'trasladar_capital'
    | 'reamortizar'
    | 'nueva_cuota'
    | 'extender_plazo'
    | 'solo_interes'

/** Orden de aplicación del pago entre mora/interés/capital. */
export type PrioridadPago
  = | 'mora_interes_capital'
    | 'interes_mora_capital'
    | 'capital_interes'
    | 'personalizada'

/** Política configurable de pago parcial de intereses (JSON en configuración). */
export type PoliticaPagoInteres = {
  comportamiento: ComportamientoPolitica
  prioridad: PrioridadPago
  base_mora: 'sobre_cuota' | 'sobre_capital' | 'sin_mora'
  extension_periodos: number
  nueva_cuota_interes: 'solo_capital' | 'capital_interes' | 'interes_recalculado' | 'condiciones_originales'
  orden_personalizado?: string[]
}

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
  /** El servidor recalcula el desglose según la prioridad de la política. */
  aplicar_prioridad?: boolean
}

/** Abono extraordinario (Etapa 3): efecto según la política del préstamo. */
export type AbonoCreate = {
  prestamo_id: number
  valor: number
  tipo_pago_id?: number | null
  fecha_pago?: string | null
  observaciones?: string | null
}

export type AbonoPreviewCuota = {
  cuota_id: number
  numero_cuota: number
  fecha_vencimiento: string
  valor_cuota: number
  estado: string
  valor_pendiente_antes: number
  valor_aplicado: number
  valor_pendiente_despues: number
  capital_pagado: number
  interes_pagado: number
  mora_pagada: number
  capital_restante: number
  interes_restante: number
  mora_restante: number
  estado_resultante: string
}

export type AbonoPreview = {
  prestamo_id: number
  valor: number
  saldo_pendiente_antes: number
  nuevo_saldo_pendiente: number
  total_capital: number
  total_interes: number
  total_mora: number
  cuotas_amortizadas: number
  cuotas: AbonoPreviewCuota[]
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
  /** Política efectiva del préstamo (snapshot al desembolso). */
  politica?: PoliticaPagoInteres | null
  /** Desglose sugerido para un valor concreto (endpoint con `valor`). */
  desglose_sugerido?: {
    capital_pagado: number
    interes_pagado: number
    mora_pagada: number
  }
  calculado_en: string
}
