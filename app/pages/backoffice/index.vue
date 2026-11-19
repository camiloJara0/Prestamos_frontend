<script setup lang="ts">
import type { Infraestructura, ResumenDashboard, SerieMetricas } from '#shared/types/backoffice'
import { getDashboard, getInfraestructura, getSerie } from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const toast = useToast()
const { formatoFecha } = useFormatters()

const resumen = ref<ResumenDashboard | null>(null)
const serie = ref<SerieMetricas | null>(null)
const infra = ref<Infraestructura | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    const [r, s, i] = await Promise.all([
      getDashboard(),
      getSerie({ metrica: 'peticiones', granularidad: 'dia', dias: 7 }),
      getInfraestructura()
    ])
    resumen.value = r
    serie.value = s
    infra.value = i
  } catch (e) {
    error.value = (e as { detail: string }).detail || 'No se pudo cargar el dashboard'
    toast.add({ title: 'Error al cargar el dashboard', color: 'error' })
  } finally {
    loading.value = false
  }
}

cargar()

const maxSerie = computed(() =>
  Math.max(1, ...(serie.value?.puntos.map(p => p.valor) ?? [1]))
)

const minutosUptime = computed(() => {
  const seg = resumen.value?.uptime_segundos ?? 0
  return `${Math.floor(seg / 60)} min`
})

const etiquetasProceso: Record<string, string> = {
  pendiente: 'Pendientes',
  en_ejecucion: 'En ejecución',
  completado: 'Completados',
  fallido: 'Fallidos',
  cancelado: 'Cancelados'
}

const estadoServicio: Record<string, string> = {
  ok: 'OK',
  degradado: 'Degradado',
  desconocido: 'Desconocido'
}
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader
      titulo="Dashboard"
      descripcion="Estado global de la plataforma en tiempo real."
      icono="i-lucide-layout-dashboard"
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

    <template v-else-if="resumen">
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <UiStatCard
          titulo="Usuarios"
          :valor="String(resumen.usuarios_total)"
          icono="i-lucide-users"
          color="primary"
          :footer="`${resumen.usuarios_activos} activos · ${resumen.usuarios_inactivos} inactivos`"
        />
        <UiStatCard
          titulo="Clientes"
          :valor="String(resumen.clientes)"
          icono="i-lucide-contact"
          color="success"
          :footer="`${resumen.empresas} empresas (prestamistas)`"
        />
        <UiStatCard
          titulo="Errores abiertos"
          :valor="String(resumen.errores_abiertos)"
          icono="i-lucide-bug"
          :color="resumen.errores_abiertos > 0 ? 'error' : 'neutral'"
          :footer="`${resumen.errores_7d} ocurrencias en 7 días`"
        />
        <UiStatCard
          titulo="Peticiones hoy"
          :valor="String(resumen.peticiones_hoy)"
          icono="i-lucide-activity"
          color="info"
          :footer="resumen.latencia_promedio_ms !== null
            ? `Latencia promedio ${resumen.latencia_promedio_ms} ms`
            : 'Sin métricas aún'"
        />
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <UCard class="lg:col-span-2">
          <template #header>
            <div class="flex items-center justify-between">
              <h2 class="font-semibold">
                Peticiones (7 días)
              </h2>
              <span class="text-xs text-gray-500">
                v{{ resumen.version }} · uptime {{ minutosUptime }}
              </span>
            </div>
          </template>

          <div
            v-if="serie && serie.puntos.length"
            class="flex items-end gap-2 h-40"
          >
            <div
              v-for="punto in serie.puntos"
              :key="punto.fecha"
              class="flex-1 flex flex-col items-center gap-1 min-w-0"
            >
              <span class="text-[10px] text-gray-500 tabular-nums">{{ punto.valor }}</span>
              <div
                class="w-full rounded-t-md bg-primary/70 hover:bg-primary transition-all"
                :style="{ height: `${Math.max(6, (punto.valor / maxSerie) * 100)}%` }"
                :title="`${punto.fecha}: ${punto.valor}`"
              />
              <span class="text-[10px] text-gray-500 truncate w-full text-center">
                {{ punto.fecha.slice(5) }}
              </span>
            </div>
          </div>
          <UiEmptyState
            v-else
            icono="i-lucide-bar-chart-2"
            titulo="Sin datos"
            descripcion="Aún no hay métricas registradas para este rango."
          />
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold">
              Procesos
            </h2>
          </template>
          <ul class="space-y-2">
            <li
              v-for="(valor, clave) in resumen.procesos"
              :key="clave"
              class="flex items-center justify-between text-sm"
            >
              <span class="text-gray-500">{{ etiquetasProceso[clave] ?? clave }}</span>
              <span
                class="font-semibold tabular-nums"
                :class="clave === 'fallido' && valor > 0 ? 'text-error' : ''"
              >{{ valor }}</span>
            </li>
          </ul>
          <p class="text-xs text-gray-500 mt-4">
            Último respaldo:
            <span class="text-gray-400">{{ resumen.ultimo_respaldo ?? 'nunca' }}</span>
          </p>
        </UCard>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <UCard>
          <template #header>
            <h2 class="font-semibold">
              Servicios
            </h2>
          </template>
          <ul
            v-if="infra"
            class="space-y-2"
          >
            <li
              v-for="servicio in infra.servicios"
              :key="servicio.nombre"
              class="flex items-center justify-between text-sm gap-3"
            >
              <div class="min-w-0">
                <p class="font-medium capitalize">
                  {{ servicio.nombre }}
                </p>
                <p class="text-xs text-gray-500 truncate">
                  {{ servicio.detalle }}
                </p>
              </div>
              <UBadge
                :color="servicio.estado === 'ok' ? 'success' : servicio.estado === 'degradado' ? 'warning' : 'neutral'"
                variant="subtle"
              >
                {{ estadoServicio[servicio.estado] ?? servicio.estado }}
              </UBadge>
            </li>
          </ul>
          <p
            v-if="infra"
            class="text-xs text-gray-500 mt-4"
          >
            Disco libre: {{ (infra.disco_libre_bytes / 1024 ** 3).toFixed(1) }} GB ·
            respaldos: {{ infra.respaldos_cantidad }} (retención {{ infra.retencion }} días)
          </p>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold">
              Última actividad
            </h2>
          </template>
          <ul
            v-if="resumen.ultima_actividad.length"
            class="space-y-2"
          >
            <li
              v-for="evento in resumen.ultima_actividad"
              :key="evento.id"
              class="flex items-start justify-between gap-3 text-sm"
            >
              <div class="min-w-0">
                <p class="font-medium truncate">
                  {{ evento.tipo_operacion }}
                </p>
                <p class="text-xs text-gray-500 truncate">
                  {{ evento.descripcion ?? evento.tabla_afectada }}
                </p>
              </div>
              <span class="text-xs text-gray-500 whitespace-nowrap">
                {{ evento.fecha ? formatoFecha(evento.fecha) : '' }}
              </span>
            </li>
          </ul>
          <UiEmptyState
            v-else
            icono="i-lucide-history"
            titulo="Sin actividad"
            descripcion="Todavía no hay eventos de auditoría."
          />
        </UCard>
      </div>
    </template>
  </div>
</template>
