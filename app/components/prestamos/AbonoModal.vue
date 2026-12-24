<script setup lang="ts">
import { z } from 'zod'
import type { PrestamoDetalle } from '#shared/types/prestamo'
import type { Pago, AbonoPreview } from '#shared/types/pago'
import { crearAbono, previsualizarAbono } from '~/services/api/pago'
import { useTiposPago } from '~/composables/domain/useTipos'
import { redondear } from '~/utils/calculadoraPrestamo'
import MoneyInput from '../ui/MoneyInput.vue'
import ProyeccionCuotas from '~/components/prestamos/ProyeccionCuotas.vue'

const props = defineProps<{
  open: boolean
  prestamo: PrestamoDetalle | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'abonado': []
}>()

const isOpen = computed({
  get: () => props.open,
  set: v => emit('update:open', v)
})

const toast = useToast()
const formateo = useFormatters()
const { fetch: fetchTiposPago, tipos } = useTiposPago()

const schema = z.object({
  valor: z.number().positive('El valor debe ser mayor a 0'),
  fecha_pago: z.string().min(1, 'La fecha es requerida')
})

const form = reactive({
  valor: null as number | null,
  tipo_pago_id: 0,
  fecha_pago: hoyLocal(),
  observaciones: ''
})

const enviando = ref(false)
const pagoCreado = ref<Pago | null>(null)
const preview = ref<AbonoPreview | null>(null)
const cargandoPreview = ref(false)
const errorPreview = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | null = null
let solicitud = 0

const deudaTotal = computed(() => {
  if (!props.prestamo) return 0
  return redondear((props.prestamo.saldo_pendiente ?? 0) + (props.prestamo.mora_vigente ?? 0))
})

const cuotasProyectadas = computed(() =>
  (preview.value?.cuotas ?? [])
    .filter(c => c.valor_pendiente_despues > 0 || c.valor_aplicado > 0)
    .map(c => ({
      numero_cuota: c.numero_cuota,
      fecha_vencimiento: c.fecha_vencimiento,
      valor_cuota: c.valor_pendiente_despues,
      capital: c.capital_restante,
      interes: c.interes_restante,
      mora: c.mora_restante,
      estado: c.estado_resultante,
      aplicado: c.valor_aplicado,
      saldo: c.valor_pendiente_despues,
      nota: c.valor_aplicado > 0
        ? `Aplicado ${formateo.formatoMoneda(c.valor_aplicado)}`
        : null
    }))
)

const puedeConfirmar = computed(() =>
  !enviando.value
  && !cargandoPreview.value
  && !!preview.value
  && !errorPreview.value
)

function limpiarTemporizador() {
  if (temporizador) clearTimeout(temporizador)
  temporizador = null
}

async function cargarPreview() {
  const id = props.prestamo?.id
  if (!id || !isOpen.value || !form.valor || form.valor <= 0) {
    preview.value = null
    errorPreview.value = null
    cargandoPreview.value = false
    return
  }
  const token = ++solicitud
  cargandoPreview.value = true
  try {
    const res = await previsualizarAbono({
      prestamo_id: id,
      valor: Number(form.valor)
    })
    if (token !== solicitud) return
    preview.value = res
    errorPreview.value = null
  } catch (e) {
    if (token !== solicitud) return
    preview.value = null
    errorPreview.value = (e as { detail?: string }).detail || 'No se pudo calcular la proyección del abono'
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

watch(isOpen, (v) => {
  limpiarTemporizador()
  solicitud++
  if (v) {
    pagoCreado.value = null
    form.valor = null
    form.observaciones = ''
    form.fecha_pago = hoyLocal()
    form.tipo_pago_id = 0
    preview.value = null
    errorPreview.value = null
    cargandoPreview.value = false
    fetchTiposPago()
  } else {
    preview.value = null
    errorPreview.value = null
    cargandoPreview.value = false
  }
})

watch(
  () => [form.valor, isOpen.value],
  programarPreview
)

onUnmounted(() => {
  limpiarTemporizador()
  solicitud++
})

const errores = ref<Record<string, string>>({})

function validar(): boolean {
  const resultado = schema.safeParse({
    valor: form.valor ?? undefined,
    fecha_pago: form.fecha_pago
  })
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      errores.value[issue.path[0] as string] = issue.message
    }
    return false
  }
  if (form.valor != null && form.valor > deudaTotal.value) {
    errores.value = { valor: 'El abono excede la deuda total del préstamo' }
    return false
  }
  errores.value = {}
  return true
}

