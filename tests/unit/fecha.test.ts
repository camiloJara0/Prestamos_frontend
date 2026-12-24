import { describe, expect, it } from 'vitest'
import {
  agregarDias,
  agregarMeses,
  diasDeAtraso,
  diasEntre,
  etiquetaFrecuencia,
  fechaVencimientoCuota,
  formatoFecha,
  hoyLocal,
  mesEnEspanol,
  parsearFechaLocal,
  toFechaInput
} from '../../app/utils/fecha'

describe('fecha', () => {
  it('parsea YYYY-MM-DD como fecha local', () => {
    const fecha = parsearFechaLocal('2026-08-12')
    expect(fecha?.getFullYear()).toBe(2026)
    expect(fecha?.getMonth()).toBe(7)
    expect(fecha?.getDate()).toBe(12)
  })

  it('formatea a dd/mm/yyyy', () => {
    expect(formatoFecha('2026-08-05')).toBe('05/08/2026')
  })

  it('agrega meses conservando día', () => {
    expect(toFechaInput(agregarMeses('2026-01-15', 1))).toBe('2026-02-15')
  })

  it('agrega meses clampeando al último día', () => {
    expect(toFechaInput(agregarMeses('2026-01-31', 1))).toBe('2026-02-28')
    expect(toFechaInput(agregarMeses('2026-05-31', 1))).toBe('2026-06-30')
  })

  it('calcula días entre fechas', () => {
    expect(diasEntre(new Date('2026-08-01'), new Date('2026-08-11'))).toBe(10)
  })

  it('días de atraso no negativos', () => {
    expect(diasDeAtraso('2099-01-01')).toBe(0)
  })

  it('hoyLocal devuelve formato YYYY-MM-DD', () => {
    expect(hoyLocal()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('mesEnEspanol', () => {
    expect(mesEnEspanol(1)).toBe('Enero')
    expect(mesEnEspanol(12)).toBe('Diciembre')
    expect(mesEnEspanol()).toBe('')
  })

  it('agrega días al calendario', () => {
    expect(toFechaInput(agregarDias('2026-01-30', 15))).toBe('2026-02-14')
  })
})

describe('fechaVencimientoCuota (RF-076)', () => {
  it('mensual es el comportamiento por defecto', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-15', 1))).toBe('2026-02-15')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-15', 3, 'mensual'))).toBe('2026-04-15')
  })

  it('quincenal suma 15 días por cuota', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-01', 1, 'quincenal'))).toBe('2026-01-16')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-01', 2, 'quincenal'))).toBe('2026-01-31')
  })

  it('bimestral suma 2 meses por cuota', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-15', 1, 'bimestral'))).toBe('2026-03-15')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-15', 2, 'bimestral'))).toBe('2026-05-15')
  })

  it('personalizado usa los días indicados', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-01', 1, 'personalizado', 10))).toBe('2026-01-11')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-01', 3, 'personalizado', 10))).toBe('2026-01-31')
  })

  it('personalizado sin días usa 30 por defecto', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-01', 1, 'personalizado', null))).toBe('2026-01-31')
  })

  it('mensual clampea el día 31 al último del mes', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-31', 1, 'mensual'))).toBe('2026-02-28')
  })

  it('días fijos cobra los días indicados de cada mes', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-10', 1, 'dias_fijos', null, [15, 30]))).toBe('2026-01-15')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-10', 2, 'dias_fijos', null, [15, 30]))).toBe('2026-01-30')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-10', 3, 'dias_fijos', null, [15, 30]))).toBe('2026-02-15')
    expect(toFechaInput(fechaVencimientoCuota('2026-01-10', 4, 'dias_fijos', null, [15, 30]))).toBe('2026-02-28')
  })

  it('días fijos no cobra el mismo día del préstamo', () => {
    expect(toFechaInput(fechaVencimientoCuota('2026-01-15', 1, 'dias_fijos', null, [15, 30]))).toBe('2026-01-30')
  })
})

describe('etiquetaFrecuencia', () => {
  it('etiqueta cada intervalo', () => {
    expect(etiquetaFrecuencia('mensual')).toBe('Mensual')
    expect(etiquetaFrecuencia('quincenal')).toBe('Quincenal')
    expect(etiquetaFrecuencia('bimestral')).toBe('Bimestral')
    expect(etiquetaFrecuencia('personalizado', 7)).toBe('cada 7 días')
    expect(etiquetaFrecuencia('dias_fijos', null, [15, 30])).toBe('Días 15 y 30 de cada mes')
    expect(etiquetaFrecuencia(null)).toBe('Mensual')
    expect(etiquetaFrecuencia(undefined)).toBe('Mensual')
  })
})
