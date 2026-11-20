<script setup lang="ts">
import { z } from 'zod'
import type { Campana, CampanaIn, EstadoCampana, FrecuenciaCampana, FiltroCampana } from '#shared/types/campana'
import type { Plantilla } from '#shared/types/plantilla'
import { getCampanas, crearCampana, actualizarCampana, eliminarCampana, ejecutarCampana } from '~/services/api/campanas'
import { getPlantillas } from '~/services/api/plantilla'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'

const toast = useToast()
const formateo = useFormatters()

const DIAS_SEMANA = [
  { label: 'Lunes', value: 0 },
  { label: 'Martes', value: 1 },
  { label: 'Miércoles', value: 2 },
  { label: 'Jueves', value: 3 },
  { label: 'Viernes', value: 4 },
  { label: 'Sábado', value: 5 },
  { label: 'Domingo', value: 6 }
]

const FRECUENCIAS: { label: string, value: FrecuenciaCampana }[] = [
  { label: 'Diario', value: 'diario' },
  { label: 'Semanal', value: 'semanal' },
  { label: 'Mensual', value: 'mensual' }
]

const FILTROS: { label: string, value: FiltroCampana }[] = [
  { label: 'Próximas a vencer', value: 'proximos' },
  { label: 'Vencidas (mora)', value: 'vencidos' }
]

const OPCIONES_DIAS = [
  { label: '1 día', value: 1 },
  { label: '3 días', value: 3 },
  { label: '5 días', value: 5 },
  { label: '7 días', value: 7 },
  { label: '14 días', value: 14 },
  { label: '30 días', value: 30 }
]

const schema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio').max(120),
  plantilla_id: z.number({ message: 'Selecciona una plantilla' }).int(),
  hora_ejecucion: z.string().regex(/^\d{2}:\d{2}$/, 'Hora en formato HH:MM'),
  frecuencia: z.enum(['diario', 'semanal', 'mensual']),
  dia_semana: z.number().min(0).max(6).nullable().optional(),
  dia_mes: z.number().min(1).max(28).nullable().optional(),
  filtro_tipo: z.enum(['proximos', 'vencidos']),
  filtro_dias: z.number().min(1).max(30)
})

type Formulario = z.output<typeof schema>

const campanas = ref<Campana[]>([])
const plantillas = ref<Plantilla[]>([])
const loading = ref(false)
const modalAbierto = ref(false)
const editando = ref<Campana | null>(null)
const confirmarEliminar = ref<Campana | null>(null)
const ejecutando = ref<number | null>(null)
const cambiandoEstado = ref<number | null>(null)
const enviando = ref(false)

const formulario = ref<Formulario>({
  nombre: '',
  plantilla_id: 0,
  hora_ejecucion: '08:00',
  frecuencia: 'diario',
  dia_semana: null,
  dia_mes: null,
  filtro_tipo: 'proximos',
  filtro_dias: 3
})
const errores = ref<Record<string, string>>({})

const opcionesPlantilla = computed(() =>
  plantillas.value.map(p => ({ label: `${p.nombre} (${p.canal})`, value: p.id }))
)

function descripcionPrograma(c: Campana): string {
  const hora = c.hora_ejecucion.slice(0, 5)
  if (c.frecuencia === 'semanal') {
    const dia = DIAS_SEMANA.find(d => d.value === c.dia_semana)?.label ?? '—'
    return `${dia} ${hora}`
  }
  if (c.frecuencia === 'mensual') return `Día ${c.dia_mes ?? '—'} · ${hora}`
  return `Diario ${hora}`
}

function descripcionFiltro(c: Campana): string {
  const tipo = FILTROS.find(f => f.value === c.filtro_tipo)?.label ?? c.filtro_tipo
  return `${tipo} (${c.filtro_dias} día${c.filtro_dias === 1 ? '' : 's'})`
}

const filas = computed(() => campanas.value.map(c => ({
  ...c,
  programa: descripcionPrograma(c),
  filtro: descripcionFiltro(c),
  ultima: c.ultima_ejecucion ? formateo.formatoFecha(String(c.ultima_ejecucion).slice(0, 10)) : 'Nunca'
})))

const columnas = [
  { accessorKey: 'nombre', header: 'Nombre' },
  { accessorKey: 'plantilla_nombre', header: 'Plantilla' },
  { accessorKey: 'programa', header: 'Programación' },
  { accessorKey: 'filtro', header: 'Destinatarios' },
  { accessorKey: 'ultima', header: 'Última ejecución' },
  { accessorKey: 'estado', header: 'Estado' },
  { id: 'acciones', header: 'Acciones' }
]

async function cargar() {
  loading.value = true
  try {
    const [listaCampanas, listaPlantillas] = await Promise.all([getCampanas(), getPlantillas()])
    campanas.value = listaCampanas
    plantillas.value = listaPlantillas
  } catch {
    toast.add({ title: 'No se pudieron cargar las campañas', color: 'error' })
  } finally {
    loading.value = false
  }
}
cargar()

