<script setup lang="ts">
import type { RespuestaPaginada } from '#shared/types/paginacion'
import type { ErrorApp, ErrorDetalle, EstadoError } from '#shared/types/backoffice'
import {
  actualizarError,
  getErrorDetalle,
  getErrores
} from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const toast = useToast()

const lista = ref<RespuestaPaginada<ErrorApp> | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const paginaActual = ref(1)
const porPagina = ref(10)

const filtroEstado = ref<string | undefined>(undefined)
const filtroOrigen = ref<string | undefined>(undefined)
const buscar = ref('')

const detalle = ref<ErrorDetalle | null>(null)
const detalleAbierto = ref(false)
const resolucion = ref('')
const enviando = ref(false)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    lista.value = await getErrores({
      page: paginaActual.value,
      limit: porPagina.value,
      estado: filtroEstado.value,
      origen: filtroOrigen.value,
      q: buscar.value || undefined
    })
  } catch (e) {
    error.value = (e as { detail: string }).detail || 'No se pudieron cargar los errores'
  } finally {
    loading.value = false
  }
}

cargar()

const etiquetasEstado: Record<EstadoError, string> = {
  abierto: 'Abierto',
  en_seguimiento: 'En seguimiento',
  resuelto: 'Resuelto',
  ignorado: 'Ignorado'
}

const colorEstado: Record<EstadoError, 'error' | 'warning' | 'success' | 'neutral'> = {
  abierto: 'error',
  en_seguimiento: 'warning',
  resuelto: 'success',
  ignorado: 'neutral'
}

function formatearFecha(valor: string | null) {
  if (!valor) return '—'
  return new Date(valor).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  })
}

async function abrirDetalle(fila: ErrorApp) {
  detalleAbierto.value = true
  detalle.value = null
  resolucion.value = fila.resolucion ?? ''
  try {
    detalle.value = await getErrorDetalle(fila.id)
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'Error al cargar', color: 'error' })
    detalleAbierto.value = false
  }
}

