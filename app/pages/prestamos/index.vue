<script setup lang="ts">
import type { EstadoPrestamo } from '#shared/types/prestamo'
import { usePrestamos } from '~/composables/domain/usePrestamos'
import { UiEstadoBadge, UButton } from '#components'
import DataTable from '~/components/ui/DataTable.vue'
import PrestamoModalCrear from '~/components/prestamos/PrestamoModalCrear.vue'

definePageMeta({
  middleware: 'auth'
})

const { prestamos, loading, error, filtros, fetch, setFiltros } = usePrestamos()
const router = useRouter()

const formateo = useFormatters()

const estadoSeleccionado = ref<string>('activo')
const busqueda = ref('')
const fechaDesde = ref('')
const fechaHasta = ref('')
const crearAbierto = ref(false)
const importarAbierto = ref(false)

async function aplicarFiltros() {
  setFiltros({
    estado: (estadoSeleccionado.value === 'todos' ? 'todos' : estadoSeleccionado.value) as EstadoPrestamo | 'todos',
    busqueda: busqueda.value || undefined,
    fecha_desde: fechaDesde.value || undefined,
    fecha_hasta: fechaHasta.value || undefined,
    page: 1,
    limit: 50
  })
  await fetch()
}

function limpiarFiltros() {
  estadoSeleccionado.value = 'activo'
  busqueda.value = ''
  fechaDesde.value = ''
  fechaHasta.value = ''
  aplicarFiltros()
}

async function inicializar() {
  await fetch()
}
inicializar()

async function cargarMas() {
  setFiltros({ page: (filtros.value.page ?? 1) + 1 })
  await fetch(filtros.value, { anexar: true })
}

function verDetalle(prestamoId: number) {
  router.push(`/prestamos/${prestamoId}`)
}

function despuesDeCrear(prestamoId: number) {
  router.push(`/prestamos/${prestamoId}`)
}

const columns = [
  { accessorKey: 'id', header: 'ID', sorted: true },
  {
    header: 'Cliente',
    cell: (row: Record<string, unknown>) => `#${String(row.cliente_id ?? '')}`
  },
  {
    header: 'Fecha',
    cell: (row: Record<string, unknown>) => formateo.formatoFecha(String(row.fecha_prestamo))
  },
  {
    header: 'Capital',
    cell: (row: Record<string, unknown>) => formateo.formatoMoneda(Number(row.capital_prestado))
  },
  {
    header: 'Monto total',
    cell: (row: Record<string, unknown>) => formateo.formatoMoneda(Number(row.monto_total))
  },
  {
    header: 'Saldo',
    cell: (row: Record<string, unknown>) => formateo.formatoMoneda(Number(row.saldo_pendiente))
  },
  {
    header: 'Cuota',
    cell: (row: Record<string, unknown>) => formateo.formatoMoneda(Number(row.valor_cuota))
  },
  {
    header: 'N° cuotas',
    accessorKey: 'numero_cuotas'
  },
  {
    header: 'Estado',
    component: UiEstadoBadge,
    componentProps: (row: Record<string, unknown>) => ({ entidad: 'prestamo', estado: String(row.estado ?? '') })
  },
  {
    header: 'Ver',
    component: UButton,
    componentProps: (row: Record<string, unknown>) => ({
      icon: 'i-lucide-eye',
      size: 'xs',
      color: 'primary',
      variant: 'ghost',
      label: 'Detalle',
      onClick: () => verDetalle(Number(row.id))
    })
  }
]

const filtroGlobal = (row: Record<string, unknown>, termino: string) => {
  return String(row.id ?? '').includes(termino)
    || String(row.cliente_id ?? '').includes(termino)
}
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4">
    <UiPageHeader
      titulo="Préstamos"
      descripcion="Listado de préstamos con filtros."
      icono="i-lucide-hand-coins"
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-file-up"
          @click="() => { importarAbierto = true }"
        >
          Importar
        </UButton>
        <UButton
          color="primary"
          icon="i-lucide-plus"
          @click="() => { crearAbierto = true }"
        >
          Nuevo préstamo
        </UButton>
      </template>
    </UiPageHeader>

    <UCard>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <UFormField label="Estado">
          <USelect
            v-model="estadoSeleccionado"
            :items="[
              { label: 'Todos', value: 'todos' },
              { label: 'Activo', value: 'activo' },
              { label: 'Pagado', value: 'pagado' },
              { label: 'Perdido', value: 'perdido' },
              { label: 'Renovado', value: 'renovado' }
            ]"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Búsqueda">
          <UInput
            v-model="busqueda"
            placeholder="Nombre o cédula"
            icon="i-lucide-search"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Desde">
          <UInput
            v-model="fechaDesde"
            type="date"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Hasta">
          <UInput
            v-model="fechaHasta"
            type="date"
            class="w-full"
          />
        </UFormField>
        <div class="flex items-end gap-2">
          <UButton
            color="primary"
            icon="i-lucide-search"
            @click="aplicarFiltros"
          >
            Filtrar
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-x"
            @click="limpiarFiltros"
          >
            Limpiar
          </UButton>
        </div>
      </div>
    </UCard>

    <DataTable
      titulo="Resultados"
      :data="prestamos as unknown as Record<string, unknown>[]"
      :columns="columns"
      :loading="loading"
      :error="error"
      :filtro-global="filtroGlobal"
      :llamar-datos="() => fetch()"
      exportar-nombre="prestamos"
      @retry="fetch"
    />

    <div class="text-center">
      <UButton
        v-if="prestamos.length"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-down"
        label="Cargar más"
        @click="cargarMas"
      />
    </div>

    <PrestamoModalCrear
      :open="crearAbierto"
      @update:open="crearAbierto = $event"
      @creado="despuesDeCrear"
    />

    <AppImportarModal
      :open="importarAbierto"
      entidad="prestamos"
      @update:open="importarAbierto = $event"
      @importado="fetch"
    />
  </div>
</template>
