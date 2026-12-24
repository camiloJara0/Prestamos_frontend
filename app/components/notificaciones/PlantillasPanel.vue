<script setup lang="ts">
import { z } from 'zod'
import type { AdjuntoPlantilla, Plantilla, PlantillaCreate, MetricaEnvios, EnvioHistorial, GrupoVariables, PlantillaPreviewOut } from '#shared/types/plantilla'
import type { PlantillaMeta } from '#shared/types/whatsapp'
import { deletePlantilla, getPlantillas, createPlantilla, updatePlantilla, previsualizarPlantilla, getMetricasEnvios, getHistorialEnvios, getVariablesPlantillas } from '~/services/api/plantilla'
import { getPlantillasMeta } from '~/services/api/whatsapp'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'
import EmptyState from '../ui/EmptyState.vue'

const toast = useToast()
const formateo = useFormatters()

const plantillas = ref<Plantilla[]>([])
const plantillasMeta = ref<PlantillaMeta[]>([])
const cargando = ref(false)
const filtroCanal = ref('all')
const modalEditar = ref(false)
const modalPrevisualizar = ref(false)
const plantillaEditando = ref<Plantilla | null>(null)
const confirmandoEliminar = ref<Plantilla | null>(null)
const enviando = ref(false)

const OPCIONES_ADJUNTO = [
  { label: 'Sin adjunto', value: 'ninguno' },
  { label: 'PDF de comprobante de pago', value: 'comprobante_pago' }
]

const metaPorPlantilla = computed(() =>
  new Map(
    plantillasMeta.value
      .filter(m => m.plantilla_id != null)
      .map(m => [m.plantilla_id as number, m])
  )
)

const metricas = ref<MetricaEnvios | null>(null)
const historial = ref<EnvioHistorial[]>([])
const cargandoMetricas = ref(false)
const filtroDesde = ref('')
const filtroHasta = ref('')

const CANALES = [
  { label: 'Todos', value: 'all' },
  { label: 'WhatsApp', value: 'whatsapp' },
  { label: 'Email', value: 'email' },
  { label: 'SMS', value: 'sms' }
]

const schema = z.object({
  clave: z.string().min(3).max(80).regex(/^[a-z0-9_]+/, 'Solo minúsculas, números y guiones bajos'),
  nombre: z.string().min(3).max(120),
  asunto: z.string().max(200).optional(),
  cuerpo: z.string().min(5, 'El cuerpo debe tener al menos 5 caracteres')
})

const form = reactive({
  clave: '',
  canal: 'whatsapp' as PlantillaCreate['canal'],
  nombre: '',
  asunto: '',
  cuerpo: '',
  activa: true,
  adjunto: 'ninguno' as 'ninguno' | AdjuntoPlantilla
})

const formPreview = reactive({ clave: '', canal: 'whatsapp' as PlantillaCreate['canal'], cuerpo: '', contexto: '' })
const previewResultado = ref<PlantillaPreviewOut | null>(null)

// ---------------------------------------------------------------------------
// Panel de variables dinámicas (catálogo por categoría) con inserción,
// copia al portapapeles y vista previa en tiempo real.
// ---------------------------------------------------------------------------
const gruposVariables = ref<GrupoVariables[]>([])
const categoriaAbierta = ref<string | null>(null)
const cuerpoRef = ref<{ textarea?: HTMLTextAreaElement } | null>(null)
const vistaPreviaViva = ref<PlantillaPreviewOut | null>(null)
const variablesInvalidas = computed(() => vistaPreviaViva.value?.variables_no_reconocidas ?? [])
let temporizadorPreview: ReturnType<typeof setTimeout> | null = null

async function cargarVariables() {
  try {
    gruposVariables.value = await getVariablesPlantillas()
    if (gruposVariables.value.length) categoriaAbierta.value = gruposVariables.value[0]?.categoria ?? null
  } catch {
    // El panel de ayuda es opcional; sin catálogo el editor sigue funcionando.
  }
}
cargarVariables()

function varTexto(variable: string) {
  return `{{${variable}}}`
}

function insertarVariable(variable: string) {
  const texto = `{{${variable}}}`
  const el = cuerpoRef.value?.textarea
  if (el && typeof el.selectionStart === 'number') {
    const inicio = el.selectionStart
    const fin = el.selectionEnd
    form.cuerpo = form.cuerpo.slice(0, inicio) + texto + form.cuerpo.slice(fin)
    nextTick(() => {
      el.focus()
      el.selectionStart = el.selectionEnd = inicio + texto.length
    })
  } else {
    form.cuerpo = `${form.cuerpo}${form.cuerpo ? ' ' : ''}${texto}`
  }
}

