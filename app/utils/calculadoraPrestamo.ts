import { fechaVencimientoCuota, toFechaInput } from './fecha'

export type EstadoCuotaCalculada = 'pendiente' | 'pagado' | 'vencido' | 'parcial'

export interface CalculoPrestamo {
  interes_total: number
  monto_total: number
  valor_cuota: number
  saldo_pendiente: number
}

export interface CuotaCalculada {
  numero_cuota: number
  fecha_vencimiento: string
  valor_cuota: number
  capital: number
  interes: number
  mora: number
  estado: EstadoCuotaCalculada
}

export interface DesglosePago {
  capital_pagado: number
  interes_pagado: number
  mora_pagada: number
  valor_pagado: number
}

/**
 * Redondeo a 2 decimales.
 * Nota: replica con aproximación el redondeo del backend (Python `round`, bancario).
 * Math.round redondea medio hacia arriba mientras Python redondea medio al par;
 * la divergencia solo aparece en casos límite de exactamente .005.
 */
export function redondear(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

export function calcularPrestamo(params: {
  capital_prestado: number
  porcentaje_interes: number
  numero_cuotas: number
  aplicacion: string | null | undefined
  dias_entre_cuotas: number | null
}): CalculoPrestamo {
  const { capital_prestado, porcentaje_interes, numero_cuotas, aplicacion, dias_entre_cuotas } = params
  let interes_total = 0
  if (aplicacion === 'mensual') {
    const meses = Math.max(1, Math.round(numero_cuotas * dias_entre_cuotas / 30))
    console.log(meses)
    interes_total = Math.round(capital_prestado * (porcentaje_interes / 100) * meses)
  } else {
    interes_total = redondear(capital_prestado * (porcentaje_interes / 100) * numero_cuotas)
  }
  const monto_total = redondear(capital_prestado + interes_total)
  const valor_cuota = redondear(monto_total / numero_cuotas)
  return {
    interes_total,
    monto_total,
    valor_cuota,
    saldo_pendiente: monto_total
  }
}

export function calcularCuotas(params: {
  capital_prestado: number
  interes_total: number
  numero_cuotas: number
  fecha_prestamo: string
  intervalo_pago?: string
  intervalo_dias?: number | null
  dias_cobro?: number[] | null
}): CuotaCalculada[] {
  const { capital_prestado, interes_total, numero_cuotas, fecha_prestamo, intervalo_pago, intervalo_dias, dias_cobro } = params
  const capitalPorCuota = redondear(capital_prestado / numero_cuotas)
  const interesPorCuota = redondear(interes_total / numero_cuotas)
  const valor_cuota = redondear((capital_prestado + interes_total) / numero_cuotas)

  const cuotas: CuotaCalculada[] = []
  for (let i = 1; i <= numero_cuotas; i++) {
    cuotas.push({
      numero_cuota: i,
      fecha_vencimiento: toFechaInput(fechaVencimientoCuota(fecha_prestamo, i, intervalo_pago, intervalo_dias, dias_cobro)),
      valor_cuota,
      capital: capitalPorCuota,
      interes: interesPorCuota,
      mora: 0,
      estado: 'pendiente'
    })
  }
  return cuotas
}

export function validarCuadrePago(desglose: DesglosePago): { valido: boolean, diferencia: number } {
  const suma = redondear(desglose.capital_pagado + desglose.interes_pagado + desglose.mora_pagada)
  const valor = redondear(desglose.valor_pagado)
  const diferencia = Math.abs(suma - valor)
  return { valido: diferencia <= 0.01, diferencia }
}

export interface AbonosCuota {
  capital: number
  interes: number
  mora: number
  total: number
}

export function topePago(valorCuota: number, mora = 0, abonosPrevios = 0): number {
  return Math.max(redondear(valorCuota + mora - abonosPrevios), 0) + 0.01
}

/**
 * Montos de una cuota que quedan por cubrir tras abonos previos no devueltos.
 * El total coincide con el tope de pago (valor de cuota + mora - abonos).
 */
export function restantesCuota(
  cuota: { capital: number, interes: number, mora: number, valor_cuota: number },
  previos: AbonosCuota
): AbonosCuota {
  return {
    capital: Math.max(redondear(cuota.capital - previos.capital), 0),
    interes: Math.max(redondear(cuota.interes - previos.interes), 0),
    mora: Math.max(redondear(cuota.mora - previos.mora), 0),
    total: Math.max(redondear(cuota.valor_cuota + cuota.mora - previos.total), 0)
  }
}

export type PrioridadPagoCalculo
  = | 'mora_interes_capital'
    | 'interes_mora_capital'
    | 'capital_interes'
    | 'personalizada'

const COMPONENTES_PAGO = ['mora', 'interes', 'capital'] as const

/**
 * Orden de prioridad para repartir un pago según la política configurada.
 * Devuelve null cuando no hay prioridad configurada (reparto histórico).
 */
export function ordenPrioridadPago(
  prioridad?: PrioridadPagoCalculo | null,
  ordenPersonalizado?: string[]
): string[] | null {
  if (prioridad === 'interes_mora_capital') return ['interes', 'mora', 'capital']
  if (prioridad === 'capital_interes') return ['capital', 'interes', 'mora']
  if (prioridad === 'personalizada') {
    const orden = (ordenPersonalizado ?? []).filter(c =>
      (COMPONENTES_PAGO as readonly string[]).includes(c)
    )
    return orden.length === COMPONENTES_PAGO.length ? orden : null
  }
  if (prioridad === 'mora_interes_capital') return ['mora', 'interes', 'capital']
  return null
}

export function sugerirDesglosePago(params: {
  valorPagado: number
  capitalCuota: number
  interesCuota: number
  moraCuota?: number
  prioridad?: PrioridadPagoCalculo | null
  ordenPersonalizado?: string[]
}): DesglosePago {
  const { valorPagado, capitalCuota, interesCuota, moraCuota = 0, prioridad, ordenPersonalizado } = params
  const orden = ordenPrioridadPago(prioridad, ordenPersonalizado)
  if (!orden) {
    // Reparto histórico: capital primero, luego interés, luego mora.
    const capital = redondear(Math.min(capitalCuota, valorPagado))
    const restante = redondear(valorPagado - capital)
    const interes = redondear(Math.min(interesCuota, restante))
    const mora = redondear(restante - interes)
    return { capital_pagado: capital, interes_pagado: interes, mora_pagada: mora, valor_pagado: redondear(valorPagado) }
  }
  // Política de pago parcial: cubre componentes en el orden configurado;
  // el exceso (si lo hay) va al último componente.
  const pendientes: Record<string, number> = {
    mora: Math.max(redondear(moraCuota), 0),
    interes: Math.max(redondear(interesCuota), 0),
    capital: Math.max(redondear(capitalCuota), 0)
  }
  const salida: DesglosePago = { capital_pagado: 0, interes_pagado: 0, mora_pagada: 0, valor_pagado: redondear(valorPagado) }
  const clave: Record<string, 'capital_pagado' | 'interes_pagado' | 'mora_pagada'> = {
    capital: 'capital_pagado',
    interes: 'interes_pagado',
    mora: 'mora_pagada'
  }
  let resto = redondear(valorPagado)
  for (const componente of orden) {
    const tomar = redondear(Math.min(resto, pendientes[componente]))
    if (tomar > 0) {
      salida[clave[componente]] = redondear(salida[clave[componente]] + tomar)
      resto = redondear(resto - tomar)
    }
  }
  if (resto > 0.009) {
    const ultimo = clave[orden[orden.length - 1]]
    salida[ultimo] = redondear(salida[ultimo] + resto)
  }
  return salida
}
