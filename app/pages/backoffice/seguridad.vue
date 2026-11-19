<script setup lang="ts">
import type { Auditoria } from '#shared/types/auditoria'
import type { RespuestaPaginada } from '#shared/types/paginacion'
import {
  getAuditoriaBackoffice,
  getEventosSeguridad
} from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const lista = ref<RespuestaPaginada<Auditoria> | null>(null)
const eventos = ref<Record<string, number> | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const paginaActual = ref(1)
const porPagina = ref(15)

const filtroEvento = ref<string | undefined>(undefined)
const filtroTabla = ref('')
const filtroResultado = ref<string | undefined>(undefined)
const buscar = ref('')

async function cargar() {
  loading.value = true
  error.value = null
  try {
    const [a, e] = await Promise.all([
      getAuditoriaBackoffice({
        page: paginaActual.value,
        limit: porPagina.value,
        evento: filtroEvento.value,
        tabla_afectada: filtroTabla.value || undefined,
        resultado: filtroResultado.value,
        q: buscar.value || undefined
      }),
      getEventosSeguridad()
    ])
    lista.value = a
    eventos.value = e
  } catch (err) {
    error.value = (err as { detail: string }).detail || 'No se pudo cargar la auditoría'
  } finally {
    loading.value = false
  }
}

cargar()

const etiquetasEvento: Record<string, string> = {
  sesiones: 'Sesiones',
  usuarios: 'Usuarios',
  sesion_admin: 'Acciones de administrador'
}

function formatearFecha(valor: string) {
  return new Date(valor).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  })
}

const eventosResumen = computed(() => {
  if (!eventos.value) return []
  return Object.entries(eventos.value)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
})
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader
      titulo="Seguridad"
      descripcion="Auditoría avanzada, accesos y eventos de la plataforma."
      icono="i-lucide-shield-check"
    />

    <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
      <div
        v-for="[tipo, conteo] in eventosResumen"
        :key="tipo"
        class="rounded-xl border border-black/5 dark:border-white/10 bg-white dark:bg-gray-900/70 p-3"
      >
        <p class="text-xs text-gray-500 truncate">
          {{ tipo }}
        </p>
        <p class="text-lg font-bold tabular-nums mt-1">
          {{ conteo }}
        </p>
      </div>
    </div>

    <div class="flex flex-wrap gap-3">
      <UInput
        v-model="buscar"
        placeholder="Buscar descripción, request-id..."
        icon="i-lucide-search"
        class="w-72"
        @keydown.enter="paginaActual = 1; cargar()"
      />
      <USelect
        v-model="filtroEvento"
        placeholder="Tipo de evento"
        class="w-52"
        :items="[
          { label: 'Sesiones', value: 'sesiones' },
          { label: 'Usuarios', value: 'usuarios' },
          { label: 'Acciones admin', value: 'sesion_admin' }
        ]"
        @update:model-value="paginaActual = 1; cargar()"
      />
      <UInput
        v-model="filtroTabla"
        placeholder="Tabla (ej. usuarios)"
        icon="i-lucide-table"
        class="w-44"
        @keydown.enter="paginaActual = 1; cargar()"
      />
      <USelect
        v-model="filtroResultado"
        placeholder="Resultado"
        class="w-36"
        :items="[
          { label: 'OK', value: 'ok' },
          { label: 'Fallido', value: 'fallido' }
        ]"
        @update:model-value="paginaActual = 1; cargar()"
      />
      <UButton
        label="Buscar"
        icon="i-lucide-search"
        color="primary"
        variant="outline"
        @click="paginaActual = 1; cargar()"
      />
    </div>

    <USkeleton
      v-if="loading"
      class="h-96 rounded-xl"
    />

    <UAlert
      v-else-if="error"
      color="error"
      title="Error"
      :description="error"
    >
      <template #footer>
        <UButton
          label="Reintentar"
          color="error"
          variant="outline"
          size="xs"
          @click="cargar"
        />
      </template>
    </UAlert>

    <UCard v-else>
      <UiResponsiveTable
        sticky
        :data="lista?.items ?? []"
        :columns="[
          { accessorKey: 'fecha', header: 'Fecha', cell: ({ row }) => formatearFecha(String((row.original as Auditoria).fecha)) },
          { accessorKey: 'tipo_operacion', header: 'Operación' },
          { accessorKey: 'tabla_afectada', header: 'Tabla' },
          { accessorKey: 'usuario_id', header: 'Usuario' },
          { accessorKey: 'descripcion', header: 'Descripción', cell: ({ row }) => row.original.descripcion ?? '—' },
          { accessorKey: 'resultado', header: 'Resultado' },
          { accessorKey: 'ip_address', header: 'IP' },
          { accessorKey: 'request_id', header: 'Request ID', cell: ({ row }) => row.original.request_id ? String(row.original.request_id).slice(0, 8) : '—' }
        ]"
      >
        <template #resultado-cell="{ row }">
          <UBadge
            :color="row.original.resultado === 'fallido' ? 'error' : row.original.resultado === 'ok' ? 'success' : 'neutral'"
            variant="subtle"
          >
            {{ row.original.resultado ?? '—' }}
          </UBadge>
        </template>
      </UiResponsiveTable>

      <div
        v-if="lista && lista.pages > 1"
        class="flex justify-center gap-2 mt-4"
      >
        <UButton
          label="Anterior"
          color="neutral"
          variant="outline"
          :disabled="paginaActual <= 1"
          @click="paginaActual--; cargar()"
        />
        <span class="text-sm text-gray-500 py-2">
          Página {{ lista.page }} de {{ lista.pages }}
        </span>
        <UButton
          label="Siguiente"
          color="neutral"
          variant="outline"
          :disabled="paginaActual >= (lista?.pages ?? 1)"
          @click="paginaActual++; cargar()"
        />
      </div>

      <UiEmptyState
        v-if="!loading && !error && (lista?.items.length ?? 0) === 0"
        icono="i-lucide-shield-check"
        titulo="Sin eventos"
        descripcion="No hay registros de auditoría con los filtros aplicados."
      />
    </UCard>

    <p class="text-xs text-gray-500">
      Filtros por tipo: {{ Object.entries(etiquetasEvento).map(([k, v]) => `${v} (${k})`).join(' · ') }}
    </p>
  </div>
</template>
