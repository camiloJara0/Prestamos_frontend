<script setup lang="ts">
import { z } from 'zod'
import type { AjusteCapitalPreview, Prestamo } from '#shared/types/prestamo'
import { previsualizarAjusteCapital } from '~/services/api/prestamo'
import ProyeccionCuotas from '~/components/prestamos/ProyeccionCuotas.vue'

const props = defineProps<{
  open: boolean
  prestamo: Prestamo | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'confirmar': [nuevoCapital: number]
}>()

const schema = z.object({
  nuevo_capital: z.number().positive('El capital debe ser mayor a 0')
})

const isOpen = computed({
  get: () => props.open,
  set: v => emit('update:open', v)
})

const formateo = useFormatters()
const nuevoCapital = ref<number | null>(null)
const error = ref<string | null>(null)
const enviando = ref(false)

const preview = ref<AjusteCapitalPreview | null>(null)
const cargandoPreview = ref(false)
const errorPreview = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | null = null
let solicitud = 0

const capitalActual = computed(() => props.prestamo?.capital_prestado ?? 0)

const capitalInput = computed({
  get: () => nuevoCapital.value != null ? String(nuevoCapital.value) : '',
  set: (v: string) => { nuevoCapital.value = v === '' ? null : Number(v) }
})

const puedeConfirmar = computed(() =>
  !enviando.value
  && !cargandoPreview.value
  && !!preview.value
  && !errorPreview.value
  && preview.value.capital_suficiente
  && preview.value.nuevo_capital !== preview.value.capital_anterior
)

function limpiarTemporizador() {
  if (temporizador) clearTimeout(temporizador)
  temporizador = null
}

async function cargarPreview() {
  const id = props.prestamo?.id
  if (!id || !isOpen.value || !nuevoCapital.value || nuevoCapital.value <= 0) {
    preview.value = null
    errorPreview.value = null
    cargandoPreview.value = false
    return
  }
  const token = ++solicitud
  cargandoPreview.value = true
  try {
    const res = await previsualizarAjusteCapital(id, Number(nuevoCapital.value))
    if (token !== solicitud) return
    preview.value = res
    errorPreview.value = null
  } catch (e) {
    if (token !== solicitud) return
    preview.value = null
    errorPreview.value = (e as { detail?: string }).detail || 'No se pudo calcular la proyección del ajuste'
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
      nuevoCapital.value = props.prestamo?.capital_prestado ?? null
      error.value = null
      errorPreview.value = null
      preview.value = null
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
  () => [nuevoCapital.value, isOpen.value],
  programarPreview
)

onUnmounted(() => {
  limpiarTemporizador()
  solicitud++
})

function confirmar() {
  const resultado = schema.safeParse({ nuevo_capital: nuevoCapital.value ?? undefined })
  if (!resultado.success) {
    error.value = resultado.error.issues[0]?.message ?? 'Revise el valor ingresado'
    return
  }
  if (!preview.value || !puedeConfirmar.value) return
  error.value = null
  enviando.value = true
  emit('confirmar', Number(nuevoCapital.value))
}

watch(() => props.open, (open) => {
  if (!open) enviando.value = false
})
</script>

<template>
  <UModal
    :open="isOpen"
    titulo="Ajustar capital"
    :descripcion="prestamo ? `Préstamo #${prestamo.id}` : undefined"
    :ui="{ content: 'max-w-3xl' }"
    @update:open="isOpen = $event"
  >
    <template #title>
      Ajustar capital — Préstamo #{{ prestamo?.id }}
    </template>
    <template #body>
      <div class="space-y-4">
        <UAlert
          color="info"
          icon="i-lucide-info"
          title="El servidor recalcula intereses y cuotas con el nuevo capital y registra el ajuste como movimiento de capital con trazabilidad de usuario."
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-gray-500">
              Capital actual
            </p>
            <p class="font-bold text-lg">
              {{ formateo.formatoMoneda(capitalActual) }}
            </p>
          </div>
          <UFormField
            label="Nuevo capital *"
            :error="error ?? undefined"
          >
            <UInput
              v-model="capitalInput"
              type="number"
              min="0"
              step="0.01"
              class="w-full"
            />
          </UFormField>
        </div>

        <UAlert
          v-if="errorPreview"
          color="error"
          icon="i-lucide-alert-circle"
          title="No se puede proyectar el ajuste"
          :description="errorPreview"
        />

        <div
          v-if="cargandoPreview && !preview"
          class="flex items-center gap-2 text-sm text-gray-500"
        >
          <UIcon
            name="i-lucide-loader-circle"
            class="animate-spin"
          />
          Calculando cuotas y montos...
        </div>

        <template v-if="preview">
          <div class="rounded-xl border border-primary-500/20 bg-primary-500/5 p-4 space-y-3">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p class="text-xs text-gray-500">
                  Nuevo capital
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.nuevo_capital) }}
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
                  Monto total
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.monto_total) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Saldo pendiente
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.saldo_pendiente) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Valor cuota
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.valor_cuota) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Capital requerido
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.capital_requerido) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Capital disponible
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.capital_disponible) }}
                </p>
              </div>
            </div>
            <UAlert
              v-if="!preview.capital_suficiente"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-triangle"
              title="Capital insuficiente"
              :description="`El ajuste requiere ${formateo.formatoMoneda(preview.capital_requerido)} y hay ${formateo.formatoMoneda(preview.capital_disponible)} disponibles.`"
            />
          </div>

          <ProyeccionCuotas
            :cuotas="preview.cuotas"
            titulo="Cuotas resultantes"
            mostrar-estado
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
          label="Ajustar capital"
          color="primary"
          icon="i-lucide-save"
          :loading="enviando || cargandoPreview"
          :disabled="!puedeConfirmar"
          @click="confirmar"
        />
      </div>
    </template>
  </UModal>
</template>
