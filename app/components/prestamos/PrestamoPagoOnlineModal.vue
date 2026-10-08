<script setup lang="ts">
import type { PrestamoCuota } from '#shared/types/prestamo_cuota'
import type { TransaccionPasarela } from '#shared/types/pasarela'
import { confirmarPago, crearIntencionPago, getTransaccion } from '~/services/api/pasarela'

const props = defineProps<{
  open: boolean
  cuota: PrestamoCuota | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'pagado': []
}>()

const isOpen = computed({
  get: () => props.open,
  set: v => emit('update:open', v)
})

const toast = useToast()
const formateo = useFormatters()

const creando = ref(false)
const confirmando = ref(false)
const transaccion = ref<TransaccionPasarela | null>(null)

watch(isOpen, (v) => {
  if (!v) {
    transaccion.value = null
    creando.value = false
    confirmando.value = false
  }
})

async function crearIntencion() {
  if (!props.cuota) return
  creando.value = true
  try {
    transaccion.value = await crearIntencionPago(props.cuota.id)
    toast.add({
      title: 'Intención de pago creada (el saldo aún no se descuenta)',
      color: 'info'
    })
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo crear la intención', color: 'error' })
  } finally {
    creando.value = false
  }
}

async function confirmar(exito: boolean) {
  if (!transaccion.value) return
  confirmando.value = true
  try {
    const resultado = await confirmarPago(transaccion.value.id, exito, exito ? 'REF-PILOTO' : undefined)
    transaccion.value = await getTransaccion(resultado.id)
    if (resultado.estado === 'confirmada') {
      toast.add({ title: 'Pago confirmado y aplicado a la cuota', color: 'success' })
      emit('pagado')
      isOpen.value = false
    } else {
      toast.add({ title: 'Transacción marcada como fallida (saldo sin descontar)', color: 'info' })
    }
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo confirmar', color: 'error' })
  } finally {
    confirmando.value = false
  }
}
</script>

<template>
  <UModal
    :open="isOpen"
    :ui="{ content: 'max-w-md' }"
    @update:open="isOpen = $event"
  >
    <template #title>
      Pagar en línea — cuota #{{ cuota?.numero_cuota }}
    </template>
    <template #body>
      <div class="space-y-4 text-sm">
        <div class="rounded-lg bg-gray-50 dark:bg-gray-800 p-3 flex justify-between">
          <span class="text-gray-500 dark:text-gray-400">Valor de la cuota</span>
          <span class="font-semibold">{{ cuota ? formateo.formatoMoneda(cuota.valor_cuota) : '' }}</span>
        </div>

        <UAlert
          color="info"
          variant="subtle"
          title="Pasarela en piloto"
          description="Se crea una intención de pago; el saldo solo se descuenta cuando la pasarela confirma."
        />

        <div
          v-if="!transaccion"
          class="space-y-2"
        >
          <p class="text-gray-500 dark:text-gray-400">
            Al continuar se registrará la transacción con estado <strong>pendiente</strong>.
          </p>
          <UButton
            label="Crear intención de pago"
            color="primary"
            icon="i-lucide-external-link"
            block
            :loading="creando"
            @click="crearIntencion"
          />
        </div>

        <div
          v-else
          class="space-y-3"
        >
          <div class="flex items-center justify-between">
            <span>Transacción #{{ transaccion.id }}</span>
            <UBadge
              :color="transaccion.estado === 'confirmada' ? 'success' : transaccion.estado === 'pendiente' ? 'warning' : 'error'"
              variant="subtle"
            >
              {{ transaccion.estado }}
            </UBadge>
          </div>
          <p
            v-if="transaccion.url_pago"
            class="text-xs break-all text-gray-500 dark:text-gray-400"
          >
            URL de pago: {{ transaccion.url_pago }}
          </p>

          <template v-if="transaccion.estado === 'pendiente'">
            <div class="flex gap-2">
              <UButton
                label="Simular confirmación"
                color="success"
                icon="i-lucide-check"
                block
                :loading="confirmando"
                @click="confirmar(true)"
              />
              <UButton
                label="Rechazar"
                color="error"
                variant="outline"
                icon="i-lucide-x"
                block
                :loading="confirmando"
                @click="confirmar(false)"
              />
            </div>
            <p class="text-xs text-gray-400">
              En piloto la confirmación se simula desde la UI o desde /pagos-online (admin).
            </p>
          </template>
        </div>
      </div>
    </template>
    <template #footer>
      <div class="flex justify-end w-full">
        <UButton
          label="Cerrar"
          color="neutral"
          variant="outline"
          :disabled="confirmando || creando"
          @click="isOpen = false"
        />
      </div>
    </template>
  </UModal>
</template>
