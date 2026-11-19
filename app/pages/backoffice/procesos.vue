<script setup lang="ts">
import type { RespuestaPaginada } from '#shared/types/paginacion'
import type { EjecucionProceso, EstadoEjecucion, Proceso } from '#shared/types/backoffice'
import {
  cancelarProceso,
  ejecutarProceso,
  getEjecuciones,
  getProcesos,
  reintentarEjecucion
} from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const toast = useToast()

const procesos = ref<Proceso[]>([])
const ejecuciones = ref<RespuestaPaginada<EjecucionProceso> | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const paginaActual = ref(1)
const porPagina = ref(8)
const filtroTarea = ref<string | undefined>(undefined)
const filtroEstado = ref<string | undefined>(undefined)
const accionando = ref<string | null>(null)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    const [p, e] = await Promise.all([
      getProcesos(),
      getEjecuciones({
        page: paginaActual.value,
        limit: porPagina.value,
        tarea: filtroTarea.value,
        estado: filtroEstado.value
      })
    ])
    procesos.value = p
    ejecuciones.value = e
  } catch (err) {
    error.value = (err as { detail: string }).detail || 'No se pudieron cargar los procesos'
  } finally {
    loading.value = false
  }
}

cargar()

const etiquetasEstado: Record<EstadoEjecucion, string> = {
  pendiente: 'Pendiente',
  en_ejecucion: 'En ejecución',
  completado: 'Completado',
  fallido: 'Fallido',
  cancelado: 'Cancelado'
}

const colorEstado: Record<EstadoEjecucion, 'success' | 'error' | 'warning' | 'neutral' | 'info'> = {
  pendiente: 'neutral',
  en_ejecucion: 'info',
  completado: 'success',
  fallido: 'error',
  cancelado: 'neutral'
}

function formatearFecha(valor: string | null) {
  if (!valor) return '—'
  return new Date(valor).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  })
}