async function cambiarEstado(estado: EstadoError) {
  if (!detalle.value) return
  if (estado === 'resuelto' && resolucion.value.trim().length < 3) {
    toast.add({ title: 'Describe la resolución (mínimo 3 caracteres)', color: 'warning' })
    return
  }
  enviando.value = true
  try {
    const actualizado = await actualizarError(detalle.value.id, {
      estado,
      resolucion: resolucion.value.trim() || undefined
    })
    // PATCH devuelve ErrorOut (sin stack_trace/ip): se fusiona con el detalle.
    detalle.value = { ...detalle.value, ...actualizado }
    toast.add({ title: `Error marcado como ${etiquetasEstado[estado].toLowerCase()}`, color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo actualizar', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader
      titulo="Monitor de errores"
      descripcion="Errores agrupados por fingerprint (backend y frontend)."
      icono="i-lucide-bug"
    />

    <div class="flex flex-wrap gap-3">
      <UInput
        v-model="buscar"
        placeholder="Buscar mensaje, endpoint, request-id..."
        icon="i-lucide-search"
        class="w-72"
        @keydown.enter="paginaActual = 1; cargar()"
      />
      <USelect
        v-model="filtroEstado"
        placeholder="Estado"
        class="w-48"
        :items="[
          { label: 'Abierto', value: 'abierto' },
          { label: 'En seguimiento', value: 'en_seguimiento' },
          { label: 'Resuelto', value: 'resuelto' },
          { label: 'Ignorado', value: 'ignorado' }
        ]"
        @update:model-value="paginaActual = 1; cargar()"
      />
      <USelect
        v-model="filtroOrigen"
        placeholder="Origen"
        class="w-40"
        :items="[
          { label: 'Backend', value: 'backend' },
          { label: 'Frontend', value: 'frontend' }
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

    <UCard v-else>
      <UiResponsiveTable
        sticky
        :data="lista?.items ?? []"
        :columns="[
          { accessorKey: 'id', header: 'ID' },
          { accessorKey: 'origen', header: 'Origen' },
          { accessorKey: 'nivel', header: 'Nivel' },
          { accessorKey: 'tipo_exception', header: 'Tipo' },
          { accessorKey: 'mensaje', header: 'Mensaje', cell: ({ row }) => { const m = String((row.original as ErrorApp).mensaje ?? ''); return m.length > 70 ? `${m.slice(0, 70)}…` : m } },
          { accessorKey: 'ocurrencias', header: 'Veces' },
          { accessorKey: 'estado', header: 'Estado', cell: ({ row }) => etiquetasEstado[(row.original as ErrorApp).estado] ?? (row.original as ErrorApp).estado },
          { accessorKey: 'ultima_ocurrencia', header: 'Última', cell: ({ row }) => formatearFecha((row.original as ErrorApp).ultima_ocurrencia) },
          { accessorKey: 'acciones', header: 'Acciones' }
        ]"
      >
        <template #estado-cell="{ row }">
          <UBadge
            :color="colorEstado[row.original.estado as EstadoError] ?? 'neutral'"
            variant="subtle"
          >
            {{ etiquetasEstado[row.original.estado as EstadoError] ?? row.original.estado }}
          </UBadge>
        </template>
        <template #acciones-cell="{ row }">
          <UButton
            icon="i-lucide-eye"
            color="neutral"
            variant="ghost"
            size="xs"
            title="Ver detalle"
            @click="abrirDetalle(row.original)"
          />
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
        icono="i-lucide-bug"
        titulo="Sin errores"
        descripcion="No hay errores que coincidan con los filtros."
      />
    </UCard>

    <UModal
      :open="detalleAbierto"
      :ui="{ content: 'max-w-3xl' }"
      @update:open="detalleAbierto = $event"
    >
      <template #title>
        Error #{{ detalle?.id }}
      </template>
      <template #body>
        <USkeleton
          v-if="!detalle"
          class="h-48 rounded-lg"
        />
        <div
          v-else
          class="space-y-4 text-sm"
        >
          <div class="flex flex-wrap gap-2">
            <UBadge
              :color="colorEstado[detalle.estado]"
              variant="subtle"
            >
              {{ etiquetasEstado[detalle.estado] }}
            </UBadge>
            <UBadge
              color="neutral"
              variant="subtle"
            >
              {{ detalle.origen }}
            </UBadge>
            <UBadge
              :color="detalle.nivel === 'critico' ? 'error' : 'warning'"
              variant="subtle"
            >
              {{ detalle.nivel }}
            </UBadge>
            <UBadge
              color="neutral"
              variant="subtle"
            >
              ×{{ detalle.ocurrencias }}
            </UBadge>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-gray-500">
                Tipo
              </p>
              <p class="font-mono break-all">
                {{ detalle.tipo_exception }}
              </p>
            </div>
            <div>
              <p class="text-gray-500">
                Versión
              </p>
              <p>{{ detalle.version ?? '—' }}</p>
            </div>
            <div>
              <p class="text-gray-500">
                Endpoint
              </p>
              <p class="font-mono break-all">
                {{ detalle.metodo_http ?? '' }} {{ detalle.endpoint ?? '—' }}
                <span v-if="detalle.status_code">· HTTP {{ detalle.status_code }}</span>
              </p>
            </div>
            <div>
              <p class="text-gray-500">
                Componente
              </p>
              <p>{{ detalle.componente ?? '—' }}</p>
            </div>
            <div>
              <p class="text-gray-500">
                Primera / última
              </p>
              <p>{{ formatearFecha(detalle.primera_ocurrencia) }} → {{ formatearFecha(detalle.ultima_ocurrencia) }}</p>
            </div>
            <div>
              <p class="text-gray-500">
                Request ID
              </p>
              <p class="font-mono text-xs break-all">
                {{ detalle.request_id ?? '—' }}
              </p>
            </div>
          </div>

          <div>
            <p class="text-gray-500 mb-1">
              Mensaje
            </p>
            <p class="rounded-lg bg-gray-100 dark:bg-white/5 p-2.5 font-mono text-xs break-all whitespace-pre-wrap">
              {{ detalle.mensaje }}
            </p>
          </div>

          <div v-if="detalle.stack_trace">
            <p class="text-gray-500 mb-1">
              Stack trace
            </p>
            <pre class="rounded-lg bg-gray-100 dark:bg-white/5 p-2.5 text-xs overflow-x-auto max-h-56 whitespace-pre-wrap break-all">{{ detalle.stack_trace }}</pre>
          </div>

          <UFormField label="Resolución / notas">
            <UTextarea
              v-model="resolucion"
              class="w-full"
              :rows="2"
              placeholder="Qué se hizo para resolverlo..."
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex flex-wrap justify-end gap-2 w-full">
          <UButton
            label="En seguimiento"
            color="warning"
            variant="outline"
            size="sm"
            :loading="enviando"
            :disabled="detalle?.estado === 'en_seguimiento'"
            @click="cambiarEstado('en_seguimiento')"
          />
          <UButton
            label="Ignorar"
            color="neutral"
            variant="outline"
            size="sm"
            :loading="enviando"
            :disabled="detalle?.estado === 'ignorado'"
            @click="cambiarEstado('ignorado')"
          />
          <UButton
            label="Marcar resuelto"
            icon="i-lucide-check"
            color="success"
            size="sm"
            :loading="enviando"
            :disabled="detalle?.estado === 'resuelto'"
            @click="cambiarEstado('resuelto')"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
