<script setup lang="ts">
import type { OutboxItem } from '~/services/db/db'
import type { RegistroSyncLog } from '~/services/db/sync'
import { getPendientes, marcarFailed } from '~/services/db/outbox'
import { limpiarSyncLog, obtenerSyncLog } from '~/services/db/sync'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const toast = useToast()
const syncStore = useSyncStore()
const tab = ref<'cola' | 'historial'>('cola')
const items = ref<OutboxItem[]>([])
const historial = ref<RegistroSyncLog[]>([])
const cargando = ref(false)
const procesando = ref(false)

const ETIQUETAS_OPERACION: Record<string, string> = {
  crear_cliente: 'Crear cliente',
  crear_prestamo: 'Crear préstamo',
  crear_pago: 'Registrar pago'
}

function etiquetaOperacion(tipo: string): string {
  return ETIQUETAS_OPERACION[tipo] ?? tipo
}

function colorResultado(resultado: string): 'success' | 'error' | 'warning' | 'neutral' {
  if (resultado === 'exitoso') return 'success'
  if (resultado === 'error') return 'error'
  if (resultado === 'pendiente') return 'warning'
  return 'neutral'
}

async function cargar() {
  cargando.value = true
  try {
    items.value = await getPendientes()
    historial.value = await obtenerSyncLog(50)
  } finally {
    cargando.value = false
  }
}

watch(() => props.open, (val) => {
  if (val) {
    cargar()
    syncStore.refrescarPendientes()
  }
})

async function sincronizarAhora() {
  procesando.value = true
  try {
    const resumen = await syncStore.sincronizar()
    if (resumen) {
      toast.add({
        title: 'Sincronización completada',
        description: `${resumen.exitosos} enviados · ${resumen.fallidos} fallidos · ${resumen.conflictos} conflictos`,
        color: resumen.fallidos + resumen.conflictos > 0 ? 'warning' : 'success'
      })
    }
    await cargar()
  } finally {
    procesando.value = false
  }
}

async function descartar(id: string) {
  await marcarFailed(id, 'Descartado por el usuario')
  toast.add({ title: 'Operación descartada', color: 'warning' })
  await cargar()
  await syncStore.refrescarPendientes()
}

async function limpiarHistorial() {
  await limpiarSyncLog(0)
  toast.add({ title: 'Historial de sincronización limpiado', color: 'neutral' })
  await cargar()
}
</script>

<template>
  <UModal
    :open="open"
    title="Sincronización"
    :ui="{ content: 'max-w-lg' }"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <UTabs
        v-model="tab"
        :items="[
          { label: `Cola (${items.length})`, value: 'cola', slot: 'cola' },
          { label: 'Historial', value: 'historial', slot: 'historial' }
        ]"
      >
        <template #cola>
          <div class="space-y-3 pt-3">
            <UButton
              v-if="syncStore.isOnline"
              block
              color="primary"
              icon="i-lucide-refresh-cw"
              label="Sincronizar ahora"
              :loading="procesando || syncStore.syncing"
              @click="sincronizarAhora"
            />
            <UAlert
              v-else
              icon="i-lucide-wifi-off"
              color="warning"
              variant="subtle"
              title="Sin conexión"
              description="Las operaciones se enviarán automáticamente al recuperar internet."
            />

            <div
              v-if="cargando"
              class="space-y-2"
            >
              <USkeleton
                v-for="i in 2"
                :key="i"
                class="h-14"
              />
            </div>
            <div
              v-else-if="!items.length"
              class="text-center py-6 text-gray-500"
            >
              No hay operaciones pendientes de sincronizar.
            </div>
            <div
              v-else
              class="space-y-3"
            >
              <div
                v-for="item in items"
                :key="item.id"
                class="flex items-start justify-between gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                <div class="min-w-0">
                  <p class="text-sm font-medium">
                    {{ etiquetaOperacion(item.tipo) }} — {{ new Date(item.createdAt).toLocaleString('es-CO') }}
                  </p>
                  <p class="text-xs text-gray-500 mt-1">
                    Intentos: {{ item.intentos }}
                    <span v-if="item.lastError"> · {{ item.lastError }}</span>
                  </p>
                </div>
                <div class="flex gap-1 shrink-0">
                  <UButton
                    icon="i-lucide-refresh-cw"
                    color="primary"
                    variant="ghost"
                    size="xs"
                    :loading="procesando"
                    aria-label="Reintentar"
                    @click="sincronizarAhora"
                  />
                  <UButton
                    icon="i-lucide-trash-2"
                    color="error"
                    variant="ghost"
                    size="xs"
                    aria-label="Descartar"
                    @click="descartar(item.id)"
                  />
                </div>
              </div>
            </div>
          </div>
        </template>

        <template #historial>
          <div class="space-y-3 pt-3">
            <div class="flex justify-end">
              <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                icon="i-lucide-eraser"
                label="Limpiar historial"
                @click="limpiarHistorial"
              />
            </div>
            <div
              v-if="cargando"
              class="space-y-2"
            >
              <USkeleton
                v-for="i in 3"
                :key="i"
                class="h-10"
              />
            </div>
            <div
              v-else-if="!historial.length"
              class="text-center py-6 text-gray-500"
            >
              No hay registros de sincronización todavía.
            </div>
            <div
              v-else
              class="space-y-2"
            >
              <div
                v-for="registro in historial"
                :key="registro.id"
                class="p-3 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-sm font-medium">
                      {{ etiquetaOperacion(registro.operacion) }}
                      <span class="text-gray-400">({{ registro.entidad }})</span>
                    </p>
                    <p class="text-xs text-gray-500 mt-0.5">
                      {{ new Date(registro.fecha).toLocaleString('es-CO') }} · Intentos: {{ registro.intentos }}
                    </p>
                    <p
                      v-if="registro.mensaje"
                      class="text-xs text-gray-600 dark:text-gray-400 mt-1 break-words"
                    >
                      {{ registro.mensaje }}
                    </p>
                  </div>
                  <UBadge
                    :color="colorResultado(registro.resultado)"
                    variant="subtle"
                    class="shrink-0"
                  >
                    {{ registro.resultado }}
                  </UBadge>
                </div>
              </div>
            </div>
          </div>
        </template>
      </UTabs>
    </template>
  </UModal>
</template>
