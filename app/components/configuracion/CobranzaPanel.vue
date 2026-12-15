<script setup lang="ts">
import { getConfiguracion, actualizarConfiguracion } from '~/services/api/configuracion'

const toast = useToast()

const CLAVE = 'recordatorio_etapas'

type Etapa = { dias: number, canales: string[] }

const CANALES = [
  { value: 'whatsapp', label: 'WhatsApp', icon: 'i-simple-icons:whatsapp' },
  { value: 'push', label: 'Notificación', icon: 'i-lucide-bell' },
  { value: 'email', label: 'Correo', icon: 'i-lucide-mail' }
]

const loading = ref(false)
const guardando = ref(false)
const existe = ref(true)
const error = ref<string | null>(null)
const etapas = ref<Etapa[]>([])

function textoEtapa(dias: number): string {
  if (dias === 0) return 'El día del vencimiento'
  if (dias === 1) return '1 día después (ya vencida)'
  if (dias > 1) return `${dias} días después del vencimiento`
  if (dias === -1) return '1 día antes del vencimiento'
  return `${-dias} días antes del vencimiento`
}

async function cargar() {
  loading.value = true
  error.value = null
  try {
    const config = await getConfiguracion(CLAVE)
    existe.value = true
    let datos: Etapa[] | null = null
    try {
      datos = JSON.parse(config.valor)
    } catch {
      datos = null
    }
    etapas.value = Array.isArray(datos) && datos.length
      ? datos.map(e => ({
          dias: Number(e.dias ?? 0),
          canales: Array.isArray(e.canales) ? e.canales.filter(c => CANALES.some(x => x.value === c)) : ['whatsapp', 'push', 'email']
        }))
      : [
          { dias: -3, canales: ['whatsapp', 'push', 'email'] },
          { dias: -1, canales: ['whatsapp', 'push', 'email'] },
          { dias: 0, canales: ['whatsapp', 'push', 'email'] }
        ]
  } catch {
    existe.value = false
    error.value = 'No se pudo cargar la configuración de cobranza.'
  } finally {
    loading.value = false
  }
}
cargar()

function agregarEtapa() {
  if (etapas.value.length >= 10) return
  etapas.value.push({ dias: -5, canales: ['whatsapp'] })
}

function quitarEtapa(index: number) {
  etapas.value.splice(index, 1)
}

function toggleCanal(etapa: Etapa, canal: string) {
  const i = etapa.canales.indexOf(canal)
  if (i >= 0) etapa.canales.splice(i, 1)
  else etapa.canales.push(canal)
}

function construirJson(): string {
  return JSON.stringify(etapas.value.map(e => ({
    dias: Number(e.dias) || 0,
    canales: e.canales.length ? e.canales : ['whatsapp', 'push', 'email']
  })))
}

async function guardar() {
  if (!etapas.value.length) {
    toast.add({ title: 'Agrega al menos una etapa', color: 'error' })
    return
  }
  guardando.value = true
  try {
    await actualizarConfiguracion(CLAVE, construirJson())
    toast.add({ title: 'Cobranza guardada correctamente', color: 'success' })
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo guardar la cobranza', color: 'error' })
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <UAlert
      icon="i-lucide-bell-ring"
      color="info"
      title="Recordatorios por etapas"
      description="El cron diario envía avisos según estas etapas: días antes del vencimiento, el día mismo, o días después (cuota vencida). Cada etapa define sus canales."
    />

    <UAlert
      v-if="error"
      icon="i-lucide-alert-triangle"
      color="error"
      :title="error"
      :actions="[{ label: 'Reintentar', color: 'primary', variant: 'outline', onClick: cargar }]"
    />

    <USkeleton
      v-if="loading"
      class="h-64 rounded-xl"
    />

    <UCard v-else>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-timeline"
            class="text-primary size-5"
          />
          <div>
            <h3 class="font-bold">
              Línea de tiempo de recordatorios
            </h3>
            <p class="text-xs text-gray-500">
              Ordenadas como ocurren: antes → día del vencimiento → después.
            </p>
          </div>
        </div>
      </template>

      <div class="space-y-3">
        <div
          v-for="(etapa, i) in [...etapas].sort((a, b) => a.dias - b.dias)"
          :key="`${etapa.dias}-${i}`"
          class="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3"
        >
          <div class="flex items-center gap-2 min-w-40">
            <UBadge
              :color="etapa.dias < 0 ? 'info' : etapa.dias === 0 ? 'warning' : 'error'"
              variant="subtle"
              size="sm"
            >
              {{ etapa.dias < 0 ? `−${-etapa.dias}d` : etapa.dias === 0 ? 'hoy' : `+${etapa.dias}d` }}
            </UBadge>
            <span class="text-xs text-gray-500">
              {{ textoEtapa(etapa.dias) }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 flex-1">
            <UButton
              v-for="canal in CANALES"
              :key="canal.value"
              size="xs"
              :color="etapa.canales.includes(canal.value) ? 'primary' : 'neutral'"
              :variant="etapa.canales.includes(canal.value) ? 'soft' : 'ghost'"
              :icon="canal.icon"
              :label="canal.label"
              @click="toggleCanal(etapa, canal.value)"
            />
          </div>

          <UInput
            v-model.number="etapa.dias"
            type="number"
            :min="-30"
            :max="30"
            :step="1"
            size="xs"
            class="w-20"
            title="Días relativos al vencimiento (negativo = antes)"
          />

          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            size="xs"
            @click="quitarEtapa(etapas.indexOf(etapa))"
          />
        </div>
      </div>

      <template #footer>
        <div class="flex justify-between items-center">
          <UButton
            label="Agregar etapa"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
            size="sm"
            :disabled="etapas.length >= 10"
            @click="agregarEtapa"
          />
          <UButton
            label="Guardar cobranza"
            color="primary"
            icon="i-lucide-save"
            :loading="guardando"
            @click="guardar"
          />
        </div>
      </template>
    </UCard>
  </div>
</template>
