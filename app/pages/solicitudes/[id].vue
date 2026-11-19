<script setup lang="ts">
import { z } from 'zod'
import type { SolicitudDetalle } from '#shared/types/solicitud'
import type { Contrato } from '#shared/types/contrato'
import { useSolicitudes } from '~/composables/domain/useSolicitudes'
import { descargarContrato, firmarContrato, getContratoBySolicitud } from '~/services/api/solicitudes'

definePageMeta({
  middleware: 'auth'
})

const route = useRoute()
const auth = useAuthStore()
const solicitudId = Number(route.params.id)

const { obtener, decidir, convertir, evaluarScoring } = useSolicitudes()
const toast = useToast()
const formateo = useFormatters()

const solicitud = ref<SolicitudDetalle | null>(null)
const contrato = ref<Contrato | null>(null)
const cargando = ref(true)
const error = ref<string | null>(null)
const accionando = ref(false)

const modalDecision = ref<'aprobar' | 'rechazar' | null>(null)
const modalConvertir = ref(false)
const modalFirmar = ref(false)
const motivoDecision = ref('')

const formConvertir = reactive({ porcentaje_interes: undefined as number | undefined, numero_cuotas: undefined as number | undefined, observaciones: '' })
const formFirmar = reactive({ firmante_nombre: '', firmante_documento: '' })

const schemaDecision = z.object({ motivo: z.string().min(5, 'Mínimo 5 caracteres').max(500) })
const schemaFirmar = z.object({
  firmante_nombre: z.string().min(3, 'Mínimo 3 caracteres'),
  firmante_documento: z.string().min(5, 'Mínimo 5 caracteres')
})

async function cargar() {
  cargando.value = true
  error.value = null
  solicitud.value = await obtener(solicitudId)
  if (!solicitud.value) {
    error.value = error.value ?? 'Solicitud no encontrada'
    cargando.value = false
    return
  }
  if (!formFirmar.firmante_nombre && solicitud.value.cliente) {
    formFirmar.firmante_nombre = solicitud.value.cliente.nombre
  }
  try {
    contrato.value = await getContratoBySolicitud(solicitudId)
  } catch {
    contrato.value = null
  }
  cargando.value = false
}
cargar()

const puedeDecidir = computed(() => auth.esGestion)
const pendiente = computed(() => solicitud.value?.estado === 'pendiente')
const aprobada = computed(() => solicitud.value?.estado === 'aprobada')
const convertida = computed(() => solicitud.value?.estado === 'convertida')
const firmaPendiente = computed(() => contrato.value && contrato.value.estado !== 'firmado' && aprobada.value)
const puedeConvertir = computed(() => aprobada.value && (!contrato.value || contrato.value.estado === 'firmado'))

async function consultarScoring() {
  accionando.value = true
  try {
    const resultado = await evaluarScoring(solicitudId)
    if (!solicitud.value) return
    solicitud.value.puntaje_scoring = resultado.puntaje
    solicitud.value.scoring_detalle = resultado.detalle
    toast.add({ title: `Scoring: ${resultado.puntaje ?? 'sin puntaje'}`, color: 'success' })
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo consultar el scoring', color: 'error' })
  } finally {
    accionando.value = false
  }
}

async function confirmarDecision() {
  const resultado = schemaDecision.safeParse({ motivo: motivoDecision.value })
  if (!resultado.success) {
    toast.add({ title: resultado.error.issues[0]?.message ?? 'Motivo inválido', color: 'error' })
    return
  }
  if (!modalDecision.value) return
  accionando.value = true
  try {
    solicitud.value = await decidir(solicitudId, { accion: modalDecision.value, motivo: motivoDecision.value })
    toast.add({
      title: modalDecision.value === 'aprobar' ? 'Solicitud aprobada' : 'Solicitud rechazada',
      color: modalDecision.value === 'aprobar' ? 'success' : 'info'
    })
    modalDecision.value = null
    motivoDecision.value = ''
    try {
      contrato.value = await getContratoBySolicitud(solicitudId)
    } catch {
      contrato.value = null
    }
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo decidir la solicitud', color: 'error' })
  } finally {
    accionando.value = false
  }
}

