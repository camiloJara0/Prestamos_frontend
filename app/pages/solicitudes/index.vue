<script setup lang="ts">
import type { Cliente } from '#shared/types/clientes'
import type { TipoPrestamo } from '#shared/types/tipo_prestamo'
import { useSolicitudes } from '~/composables/domain/useSolicitudes'
import { getClientes } from '~/services/api/clientes'
import { getTiposPrestamo } from '~/services/api/tipo'
import { UiEstadoBadge, UButton } from '#components'
import DataTable from '~/components/ui/DataTable.vue'

definePageMeta({
  middleware: 'auth'
})

const auth = useAuthStore()
const { solicitudes, loading, error, fetch } = useSolicitudes()
const formateo = useFormatters()

const filtroEstado = ref<string>('all')
const clientes = ref<Cliente[]>([])
const tipos = ref<TipoPrestamo[]>([])

const ESTADOS = [
  { label: 'Todos', value: 'all' },
  { label: 'Pendiente', value: 'pendiente' },
  { label: 'Aprobada', value: 'aprobada' },
  { label: 'Rechazada', value: 'rechazada' },
  { label: 'Convertida', value: 'convertida' },
  { label: 'Expirada', value: 'expirada' }
]

async function cargar() {
  await fetch({ page: 1, limit: 100, estado: (filtroEstado.value !== 'all' ? filtroEstado.value : undefined) as never })
}
cargar()

Promise.all([
  getClientes({ page: 1, limit: 100 }).then(r => (clientes.value = r.items)).catch(() => {}),
  getTiposPrestamo({ page: 1, limit: 100 }).then(r => (tipos.value = r.items)).catch(() => {})
])

const nombreCliente = (id: number) => clientes.value.find(c => c.id === id)?.nombre ?? `Cliente #${id}`
const nombreTipo = (id: number) => tipos.value.find(t => t.id === id)?.nombre ?? `Tipo #${id}`

function verDetalle(row: Record<string, unknown>) {
  navigateTo(`/solicitudes/${row.id}`)
}

const columns = [
  { accessorKey: 'id', header: 'ID', sorted: true },
  {
    header: 'Cliente',
    cell: (row: Record<string, unknown>) => nombreCliente(Number(row.cliente_id))
  },
  {
    header: 'Tipo',
    cell: (row: Record<string, unknown>) => nombreTipo(Number(row.tipo_prestamo_id))
  },
  {
    header: 'Monto',
    cell: (row: Record<string, unknown>) => formateo.formatoMoneda(Number(row.monto_solicitado))
  },
  {
    header: 'Plazo',
    cell: (row: Record<string, unknown>) => `${String(row.plazo_cuotas)} cuotas`
  },
  {
    header: 'Interés',
    cell: (row: Record<string, unknown>) => formateo.formatoPorcentaje(Number(row.porcentaje_interes))
  },
  {
    header: 'Estado',
    component: UiEstadoBadge,
    componentProps: (row: Record<string, unknown>) => ({ entidad: 'solicitud', estado: String(row.estado ?? '') })
  },
  {
    header: 'Acciones',
    component: UButton,
    componentProps: (row: Record<string, unknown>) => ({
      icon: 'i-lucide-eye',
      color: 'neutral',
      variant: 'ghost',
      label: 'Ver',
      onClick: () => verDetalle(row)
    })
  }
]
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4">
    <UiPageHeader
      titulo="Solicitudes de préstamo"
      descripcion="Flujo de captura, evaluación y conversión de solicitudes en préstamo."
      icono="i-lucide-clipboard-list"
    >
      <!-- <template #actions>
        <UButton
          color="primary"
          icon="i-lucide-plus"
          to="/solicitudes/nueva"
        >
          Nueva solicitud
        </UButton>
      </template> -->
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
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-rotate-cw"
          @click="cargar"
        >
          Actualizar
        </UButton>
        <span
          v-if="auth.esGestion"
          class="text-xs text-gray-500 dark:text-gray-400 ml-auto"
        >
          Aprueba o rechaza desde el detalle de cada solicitud.
        </span>
      </div>
    </UCard>

    <DataTable
      titulo="Solicitudes registradas"
      :data="solicitudes as Record<string, unknown>[]"
      :columns="columns"
      :loading="loading"
      :error="error"
      :llamar-datos="() => cargar()"
      exportar-nombre="solicitudes"
      @retry="cargar"
    />
  </div>
</template>
