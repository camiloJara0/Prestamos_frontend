<script setup lang="ts">
import { z } from 'zod'
import type { PrestamoDetalle } from '#shared/types/prestamo'
import type { Pago } from '#shared/types/pago'
import { crearAbono } from '~/services/api/pago'
import { useTiposPago } from '~/composables/domain/useTipos'
import { redondear } from '~/utils/calculadoraPrestamo'
import MoneyInput from '../ui/MoneyInput.vue'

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

const deudaTotal = computed(() => {
  if (!props.prestamo) return 0
  return redondear((props.prestamo.saldo_pendiente ?? 0) + (props.prestamo.mora_vigente ?? 0))
})

watch(isOpen, (v) => {
  if (v) {
    pagoCreado.value = null
    form.valor = null
    form.observaciones = ''
    form.fecha_pago = hoyLocal()
    form.tipo_pago_id = 0
    fetchTiposPago()
  }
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
  if (!validar() || !props.prestamo) return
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
    :ui="{ content: 'max-w-lg' }"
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
          Recibo {{ pagoCreado.referencia_recibo }} · {{ useFormatters().formatoMoneda(pagoCreado.valor_pagado) }}
        </p>
      </div>
      <form
        v-else
        class="space-y-4"
        @submit.prevent="submit"
      >
        <UAlert
          icon="i-lucide-info"
          color="info"
          description="El abono amortiza las cuotas pendientes desde la última hacia atrás y reduce el plazo. La política del préstamo define si está habilitado y sus límites."
        />
        <UFormField
          label="Valor del abono *"
          :error="errores.valor"
          :hint="`Deuda total del préstamo: ${useFormatters().formatoMoneda(deudaTotal)}`"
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
      </form>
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
            :loading="enviando"
            @click="submit"
          />
        </template>
      </div>
    </template>
  </UModal>
</template>