async function confirmarConversion() {
  accionando.value = true
  try {
    const respuesta = await convertir(solicitudId, {
      ...(formConvertir.porcentaje_interes != null ? { porcentaje_interes: formConvertir.porcentaje_interes } : {}),
      ...(formConvertir.numero_cuotas != null ? { numero_cuotas: formConvertir.numero_cuotas } : {}),
      ...(formConvertir.observaciones ? { observaciones: formConvertir.observaciones } : {})
    })
    toast.add({ title: respuesta.mensaje, color: 'success' })
    modalConvertir.value = false
    await navigateTo(`/prestamos/${respuesta.prestamo_id}`)
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo convertir la solicitud', color: 'error' })
  } finally {
    accionando.value = false
  }
}

async function confirmarFirma() {
  const resultado = schemaFirmar.safeParse(formFirmar)
  if (!resultado.success) {
    toast.add({ title: resultado.error.issues[0]?.message ?? 'Datos inválidos', color: 'error' })
    return
  }
  if (!contrato.value) return
  accionando.value = true
  try {
    contrato.value = await firmarContrato(contrato.value.id, resultado.data)
    toast.add({ title: 'Contrato firmado', color: 'success' })
    modalFirmar.value = false
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo firmar el contrato', color: 'error' })
  } finally {
    accionando.value = false
  }
}

