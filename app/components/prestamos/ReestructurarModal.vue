<script setup lang="ts">
import { z } from 'zod'
import type { Prestamo, ReestructuracionPreview } from '#shared/types/prestamo'
import { previsualizarReestructuracion } from '~/services/api/prestamo'
import ProyeccionCuotas from '~/components/prestamos/ProyeccionCuotas.vue'

const props = defineProps<{
  open: boolean
  prestamo: Prestamo | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'confirmar': [data: { numero_cuotas: number, porcentaje_interes: number, fecha_inicio: string, motivo: string }]
}>()

const schema = z.object({
  numero_cuotas: z.number().int().min(1, 'Debe haber al menos 1 cuota').max(120, 'Máximo 120 cuotas'),
  porcentaje_interes: z.number().min(0, 'El interés no puede ser negativo').max(100, 'Máximo 100%'),
  fecha_inicio: z.string().min(1, 'La fecha es requerida'),
  motivo: z.string().min(5, 'El motivo debe tener al menos 5 caracteres')
})

const isOpen = computed({
  get: () => props.open,
  set: v => emit('update:open', v)
})

const formateo = useFormatters()

const numeroCuotas = ref<number | null>(null)
const porcentajeInteres = ref<number | null>(null)
const fechaInicio = ref(hoyLocal())
const motivo = ref('')
const errores = ref<Record<string, string>>({})
const enviando = ref(false)

const preview = ref<ReestructuracionPreview | null>(null)
const cargandoPreview = ref(false)
const errorPreview = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | null = null
let solicitud = 0

const cuotasInput = computed({
  get: () => numeroCuotas.value != null ? String(numeroCuotas.value) : '',
  set: (v: string) => { numeroCuotas.value = v === '' ? null : Number(v) }
})

const interesInput = computed({
  get: () => porcentajeInteres.value != null ? String(porcentajeInteres.value) : '',
  set: (v: string) => { porcentajeInteres.value = v === '' ? null : Number(v) }
})

const puedeConfirmar = computed(() =>
  !enviando.value
  && !cargandoPreview.value
  && !!preview.value
  && !errorPreview.value
  && motivo.value.trim().length >= 5
)

function limpiarTemporizador() {
  if (temporizador) clearTimeout(temporizador)
  temporizador = null
}

async function cargarPreview() {
  const id = props.prestamo?.id
  if (!id || !isOpen.value) return
  if (!numeroCuotas.value || numeroCuotas.value < 1 || porcentajeInteres.value == null || porcentajeInteres.value < 0 || !fechaInicio.value) {
    preview.value = null
    errorPreview.value = null
    cargandoPreview.value = false
    return
  }
  const token = ++solicitud
  cargandoPreview.value = true
  try {
    const res = await previsualizarReestructuracion(id, {
      numero_cuotas: Number(numeroCuotas.value),
      porcentaje_interes: Number(porcentajeInteres.value),
      fecha_inicio: fechaInicio.value,
      motivo: motivo.value.trim().length >= 5 ? motivo.value.trim() : 'Simulación de reestructuración'
    })
    if (token !== solicitud) return
    preview.value = res
    errorPreview.value = null
  } catch (e) {
    if (token !== solicitud) return
    preview.value = null
    errorPreview.value = (e as { detail?: string }).detail || 'No se pudo calcular la proyección'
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
      numeroCuotas.value = props.prestamo?.numero_cuotas ?? null
      porcentajeInteres.value = props.prestamo?.porcentaje_interes ?? null
      fechaInicio.value = hoyLocal()
      motivo.value = ''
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
  () => [numeroCuotas.value, porcentajeInteres.value, fechaInicio.value],
  programarPreview
)

onUnmounted(() => {
  limpiarTemporizador()
  solicitud++
})

function validar() {
  const resultado = schema.safeParse({
    numero_cuotas: numeroCuotas.value ?? undefined,
    porcentaje_interes: porcentajeInteres.value ?? undefined,
    fecha_inicio: fechaInicio.value,
    motivo: motivo.value.trim()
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
    numero_cuotas: Number(numeroCuotas.value),
    porcentaje_interes: Number(porcentajeInteres.value),
    fecha_inicio: fechaInicio.value,
    motivo: motivo.value.trim()
  })
}

watch(() => props.open, (open) => {
  if (!open) enviando.value = false
})
</script>

<template>
  <UModal
    :open="isOpen"
    titulo="Reestructurar préstamo"
    :descripcion="prestamo ? `Préstamo #${prestamo.id}` : undefined"
    :ui="{ content: 'max-w-4xl' }"
    @update:open="isOpen = $event"
  >
    <template #title>
      Reestructurar préstamo — Préstamo #{{ prestamo?.id }}
    </template>
    <template #body>
      <div class="space-y-4">
        <UAlert
          color="warning"
          icon="i-lucide-alert-triangle"
          title="Aplica solo a préstamos en mora. Se generan cuotas nuevas vinculadas al préstamo original sin cancelar el histórico; una reestructuración posterior cierra la anterior."
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-gray-500">
              Saldo pendiente a renegociar
            </p>
            <p class="font-bold text-lg">
              {{ formateo.formatoMoneda(prestamo?.saldo_pendiente ?? 0) }}
            </p>
          </div>
          <UFormField
            label="Fecha de inicio *"
            :error="errores.fecha_inicio"
          >
            <UInput
              v-model="fechaInicio"
              type="date"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Nuevo número de cuotas *"
            :error="errores.numero_cuotas"
            class="w-full"
          >
            <UInput
              v-model="cuotasInput"
              type="number"
              min="1"
              max="120"
              step="1"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Nuevo interés total (%) *"
            :error="errores.porcentaje_interes"
          >
            <UInput
              v-model="interesInput"
              type="number"
              min="0"
              max="100"
              step="0.01"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Motivo de la reestructuración *"
            class="sm:col-span-2"
            :error="errores.motivo"
          >
            <UTextarea
              v-model="motivo"
              :rows="2"
              placeholder="Detalle la razón de la renegociación (mínimo 5 caracteres)"
              class="w-full"
            />
          </UFormField>
        </div>

        <UAlert
          v-if="errorPreview"
          color="error"
          icon="i-lucide-alert-circle"
          title="No se puede proyectar la reestructuración"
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
            Calculando el nuevo plan de cuotas...
          </div>
        </div>

        <template v-if="preview">
          <div class="rounded-xl border border-primary-500/20 bg-primary-500/5 p-4 space-y-3">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p class="text-xs text-gray-500">
                  Base a refinanciar
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.base) }}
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
                  Total del plan
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.plan_total) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Valor por cuota
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.valor_cuota) }}
                </p>
              </div>
            </div>
            <p
              v-if="preview.residuales > 0"
              class="text-xs text-gray-500 dark:text-gray-400"
            >
              Cuotas parciales conservadas: residual {{ formateo.formatoMoneda(preview.residuales) }}
              · cuotas reemplazadas: {{ preview.cuotas_reemplazadas }}
            </p>
          </div>

          <ProyeccionCuotas
            :cuotas="preview.cuotas"
            titulo="Nuevo plan de cuotas"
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
          label="Reestructurar"
          color="primary"
          icon="i-lucide-refresh-ccw"
          :loading="enviando || cargandoPreview"
          :disabled="!puedeConfirmar"
          @click="confirmar"
        />
      </div>
    </template>
  </UModal>
</template>