async function copiarVariable(variable: string) {
  try {
    await navigator.clipboard.writeText(`{{${variable}}}`)
    toast.add({ title: `{{${variable}}} copiada al portapapeles`, color: 'success' })
  } catch {
    toast.add({ title: 'No se pudo copiar la variable', color: 'error' })
  }
}

function programarPreview() {
  if (temporizadorPreview) clearTimeout(temporizadorPreview)
  if (!form.cuerpo.trim()) {
    vistaPreviaViva.value = null
    return
  }
  temporizadorPreview = setTimeout(async () => {
    try {
      vistaPreviaViva.value = await previsualizarPlantilla({
        clave: form.clave || 'preview',
        canal: form.canal,
        cuerpo: form.cuerpo,
        contexto: {}
      })
    } catch {
      // La vista previa en vivo falla silenciosamente (p. ej. sin conexión).
    }
  }, 500)
}

watch(() => form.cuerpo, programarPreview)
watch(() => [form.clave, form.canal], programarPreview)
watch(modalEditar, (abierto) => {
  if (abierto) programarPreview()
  else vistaPreviaViva.value = null
})

async function cargarMeta() {
  try {
    plantillasMeta.value = await getPlantillasMeta()
  } catch {
    plantillasMeta.value = []
  }
}

async function cargar() {
  cargando.value = true
  try {
    const [lista] = await Promise.allSettled([
      getPlantillas((filtroCanal.value !== 'all' ? filtroCanal.value : undefined) as never),
      cargarMeta()
    ])
    if (lista.status === 'fulfilled') {
      plantillas.value = lista.value
    } else {
      throw lista.reason
    }
  } catch {
    toast.add({ title: 'No se pudieron cargar las plantillas', color: 'error' })
  } finally {
    cargando.value = false
  }
}
cargar()

async function cargarMetricas() {
  cargandoMetricas.value = true
  try {
    const rango: { desde?: string, hasta?: string } = {}
    if (filtroDesde.value) rango.desde = filtroDesde.value
    if (filtroHasta.value) rango.hasta = filtroHasta.value
    const [m, h] = await Promise.allSettled([
      getMetricasEnvios(rango),
      getHistorialEnvios({ ...rango, limit: 50 })
    ])
    if (m.status === 'fulfilled') metricas.value = m.value
    if (h.status === 'fulfilled') historial.value = h.value
    if (m.status === 'rejected' || h.status === 'rejected') {
      toast.add({ title: 'No se pudieron cargar las métricas de envíos', color: 'error' })
    }
  } finally {
    cargandoMetricas.value = false
  }
}
cargarMetricas()

const filasCanal = computed(() => Object.entries(metricas.value?.por_canal ?? {}).map(([canal, c]) => ({
  canal,
  enviado: String(c.enviado),
  omitido: String(c.omitido),
  fallido: String(c.fallido),
  total: String(c.total ?? 0)
})))

const columnsCanal = [
  { accessorKey: 'canal', header: 'Canal' },
  { accessorKey: 'enviado', header: 'Enviados' },
  { accessorKey: 'omitido', header: 'Omitidos' },
  { accessorKey: 'fallido', header: 'Fallidos' },
  { accessorKey: 'total', header: 'Total' }
]

const filasPlantillaMetrica = computed(() => (metricas.value?.por_plantilla ?? []).map(p => ({
  plantilla: p.nombre,
  clave: p.clave,
  enviado: String(p.enviado),
  omitido: String(p.omitido),
  fallido: String(p.fallido),
  total: String(p.total ?? 0)
})))

const columnsPlantillaMetrica = [
  { accessorKey: 'plantilla', header: 'Plantilla' },
  { accessorKey: 'clave', header: 'Clave' },
  { accessorKey: 'enviado', header: 'Enviados' },
  { accessorKey: 'omitido', header: 'Omitidos' },
  { accessorKey: 'fallido', header: 'Fallidos' },
  { accessorKey: 'total', header: 'Total' }
]

