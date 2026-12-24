<script setup lang="ts">
import { z } from 'zod'
import type { Prestamo, RenovacionPreview } from '#shared/types/prestamo'
import { previsualizarRenovacion } from '~/services/api/prestamo'
import ProyeccionCuotas from '~/components/prestamos/ProyeccionCuotas.vue'

const props = defineProps<{
  open: boolean
  prestamo: Prestamo | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'confirmar': [data: {
    porcentaje_interes: number
    numero_cuotas: number
    abono: number
    fecha_renovacion: string
    monto_nuevo: number
    observaciones?: string | null
  }]
}>()

const schema = z.object({
  porcentaje_interes: z.number().positive('El interés debe ser mayor a 0'),
  numero_cuotas: z.number().int().min(1, 'Debe haber al menos 1 cuota'),
  abono: z.number().min(0, 'El abono no puede ser negativo'),
  fecha_renovacion: z.string().min(1, 'La fecha es requerida')
})

const isOpen = computed({
  get: () => props.open,
  set: v => emit('update:open', v)
})

const formateo = useFormatters()

const porcentajeInteres = ref<number | null>(null)
const numeroCuotas = ref<number | null>(null)
const abono = ref<number>(0)
const montoNuevo = ref<number | null>(null)
const montoTouched = ref(false)
const fechaRenovacion = ref(hoyLocal())
const observaciones = ref('')
const errores = ref<Record<string, string>>({})
const enviando = ref(false)

const preview = ref<RenovacionPreview | null>(null)
const cargandoPreview = ref(false)
const errorPreview = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | null = null
let solicitud = 0

const montoInput = computed({
  get: () => montoNuevo.value != null ? String(montoNuevo.value) : '',
  set: (v: string) => {
    montoTouched.value = true
    montoNuevo.value = v === '' ? null : Number(v)
  }
})

const interesInput = computed({
  get: () => porcentajeInteres.value != null ? String(porcentajeInteres.value) : '',
  set: (v: string) => {
    porcentajeInteres.value = v === '' ? null : Number(v)
  }
})

const cuotasInput = computed({
  get: () => numeroCuotas.value != null ? String(numeroCuotas.value) : '',
  set: (v: string) => {
    numeroCuotas.value = v === '' ? null : Number(v)
  }
})

const puedeConfirmar = computed(() =>
  !enviando.value
  && !cargandoPreview.value
  && !!preview.value
  && !errorPreview.value
  && preview.value.capital_suficiente
)

function payloadRenovacion() {
  return {
    porcentaje_interes: Number(porcentajeInteres.value),
    numero_cuotas: Number(numeroCuotas.value),
    abono: Number(abono.value || 0),
    fecha_renovacion: fechaRenovacion.value,
    monto_nuevo: montoTouched.value ? montoNuevo.value : null
  }
}

function limpiarTemporizador() {
  if (temporizador) clearTimeout(temporizador)
  temporizador = null
}

async function cargarPreview() {
  const id = props.prestamo?.id
  if (!id || !isOpen.value) return
  if (!porcentajeInteres.value || porcentajeInteres.value <= 0 || !numeroCuotas.value || numeroCuotas.value < 1 || !fechaRenovacion.value) {
    preview.value = null
    errorPreview.value = null
    cargandoPreview.value = false
    return
  }
  const token = ++solicitud
  cargandoPreview.value = true
  try {
    const res = await previsualizarRenovacion(id, payloadRenovacion())
    if (token !== solicitud) return
    preview.value = res
    errorPreview.value = null
    if (!montoTouched.value || montoNuevo.value == null) {
      montoNuevo.value = res.monto_nuevo
      montoTouched.value = false
    }
  } catch (e) {
    if (token !== solicitud) return
    preview.value = null
    errorPreview.value = (e as { detail?: string }).detail || 'No se pudo calcular la proyección de la renovación'
  } finally {
    if (token === solicitud) cargandoPreview.value = false
  }
}

function programarPreview() {
  limpiarTemporizador()
  if (!isOpen.value) return
  cargandoPreview.value = true
  temporizador = setTimeout(cargarPreview, 300)
}

watch(
  () => [props.open, props.prestamo?.id],
  ([open]) => {
    limpiarTemporizador()
    solicitud++
    if (open) {
      porcentajeInteres.value = props.prestamo?.porcentaje_interes ?? null
      numeroCuotas.value = props.prestamo?.numero_cuotas ?? null
      abono.value = 0
      montoNuevo.value = null
      montoTouched.value = false
      fechaRenovacion.value = hoyLocal()
      observaciones.value = ''
      errores.value = {}
      preview.value = null
      errorPreview.value = null
      enviando.value = false
      cargarPreview()
    } else {
      preview.value = null
      errorPreview.value = null
      cargandoPreview.value = false
    }
  },
  { immediate: true }
)

watch(
  () => [
    porcentajeInteres.value,
    numeroCuotas.value,
    abono.value,
    fechaRenovacion.value,
    montoTouched.value ? montoNuevo.value : null
  ],
  programarPreview
)

onUnmounted(() => {
  limpiarTemporizador()
  solicitud++
})

