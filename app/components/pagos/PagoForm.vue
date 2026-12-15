<script setup lang="ts">
import { z } from 'zod'
import type { PrestamoDetalle } from '#shared/types/prestamo'
import type { PrestamoCuota } from '#shared/types/prestamo_cuota'
import type { TipoPago } from '#shared/types/tipo_pago'
import {
  redondear,
  restantesCuota,
  sugerirDesglosePago,
  validarCuadrePago,
  topePago,
  type AbonosCuota
} from '~/utils/calculadoraPrestamo'
import MoneyInput from '../ui/MoneyInput.vue'
import { getDeudaCuota } from '~/services/api/pago'
import type { ResumenDeudaCuota } from '#shared/types/pago'

const ESTADOS_PAGABLES = ['pendiente', 'vencido', 'parcial', 'prorrogada', 'reestructurada']

const esPagable = (estado: string) => ESTADOS_PAGABLES.includes(estado)

const ETIQUETAS_COMPORTAMIENTO: Record<string, string> = {
  mantener_parcial: 'cuota parcial',
  trasladar_capital: 'capital a la siguiente cuota',
  reamortizar: 'reamortizar restantes',
  nueva_cuota: 'cuota nueva al final',
  extender_plazo: 'prórroga de plazo',
  solo_interes: 'solo registro'
}

const props = defineProps<{
  prestamoInicial?: PrestamoDetalle | null
  cuotaInicial?: PrestamoCuota | null
  tiposPago?: TipoPago[]
}>()

const emit = defineEmits<{
  guardar: [data: {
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
    aplicar_prioridad?: boolean
  }]
}>()

const schema = z.object({
  prestamo_id: z.number().positive('Selecciona un préstamo'),
  cuota_id: z.number().positive('Selecciona una cuota'),
  tipo_pago_id: z.number().positive('Selecciona un tipo de pago'),
  fecha_pago: z.string().min(1, 'La fecha es requerida'),
  valor_pagado: z.number().positive('El valor debe ser mayor a 0'),
  capital_pagado: z.number().min(0, 'No puede ser negativo'),
  interes_pagado: z.number().min(0, 'No puede ser negativo'),
  mora_pagada: z.number().min(0, 'No puede ser negativo')
})

const form = reactive({
  prestamo_id: props.prestamoInicial?.id ?? 0,
  cuota_id: props.cuotaInicial?.id ?? 0,
  tipo_pago_id: 0,
  fecha_pago: hoyLocal(),
  valor_pagado: props.cuotaInicial?.valor_cuota ?? null as number | null,
  capital_pagado: props.cuotaInicial?.capital ?? null as number | null,
  interes_pagado: props.cuotaInicial?.interes ?? null as number | null,
  mora_pagada: props.cuotaInicial?.mora ?? null as number | null,
  observaciones: ''
})

const errores = ref<Record<string, string>>({})
const busquedaPrestamo = ref('')
const prestamoSeleccionado = ref<PrestamoDetalle | null>(props.prestamoInicial ?? null)
const cuotasPendientes = ref<PrestamoCuota[]>([])
const busquedaAbierta = ref(false)
const buscandoPrestamo = ref(false)

// Deuda vigente de la cuota seleccionada, calculada por el backend en tiempo
// real (incluye la mora acumulada con la configuración del usuario).
const deuda = ref<ResumenDeudaCuota | null>(null)
const cargandoDeuda = ref(false)

const deudaActiva = computed(() =>
  deuda.value && deuda.value.cuota_id === form.cuota_id ? deuda.value : null
)

async function cargarDeuda() {
  const cuotaId = form.cuota_id
  if (!cuotaId) {
    deuda.value = null
    return
  }
  cargandoDeuda.value = true
  try {
    const res = await getDeudaCuota(cuotaId)
    if (form.cuota_id === cuotaId) {
      deuda.value = res
      aplicarDesgloseRestantes()
    }
  } catch {
    if (form.cuota_id === cuotaId) deuda.value = null
  } finally {
    cargandoDeuda.value = false
  }
}

const cuotaSeleccionada = computed(() =>
  cuotasPendientes.value.find(c => c.id === form.cuota_id)
)

function abonosDeCuota(cuotaId: number): AbonosCuota {
  const pagos = (prestamoSeleccionado.value?.pagos ?? [])
    .filter(p => p.cuota_id === cuotaId && p.estado_pago !== 'devuelto')
  return pagos.reduce<AbonosCuota>((acc, p) => ({
    capital: redondear(acc.capital + p.capital_pagado),
    interes: redondear(acc.interes + p.interes_pagado),
    mora: redondear(acc.mora + p.mora_pagada),
    total: redondear(acc.total + p.valor_pagado)
  }), { capital: 0, interes: 0, mora: 0, total: 0 })
}