async function descargar() {
  if (!contrato.value) return
  try {
    await descargarContrato(contrato.value.id)
  } catch {
    toast.add({ title: 'No se pudo descargar el contrato', color: 'error' })
  }
}
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4 max-w-5xl mx-auto">
    <UiPageHeader
      :titulo="`Solicitud #${solicitudId}`"
      descripcion="Detalle, evaluación y conversión de la solicitud."
      icono="i-lucide-clipboard-list"
    >
      <template #actions>
        <UButton
          label="Volver"
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-left"
          to="/solicitudes"
        />
      </template>
    </UiPageHeader>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      :title="error"
    />

    <div
      v-else
      class="space-y-4"
    >
      <USkeleton
        v-if="cargando"
        class="h-40 w-full"
      />

      <template v-else-if="solicitud">
        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-3 flex-wrap">
              <div class="flex items-center gap-3">
                <UiEstadoBadge
                  entidad="solicitud"
                  :estado="solicitud.estado"
                />
                <span class="text-sm text-gray-500 dark:text-gray-400">
                  Creada {{ solicitud.created_at ? formateo.formatoFecha(String(solicitud.created_at).slice(0, 10)) : '—' }}
                  <template v-if="solicitud.fecha_expiracion">
                    · Expira {{ formateo.formatoFecha(String(solicitud.fecha_expiracion)) }}
                  </template>
                </span>
              </div>
              <div
                v-if="puedeDecidir && pendiente"
                class="flex gap-2"
              >
                <UButton
                  label="Rechazar"
                  color="error"
                  variant="soft"
                  icon="i-lucide-x"
                  @click="() => { modalDecision = 'rechazar' }"
                />
                <UButton
                  label="Aprobar"
                  color="success"
                  icon="i-lucide-check"
                  @click="() => { modalDecision = 'aprobar' }"
                />
              </div>
            </div>
          </template>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Cliente
              </p>
              <p class="font-medium">
                {{ solicitud.cliente?.nombre ?? `#${solicitud.cliente_id}` }}
              </p>
              <p class="text-gray-500 dark:text-gray-400">
                {{ solicitud.cliente?.cedula ?? '' }}
              </p>
            </div>
            <div>
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Tipo de préstamo
              </p>
              <p class="font-medium">
                {{ solicitud.tipo_prestamo?.nombre ?? `#${solicitud.tipo_prestamo_id}` }}
              </p>
            </div>
            <div>
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Interés
              </p>
              <p class="font-medium">
                {{ formateo.formatoPorcentaje(solicitud.porcentaje_interes) }}
              </p>
            </div>
            <div>
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Monto solicitado
              </p>
              <p class="font-semibold text-base">
                {{ formateo.formatoMoneda(solicitud.monto_solicitado) }}
              </p>
            </div>
            <div>
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Plazo
              </p>
              <p class="font-medium">
                {{ solicitud.plazo_cuotas }} cuotas
              </p>
            </div>
            <div>
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Registrada por
              </p>
              <p class="font-medium">
                {{ solicitud.nombre_creador ?? '—' }}
              </p>
            </div>
            <div class="sm:col-span-3">
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Motivo
              </p>
              <p>{{ solicitud.motivo }}</p>
            </div>
            <div
              v-if="solicitud.fecha_decision"
              class="sm:col-span-3"
            >
              <p class="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">
                Decisión
              </p>
              <p>
                Por {{ solicitud.nombre_evaluador ?? '—' }}
                el {{ formateo.formatoFecha(String(solicitud.fecha_decision).slice(0, 10)) }}
                <span
                  v-if="solicitud.motivo_decision"
                  class="text-gray-500 dark:text-gray-400"
                >— {{ solicitud.motivo_decision }}</span>
              </p>
            </div>
          </div>
        </UCard>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <UCard>
            <template #header>
              <div class="flex items-center justify-between">
                <h3 class="font-semibold flex items-center gap-2">
                  <UIcon name="i-lucide-gauge" />
                  Scoring (piloto)
                </h3>
                <UButton
                  label="Consultar"
                  color="primary"
                  variant="soft"
                  size="sm"
                  icon="i-lucide-refresh-cw"
                  :loading="accionando"
                  @click="consultarScoring"
                />
              </div>
            </template>
            <div
              v-if="solicitud.puntaje_scoring != null"
              class="space-y-2 text-sm"
            >
              <p class="text-3xl font-bold">
                {{ solicitud.puntaje_scoring }}
                <span class="text-sm font-normal text-gray-500">/ 1000</span>
              </p>
              <p
                v-if="solicitud.scoring_detalle"
                class="text-gray-500 dark:text-gray-400"
              >
                {{ solicitud.scoring_detalle }}
              </p>
            </div>
            <p
              v-else
              class="text-sm text-gray-500 dark:text-gray-400"
            >
              Sin scoring consultado. El puntaje queda adjunto a la solicitud.
            </p>
          </UCard>

          <UCard>
            <template #header>
              <h3 class="font-semibold flex items-center gap-2">
                <UIcon name="i-lucide-file-signature" />
                Contrato (piloto)
              </h3>
            </template>
            <div
              v-if="contrato"
              class="space-y-3 text-sm"
            >
              <div class="flex items-center gap-2">
                <UiEstadoBadge
                  entidad="contrato"
                  :estado="contrato.estado"
                />
                <span class="text-xs text-gray-500 dark:text-gray-400">
                  Hash {{ contrato.hash_documento.slice(0, 12) }}…
                </span>
              </div>
              <p
                v-if="contrato.fecha_firma"
                class="text-gray-500 dark:text-gray-400"
              >
                Firmado por {{ contrato.firmante_nombre }} ({{ contrato.firmante_documento }})
                el {{ formateo.formatoFecha(String(contrato.fecha_firma).slice(0, 10)) }}
              </p>
              <div class="flex gap-2">
                <UButton
                  label="Descargar PDF"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-download"
                  size="sm"
                  @click="descargar"
                />
                <UButton
                  v-if="firmaPendiente"
                  label="Firmar"
                  color="primary"
                  icon="i-lucide-pen-line"
                  size="sm"
                  @click="() => { modalFirmar = true }"
                />
              </div>
            </div>
            <p
              v-else
              class="text-sm text-gray-500 dark:text-gray-400"
            >
              {{ aprobada ? 'Aún no se emite contrato para esta solicitud.' : 'El contrato se emite al aprobar la solicitud.' }}
            </p>
          </UCard>
        </div>

        <UCard
          v-if="aprobada || convertida"
        >
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 class="font-semibold">
                {{ convertida ? `Convertida en préstamo #${solicitud.prestamo_id}` : 'Conversión a préstamo' }}
              </h3>
              <p class="text-sm text-gray-500 dark:text-gray-400">
                <template v-if="convertida">
                  La solicitud ya no puede volver a convertirse.
                </template>
                <template v-else-if="!puedeConvertir">
                  Se requiere contrato firmado antes de convertir.
                </template>
                <template v-else>
                  Genera el préstamo con las cuotas calculadas.
                </template>
              </p>
            </div>
            <UButton
              v-if="convertida && solicitud.prestamo_id"
              label="Ver préstamo"
              color="primary"
              variant="soft"
              icon="i-lucide-hand-coins"
              :to="`/prestamos/${solicitud.prestamo_id}`"
            />
            <UButton
              v-else-if="puedeConvertir"
              label="Convertir en préstamo"
              color="success"
              icon="i-lucide-arrow-right-circle"
              @click="() => { modalConvertir = true }"
            />
          </div>
        </UCard>
      </template>
    </div>

    <UModal
      :open="!!modalDecision"
      @update:open="(v: boolean) => !v && (modalDecision = null)"
    >
      <template #title>
        {{ modalDecision === 'aprobar' ? 'Aprobar solicitud' : 'Rechazar solicitud' }} #{{ solicitudId }}
      </template>
      <template #body>
        <UFormField
          label="Motivo"
          required
        >
          <UTextarea
            v-model="motivoDecision"
            :rows="3"
            maxlength="500"
            placeholder="Motivo de la decisión (mínimo 5 caracteres)"
            class="w-full"
          />
        </UFormField>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="accionando"
            @click="() => { modalDecision = null }"
          />
          <UButton
            :label="modalDecision === 'aprobar' ? 'Aprobar' : 'Rechazar'"
            :color="modalDecision === 'aprobar' ? 'success' : 'error'"
            icon="i-lucide-check"
            :loading="accionando"
            @click="confirmarDecision"
          />
        </div>
      </template>
    </UModal>

    <UModal
      :open="modalConvertir"
      @update:open="modalConvertir = $event"
    >
      <template #title>
        Convertir solicitud #{{ solicitudId }}
      </template>
      <template #body>
        <div class="space-y-4">
          <UFormField label="Interés personalizado (%)">
            <UInput
              v-model.number="formConvertir.porcentaje_interes"
              type="number"
              min="0"
              max="100"
              step="0.5"
              placeholder="Vacío usa el de la solicitud"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Número de cuotas">
            <UInput
              v-model.number="formConvertir.numero_cuotas"
              type="number"
              min="1"
              max="120"
              placeholder="Vacío usa el plazo de la solicitud"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Observaciones">
            <UTextarea
              v-model="formConvertir.observaciones"
              :rows="2"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="accionando"
            @click="() => { modalConvertir = false }"
          />
          <UButton
            label="Convertir"
            color="success"
            icon="i-lucide-check"
            :loading="accionando"
            @click="confirmarConversion"
          />
        </div>
      </template>
    </UModal>

    <UModal
      :open="modalFirmar"
      @update:open="modalFirmar = $event"
    >
      <template #title>
        Firmar contrato #{{ contrato?.id }}
      </template>
      <template #body>
        <div class="space-y-4">
          <UAlert
            color="info"
            variant="subtle"
            title="Firma electrónica (piloto)"
            description="Al firmar se registra tu nombre, documento y la fecha con hash del documento."
          />
          <UFormField
            label="Nombre del firmante"
            required
          >
            <UInput
              v-model="formFirmar.firmante_nombre"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Documento de identidad"
            required
          >
            <UInput
              v-model="formFirmar.firmante_documento"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="accionando"
            @click="() => { modalFirmar = false }"
          />
          <UButton
            label="Firmar"
            color="primary"
            icon="i-lucide-pen-line"
            :loading="accionando"
            @click="confirmarFirma"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
