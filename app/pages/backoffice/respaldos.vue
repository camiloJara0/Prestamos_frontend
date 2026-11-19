<script setup lang="ts">
import type { RespaldosRespuesta } from '#shared/types/backoffice'
import { crearRespaldo, getRespaldos } from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const toast = useToast()

const respaldos = ref<RespaldosRespuesta | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const creando = ref(false)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    respaldos.value = await getRespaldos()
  } catch (e) {
    error.value = (e as { detail: string }).detail || 'No se pudieron cargar los respaldos'
  } finally {
    loading.value = false
  }
}

cargar()

async function crear() {
  creando.value = true
  try {
    await crearRespaldo()
    toast.add({ title: 'Respaldo agendado (se ejecuta en segundo plano)', color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo agendar el respaldo', color: 'error' })
  } finally {
    creando.value = false
  }
}

function formatearFecha(valor: string) {
  return new Date(valor).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  })
}

function formatearTamano(bytes: number) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

const colorUltimo = computed(() => {
  switch (respaldos.value?.ultimo_estado) {
    case 'completado': return 'success'
    case 'fallido': return 'error'
    case 'en_ejecucion': return 'info'
    default: return 'neutral'
  }
})
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader
      titulo="Respaldos"
      descripcion="Copias de seguridad de la base de datos."
      icono="i-lucide-database-backup"
    >
      <template #actions>
        <UButton
          label="Crear respaldo ahora"
          icon="i-lucide-plus"
          color="primary"
          :loading="creando"
          @click="crear"
        />
      </template>
    </UiPageHeader>

    <USkeleton
      v-if="loading"
      class="h-64 rounded-xl"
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

    <template v-else-if="respaldos">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <UiStatCard
          titulo="Archivos"
          :valor="String(respaldos.items.length)"
          icono="i-lucide-archive"
          color="primary"
          :footer="`Retención: ${respaldos.retencion_dias} días`"
        />
        <UiStatCard
          titulo="Último respaldo"
          :valor="respaldos.ultimo_estado ?? 'Nunca'"
          icono="i-lucide-clock"
          :color="colorUltimo"
          :footer="respaldos.ultimo_fin ? formatearFecha(respaldos.ultimo_fin) : 'Sin ejecuciones registradas'"
        />
        <UiStatCard
          titulo="Directorio"
          :valor="respaldos.directorio.split(/[\\/]/).slice(-1)[0] || '—'"
          icono="i-lucide-folder"
          color="info"
          :footer="respaldos.directorio"
        />
      </div>

      <p
        v-if="respaldos.ultimo_resultado"
        class="text-sm text-gray-500"
      >
        Último resultado: {{ respaldos.ultimo_resultado }}
      </p>

      <UCard>
        <template #header>
          <h2 class="font-semibold">
            Archivos generados
          </h2>
        </template>

        <UiResponsiveTable
          :data="respaldos.items"
          :columns="[
            { accessorKey: 'nombre', header: 'Archivo' },
            { accessorKey: 'fecha', header: 'Fecha', cell: ({ row }) => formatearFecha((row.original as RespaldosRespuesta['items'][number]).fecha) },
            { accessorKey: 'tamano_bytes', header: 'Tamaño', cell: ({ row }) => formatearTamano((row.original as RespaldosRespuesta['items'][number]).tamano_bytes) }
          ]"
        />

        <UiEmptyState
          v-if="respaldos.items.length === 0"
          icono="i-lucide-database-backup"
          titulo="Sin respaldos"
          descripcion="Todavía no se ha generado ningún archivo de respaldo."
        />
      </UCard>
    </template>
  </div>
</template>