const filasHistorial = computed(() => historial.value.map((e) => {
  const hora = String(e.fecha).includes(' ') ? String(e.fecha).split(' ')[1]?.slice(0, 5) : ''
  return {
    fecha: `${formateo.formatoFecha(e.fecha)}${hora ? ' ' + hora : ''}`,
    canal: e.canal,
    plantilla: e.clave ?? '—',
    destinatario: e.destinatario || '—',
    estado: e.estado,
    motivo: e.motivo ?? '—'
  }
}))

const columnsHistorial = [
  { accessorKey: 'fecha', header: 'Fecha' },
  { accessorKey: 'canal', header: 'Canal' },
  { accessorKey: 'plantilla', header: 'Plantilla' },
  { accessorKey: 'destinatario', header: 'Destinatario' },
  { accessorKey: 'estado', header: 'Estado' },
  { accessorKey: 'motivo', header: 'Motivo' }
]

function colorEstadoEnvio(estado: string) {
  return estado === 'enviado' || estado === 'entregado' || estado === 'leido'
    ? 'success'
    : estado === 'omitido' || estado === 'pendiente' ? 'warning' : 'error'
}

function abrirCrear() {
  plantillaEditando.value = null
  Object.assign(form, {
    clave: '',
    canal: 'whatsapp',
    nombre: '',
    asunto: '',
    cuerpo: '',
    activa: true,
    adjunto: 'ninguno' as const
  })
  modalEditar.value = true
}

function abrirEdicion(p: Plantilla) {
  plantillaEditando.value = p
  Object.assign(form, {
    clave: p.clave,
    canal: p.canal,
    nombre: p.nombre,
    asunto: p.asunto ?? '',
    cuerpo: p.cuerpo,
    activa: p.activa,
    adjunto: p.adjunto ?? 'ninguno'
  })
  modalEditar.value = true
}

