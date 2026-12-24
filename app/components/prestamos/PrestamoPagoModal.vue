<script setup lang="ts">
import type { Pago, PagoCreate } from '#shared/types/pago'
import type { PrestamoDetalle } from '#shared/types/prestamo'
import type { PrestamoCuota } from '#shared/types/prestamo_cuota'
import { usePagos } from '~/composables/domain/usePagos'
import { useTiposPago } from '~/composables/domain/useTipos'
import PagoForm from '~/components/pagos/PagoForm.vue'

const props = defineProps<{
  open: boolean
  prestamo: PrestamoDetalle | null
  cuota?: PrestamoCuota | null
}>()
const prestamo = computed(() => props.prestamo)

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
const { crear, descargarComprobante, enviarWhatsapp } = usePagos()
const { tipos: tiposPago, fetch: fetchTiposPago } = useTiposPago()

const formRef = ref<{ submit: () => void } | null>(null)
const enviando = ref(false)
const pagoCreado = ref<Pago | null>(null)
const descargandoComprobante = ref(false)
const enviandoWhatsapp = ref(false)
const envioWhatsapp = ref<{ estado: string, motivo: string | null } | null>(null)

const cliente = computed(() => prestamo.value?.cliente ?? null)
const tieneTelefono = computed(() => {
  const tel = (cliente.value?.telefono ?? '').trim()
  return tel.length >= 7
})

async function inicializar() {
  pagoCreado.value = null
  envioWhatsapp.value = null
  await fetchTiposPago()
}

watch(isOpen, (v) => {
  if (v) inicializar()
})

async function guardar(data: PagoCreate) {
  enviando.value = true
  try {
    const pago = await crear(data)
    pagoCreado.value = pago
    toast.add({ title: 'Pago registrado correctamente', color: 'success' })
    emit('pagado')
  } catch (e) {
    const err = e as { status: number, detail: string }
    toast.add({ title: err.detail || 'No se pudo registrar el pago', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function descargarComprobantePago() {
  if (!pagoCreado.value) return
  descargandoComprobante.value = true
  try {
    await descargarComprobante(pagoCreado.value.id)
    toast.add({ title: 'Comprobante descargado', color: 'success' })
  } catch {
    toast.add({ title: 'No se pudo generar el comprobante', color: 'error' })
  } finally {
    descargandoComprobante.value = false
  }
}

/** Envía el comprobante PDF por WhatsApp al cliente (con reenvíos permitidos). */
async function enviarPorWhatsapp() {
  if (!pagoCreado.value) return
  enviandoWhatsapp.value = true
  try {
    const res = await enviarWhatsapp(pagoCreado.value.id)
    envioWhatsapp.value = { estado: res.estado, motivo: res.motivo }

    if (res.estado === 'enviado') {
      toast.add({
        title: 'Comprobante enviado por WhatsApp',
        description: `Enviado al ${res.destinatario}`,
        color: 'success'
      })
    } else if (res.estado === 'omitido' && res.whatsapp_url) {
      // Sin proveedor API configurado: se abre el flujo manual de WhatsApp
      // con el mensaje listo; el PDF puede adjuntarse desde la descarga.
      toast.add({
        title: 'Apertura de WhatsApp',
        description: res.motivo || 'Se abrió WhatsApp con el mensaje listo para enviar.',
        color: 'warning'
      })
      window.open(res.whatsapp_url, '_blank', 'noopener')
    } else {
      toast.add({ title: 'No se pudo enviar', description: res.motivo || undefined, color: 'error' })
    }
  } catch (e) {
    const err = e as { status: number, detail: string }
    toast.add({ title: err.detail || 'No se pudo enviar por WhatsApp', color: 'error' })
  } finally {
    enviandoWhatsapp.value = false
  }
}

function cerrar() {
  isOpen.value = false
}
</script>

<template>
  <UModal
    :open="isOpen"
    :ui="{ content: 'max-w-3xl' }"
    @update:open="isOpen = $event"
  >
    <template #title>
      Registrar pago — Préstamo #{{ prestamo?.id }}
    </template>
    <template #body>
      <div
        v-if="pagoCreado"
        class="space-y-4 py-2 text-center"
      >
        <div class="flex justify-center">
          <div class="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center">
            <UIcon
              name="i-lucide-check"
              class="text-3xl text-success"
            />
          </div>
        </div>
        <div>
          <p class="font-semibold">
            Pago registrado
          </p>
          <p class="text-sm text-gray-500">
            Recibo {{ pagoCreado.referencia_recibo }} · {{ formateo.formatoMoneda(pagoCreado.valor_pagado) }}
          </p>
          <p
            v-if="envioWhatsapp"
            class="text-xs mt-1"
            :class="envioWhatsapp.estado === 'enviado' ? 'text-success' : 'text-warning'"
          >
            {{ envioWhatsapp.estado === 'enviado'
              ? 'Comprobante enviado por WhatsApp'
              : (envioWhatsapp.motivo ?? 'Pendiente de envío') }}
          </p>
        </div>
        <div class="flex flex-wrap justify-center gap-2">
          <UButton
            label="Descargar comprobante (PDF)"
            icon="i-lucide-file-down"
            color="primary"
            variant="outline"
            :loading="descargandoComprobante"
            @click="descargarComprobantePago"
          />
          <UButton
            label="Enviar por WhatsApp"
            icon="i-lucide-message-circle"
            color="success"
            :loading="enviandoWhatsapp"
            :disabled="!tieneTelefono"
            :title="tieneTelefono ? 'Enviar el comprobante al cliente' : 'El cliente no tiene teléfono registrado'"
            @click="enviarPorWhatsapp"
          />
        </div>
        <p
          v-if="!tieneTelefono"
          class="text-xs text-gray-400"
        >
          El cliente no tiene número telefónico registrado; actualiza su ficha para habilitar el envío.
        </p>
      </div>
      <PagoForm
        v-else
        ref="formRef"
        :prestamo-inicial="prestamo"
        :cuota-inicial="cuota ?? null"
        :tipos-pago="tiposPago"
        @guardar="guardar"
      />
    </template>
    <template #footer>
      <div class="flex justify-end gap-2">
        <UButton
          v-if="pagoCreado"
          label="Cerrar"
          color="primary"
          icon="i-lucide-check"
          @click="cerrar"
        />
        <template v-else>
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="cerrar"
          />
          <UButton
            label="Registrar pago"
            color="primary"
            icon="i-lucide-check"
            :loading="enviando"
            @click="formRef?.submit()"
          />
        </template>
      </div>
    </template>
  </UModal>
</template>