const abonosPreviosCuota = computed<AbonosCuota>(() => {
  if (!prestamoSeleccionado.value || !form.cuota_id) {
    return { capital: 0, interes: 0, mora: 0, total: 0 }
  }
  return abonosDeCuota(form.cuota_id)
})

const restantes = computed<AbonosCuota>(() => {
  // Prioriza el cálculo del backend: descuenta abonos y aplica la mora
  // vigente (tiempo real) según la configuración del usuario.
  const d = deudaActiva.value
  if (d) {
    return {
      capital: d.capital_pendiente,
      interes: d.interes_pendiente,
      mora: d.mora_pendiente,
      total: d.total_a_pagar
    }
  }
  const cuota = cuotaSeleccionada.value
  if (!cuota) return { capital: 0, interes: 0, mora: 0, total: 0 }
  return restantesCuota(cuota, abonosPreviosCuota.value)
})

const hayAbonosPrevios = computed(() => abonosPreviosCuota.value.total > 0)

// Política multi-cuota (Etapa 3): con 'fifo' un pago puede exceder la cuota
// principal y derramar sobre las siguientes; el tope pasa a ser la deuda
// total del préstamo y el desglose lo calcula el servidor.
const politicaMulti = computed(() => deudaActiva.value?.politica?.multi_cuota ?? 'manual')

const derramaFifo = computed(() =>
  politicaMulti.value === 'fifo'
  && form.valor_pagado != null
  && form.valor_pagado > restantes.value.total + 0.01
)

const topePagoTotal = computed(() => {
  const p = prestamoSeleccionado.value
  if (!p) return 0
  return redondear((p.saldo_pendiente ?? 0) + (p.mora_vigente ?? 0))
})

function aplicarDesgloseRestantes() {
  desgloseSugerido.value = false
  form.capital_pagado = restantes.value.capital
  form.interes_pagado = restantes.value.interes
  form.mora_pagada = restantes.value.mora
  form.valor_pagado = restantes.value.total
}

function pagarSoloInteres() {
  form.capital_pagado = 0
  form.interes_pagado = restantes.value.interes
  form.mora_pagada = 0
  form.valor_pagado = restantes.value.interes
}

function pagarSoloCuota() {
  aplicarDesgloseRestantes()
}

function etiquetaCuota(c: PrestamoCuota): string {
  const saldo = deuda.value && deuda.value.cuota_id === c.id
    ? deuda.value.total_a_pagar
    : Math.max(redondear(c.valor_cuota + c.mora - abonosDeCuota(c.id).total), 0)
  const estado = c.estado !== 'pendiente' ? ` [${c.estado}]` : ''
  return `Cuota ${c.numero_cuota} — vence ${formatoFecha(c.fecha_vencimiento)} — saldo ${formatoMoneda(saldo)}${estado}`
}

const validacion = computed(() => {
  if (form.valor_pagado == null || form.capital_pagado == null || form.interes_pagado == null || form.mora_pagada == null) {
    return { valido: false, diferencia: 0, razon: 'Completa todos los campos del desglose' }
  }
  const cuadre = validarCuadrePago({
    valor_pagado: form.valor_pagado,
    capital_pagado: form.capital_pagado,
    interes_pagado: form.interes_pagado,
    mora_pagada: form.mora_pagada
  })
  const cuota = cuotaSeleccionada.value
  const topeCuota = deudaActiva.value
    ? deudaActiva.value.total_a_pagar
    : topePago(cuota?.valor_cuota ?? 0, cuota?.mora ?? 0, abonosPreviosCuota.value.total)
  // Con FIFO el tope es la deuda total del préstamo; el servidor reparte.
  const tope = derramaFifo.value ? topePagoTotal.value : topeCuota
  const excedeTope = form.valor_pagado > tope
  // En derrama FIFO el desglose se recalcula en el servidor: se omite el cuadre.
  const cuadreOk = derramaFifo.value ? true : cuadre.valido
  return {
    valido: cuadreOk && !excedeTope,
    diferencia: cuadre.diferencia,
    razon: excedeTope
      ? (derramaFifo.value ? 'El pago excede la deuda total del préstamo' : 'El valor excede el saldo pendiente de la cuota')
      : undefined
  }
})

const valorInput = computed({
  get: () => form.valor_pagado != null ? String(form.valor_pagado) : '',
  set: (v: string) => {
    form.valor_pagado = v === '' ? null : Number(v)
    sugerirDesglose()
  }
})