function validar() {
  const resultado = schema.safeParse({
    porcentaje_interes: porcentajeInteres.value ?? undefined,
    numero_cuotas: numeroCuotas.value ?? undefined,
    abono: abono.value ?? 0,
    fecha_renovacion: fechaRenovacion.value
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

function confirmar() {
  if (!validar() || !preview.value || !puedeConfirmar.value) return
  enviando.value = true
  emit('confirmar', {
    porcentaje_interes: Number(porcentajeInteres.value),
    numero_cuotas: Number(numeroCuotas.value),
    abono: Number(abono.value || 0),
    fecha_renovacion: fechaRenovacion.value,
    monto_nuevo: preview.value.monto_nuevo,
    observaciones: observaciones.value || null
  })
}

watch(() => props.open, (open) => {
  if (!open) enviando.value = false
})
</script>

<template>
  <UModal
    :open="isOpen"
    titulo="Renovar préstamo"
    :descripcion="prestamo ? `Préstamo #${prestamo.id}` : undefined"
    :ui="{ content: 'max-w-4xl' }"
    @update:open="isOpen = $event"
  >
    <template #title>
      Renovar préstamo — Préstamo #{{ prestamo?.id }}
    </template>
    <template #body>
      <div class="space-y-4">
        <UAlert
          color="info"
          icon="i-lucide-info"
          title="La renovación absorbe el capital pendiente en el nuevo préstamo y traslada los intereses pendientes al interés del nuevo crédito. El original pasa a estado renovado."
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField
            label="Monto nuevo del préstamo (capital total) *"
            hint="Incluye el capital pendiente. Escribe un monto mayor para desembolsar capital adicional."
            :error="errores.monto_nuevo"
          >
            <UInput
              v-model="montoInput"
              type="number"
              min="0"
              step="0.01"
              placeholder="Ej: 2000000"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Abono"
            hint="Se aplica primero a mora, luego a intereses y por último a capital."
            :error="errores.abono"
          >
            <UInput
              v-model.number="abono"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Interés mensual (%) *"
            :error="errores.porcentaje_interes"
          >
            <UInput
              v-model="interesInput"
              type="number"
              min="0"
              step="0.01"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Número de cuotas *"
            :error="errores.numero_cuotas"
          >
            <UInput
              v-model="cuotasInput"
              type="number"
              min="1"
              step="1"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Fecha de renovación *"
            :error="errores.fecha_renovacion"
          >
            <UInput
              v-model="fechaRenovacion"
              type="date"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Observaciones">
            <UInput
              v-model="observaciones"
              placeholder="Opcional"
              class="w-full"
            />
          </UFormField>
        </div>

        <UAlert
          v-if="errorPreview"
          color="error"
          icon="i-lucide-alert-circle"
          title="No se puede proyectar la renovación"
          :description="errorPreview"
        />

        <div
          v-if="cargandoPreview && !preview"
          class="rounded-xl border border-gray-200 dark:border-gray-700 p-4"
        >
          <div class="flex items-center gap-2 text-sm text-gray-500">
            <UIcon
              name="i-lucide-loader-circle"
              class="animate-spin"
            />
            Calculando cuotas y montos de la renovación...
          </div>
        </div>

        <template v-if="preview">
          <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Saldo pendiente actual
            </p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p class="text-xs text-gray-500">
                  Capital pendiente
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.capital_pendiente) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Interés pendiente
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.interes_pendiente) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Mora pendiente
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.mora_pendiente) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Total pendiente
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.total_pendiente) }}
                </p>
              </div>
            </div>
            <p
              v-if="preview.abono > 0"
              class="text-xs text-gray-500 dark:text-gray-400"
            >
              Abono aplicado: mora {{ formateo.formatoMoneda(preview.abono_aplicado_mora) }} ·
              interés {{ formateo.formatoMoneda(preview.abono_aplicado_interes) }} ·
              capital {{ formateo.formatoMoneda(preview.abono_aplicado_capital) }}
            </p>
          </div>

          <div class="rounded-xl border border-primary-500/20 bg-primary-500/5 p-4 space-y-3">
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Nuevo préstamo
            </p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p class="text-xs text-gray-500">
                  Capital nuevo
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.monto_nuevo) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Capital absorbido
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.capital_absorbido) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Capital adicional
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.capital_adicional) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Interés anterior
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.interes_anterior) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Interés nuevo
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.interes_nuevo) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Interés total
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.interes_total) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Monto total nuevo
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.monto_total) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Nueva cuota
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.valor_cuota) }}
                </p>
              </div>
            </div>
            <UAlert
              v-if="!preview.capital_suficiente"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-triangle"
              title="Capital insuficiente"
              :description="`La renovación requiere ${formateo.formatoMoneda(preview.capital_requerido)} de capital adicional y hay ${formateo.formatoMoneda(preview.capital_disponible)} disponibles.`"
            />
          </div>

          <ProyeccionCuotas
            :cuotas="preview.cuotas"
            titulo="Cuotas del nuevo préstamo"
          />
        </template>
      </div>
    </template>
    <template #footer>
      <div class="flex justify-end gap-2 pt-2">
        <UButton
          label="Cancelar"
          color="neutral"
          variant="outline"
          :disabled="enviando"
          @click="() => { isOpen = false }"
        />
        <UButton
          label="Renovar"
          color="primary"
          icon="i-lucide-refresh-cw"
          :loading="enviando || cargandoPreview"
          :disabled="!puedeConfirmar"
          @click="confirmar"
        />
      </div>
    </template>
  </UModal>
</template>