const valorInput = computed({
  get: () => form.valor != null ? String(form.valor) : '',
  set: (v: string) => { form.valor = v === '' ? null : Number(v) }
})

async function submit() {
  if (!validar() || !props.prestamo || !preview.value || !puedeConfirmar.value) return
  enviando.value = true
  try {
    const pago = await crearAbono({
      prestamo_id: props.prestamo.id,
      valor: Number(form.valor),
      tipo_pago_id: form.tipo_pago_id || null,
      fecha_pago: form.fecha_pago,
      observaciones: form.observaciones || null
    })
    pagoCreado.value = pago
    toast.add({ title: 'Abono registrado correctamente', color: 'success' })
    emit('abonado')
  } catch (e) {
    const err = e as { status: number, detail: string }
    toast.add({ title: err.detail || 'No se pudo registrar el abono', color: 'error' })
  } finally {
    enviando.value = false
  }
}

defineExpose({ submit, validar })
</script>

<template>
  <UModal
    :open="isOpen"
    :ui="{ content: 'max-w-3xl' }"
    @update:open="isOpen = $event"
  >
    <template #title>
      Abono extraordinario — Préstamo #{{ prestamo?.id }}
    </template>
    <template #body>
      <div
        v-if="pagoCreado"
        class="space-y-3 py-2 text-center"
      >
        <div class="flex justify-center">
          <div class="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center">
            <UIcon
              name="i-lucide-check"
              class="text-3xl text-success"
            />
          </div>
        </div>
        <p class="font-semibold">
          Abono registrado
        </p>
        <p class="text-sm text-gray-500">
          Recibo {{ pagoCreado.referencia_recibo }} · {{ formateo.formatoMoneda(pagoCreado.valor_pagado) }}
        </p>
      </div>
      <div
        v-else
        class="space-y-4"
      >
        <UAlert
          icon="i-lucide-info"
          color="info"
          description="El abono amortiza las cuotas pendientes desde la última hacia atrás y reduce el plazo. La política del préstamo define si está habilitado y sus límites."
        />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField
            label="Valor del abono *"
            :error="errores.valor"
            :hint="`Deuda total del préstamo: ${formateo.formatoMoneda(deudaTotal)}`"
          >
            <MoneyInput v-model="valorInput" />
          </UFormField>
          <UFormField label="Tipo de pago">
            <USelect
              v-model="form.tipo_pago_id"
              :items="tipos.map(t => ({ label: t.nombre, value: t.id }))"
              placeholder="Selecciona un tipo"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Fecha del abono *"
            :error="errores.fecha_pago"
          >
            <UInput
              v-model="form.fecha_pago"
              type="date"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Observaciones">
            <UInput
              v-model="form.observaciones"
              placeholder="Opcional"
              class="w-full"
            />
          </UFormField>
        </div>

        <UAlert
          v-if="errorPreview"
          color="error"
          icon="i-lucide-alert-circle"
          title="No se puede proyectar el abono"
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
          Calculando cuotas y saldo resultantes...
        </div>

        <template v-if="preview">
          <div class="rounded-xl border border-primary-500/20 bg-primary-500/5 p-4 space-y-3">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p class="text-xs text-gray-500">
                  Saldo actual
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.saldo_pendiente_antes) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Nuevo saldo
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.nuevo_saldo_pendiente) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Aplicado a capital
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.total_capital) }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500">
                  Aplicado a interés
                </p>
                <p class="font-semibold">
                  {{ formateo.formatoMoneda(preview.total_interes) }}
                </p>
              </div>
            </div>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Mora aplicada: {{ formateo.formatoMoneda(preview.total_mora) }}
              · Cuotas afectadas: {{ preview.cuotas_amortizadas }}
            </p>
          </div>

          <ProyeccionCuotas
            :cuotas="cuotasProyectadas"
            titulo="Cuotas resultantes"
            etiqueta-valor="Saldo"
            mostrar-estado
          />
        </template>
      </div>
    </template>
    <template #footer>
      <div class="flex justify-end gap-2">
        <UButton
          v-if="pagoCreado"
          label="Cerrar"
          color="primary"
          icon="i-lucide-check"
          @click="isOpen = false"
        />
        <template v-else>
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="isOpen = false"
          />
          <UButton
            label="Registrar abono"
            color="primary"
            icon="i-lucide-hand-coins"
            :loading="enviando || cargandoPreview"
            :disabled="!puedeConfirmar"
            @click="submit"
          />
        </template>
      </div>
    </template>
  </UModal>
</template>
