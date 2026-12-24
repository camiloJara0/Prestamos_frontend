<script setup lang="ts">
import type { DestinatariosOut, RecordatorioPreview, TipoRecordatorio } from '#shared/types/recordatorio'
import type { Plantilla } from '#shared/types/plantilla'
import { getDestinatarios, previsualizarRecordatorio, enviarRecordatorio } from '~/services/api/recordatorios'
import { getPlantillas } from '~/services/api/plantilla'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'
import EmptyState from '../ui/EmptyState.vue'

const toast = useToast()
const formateo = useFormatters()

const TIPOS: { label: string, value: TipoRecordatorio }[] = [
  { label: 'Próximos a vencer', value: 'proximos' },
  { label: 'Vencidas (mora)', value: 'vencidos' }
]

const OPCIONES_DIAS = [
  { label: 'Hoy', value: 0 },
  { label: '1 día', value: 1 },
  { label: '3 días', value: 3 },
  { label: '5 días', value: 5 },
  { label: '7 días', value: 7 },
  { label: '14 días', value: 14 },
  { label: '30 días', value: 30 }
]

const tipo = ref<TipoRecordatorio>('proximos')
const dias = ref(3)
const forzar = ref(false)
const plantillas = ref<Plantilla[]>([])
const plantillaId = ref<number>()
const destinatarios = ref<DestinatariosOut | null>(null)
const preview = ref<RecordatorioPreview | null>(null)
const cargando = ref(false)
const previsualizando = ref(false)
const confirmandoEnvio = ref(false)
const enviando = ref(false)

const etiquetaTipo = computed(() => TIPOS.find(t => t.value === tipo.value)?.label ?? '')
const hayDestinatarios = computed(() => (destinatarios.value?.total ?? 0) > 0)

const opcionesPlantilla = computed(() =>
  plantillas.value.map(p => ({ label: `${p.nombre} (${p.canal})`, value: p.id }))
)

const filas = computed(() => (destinatarios.value?.destinatarios ?? []).map(d => ({
  cliente: d.cliente_nombre,
  contacto: d.telefono || d.email || '—',
  cuota: `#${d.numero_cuota}`,
  monto: formateo.formatoMoneda(Number(d.monto)),
  fecha: formateo.formatoFecha(String(d.fecha_vencimiento).slice(0, 10)),
  dias: String(d.dias),
  referencia: d.referencia
})))

const columns = [
  { accessorKey: 'cliente', header: 'Cliente' },
  { accessorKey: 'contacto', header: 'Contacto' },
  { accessorKey: 'cuota', header: 'Cuota' },
  { accessorKey: 'monto', header: 'Monto' },
  { accessorKey: 'fecha', header: 'Vencimiento' },
  { accessorKey: 'dias', header: 'Días' },
  { accessorKey: 'referencia', header: 'Referencia' }
]

async function cargarPlantillas() {
  try {
    plantillas.value = await getPlantillas()
    if (!plantillaId.value) {
      // Canal principal: WhatsApp (los recordatorios se envían por ahí).
      const wa = plantillas.value.find(p => p.canal === 'whatsapp')
      plantillaId.value = (wa ?? plantillas.value[0])?.id
    }
  } catch {
    toast.add({ title: 'No se pudieron cargar las plantillas', color: 'error' })
  }
}

async function cargarDestinatarios() {
  cargando.value = true
  try {
    destinatarios.value = await getDestinatarios(tipo.value, dias.value)
  } catch (e) {
    destinatarios.value = null
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudieron cargar los destinatarios', color: 'error' })
  } finally {
    cargando.value = false
  }
}

watch(tipo, () => {
  preview.value = null
  cargarDestinatarios()
})

watch(dias, () => {
  if (tipo.value !== 'proximos') return
  preview.value = null
  cargarDestinatarios()
})

watch(plantillaId, () => {
  preview.value = null
})

async function previsualizar() {
  if (!plantillaId.value) {
    toast.add({ title: 'Selecciona una plantilla', color: 'warning' })
    return
  }
  previsualizando.value = true
  try {
    preview.value = await previsualizarRecordatorio(plantillaId.value, tipo.value, dias.value)
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo previsualizar', color: 'error' })
  } finally {
    previsualizando.value = false
  }
}

async function enviar() {
  if (!plantillaId.value) return
  enviando.value = true
  try {
    const r = await enviarRecordatorio({
      tipo: tipo.value,
      dias: dias.value,
      plantilla_id: plantillaId.value,
      forzar: forzar.value
    })
    toast.add({
      title: 'Envío de recordatorios finalizado',
      description: `${r.enviados} enviados · ${r.omitidos} omitidos · ${r.fallidos} fallidos`,
      color: r.fallidos > 0 ? 'warning' : 'success'
    })
    confirmandoEnvio.value = false
    preview.value = null
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo enviar', color: 'error' })
  } finally {
    enviando.value = false
  }
}

