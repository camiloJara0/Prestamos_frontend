<script setup lang="ts">
import type { TransaccionPasarela } from '#shared/types/pasarela'
import { confirmarPago, getTransacciones } from '~/services/api/pasarela'
import { UiEstadoBadge, UButton } from '#components'
import DataTable from '~/components/ui/DataTable.vue'

definePageMeta({ middleware: 'admin' })

const toast = useToast()
const formateo = useFormatters()

const transacciones = ref<TransaccionPasarela[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)
const filtroEstado = ref('all')
const confirmando = ref<TransaccionPasarela | null>(null)
const rechazando = ref<TransaccionPasarela | null>(null)
const referenciaExterna = ref('')
const enviando = ref(false)

const ESTADOS = [
  { label: 'Todas', value: 'all' },
  { label: 'Pendiente', value: 'pendiente' },
  { label: 'Confirmada', value: 'confirmada' },
  { label: 'Fallida', value: 'fallida' },
  { label: 'Expirada', value: 'expirada' }
]

async function cargar() {
  cargando.value = true
  error.value = null
  try {
    const respuesta = await getTransacciones({
      page: 1,
      limit: 50,
      ...(filtroEstado.value !== 'all' ? { estado: filtroEstado.value } : {})
    })
    transacciones.value = respuesta.items
  } catch {
    error.value = 'No se pudieron cargar las transacciones.'
  } finally {
    cargando.value = false
  }
}
cargar()

async function confirmar(exito: boolean) {
  const transaccion = exito ? confirmando.value : rechazando.value
  if (!transaccion) return
  enviando.value = true
  try {
    await confirmarPago(transaccion.id, exito, exito ? (referenciaExterna.value || undefined) : undefined)
    toast.add({
      title: exito ? 'Pago confirmado y aplicado' : 'Transacción marcada como fallida',
      color: exito ? 'success' : 'info'
    })
    confirmando.value = null
    rechazando.value = null
    referenciaExterna.value = ''
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo confirmar', color: 'error' })
  } finally {
    enviando.value = false
  }
}

function seleccionarConfirmar(row: Record<string, unknown>) {
  referenciaExterna.value = ''
  confirmando.value = row as unknown as TransaccionPasarela
}

function seleccionarRechazar(row: Record<string, unknown>) {
  rechazando.value = row as unknown as TransaccionPasarela
}

const columns = [
  { accessorKey: 'id', header: 'ID', sorted: true },
  {
    header: 'Cuota',
    cell: (row: Record<string, unknown>) => `#${String(row.cuota_id)}`
  },
  {
    header: 'Monto',
    cell: (row: Record<string, unknown>) => formateo.formatoMoneda(Number(row.monto))
  },
  { accessorKey: 'pasarela', header: 'Pasarela' },
  {
    header: 'Estado',
    component: UiEstadoBadge,
    componentProps: (row: Record<string, unknown>) => ({ entidad: 'transaccion', estado: String(row.estado ?? '') })
  },
  {
    header: 'Referencia',
    cell: (row: Record<string, unknown>) => String(row.referencia_externa ?? '—')
  },
  {
    header: 'Creada',
    cell: (row: Record<string, unknown>) => row.fecha_creacion
      ? formateo.formatoFecha(String(row.fecha_creacion).slice(0, 10))
      : '—'
  },
  {
    header: 'Confirmar',
    component: UButton,
    componentProps: (row: Record<string, unknown>) => ({
      icon: 'i-lucide-check',
      color: 'success',
      variant: 'soft',
      size: 'xs',
      label: 'Confirmar',
      disabled: String(row.estado) !== 'pendiente',
      onClick: () => seleccionarConfirmar(row)
    })
  },
  {
    header: 'Rechazar',
    component: UButton,
    componentProps: (row: Record<string, unknown>) => ({
      icon: 'i-lucide-x',
      color: 'error',
      variant: 'soft',
      size: 'xs',
      label: 'Rechazar',
      disabled: String(row.estado) !== 'pendiente',
      onClick: () => seleccionarRechazar(row)
    })
  }
]
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4">
    <UiPageHeader
      titulo="Pagos en línea"
      descripcion="Transacciones de la pasarela (piloto): la confirmación registra el pago y descuenta la cuota (RF-064)."
      icono="i-lucide-credit-card"
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-rotate-cw"
          @click="cargar"
        >
          Actualizar
        </UButton>
      </template>
    </UiPageHeader>

    <UCard>
      <div class="flex items-end gap-3">
        <UFormField label="Estado">
          <USelect
            v-model="filtroEstado"
            :items="ESTADOS"
            class="w-44"
            @update:model-value="cargar"
          />
        </UFormField>
      </div>
    </UCard>

    <DataTable
      titulo="Transacciones"
      :data="transacciones as Record<string, unknown>[]"
      :columns="columns"
      :loading="cargando"
      :error="error"
      :llamar-datos="() => cargar()"
      exportar-nombre="pagos-online"
      @retry="cargar"
    />

    <UModal
      :open="!!confirmando"
      @update:open="(v: boolean) => !v && (confirmando = null)"
    >
      <template #title>
        Confirmar transacción #{{ confirmando?.id }}
      </template>
      <template #body>
        <div class="space-y-4 text-sm">
          <p>
            Cuota <strong>#{{ confirmando?.cuota_id }}</strong> por
            <strong>{{ confirmando ? formateo.formatoMoneda(confirmando.monto) : '' }}</strong>.
            La confirmación registra el pago real y descuenta el saldo.
          </p>
          <UFormField
            label="Referencia externa"
            hint="Identificador devuelto por la pasarela (opcional en piloto)"
          >
            <UInput
              v-model="referenciaExterna"
              placeholder="REF-0001"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="() => { confirmando = null }"
          />
          <UButton
            label="Confirmar pago"
            color="success"
            icon="i-lucide-check"
            :loading="enviando"
            @click="confirmar(true)"
          />
        </div>
      </template>
    </UModal>

    <UModal
      :open="!!rechazando"
      @update:open="(v: boolean) => !v && (rechazando = null)"
    >
      <template #title>
        Rechazar transacción #{{ rechazando?.id }}
      </template>
      <template #body>
        <p class="text-sm">
          La transacción quedará como fallida y el saldo de la cuota no se descuenta.
        </p>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="() => { rechazando = null }"
          />
          <UButton
            label="Rechazar"
            color="error"
            icon="i-lucide-x"
            :loading="enviando"
            @click="confirmar(false)"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
