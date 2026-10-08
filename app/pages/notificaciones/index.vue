<script setup lang="ts">
import { useNotificaciones } from '~/composables/domain/useNotificaciones'
import { UButton } from '#components'
import DataTable from '~/components/ui/DataTable.vue'

const { notificaciones, loading, error, fetch, marcarComoLeida } = useNotificaciones()
const formateo = useFormatters()
const toast = useToast()

async function cargar() {
  await fetch({ page: 1, limit: 100 })
}
cargar()

async function leer(row: Record<string, unknown>) {
  try {
    await marcarComoLeida(Number(row.id))
    toast.add({ title: 'Notificación marcada como leída', color: 'success' })
  } catch {
    toast.add({ title: 'No se pudo marcar la notificación', color: 'error' })
  }
}

const columns = [
  { accessorKey: 'id', header: 'ID', sorted: true },
  {
    header: 'Estado',
    cell: (row: Record<string, unknown>) => row.leida ? 'Leída' : 'Sin leer'
  },
  { accessorKey: 'titulo', header: 'Título' },
  { accessorKey: 'mensaje', header: 'Mensaje' },
  {
    header: 'Fecha',
    cell: (row: Record<string, unknown>) => formateo.formatoFecha(String(row.fecha ?? '').slice(0, 10))
  },
  {
    header: 'Acciones',
    component: UButton,
    componentProps: (row: Record<string, unknown>) => ({
      icon: 'i-lucide-check',
      color: 'neutral',
      variant: 'ghost',
      label: 'Marcar leída',
      disabled: Boolean(row.leida),
      onClick: () => leer(row)
    })
  }
]
</script>

<template>
  <div class="p-6 space-y-4">
    <UiPageHeader
      titulo="Notificaciones"
      descripcion="Bandeja de notificaciones internas del sistema (RF-023)."
      icono="i-lucide-bell"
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

    <DataTable
      titulo="Bandeja de notificaciones"
      :data="notificaciones as Record<string, unknown>[]"
      :columns="columns"
      :loading="loading"
      :error="error"
      :llamar-datos="() => cargar()"
      exportar-nombre="notificaciones"
      @retry="cargar"
    />
  </div>
</template>