cargarPlantillas()
cargarDestinatarios()
</script>

<template>
  <div class="space-y-4">
    <UCard>
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="font-bold">
              Recordatorios masivos
            </h3>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Envío manual de cuotas próximas a vencer o vencidas
            </p>
          </div>
          <UiStatCard
            titulo="Destinatarios"
            :valor="String(destinatarios?.total ?? 0)"
            icono="i-lucide-users"
            color="info"
          />
        </div>
      </template>

      <div class="space-y-4">
        <UAlert
          v-if="!plantillas.length"
          icon="i-lucide-info"
          color="info"
          variant="subtle"
          title="No hay plantillas disponibles"
          description="Crea una plantilla de recordatorio en la pestaña Plantillas para poder enviar."
        >
          <template #actions>
            <UButton
              label="Ir a Plantillas"
              color="info"
              variant="soft"
              to="/notificaciones?tab=plantillas"
            />
          </template>
        </UAlert>

        <div class="flex flex-wrap items-end gap-3">
          <UFormField label="Tipo de recordatorio">
            <USelect
              v-model="tipo"
              :items="TIPOS"
              class="w-52"
            />
          </UFormField>
          <UFormField label="Horizonte de días">
            <USelect
              v-model="dias"
              :items="OPCIONES_DIAS"
              :disabled="tipo !== 'proximos'"
              class="w-36"
            />
          </UFormField>
          <UFormField
            label="Plantilla"
            class="min-w-56 flex-1"
          >
            <USelect
              v-model="plantillaId"
              :items="opcionesPlantilla"
              :disabled="!plantillas.length"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Forzar reenvío (pruebas)"
            help="Ignora la deduplicación diaria"
          >
            <USwitch v-model="forzar" />
          </UFormField>
          <!-- <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-eye"
            :loading="previsualizando"
            :disabled="!plantillas.length"
            @click="previsualizar"
          >
            Previsualizar
          </UButton> -->
          <UButton
            color="primary"
            icon="i-lucide-send"
            :disabled="!plantillaId || !hayDestinatarios"
            @click="() => { confirmandoEnvio = true }"
          >
            Enviar a {{ destinatarios?.total ?? 0 }} destinatarios
          </UButton>
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-bold">
            Destinatarios — {{ etiquetaTipo }}
          </h3>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            {{ tipo === 'proximos' ? (dias === 0 ? 'Vencen hoy' : `Vencen en los próximos ${dias} día(s)`) : 'Cuotas vencidas con mora' }}
          </p>
        </div>
      </template>

      <div
        v-if="cargando"
        class="space-y-2"
      >
        <USkeleton
          v-for="i in 4"
          :key="i"
          class="h-12"
        />
      </div>
      <EmptyState
        v-else-if="!hayDestinatarios"
        icono="i-lucide-check-circle-2"
        titulo="Sin destinatarios"
        descripcion="No hay cuotas que cumplan el criterio seleccionado."
      />
      <UiResponsiveTable
        v-else
        :data="filas"
        :columns="columns"
      />
    </UCard>

    <UCard v-if="preview">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-bold">
            Vista previa — {{ preview.plantilla }}
          </h3>
          <div class="flex items-center gap-2">
            <UBadge
              :color="preview.canal === 'email' ? 'info' : preview.canal === 'sms' ? 'warning' : 'success'"
              variant="subtle"
            >
              {{ preview.canal }}
            </UBadge>
            <UBadge
              color="neutral"
              variant="subtle"
            >
              {{ preview.destinatarios_total }} destinatarios
            </UBadge>
          </div>
        </div>
      </template>
      <div class="space-y-2 text-sm">
        <p
          v-if="preview.asunto"
          class="font-medium"
        >
          {{ preview.asunto }}
        </p>
        <p class="whitespace-pre-wrap rounded-lg border border-gray-200 dark:border-gray-700 p-3">
          {{ preview.cuerpo }}
        </p>
        <p class="text-xs text-gray-500 dark:text-gray-400">
          Variables: {{ preview.variables.join(', ') || 'ninguna' }}
        </p>
      </div>
    </UCard>

    <ConfirmDialog
      :open="confirmandoEnvio"
      titulo="Enviar recordatorios"
      :mensaje="`Se enviará la plantilla seleccionada a ${destinatarios?.total ?? 0} destinatarios (${etiquetaTipo})${forzar ? '. Se ignorará la deduplicación diaria (reenvío forzado)' : ''}. ¿Continuar?`"
      confirmar-texto="Enviar"
      :loading="enviando"
      @update:open="(v: boolean) => !v && (confirmandoEnvio = false)"
      @confirmar="enviar"
    />
  </div>
</template>