async function ejecutar(proceso: Proceso) {
  accionando.value = proceso.id
  try {
    await ejecutarProceso(proceso.id)
    toast.add({ title: `Ejecución de "${proceso.id}" agendada`, color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo ejecutar', color: 'error' })
  } finally {
    accionando.value = null
  }
}

async function cancelar(proceso: Proceso) {
  accionando.value = proceso.id
  try {
    await cancelarProceso(proceso.id)
    toast.add({ title: `"${proceso.id}" pausado`, color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo pausar', color: 'error' })
  } finally {
    accionando.value = null
  }
}

async function reintentar(fila: EjecucionProceso) {
  accionando.value = `ej-${fila.id}`
  try {
    await reintentarEjecucion(fila.id)
    toast.add({ title: 'Reintento agendado', color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo reintentar', color: 'error' })
  } finally {
    accionando.value = null
  }
}

const tareas = computed(() => [...new Set(ejecuciones.value?.items.map(e => e.tarea) ?? [])])
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader
      titulo="Procesos"
      descripcion="Trabajos programados del sistema y su historial de ejecuciones."
      icono="i-lucide-cog"
    >
      <template #actions>
        <UButton
          label="Actualizar"
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          :loading="loading"
          @click="cargar"
        />
      </template>
    </UiPageHeader>

    <USkeleton
      v-if="loading"
      class="h-80 rounded-xl"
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

    <template v-else>
      <UCard>
        <template #header>
          <h2 class="font-semibold">
            Programación
          </h2>
        </template>
        <UiResponsiveTable
          :data="procesos"
          :columns="[
            { accessorKey: 'id', header: 'Proceso' },
            { accessorKey: 'trigger', header: 'Programación' },
            { accessorKey: 'proxima_ejecucion', header: 'Próxima', cell: ({ row }) => formatearFecha((row.original as Proceso).proxima_ejecucion) },
            { accessorKey: 'estado', header: 'Estado', cell: ({ row }) => row.original.estado === 'activo' ? 'Activo' : 'Pausado' },
            { accessorKey: 'ultima_ejecucion', header: 'Última', cell: ({ row }) => { const e = (row.original as Proceso).ultima_ejecucion; return e ? (etiquetasEstado[e] ?? e) : '—' } },
            { accessorKey: 'acciones', header: 'Acciones' }
          ]"
        >
          <template #estado-cell="{ row }">
            <UBadge
              :color="row.original.estado === 'activo' ? 'success' : 'neutral'"
              variant="subtle"
            >
              {{ row.original.estado === 'activo' ? 'Activo' : 'Pausado' }}
            </UBadge>
          </template>
          <template #acciones-cell="{ row }">
            <div
              v-if="row.original.administrable"
              class="flex gap-1"
            >
              <UButton
                icon="i-lucide-play"
                color="success"
                variant="ghost"
                size="xs"
                title="Ejecutar ahora"
                :loading="accionando === row.original.id"
                :disabled="row.original.en_ejecucion"
                @click="ejecutar(row.original)"
              />
              <UButton
                v-if="row.original.estado === 'activo'"
                icon="i-lucide-pause"
                color="warning"
                variant="ghost"
                size="xs"
                title="Pausar programación"
                :loading="accionando === row.original.id"
                @click="cancelar(row.original)"
              />
            </div>
            <span
              v-else
              class="text-xs text-gray-400"
            >—</span>
          </template>
        </UiResponsiveTable>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="font-semibold">
              Historial de ejecuciones
            </h2>
            <div class="flex gap-2">
              <USelect
                v-model="filtroTarea"
                placeholder="Tarea"
                class="w-56"
                :items="tareas.map(t => ({ label: t, value: t }))"
                @update:model-value="paginaActual = 1; cargar()"
              />
              <USelect
                v-model="filtroEstado"
                placeholder="Estado"
                class="w-44"
                :items="[
                  { label: 'Pendiente', value: 'pendiente' },
                  { label: 'En ejecución', value: 'en_ejecucion' },
                  { label: 'Completado', value: 'completado' },
                  { label: 'Fallido', value: 'fallido' },
                  { label: 'Cancelado', value: 'cancelado' }
                ]"
                @update:model-value="paginaActual = 1; cargar()"
              />
            </div>
          </div>
        </template>

        <UiResponsiveTable
          :data="ejecuciones?.items ?? []"
          :columns="[
            { accessorKey: 'id', header: '#' },
            { accessorKey: 'tarea', header: 'Tarea' },
            { accessorKey: 'origen', header: 'Origen' },
            { accessorKey: 'estado', header: 'Estado' },
            { accessorKey: 'intentos', header: 'Intentos' },
            { accessorKey: 'duracion_ms', header: 'Duración', cell: ({ row }) => { const d = (row.original as EjecucionProceso).duracion_ms; return d != null ? `${d} ms` : '—' } },
            { accessorKey: 'fecha_solicitud', header: 'Solicitado', cell: ({ row }) => formatearFecha((row.original as EjecucionProceso).fecha_solicitud) },
            { accessorKey: 'acciones', header: 'Acciones' }
          ]"
        >
          <template #estado-cell="{ row }">
            <UBadge
              :color="colorEstado[row.original.estado as EstadoEjecucion] ?? 'neutral'"
              variant="subtle"
            >
              {{ etiquetasEstado[row.original.estado as EstadoEjecucion] ?? row.original.estado }}
            </UBadge>
          </template>
          <template #acciones-cell="{ row }">
            <div class="flex gap-1">
              <UButton
                v-if="row.original.estado === 'fallido'"
                icon="i-lucide-rotate-cw"
                color="warning"
                variant="ghost"
                size="xs"
                title="Reintentar"
                :loading="accionando === `ej-${row.original.id}`"
                @click="reintentar(row.original)"
              />
              <UTooltip
                v-if="row.original.error_mensaje"
                :text="row.original.error_mensaje"
              >
                <UIcon
                  name="i-lucide-info"
                  class="w-4 h-4 text-gray-400"
                />
              </UTooltip>
            </div>
          </template>
        </UiResponsiveTable>

        <div
          v-if="ejecuciones && ejecuciones.pages > 1"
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
            Página {{ ejecuciones.page }} de {{ ejecuciones.pages }}
          </span>
          <UButton
            label="Siguiente"
            color="neutral"
            variant="outline"
            :disabled="paginaActual >= (ejecuciones?.pages ?? 1)"
            @click="paginaActual++; cargar()"
          />
        </div>
      </UCard>
    </template>
  </div>
</template>