const capitalInput = computed({
  get: () => form.capital_pagado != null ? String(form.capital_pagado) : '',
  set: (v: string) => {
    desgloseSugerido.value = false
    form.capital_pagado = v === '' ? null : Number(v)
  }
})

const interesInput = computed({
  get: () => form.interes_pagado != null ? String(form.interes_pagado) : '',
  set: (v: string) => {
    desgloseSugerido.value = false
    form.interes_pagado = v === '' ? null : Number(v)
  }
})

const moraInput = computed({
  get: () => form.mora_pagada != null ? String(form.mora_pagada) : '',
  set: (v: string) => {
    desgloseSugerido.value = false
    form.mora_pagada = v === '' ? null : Number(v)
  }
})

// Desglose sugerido automáticamente con la prioridad de la política: si el
// usuario no edita el desglose a mano, el servidor debe validar el reparto.
const desgloseSugerido = ref(false)

function sugerirDesglose() {
  if (!cuotaSeleccionada.value || form.valor_pagado == null) return
  const d = deudaActiva.value
  const politica = d?.politica
  const sugerido = sugerirDesglosePago({
    valorPagado: form.valor_pagado,
    capitalCuota: d ? d.capital_pendiente : cuotaSeleccionada.value.capital,
    interesCuota: d ? d.interes_pendiente : cuotaSeleccionada.value.interes,
    moraCuota: d ? d.mora_pendiente : (cuotaSeleccionada.value.mora ?? 0),
    prioridad: politica?.prioridad ?? null,
    ordenPersonalizado: politica?.orden_personalizado
  })
  desgloseSugerido.value = politica != null
  form.capital_pagado = sugerido.capital_pagado
  form.interes_pagado = sugerido.interes_pagado
  form.mora_pagada = sugerido.mora_pagada
}

watch(() => form.cuota_id, () => {
  if (cuotaSeleccionada.value) {
    aplicarDesgloseRestantes()
  }
  cargarDeuda()
})

async function buscarPrestamo() {
  const termino = busquedaPrestamo.value.trim()
  if (!termino) return
  buscandoPrestamo.value = true
  try {
    const { getPrestamos } = await import('~/services/api/prestamo')
    const { getPrestamoById } = await import('~/services/api/prestamo')
    const resultado = await getPrestamos({ busqueda: termino, estado: 'activo', limit: 10 })
    const items = resultado.items ?? []
    if (items.length === 1) {
      const id = items[0]?.id
      if (id == null) return
      const detalle = await getPrestamoById(id)
      prestamoSeleccionado.value = detalle
      form.prestamo_id = detalle.id
      cuotasPendientes.value = detalle.cuotas.filter(c => esPagable(c.estado))
      if (cuotasPendientes.value.length === 1 && cuotasPendientes.value[0]) {
        form.cuota_id = cuotasPendientes.value[0].id
      }
    } else if (items.length > 1) {
      busquedaAbierta.value = true
    }
  } finally {
    buscandoPrestamo.value = false
  }
}

function validar() {
  const resultado = schema.safeParse({
    ...form,
    valor_pagado: form.valor_pagado ?? undefined,
    capital_pagado: form.capital_pagado ?? undefined,
    interes_pagado: form.interes_pagado ?? undefined,
    mora_pagada: form.mora_pagada ?? undefined
  })
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      errores.value[issue.path[0] as string] = issue.message
    }
    return false
  }
  errores.value = {}
  return true
}

function submit() {
  if (!validar()) return
  // En derrama FIFO el servidor recalcula el desglose completo (multi-cuota):
  // se envía el valor íntegro como capital para pasar el cuadre base.
  const fifo = derramaFifo.value
  emit('guardar', {
    prestamo_id: form.prestamo_id,
    cliente_id: prestamoSeleccionado.value?.cliente_id ?? 0,
    cuota_id: form.cuota_id,
    tipo_pago_id: form.tipo_pago_id,
    fecha_pago: form.fecha_pago,
    valor_pagado: Number(form.valor_pagado),
    capital_pagado: fifo ? Number(form.valor_pagado) : Number(form.capital_pagado),
    interes_pagado: fifo ? 0 : Number(form.interes_pagado),
    mora_pagada: fifo ? 0 : Number(form.mora_pagada),
    observaciones: form.observaciones || undefined,
    aplicar_prioridad: !fifo && desgloseSugerido.value && !!deudaActiva.value?.politica
  })
}

defineExpose({ submit, validar })