function abrirNueva() {
  editando.value = null
  formulario.value = {
    nombre: '',
    plantilla_id: plantillas.value[0]?.id ?? 0,
    hora_ejecucion: '08:00',
    frecuencia: 'diario',
    dia_semana: null,
    dia_mes: null,
    filtro_tipo: 'proximos',
    filtro_dias: 3
  }
  errores.value = {}
  modalAbierto.value = true
}

function abrirEdicion(c: Campana) {
  editando.value = c
  formulario.value = {
    nombre: c.nombre,
    plantilla_id: c.plantilla_id,
    hora_ejecucion: c.hora_ejecucion.slice(0, 5),
    frecuencia: c.frecuencia,
    dia_semana: c.dia_semana,
    dia_mes: c.dia_mes,
    filtro_tipo: c.filtro_tipo,
    filtro_dias: c.filtro_dias
  }
  errores.value = {}
  modalAbierto.value = true
}

async function guardar() {
  const parseo = schema.safeParse(formulario.value)
  if (!parseo.success) {
    errores.value = {}
    for (const issue of parseo.error.issues) {
      const campo = String(issue.path[0] ?? '')
      errores.value[campo] ??= issue.message
    }
    return
  }
  if (parseo.data.frecuencia === 'semanal' && parseo.data.dia_semana === null) {
    errores.value = { dia_semana: 'Selecciona el día de la semana' }
    return
  }
  if (parseo.data.frecuencia === 'mensual' && parseo.data.dia_mes === null) {
    errores.value = { dia_mes: 'Ingresa el día del mes (1-28)' }
    return
  }
  errores.value = {}

  const payload: CampanaIn = {
    nombre: parseo.data.nombre,
    plantilla_id: parseo.data.plantilla_id,
    hora_ejecucion: parseo.data.hora_ejecucion,
    frecuencia: parseo.data.frecuencia,
    dia_semana: parseo.data.frecuencia === 'semanal' ? (parseo.data.dia_semana ?? null) : null,
    dia_mes: parseo.data.frecuencia === 'mensual' ? (parseo.data.dia_mes ?? null) : null,
    filtro_tipo: parseo.data.filtro_tipo,
    filtro_dias: parseo.data.filtro_dias
  }

  enviando.value = true
  try {
    if (editando.value) {
      await actualizarCampana(editando.value.id, payload)
      toast.add({ title: 'Campaña actualizada y reprogramada', color: 'success' })
    } else {
      await crearCampana(payload)
      toast.add({ title: 'Campaña creada y programada', color: 'success' })
    }
    modalAbierto.value = false
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo guardar la campaña', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function alternarEstado(c: Campana) {
  const nuevo: EstadoCampana = c.estado === 'activo' ? 'inactivo' : 'activo'
  cambiandoEstado.value = c.id
  try {
    await actualizarCampana(c.id, { estado: nuevo })
    toast.add({
      title: nuevo === 'activo' ? 'Campaña activada y programada' : 'Campaña desactivada',
      color: nuevo === 'activo' ? 'success' : 'neutral'
    })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo cambiar el estado', color: 'error' })
  } finally {
    cambiandoEstado.value = null
  }
}

async function ejecutar(c: Campana) {
  ejecutando.value = c.id
  try {
    await ejecutarCampana(c.id)
    toast.add({ title: `'${c.nombre}' ejecutada (revisa el resultado en los envíos)`, color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo ejecutar la campaña', color: 'error' })
  } finally {
    ejecutando.value = null
  }
}

async function confirmarEliminarCampana() {
  if (!confirmarEliminar.value) return
  enviando.value = true
  try {
    await eliminarCampana(confirmarEliminar.value.id)
    toast.add({ title: 'Campaña eliminada', color: 'success' })
    confirmarEliminar.value = null
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo eliminar', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <UAlert
      icon="i-lucide-megaphone"
      color="info"
      variant="subtle"
      title="Motor de campañas automáticas"
      description="Cada campaña activa se ejecuta en su horario vía Cron Job del servidor. Deduplicación diaria incluida: un cliente recibe el mismo aviso una vez por día."
    />

    <UCard>
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-bold">
              Campañas programadas
            </h3>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              {{ campanas.filter(c => c.estado === 'activo').length }} activas de {{ campanas.length }}
            </p>
          </div>
          <UButton
            label="Nueva campaña"
            color="primary"
            icon="i-lucide-plus"
            :disabled="!plantillas.length"
            @click="abrirNueva"
          />
        </div>
      </template>

      <UAlert
        v-if="!plantillas.length"
        icon="i-lucide-info"
        color="warning"
        variant="subtle"
        title="No hay plantillas disponibles"
        description="Crea primero una plantilla de WhatsApp en la pestaña Plantillas."
      >
        <template #actions>
          <UButton
            label="Ir a Plantillas"
            color="warning"
            variant="soft"
            to="/notificaciones?tab=plantillas"
          />
        </template>
      </UAlert>

      <div
        v-else-if="loading"
        class="space-y-2"
      >
        <USkeleton
          v-for="i in 3"
          :key="i"
          class="h-12"
        />
      </div>

      <div
        v-else-if="!campanas.length"
        class="py-8 text-center"
      >
        <UIcon
          name="i-lucide-megaphone"
          class="mx-auto mb-2 size-10 text-gray-300"
        />
        <p class="text-sm text-gray-500">
          Aún no hay campañas. Crea la primera (ej. "Aviso de cuotas próximas a vencer", diario 08:00).
        </p>
      </div>

      <UiResponsiveTable
        v-else
        :data="filas"
        :columns="columnas"
      >
        <template #estado-cell="{ row }">
          <div class="flex items-center gap-2">
            <UBadge
              :color="row.original.estado === 'activo' ? 'success' : 'neutral'"
              variant="subtle"
            >
              {{ row.original.estado === 'activo' ? 'Activa' : 'Inactiva' }}
            </UBadge>
            <UButton
              :icon="row.original.estado === 'activo' ? 'i-lucide-pause' : 'i-lucide-play'"
              size="xs"
              color="neutral"
              variant="ghost"
              :loading="cambiandoEstado === row.original.id"
              :aria-label="row.original.estado === 'activo' ? 'Desactivar' : 'Activar'"
              @click="alternarEstado(row.original as unknown as Campana)"
            />
          </div>
        </template>
        <template #acciones-cell="{ row }">
          <div class="flex justify-end gap-1">
            <UButton
              icon="i-lucide-zap"
              size="xs"
              color="neutral"
              variant="ghost"
              label="Ejecutar"
              :loading="ejecutando === row.original.id"
              @click="ejecutar(row.original as unknown as Campana)"
            />
            <UButton
              icon="i-lucide-pencil"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="abrirEdicion(row.original as unknown as Campana)"
            />
            <UButton
              icon="i-lucide-trash-2"
              size="xs"
              color="error"
              variant="ghost"
              @click="confirmarEliminar = row.original as unknown as Campana"
            />
          </div>
        </template>
      </UiResponsiveTable>
    </UCard>

    <UModal
      :open="modalAbierto"
      :title="editando ? 'Editar campaña' : 'Nueva campaña'"
      @update:open="modalAbierto = $event"
    >
      <template #body>
        <div class="space-y-4">
          <UFormField
            label="Nombre del proceso"
            :error="errores.nombre || undefined"
          >
            <UInput
              v-model="formulario.nombre"
              placeholder="Aviso de cuotas próximas a vencer"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Plantilla de WhatsApp asociada"
            :error="errores.plantilla_id || undefined"
          >
            <USelect
              v-model="formulario.plantilla_id"
              :items="opcionesPlantilla"
              class="w-full"
              placeholder="Selecciona una plantilla"
            />
          </UFormField>

          <div class="grid grid-cols-2 gap-3">
            <UFormField
              label="Hora de ejecución"
              :error="errores.hora_ejecucion || undefined"
            >
              <UInput
                v-model="formulario.hora_ejecucion"
                type="time"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Frecuencia">
              <USelect
                v-model="formulario.frecuencia"
                :items="FRECUENCIAS"
                class="w-full"
              />
            </UFormField>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <UFormField
              v-if="formulario.frecuencia === 'semanal'"
              label="Día de la semana"
              :error="errores.dia_semana || undefined"
            >
              <USelect
                v-model="formulario.dia_semana"
                :items="DIAS_SEMANA"
                placeholder="Selecciona un día"
                class="w-full"
              />
            </UFormField>
            <UFormField
              v-if="formulario.frecuencia === 'mensual'"
              label="Día del mes"
              hint="1 al 28"
              :error="errores.dia_mes || undefined"
            >
              <UInput
                v-model.number="formulario.dia_mes"
                type="number"
                :min="1"
                :max="28"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Filtro de clientes">
              <USelect
                v-model="formulario.filtro_tipo"
                :items="FILTROS"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Horizonte"
              hint="Días de anticipación"
            >
              <USelect
                v-model="formulario.filtro_dias"
                :items="OPCIONES_DIAS"
                class="w-full"
              />
            </UFormField>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="() => { modalAbierto = false }"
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

    <ConfirmDialog
      :open="!!confirmarEliminar"
      titulo="Eliminar campaña"
      :mensaje="`¿Eliminar la campaña '${confirmarEliminar?.nombre ?? ''}'? Su programación se retirará del Cron.`"
      :loading="enviando"
      @update:open="(v: boolean) => !v && (confirmarEliminar = null)"
      @confirmar="confirmarEliminarCampana"
    />
  </div>
</template>
