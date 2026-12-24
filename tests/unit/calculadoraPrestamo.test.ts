import { describe, expect, it } from 'vitest'
import {
  calcularPrestamo,
  calcularCuotas,
  redondear,
  restantesCuota,
  sugerirDesglosePago,
  topePago,
  validarCuadrePago
} from '../../app/utils/calculadoraPrestamo'

describe('redondear', () => {
  it('redondea a 2 decimales', () => {
    expect(redondear(1.005)).toBe(1.01)
    expect(redondear(1.004)).toBe(1.0)
    expect(redondear(2.675)).toBe(2.68)
  })
})

describe('calcularPrestamo', () => {
  it('calcula valores redondos', () => {
    const resultado = calcularPrestamo({ capital_prestado: 1000, porcentaje_interes: 2.5, numero_cuotas: 4 })
    expect(resultado.interes_total).toBe(100)
    expect(resultado.monto_total).toBe(1100)
    expect(resultado.valor_cuota).toBe(275)
    expect(resultado.saldo_pendiente).toBe(1100)
  })

  it('calcula valores con decimales', () => {
    const resultado = calcularPrestamo({ capital_prestado: 10000000, porcentaje_interes: 2.5, numero_cuotas: 12 })
    expect(resultado.interes_total).toBe(3000000)
    expect(resultado.monto_total).toBe(13000000)
    expect(resultado.valor_cuota).toBe(1083333.33)
  })

  it('interés total = capital * (pct/100) * cuotas', () => {
    const resultado = calcularPrestamo({ capital_prestado: 5000000, porcentaje_interes: 3, numero_cuotas: 6 })
    expect(resultado.interes_total).toBe(900000)
    expect(resultado.monto_total).toBe(5900000)
    expect(resultado.valor_cuota).toBe(983333.33)
  })
})

describe('calcularCuotas', () => {
  it('genera las cuotas con vencimientos mensuales', () => {
    const cuotas = calcularCuotas({
      capital_prestado: 1000,
      interes_total: 100,
      numero_cuotas: 3,
      fecha_prestamo: '2026-01-15'
    })
    expect(cuotas).toHaveLength(3)
    expect(cuotas[0]).toMatchObject({
      numero_cuota: 1,
      fecha_vencimiento: '2026-02-15',
      valor_cuota: 366.67,
      capital: 333.33,
      interes: 33.33,
      mora: 0,
      estado: 'pendiente'
    })
    expect(cuotas[2].fecha_vencimiento).toBe('2026-04-15')
  })

  it('clampa el día 31 al último día del mes (relativedelta)', () => {
    const cuotas = calcularCuotas({
      capital_prestado: 1000,
      interes_total: 100,
      numero_cuotas: 2,
      fecha_prestamo: '2026-01-31'
    })
    expect(cuotas[0].fecha_vencimiento).toBe('2026-02-28')
  })

  it('genera vencimientos quincenales (RF-076)', () => {
    const cuotas = calcularCuotas({
      capital_prestado: 1000,
      interes_total: 100,
      numero_cuotas: 3,
      fecha_prestamo: '2026-01-01',
      intervalo_pago: 'quincenal'
    })
    expect(cuotas.map(c => c.fecha_vencimiento)).toEqual(['2026-01-16', '2026-01-31', '2026-02-15'])
  })

  it('genera vencimientos bimestrales (RF-076)', () => {
    const cuotas = calcularCuotas({
      capital_prestado: 1000,
      interes_total: 100,
      numero_cuotas: 2,
      fecha_prestamo: '2026-01-15',
      intervalo_pago: 'bimestral'
    })
    expect(cuotas.map(c => c.fecha_vencimiento)).toEqual(['2026-03-15', '2026-05-15'])
  })

  it('genera vencimientos personalizados por días (RF-076)', () => {
    const cuotas = calcularCuotas({
      capital_prestado: 1000,
      interes_total: 100,
      numero_cuotas: 2,
      fecha_prestamo: '2026-01-01',
      intervalo_pago: 'personalizado',
      intervalo_dias: 7
    })
    expect(cuotas.map(c => c.fecha_vencimiento)).toEqual(['2026-01-08', '2026-01-15'])
  })

  it('genera vencimientos en días fijos del mes (RF-076)', () => {
    const cuotas = calcularCuotas({
      capital_prestado: 1000,
      interes_total: 100,
      numero_cuotas: 4,
      fecha_prestamo: '2026-01-10',
      intervalo_pago: 'dias_fijos',
      dias_cobro: [15, 30]
    })
    expect(cuotas.map(c => c.fecha_vencimiento)).toEqual([
      '2026-01-15',
      '2026-01-30',
      '2026-02-15',
      '2026-02-28'
    ])
  })
})