async function guardar() {
  const resultado = schema.safeParse(form)
  if (!resultado.success) {
    toast.add({ title: resultado.error.issues[0]?.message ?? 'Datos inválidos', color: 'error' })
    return
  }
  enviando.value = true
  try {
    const adjunto = form.canal === 'whatsapp' && form.adjunto !== 'ninguno' ? form.adjunto : null
    if (plantillaEditando.value) {
      await updatePlantilla(plantillaEditando.value.id, {
        nombre: form.nombre,
        asunto: form.asunto || null,
        cuerpo: form.cuerpo,
        activa: form.activa,
        adjunto
      })
      toast.add({ title: 'Plantilla actualizada', color: 'success' })
    } else {
      await createPlantilla({
        clave: form.clave,
        canal: form.canal,
        nombre: form.nombre,
        asunto: form.asunto || null,
        cuerpo: form.cuerpo,
        activa: form.activa,
        adjunto
      })
      toast.add({ title: 'Plantilla creada', color: 'success' })
    }
    modalEditar.value = false
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo guardar la plantilla', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function eliminar() {
  if (!confirmandoEliminar.value) return
  enviando.value = true
  try {
    await deletePlantilla(confirmandoEliminar.value.id)
    toast.add({ title: 'Plantilla eliminada', color: 'success' })
    confirmandoEliminar.value = null
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo eliminar', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function previsualizar() {
  if (!formPreview.cuerpo.trim()) {
    toast.add({ title: 'Escribe un cuerpo para previsualizar', color: 'error' })
    return
  }
  let contexto: Record<string, string> = {}
  if (formPreview.contexto.trim()) {
    try {
      contexto = JSON.parse(formPreview.contexto) as Record<string, string>
    } catch {
      toast.add({ title: 'El contexto debe ser JSON válido', color: 'error' })
      return
    }
  }
  enviando.value = true
  try {
    previewResultado.value = await previsualizarPlantilla({
      clave: formPreview.clave || 'preview',
      canal: formPreview.canal,
      cuerpo: formPreview.cuerpo,
      contexto
    })
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo previsualizar', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <UCard>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex items-end gap-3">
          <UFormField label="Canal">
            <USelect
              v-model="filtroCanal"
              :items="CANALES"
              class="w-44"
              @update:model-value="cargar"
            />
          </UFormField>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-rotate-cw"
            @click="cargar"
          >
            Actualizar
          </UButton>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-eye"
            @click="() => { previewResultado = null; modalPrevisualizar = true }"
          >
            Previsualizar
          </UButton>
          <UButton
            color="primary"
            icon="i-lucide-plus"
            @click="abrirCrear"
          >
            Nueva plantilla
          </UButton>
        </div>
      </div>
    </UCard>

    <div
      v-if="cargando"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 6"
        :key="i"
        class="h-32"
      />
    </div>

    <div
      v-else-if="plantillas.length"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <UCard
        v-for="p in plantillas"
        :key="p.id"
        class="flex flex-col"
      >
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="font-semibold text-sm">
              {{ p.nombre }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {{ p.clave }}
            </p>
          </div>
          <UBadge
            :color="p.canal === 'email' ? 'info' : p.canal === 'sms' ? 'warning' : 'success'"
            variant="subtle"
          >
            {{ p.canal }}
          </UBadge>
        </div>
        <p
          v-if="p.asunto"
          class="text-sm mt-2 text-gray-600 dark:text-gray-300"
        >
          <span class="font-medium">Asunto:</span> {{ p.asunto }}
        </p>
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-2 line-clamp-3 whitespace-pre-wrap">
          {{ p.cuerpo }}
        </p>
        <div class="flex items-center gap-1 mt-3 pt-2 border-t border-gray-100 dark:border-gray-800">
          <UBadge
            :color="p.activa ? 'success' : 'neutral'"
            variant="subtle"
          >
            {{ p.activa ? 'Activa' : 'Inactiva' }}
          </UBadge>
          <UBadge
            v-if="p.fija"
            color="info"
            variant="subtle"
          >
            Fija
          </UBadge>
          <UBadge
            v-if="p.adjunto === 'comprobante_pago'"
            color="secondary"
            variant="subtle"
          >
            PDF adjunto
          </UBadge>
          <UBadge
            v-if="metaPorPlantilla.get(p.id)"
            color="info"
            variant="subtle"
            :title="`Plantilla de Meta: ${metaPorPlantilla.get(p.id)?.name} (${metaPorPlantilla.get(p.id)?.status})`"
          >
            Meta {{ metaPorPlantilla.get(p.id)?.adjunto_documento ? 'PDF' : metaPorPlantilla.get(p.id)?.status }}
          </UBadge>
          <div
            v-if="!p.fija"
            class="ml-auto flex gap-1"
          >
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              size="xs"
              aria-label="Editar"
              @click="abrirEdicion(p)"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="xs"
              aria-label="Eliminar"
              @click="() => { confirmandoEliminar = p }"
            />
          </div>
          <span
            v-else
            class="ml-auto text-[11px] text-gray-400 dark:text-gray-500"
          >
            Protegida
          </span>
        </div>
      </UCard>
    </div>

    <UCard
      v-else
      class="text-center py-10 text-gray-500 dark:text-gray-400 text-sm"
    >
      No hay plantillas para este filtro.
    </UCard>

    <UCard>
      <template #header>
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 class="font-bold">
              Métricas de envíos
            </h3>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              {{ metricas?.periodo ?? 'Todos los periodos' }}
            </p>
          </div>
          <div class="flex items-end gap-2">
            <UFormField label="Desde">
              <UInput
                v-model="filtroDesde"
                type="date"
              />
            </UFormField>
            <UFormField label="Hasta">
              <UInput
                v-model="filtroHasta"
                type="date"
              />
            </UFormField>
            <UButton
              color="primary"
              icon="i-lucide-search"
              :loading="cargandoMetricas"
              @click="cargarMetricas"
            >
              Aplicar
            </UButton>
          </div>
        </div>
      </template>

      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <USkeleton
            v-if="cargandoMetricas"
            class="h-22 rounded-xl"
          />
          <UiStatCard
            v-else
            titulo="Enviados"
            :valor="String(metricas?.resumen?.enviado ?? 0)"
            icono="i-lucide-send"
            color="success"
          />
          <USkeleton
            v-if="cargandoMetricas"
            class="h-22 rounded-xl"
          />
          <UiStatCard
            v-else
            titulo="Omitidos"
            :valor="String(metricas?.resumen?.omitido ?? 0)"
            icono="i-lucide-pause"
            color="warning"
          />
          <USkeleton
            v-if="cargandoMetricas"
            class="h-22 rounded-xl"
          />
          <UiStatCard
            v-else
            titulo="Fallidos"
            :valor="String(metricas?.resumen?.fallido ?? 0)"
            icono="i-lucide-x-circle"
            color="error"
          />
          <USkeleton
            v-if="cargandoMetricas"
            class="h-22 rounded-xl"
          />
          <UiStatCard
            v-else
            titulo="Tasa de éxito"
            :valor="`${metricas?.resumen?.tasa_exito ?? 0}%`"
            icono="i-lucide-percent"
            color="info"
            :footer="`${metricas?.resumen?.total ?? 0} envíos en total`"
          />
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <UCard>
            <template #header>
              <h3 class="font-bold">
                Por canal
              </h3>
            </template>
            <EmptyState
              v-if="!filasCanal.length && !cargandoMetricas"
              icono="i-lucide-radio"
              titulo="Sin envíos"
              descripcion="No hay envíos registrados en el periodo."
            />
            <UiResponsiveTable
              v-else
              sticky
              :data="filasCanal"
              :columns="columnsCanal"
            />
          </UCard>

          <UCard>
            <template #header>
              <h3 class="font-bold">
                Por plantilla
              </h3>
            </template>
            <EmptyState
              v-if="!filasPlantillaMetrica.length && !cargandoMetricas"
              icono="i-lucide-layout-template"
              titulo="Sin envíos"
              descripcion="Ninguna plantilla envió mensajes en el periodo."
            />
            <UiResponsiveTable
              v-else
              sticky
              :data="filasPlantillaMetrica"
              :columns="columnsPlantillaMetrica"
            />
          </UCard>
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <div class="flex justify-between items-center">
          <h3 class="font-bold">
            Historial de envíos
          </h3>
          <span class="text-sm text-gray-500">
            {{ historial.length }} registros
          </span>
        </div>
      </template>
      <EmptyState
        v-if="!historial.length && !cargandoMetricas"
        icono="i-lucide-history"
        titulo="Sin envíos registrados"
        descripcion="Los mensajes enviados, omitidos y fallidos aparecerán aquí."
      />
      <UiResponsiveTable
        v-else
        sticky
        :data="filasHistorial"
        :columns="columnsHistorial"
        class="max-h-[40vh]"
      >
        <template #estado-cell="{ row }">
          <UBadge
            :color="colorEstadoEnvio(row.original.estado)"
            variant="subtle"
          >
            {{ row.original.estado }}
          </UBadge>
        </template>
      </UiResponsiveTable>
    </UCard>

    <UModal
      :ui="{ content: 'max-w-4xl' }"
      :open="modalEditar"
      @update:open="modalEditar = $event"
    >
      <template #title>
        {{ plantillaEditando ? 'Editar plantilla' : 'Nueva plantilla' }}
      </template>
      <template #body>
        <div class="grid grid-cols-1 md:grid-cols-[1fr_260px] gap-4">
          <div class="space-y-4 min-w-0">
            <UFormField
              label="Clave"
              required
              hint="Identificador en minúsculas (ej: solicitud_aprobada)"
            >
              <UInput
                v-model="form.clave"
                :disabled="!!plantillaEditando"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Canal"
              required
            >
              <USelect
                v-model="form.canal"
                :items="[
                  { label: 'WhatsApp (principal)', value: 'whatsapp' },
                  { label: 'Email', value: 'email' },
                  { label: 'SMS', value: 'sms' }
                ]"
                :disabled="!!plantillaEditando"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Nombre"
              required
            >
              <UInput
                v-model="form.nombre"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Asunto (solo email)">
              <UInput
                v-model="form.asunto"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Adjunto del mensaje"
              hint="El comprobante de pago adjunta automáticamente el PDF del recibo y es compatible con plantillas de Meta con encabezado DOCUMENT."
            >
              <USelect
                v-model="form.adjunto"
                :items="OPCIONES_ADJUNTO"
                :disabled="form.canal !== 'whatsapp'"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Cuerpo"
              required
              hint="Usa {{variable}}; haz clic en una variable del panel para insertarla"
            >
              <UTextarea
                ref="cuerpoRef"
                v-model="form.cuerpo"
                :rows="7"
                class="w-full font-mono"
              />
            </UFormField>
            <UFormField label="Activa">
              <USwitch v-model="form.activa" />
            </UFormField>
          </div>

          <!-- Panel lateral de variables dinámicas -->
          <div class="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2 max-h-[60vh] overflow-y-auto">
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Variables disponibles
            </p>
            <div
              v-for="grupo in gruposVariables"
              :key="grupo.categoria"
              class="space-y-1"
            >
              <button
                type="button"
                class="flex w-full items-center justify-between text-left text-xs font-semibold text-primary py-1"
                @click="categoriaAbierta = categoriaAbierta === grupo.categoria ? null : grupo.categoria"
              >
                <span>{{ grupo.categoria }}</span>
                <UIcon
                  :name="categoriaAbierta === grupo.categoria ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'"
                  class="w-3.5 h-3.5"
                />
              </button>
              <div
                v-if="categoriaAbierta === grupo.categoria"
                class="space-y-1.5"
              >
                <div
                  v-for="v in grupo.variables"
                  :key="v.variable"
                  class="rounded-md bg-gray-50 dark:bg-gray-800/60 p-2"
                >
                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      class="flex-1 text-left font-mono text-[11px] text-primary hover:underline truncate"
                      :title="`${v.descripcion} — clic para insertar`"
                      @click="insertarVariable(v.variable)"
                    >
                      {{ varTexto(v.variable) }}
                    </button>
                    <UButton
                      icon="i-lucide-copy"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      aria-label="Copiar"
                      :title="'Copiar ' + v.variable"
                      @click="copiarVariable(v.variable)"
                    />
                  </div>
                  <p class="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                    {{ v.descripcion }}
                    <span class="text-gray-400">· ej: {{ v.ejemplo }}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Vista previa en tiempo real -->
        <div
          v-if="vistaPreviaViva"
          class="mt-4 rounded-lg border border-success/40 bg-success/5 p-3 text-sm space-y-1.5"
        >
          <p class="text-xs font-semibold text-success">
            Vista previa (con valores de ejemplo)
          </p>
          <p class="whitespace-pre-wrap">
            {{ vistaPreviaViva.cuerpo_ejemplo || vistaPreviaViva.cuerpo }}
          </p>
          <p
            v-if="variablesInvalidas.length"
            class="text-xs text-warning"
          >
            Variables no reconocidas: {{ variablesInvalidas.join(', ') }}
          </p>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="() => { modalEditar = false }"
          />
          <UButton
            label="Guardar"
            color="primary"
            icon="i-lucide-save"
            :loading="enviando"
            @click="guardar"
          />
        </div>
      </template>
    </UModal>

    <UModal
      :open="modalPrevisualizar"
      @update:open="modalPrevisualizar = $event"
    >
      <template #title>
        Previsualizar plantilla
      </template>
      <template #body>
        <div class="space-y-4">
          <UFormField label="Clave">
            <UInput
              v-model="formPreview.clave"
              placeholder="ej: recordatorio_vencimiento"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Canal">
            <USelect
              v-model="formPreview.canal"
              :items="[
                { label: 'Email', value: 'email' },
                { label: 'SMS', value: 'sms' },
                { label: 'WhatsApp', value: 'whatsapp' }
              ]"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Cuerpo"
            hint="Las variables se reemplazan con el contexto"
          >
            <UTextarea
              v-model="formPreview.cuerpo"
              :rows="4"
              placeholder="Hola {{cliente_nombre}}, tu cuota vence el {{fecha_vencimiento}}"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Contexto (JSON)"
            hint="Ej: {&quot;cliente_nombre&quot;: &quot;María&quot;, &quot;fecha_vencimiento&quot;: &quot;2026-10-15&quot;}"
          >
            <UTextarea
              v-model="formPreview.contexto"
              :rows="3"
              class="w-full font-mono"
            />
          </UFormField>

          <div
            v-if="previewResultado"
            class="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2 text-sm"
          >
            <p
              v-if="previewResultado.asunto"
              class="font-medium"
            >
              {{ previewResultado.asunto }}
            </p>
            <p class="whitespace-pre-wrap">
              {{ previewResultado.cuerpo_ejemplo || previewResultado.cuerpo }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Variables: {{ previewResultado.variables.join(', ') || 'ninguna' }}
            </p>
            <p
              v-if="previewResultado.variables_no_reconocidas?.length"
              class="text-xs text-warning"
            >
              Variables no reconocidas: {{ previewResultado.variables_no_reconocidas.join(', ') }}
            </p>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cerrar"
            color="neutral"
            variant="outline"
            @click="() => { modalPrevisualizar = false }"
          />
          <UButton
            label="Previsualizar"
            color="primary"
            icon="i-lucide-eye"
            :loading="enviando"
            @click="previsualizar"
          />
        </div>
      </template>
    </UModal>

    <ConfirmDialog
      :open="!!confirmandoEliminar"
      titulo="Eliminar plantilla"
      :mensaje="`¿Eliminar la plantilla '${confirmandoEliminar?.nombre}'?`"
      :loading="enviando"
      @update:open="(v: boolean) => !v && (confirmandoEliminar = null)"
      @confirmar="eliminar"
    />
  </div>
</template>
