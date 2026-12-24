export function toFechaInput(fecha: Date): string {
  const año = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${año}-${mes}-${dia}`
}

export function hoyLocal(): string {
  return toFechaInput(new Date())
}

export function parsearFechaLocal(fecha?: string | Date | null): Date | null {
  if (!fecha) return null
  if (fecha instanceof Date) {
    return Number.isNaN(fecha.getTime()) ? null : fecha
  }
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha)
  if (coincidencia) {
    const [, año, mes, dia] = coincidencia
    const date = new Date(Number(año), Number(mes) - 1, Number(dia))
    return Number.isNaN(date.getTime()) ? null : date
  }
  const date = new Date(fecha)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatoFecha(fecha?: string | Date | null): string {
  const date = parsearFechaLocal(fecha)
  if (!date) return '—'
  const dia = String(date.getDate()).padStart(2, '0')
  const mes = String(date.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}/${date.getFullYear()}`
}

export function diasEntre(desde: Date, hasta: Date): number {
  const a = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate())
  const b = new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate())
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

export function diasDeAtraso(fechaVencimiento: string | Date): number {
  const fecha = parsearFechaLocal(fechaVencimiento)
  if (!fecha) return 0
  return Math.max(0, diasEntre(fecha, new Date()))
}

export function agregarMeses(fecha: string | Date, meses: number): Date {
  const base = parsearFechaLocal(fecha) ?? new Date()
  const dia = base.getDate()
  const nuevoMes = base.getMonth() + meses
  const date = new Date(base.getFullYear(), nuevoMes, 1)
  const ultimoDia = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  date.setDate(Math.min(dia, ultimoDia))
  return date
}

export function agregarDias(fecha: string | Date, dias: number): Date {
  const base = parsearFechaLocal(fecha) ?? new Date()
  const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias)
  return date
}

function parsearDiasCobro(diasCobro?: number[] | null): number[] {
  const validos = (diasCobro ?? [])
    .map(Number)
    .filter(dia => Number.isInteger(dia) && dia >= 1 && dia <= 31)
  return [...new Set(validos)].sort((a, b) => a - b)
}

function fechaDiaFijoMes(fechaBase: string | Date, numeroCuota: number, diasCobro?: number[] | null): Date {
  const base = parsearFechaLocal(fechaBase) ?? new Date()
  const dias = parsearDiasCobro(diasCobro)
  const lista = dias.length ? dias : [30]
  if (numeroCuota <= 0) return new Date(base.getTime())
  let anio = base.getFullYear()
  let mes = base.getMonth()
  let anterior: Date | null = null
  let contador = 0
  while (true) {
    const ultimoDia = new Date(anio, mes + 1, 0).getDate()
    for (const dia of lista) {
      const actual = new Date(anio, mes, Math.min(dia, ultimoDia))
      if (actual.getTime() <= base.getTime()) continue
      if (anterior && actual.getTime() <= anterior.getTime()) continue
      contador += 1
      anterior = actual
      if (contador === numeroCuota) return actual
    }
    mes += 1
    if (mes > 11) {
      mes = 0
      anio += 1
    }
  }
}

/**
 * RF-076: fecha de vencimiento de la cuota según el intervalo de cobro.
 * Replica la lógica del backend (fecha_vencimiento_cuota en services/prestamo.py).
 */
export function fechaVencimientoCuota(
  fechaBase: string | Date,
  numeroCuota: number,
  intervalo: string = 'mensual',
  intervaloDias?: number | null,
  diasCobro?: number[] | null
): Date {
  if (intervalo === 'quincenal') {
    return agregarDias(fechaBase, 15 * numeroCuota)
  }
  if (intervalo === 'bimestral') {
    return agregarMeses(fechaBase, 2 * numeroCuota)
  }
  if (intervalo === 'personalizado') {
    return agregarDias(fechaBase, (intervaloDias || 30) * numeroCuota)
  }
  if (intervalo === 'dias_fijos') {
    return fechaDiaFijoMes(fechaBase, numeroCuota, diasCobro)
  }
  return agregarMeses(fechaBase, numeroCuota)
}

function formatearDiasCobro(diasCobro?: number[] | null): string {
  const dias = parsearDiasCobro(diasCobro)
  if (!dias.length) return '30'
  if (dias.length === 1) return String(dias[0])
  return `${dias.slice(0, -1).join(', ')} y ${dias[dias.length - 1]}`
}

export function etiquetaFrecuencia(
  intervalo: string | null | undefined,
  intervaloDias?: number | null,
  diasCobro?: number[] | null
): string {
  const valor = intervalo || 'mensual'
  if (valor === 'personalizado') {
    return `cada ${intervaloDias || 30} días`
  }
  if (valor === 'dias_fijos') {
    return `Días ${formatearDiasCobro(diasCobro)} de cada mes`
  }
  return {
    mensual: 'Mensual',
    quincenal: 'Quincenal',
    bimestral: 'Bimestral'
  }[valor] ?? 'Mensual'
}

export function promedioDiasCobro(intervalo: string | null | undefined, intervaloDias?: number | null, diasCobro?: number[] | null): number {
  const valor = intervalo || 'mensual'
  if (valor === 'quincenal') return 15
  if (valor === 'bimestral') return 60
  if (valor === 'personalizado') return intervaloDias || 30
  if (valor === 'dias_fijos') {
    const dias = parsearDiasCobro(diasCobro)
    return Math.max(1, Math.round(30 / Math.max(1, dias.length)))
  }
  return 30
}

export function mesEnEspanol(mes?: number | null): string {
  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ]
  if (!mes || mes < 1 || mes > 12) return ''
  return meses[mes - 1] ?? ''
}