watch(() => props.prestamoInicial, (p) => {
  if (p) {
    prestamoSeleccionado.value = p
    form.prestamo_id = p.id
    cuotasPendientes.value = p.cuotas.filter(c => esPagable(c.estado))
  }
}, { immediate: true })

watch(() => props.cuotaInicial, (c) => {
  if (c) {
    form.cuota_id = c.id
    aplicarDesgloseRestantes()
    cargarDeuda()
  }
}, { immediate: true })
</script>

<template>
  <form
    class="space-y-6"
    @submit.prevent="submit"
  >
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <UFormField
        v-if="!prestamoSeleccionado"
        label="Buscar préstamo *"
        :error="errores.prestamo_id"
        class="sm:col-span-2"
      >
        <div class="flex gap-2">
          <UInput
            v-model="busquedaPrestamo"
            placeholder="Nombre o cédula del cliente"
            icon="i-lucide-search"
            class="flex-1"
            @keyup.enter="buscarPrestamo"
          />
          <UButton
            color="primary"
            icon="i-lucide-search"
            :loading="buscandoPrestamo"
            @click="buscarPrestamo"
          >
            Buscar
          </UButton>
        </div>
      </UFormField>

      <template v-if="prestamoSeleccionado">
        <UAlert
          class="sm:col-span-2"
          color="info"
          icon="i-lucide-check-circle"
        >
          <template #title>
            Préstamo #{{ prestamoSeleccionado.id }} — {{ prestamoSeleccionado.cliente?.nombre ?? `Cliente #${prestamoSeleccionado.cliente_id}` }}
          </template>
          <template #description>
            Saldo: {{ formatoMoneda(prestamoSeleccionado.saldo_pendiente) }} · Cuotas por pagar: {{ cuotasPendientes.length }}
          </template>
        </UAlert>

        <UFormField
          label="Cuota a pagar *"
          :error="errores.cuota_id"
        >
          <USelect
            v-model="form.cuota_id"
            :items="cuotasPendientes.map(c => ({
              label: etiquetaCuota(c),
              value: c.id
            }))"
            placeholder="Selecciona una cuota"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Tipo de pago *"
          :error="errores.tipo_pago_id"
        >
          <USelect
            v-model="form.tipo_pago_id"
            :items="tiposPago?.map(t => ({ label: t.nombre, value: t.id })) ?? []"
            placeholder="Selecciona un tipo"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Fecha de pago *"
          :error="errores.fecha_pago"
        >
          <UInput
            v-model="form.fecha_pago"
            type="date"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Valor pagado *"
          :error="errores.valor_pagado"
        >
          <MoneyInput v-model="valorInput" />
        </UFormField>
      </template>
    </div>

    <template v-if="cuotaSeleccionada">
      <!-- Resumen de deuda en tiempo real (calculado por el backend) -->
      <div
        v-if="deudaActiva"
        class="rounded-xl border border-warning-500/30 bg-warning-500/5 p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h4 class="font-semibold text-sm flex items-center gap-2">
            <UIcon
              name="i-lucide-calculator"
              class="w-4 h-4 text-warning-500"
            />
            Resumen de deuda — Cuota #{{ deudaActiva.numero_cuota }}
          </h4>
          <UBadge
            v-if="deudaActiva.politica"
            color="primary"
            variant="subtle"
            size="xs"
            icon="i-lucide-scroll-text"
            :title="`Prioridad: ${deudaActiva.politica.prioridad}`"
          >
            Política: {{ ETIQUETAS_COMPORTAMIENTO[deudaActiva.politica.comportamiento] ?? deudaActiva.politica.comportamiento }}
          </UBadge>
          <span class="text-xs text-gray-500">
            Actualizado {{ formatoFecha(deudaActiva.calculado_en) }}
            <UIcon
              v-if="cargandoDeuda"
              name="i-lucide-loader-circle"
              class="w-3 h-3 animate-spin inline"
            />
          </span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="rounded-lg bg-white/60 dark:bg-gray-900/40 p-3 border border-gray-200/60 dark:border-gray-700/60">
            <p class="text-[11px] uppercase tracking-wide text-gray-500">
              Capital pendiente
            </p>
            <p class="font-semibold text-sm mt-1">
              {{ formatoMoneda(deudaActiva.capital_pendiente) }}
            </p>
          </div>
          <div class="rounded-lg bg-white/60 dark:bg-gray-900/40 p-3 border border-gray-200/60 dark:border-gray-700/60">
            <p class="text-[11px] uppercase tracking-wide text-gray-500">
              Interés corriente
            </p>
            <p class="font-semibold text-sm mt-1">
              {{ formatoMoneda(deudaActiva.interes_pendiente) }}
            </p>
          </div>
          <div class="rounded-lg bg-white/60 dark:bg-gray-900/40 p-3 border border-gray-200/60 dark:border-gray-700/60">
            <p class="text-[11px] uppercase tracking-wide text-gray-500">
              Mora acumulada
            </p>
            <p
              class="font-semibold text-sm mt-1"
              :class="deudaActiva.mora_pendiente > 0 ? 'text-error-600' : ''"
            >
              {{ formatoMoneda(deudaActiva.mora_pendiente) }}
            </p>
          </div>
          <div class="rounded-lg bg-primary-500/10 border border-primary-500/30 p-3">
            <p class="text-[11px] uppercase tracking-wide text-primary-600">
              Total a pagar
            </p>
            <p class="font-bold text-sm mt-1 text-primary-700 dark:text-primary-300">
              {{ formatoMoneda(deudaActiva.total_a_pagar) }}
            </p>
          </div>
        </div>

        <p class="text-[11px] text-gray-500 mt-3">
          <template v-if="deudaActiva.dias_atraso > 0">
            Vencida hace {{ deudaActiva.dias_atraso }} día(s)
            <template v-if="deudaActiva.en_gracia">
              — en período de gracia ({{ deudaActiva.dias_gracia }} días), sin mora
            </template>
            <template v-else-if="deudaActiva.dias_mora > 0">
              · {{ deudaActiva.dias_mora }} día(s) con mora
              ({{ deudaActiva.parametros_mora.modo === 'fijo' ? formatoMoneda(deudaActiva.parametros_mora.valor_fijo) + '/día' : deudaActiva.parametros_mora.tasa_diaria_pct + '%/día' }})
            </template>
          </template>
          <template v-else>
            Sin atraso — vence {{ formatoFecha(deudaActiva.fecha_vencimiento) }}
          </template>
          <span v-if="deudaActiva.abonado.total > 0">
            · Abonado previo: {{ formatoMoneda(deudaActiva.abonado.total) }}
          </span>
        </p>
      </div>

      <div class="rounded-xl border border-primary-500/20 p-4 bg-primary-500/5">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h4 class="font-semibold text-sm">
            Desglose del pago
          </h4>
          <span class="text-xs text-gray-500">
            Saldo cuota: <strong>{{ formatoMoneda(restantes.total) }}</strong>
            <template v-if="hayAbonosPrevios">
              · Abonado: {{ formatoMoneda(abonosPreviosCuota.total) }}
            </template>
          </span>
        </div>

        <div class="flex flex-wrap gap-2 mb-4">
          <UAlert
            v-if="derramaFifo"
            class="w-full"
            icon="i-lucide-arrow-right-circle"
            color="info"
            :description="`El exceso sobre esta cuota se aplicará a las cuotas siguientes (FIFO). El desglose por cuota lo calcula el servidor; tope total: ${formatoMoneda(topePagoTotal)}.`"
          />
          <UButton
            label="Pagar solo interés"
            icon="i-lucide-percent"
            color="info"
            variant="soft"
            size="sm"
            :disabled="restantes.interes <= 0"
            @click="pagarSoloInteres"
          />
          <UButton
            label="Pagar cuota total"
            icon="i-lucide-check-check"
            color="success"
            variant="soft"
            size="sm"
            :disabled="restantes.total <= 0"
            @click="pagarSoloCuota"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <UFormField
            label="Capital"
            :error="errores.capital_pagado"
          >
            <MoneyInput v-model="capitalInput" />
          </UFormField>
          <UFormField
            label="Interés"
            :error="errores.interes_pagado"
          >
            <MoneyInput v-model="interesInput" />
          </UFormField>
          <UFormField
            label="Mora"
            :error="errores.mora_pagada"
          >
            <MoneyInput v-model="moraInput" />
          </UFormField>
        </div>

        <div class="mt-3 flex items-center gap-3">
          <UBadge
            :color="validacion.valido ? 'success' : 'error'"
            variant="outline"
            size="xs"
          >
            {{ validacion.valido ? 'Desglose válido' : (validacion.razon ?? `Diferencia: ${formatoMoneda(validacion.diferencia)}`) }}
          </UBadge>
          <span class="text-[10px] text-gray-500">
            Capital ({{ formatoMoneda(cuotaSeleccionada.capital) }}) + Interés ({{ formatoMoneda(cuotaSeleccionada.interes) }}) + Mora = Valor pagado
          </span>
        </div>
      </div>

      <UFormField label="Observaciones">
        <UInput
          v-model="form.observaciones"
          placeholder="Opcional"
          class="w-full"
        />
      </UFormField>
    </template>
  </form>
</template>