describe('validarCuadrePago', () => {
  it('acepta desglose que cuadra (diferencia <= 0.01)', () => {
    const resultado = validarCuadrePago({ capital_pagado: 100, interes_pagado: 20, mora_pagada: 0.01, valor_pagado: 120.01 })
    expect(resultado.valido).toBe(true)
    expect(resultado.diferencia).toBe(0)
  })

  it('rechaza desglose que no cuadra', () => {
    const resultado = validarCuadrePago({ capital_pagado: 100, interes_pagado: 20, mora_pagada: 0, valor_pagado: 150 })
    expect(resultado.valido).toBe(false)
  })
})

describe('topePago', () => {
  it('valor cuota + mora + tolerancia', () => {
    expect(topePago(1000, 50)).toBe(1050.01)
  })

  it('descuenta abonos previos no devueltos', () => {
    expect(topePago(1000, 50, 400)).toBe(650.01)
  })

  it('nunca baja de cero aunque los abonos excedan el valor', () => {
    expect(topePago(1000, 0, 2000)).toBe(0.01)
  })
})

describe('restantesCuota', () => {
  const cuota = { capital: 300, interes: 100, mora: 50, valor_cuota: 400 }

  it('sin abonos devuelve el desglose completo', () => {
    expect(restantesCuota(cuota, { capital: 0, interes: 0, mora: 0, total: 0 }))
      .toEqual({ capital: 300, interes: 100, mora: 50, total: 450 })
  })

  it('resta abonos por componente y en total', () => {
    expect(restantesCuota(cuota, { capital: 100, interes: 50, mora: 0, total: 150 }))
      .toEqual({ capital: 200, interes: 50, mora: 50, total: 300 })
  })

  it('interés pagado deja el resto listo para pagar solo capital', () => {
    expect(restantesCuota(cuota, { capital: 0, interes: 100, mora: 0, total: 100 }))
      .toEqual({ capital: 300, interes: 0, mora: 50, total: 350 })
  })

  it('no devuelve montos negativos si los abonos exceden un componente', () => {
    expect(restantesCuota(cuota, { capital: 500, interes: 0, mora: 0, total: 500 }))
      .toEqual({ capital: 0, interes: 100, mora: 50, total: 0 })
  })
})

describe('sugerirDesglosePago', () => {
  it('reparte capital, interés y mora del valor pagado', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 400, capitalCuota: 350, interesCuota: 50, moraCuota: 0 })
    expect(desglose).toEqual({ capital_pagado: 350, interes_pagado: 50, mora_pagada: 0, valor_pagado: 400 })
  })

  it('usa mora cuando el valor pagado supera capital + interés', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 400, capitalCuota: 300, interesCuota: 50 })
    expect(desglose.mora_pagada).toBe(50)
  })

  it('sin prioridad mantiene el reparto histórico capital primero', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 150, capitalCuota: 300, interesCuota: 200, moraCuota: 100 })
    expect(desglose).toEqual({ capital_pagado: 150, interes_pagado: 0, mora_pagada: 0, valor_pagado: 150 })
  })
})

describe('sugerirDesglosePago con prioridad (política de pago parcial)', () => {
  const base = { capitalCuota: 300, interesCuota: 200, moraCuota: 100 }

  it('prioridad mora_interes_capital cubre mora primero', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 150, ...base, prioridad: 'mora_interes_capital' })
    expect(desglose).toEqual({ capital_pagado: 0, interes_pagado: 50, mora_pagada: 100, valor_pagado: 150 })
  })

  it('prioridad capital_interes cubre capital primero', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 350, ...base, prioridad: 'capital_interes' })
    expect(desglose).toEqual({ capital_pagado: 300, interes_pagado: 50, mora_pagada: 0, valor_pagado: 350 })
  })

  it('prioridad interes_mora_capital cubre interés primero', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 250, ...base, prioridad: 'interes_mora_capital' })
    expect(desglose).toEqual({ capital_pagado: 0, interes_pagado: 200, mora_pagada: 50, valor_pagado: 250 })
  })

  it('prioridad personalizada usa el orden configurado', () => {
    const desglose = sugerirDesglosePago({
      valorPagado: 300,
      ...base,
      prioridad: 'personalizada',
      ordenPersonalizado: ['interes', 'capital', 'mora']
    })
    expect(desglose).toEqual({ capital_pagado: 100, interes_pagado: 200, mora_pagada: 0, valor_pagado: 300 })
  })

  it('el exceso va al último componente del orden', () => {
    const desglose = sugerirDesglosePago({ valorPagado: 650, ...base, prioridad: 'mora_interes_capital' })
    expect(desglose).toEqual({ capital_pagado: 350, interes_pagado: 200, mora_pagada: 100, valor_pagado: 650 })
  })

  it('personalizada incompleta cae al reparto histórico', () => {
    const desglose = sugerirDesglosePago({
      valorPagado: 150,
      ...base,
      prioridad: 'personalizada',
      ordenPersonalizado: ['capital']
    })
    expect(desglose).toEqual({ capital_pagado: 150, interes_pagado: 0, mora_pagada: 0, valor_pagado: 150 })
  })
})
