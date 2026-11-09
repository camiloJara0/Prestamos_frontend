<script setup lang="ts">
import type {
  EstadoEvento,
  EventoAgenda,
  EventoAgendaCreate,
  FiltroAgenda,
  TipoCitaCreate,
  TipoEvento,
  VistaCalendario
} from '#shared/types/agenda'
import { ETIQUETAS_EVENTO, useAgenda } from '~/composables/domain/useAgenda'
import { normalizeApiError } from '~/composables/useApi'
import PageHeader from '~/components/ui/PageHeader.vue'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'
import CalendarioMensual from '~/components/agenda/CalendarioMensual.vue'
import CalendarioSemanal from '~/components/agenda/CalendarioSemanal.vue'
import ListaEventos from '~/components/agenda/ListaEventos.vue'
import EventoModal from '~/components/agenda/EventoModal.vue'
import TipoCitaModal from '~/components/agenda/TipoCitaModal.vue'

definePageMeta({
  middleware: 'auth'
})

const toast = useToast()

const {
  eventos,
  tiposCita,
  resumen,
  loading,
  vista,
  fechaSeleccionada,
  filtros,
  eventosDelDia,
  eventosPorFecha,
  fetchEventos,
  fetchResumen,
  crear,
  actualizar,
  eliminar,
  completar,
  cancelar,
  fetchTiposCita,
  crearTipoCita,
  actualizarTipoCita,
  eliminarTipoCita
} = useAgenda()

function iso(d: Date): string {
  const anio = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

function parsearISO(fecha: string): [number, number, number] {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return [anio ?? 1970, mes ?? 1, dia ?? 1]
}

const rango = computed(() => {
  const [anio, mes, dia] = parsearISO(fechaSeleccionada.value)
  if (vista.value === 'dia') {
    return { desde: fechaSeleccionada.value, hasta: fechaSeleccionada.value }
  }
  if (vista.value === 'semana') {
    const sel = new Date(anio, mes - 1, dia)
    const offset = (sel.getDay() + 6) % 7
    const inicio = new Date(anio, mes - 1, dia - offset)
    const fin = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 6)
    return { desde: iso(inicio), hasta: iso(fin) }
  }
  const inicio = new Date(anio, mes - 1, 1)
  const fin = new Date(anio, mes, 0)
  return { desde: iso(inicio), hasta: iso(fin) }
})

const mesLegible = computed(() => {
  const fecha = new Date(`${fechaSeleccionada.value}T12:00:00`)
  return fecha.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
})

async function cargar() {
  const r = rango.value
  await Promise.all([fetchEventos(r.desde, r.hasta), fetchResumen(fechaSeleccionada.value)])
}

function cambiarVista(nueva: VistaCalendario) {
  vista.value = nueva
  cargar()
}

function navegar(paso: number) {
  const [anio, mes, dia] = parsearISO(fechaSeleccionada.value)
  let d: Date
  if (vista.value === 'dia') {
    d = new Date(anio, mes - 1, dia + paso)
  } else if (vista.value === 'semana') {
    d = new Date(anio, mes - 1, dia + paso * 7)
  } else {
    d = new Date(anio, mes - 1 + paso, 1)
    const diasEnMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    d.setDate(Math.min(dia, diasEnMes))
  }
  fechaSeleccionada.value = iso(d)
  cargar()
}

function irHoy() {
  fechaSeleccionada.value = iso(new Date())
  cargar()
}

function seleccionarFecha(fecha: string) {
  fechaSeleccionada.value = fecha
  fetchResumen(fecha)
}

onMounted(async () => {
  await Promise.all([fetchTiposCita(), cargar()])
})

// -- Modal de evento --
const modalEventoAbierto = ref(false)
const eventoEditando = ref<EventoAgenda | null>(null)
const fechaModal = ref('')
const guardandoEvento = ref(false)
const confirmarEliminarEvento = ref<EventoAgenda | null>(null)

function nuevoEvento(fecha?: string) {
  eventoEditando.value = null
  fechaModal.value = fecha ?? fechaSeleccionada.value
  modalEventoAbierto.value = true
}

function editarEvento(evento: EventoAgenda) {
  eventoEditando.value = evento
  fechaModal.value = evento.fecha
  modalEventoAbierto.value = true
}

async function guardarEvento(data: EventoAgendaCreate) {
  guardandoEvento.value = true
  try {
    if (eventoEditando.value) {
      await actualizar(eventoEditando.value.id, data)
      toast.add({ title: 'Evento actualizado', color: 'success' })
    } else {
      await crear(data)
      toast.add({ title: 'Evento creado', color: 'success' })
    }
    modalEventoAbierto.value = false
  } catch (e) {
    toast.add({ title: normalizeApiError(e).detail || 'No se pudo guardar', color: 'error' })
  } finally {
    guardandoEvento.value = false
  }
}

async function completarEvento(id: number) {
  try {
    await completar(id)
    toast.add({ title: 'Evento marcado como completado', color: 'success' })
  } catch (e) {
    toast.add({ title: normalizeApiError(e).detail || 'No se pudo completar', color: 'error' })
  }
}

async function cancelarEvento(id: number) {
  try {
    await cancelar(id)
    toast.add({ title: 'Evento cancelado', color: 'neutral' })
  } catch (e) {
    toast.add({ title: normalizeApiError(e).detail || 'No se pudo cancelar', color: 'error' })
  }
}

async function confirmarEliminar() {
  const evento = confirmarEliminarEvento.value
  if (!evento) return
  try {
    await eliminar(evento.id)
    toast.add({ title: 'Evento eliminado', color: 'success' })
    confirmarEliminarEvento.value = null
  } catch (e) {
    toast.add({ title: normalizeApiError(e).detail || 'No se pudo eliminar', color: 'error' })
  }
}

function pedirEliminarEvento(id: number) {
  confirmarEliminarEvento.value = eventos.value.find(e => e.id === id) ?? null
}

// -- Modal de tipos de cita --
const modalTiposAbierto = ref(false)
const guardandoTipo = ref(false)
const errorTipo = ref<string | null>(null)

async function guardarTipoCita(data: TipoCitaCreate) {
  guardandoTipo.value = true
  errorTipo.value = null
  try {
    await crearTipoCita(data)
    toast.add({ title: 'Tipo de cita creado', color: 'success' })
  } catch (e) {
    errorTipo.value = normalizeApiError(e).detail
  } finally {
    guardandoTipo.value = false
  }
}

async function editarTipoCita(id: number, data: Partial<TipoCitaCreate> & { estado?: string }) {
  guardandoTipo.value = true
  errorTipo.value = null
  try {
    await actualizarTipoCita(id, data)
    toast.add({ title: 'Tipo de cita actualizado', color: 'success' })
  } catch (e) {
    errorTipo.value = normalizeApiError(e).detail
  } finally {
    guardandoTipo.value = false
  }
}

async function borrarTipoCita(id: number) {
  try {
    await eliminarTipoCita(id)
    toast.add({ title: 'Tipo de cita eliminado', color: 'success' })
  } catch (e) {
    toast.add({ title: normalizeApiError(e).detail || 'No se pudo eliminar', color: 'error' })
  }
}

const itemsTipoFiltro = [
  { label: 'Todos los tipos', value: 'all' as const },
  ...(Object.keys(ETIQUETAS_EVENTO) as TipoEvento[]).map(t => ({ label: ETIQUETAS_EVENTO[t], value: t }))
]

const itemsEstadoFiltro = [
  { label: 'Todos los estados', value: 'all' as const },
  { label: 'Pendiente', value: 'pendiente' as const },
  { label: 'Completado', value: 'completado' as const },
  { label: 'Cancelado', value: 'cancelado' as const },
  { label: 'Vencido', value: 'vencido' as const }
]

const filtroTipo = ref<FiltroAgenda | TipoEvento>('all')
const filtroEstado = ref<FiltroAgenda | EstadoEvento>('all')

watch([filtroTipo, filtroEstado], () => {
  filtros.value.tipo = filtroTipo.value !== 'all' ? filtroTipo.value : undefined
  filtros.value.estado = filtroEstado.value !== 'all' ? filtroEstado.value : undefined
  cargar()
})

const itemsVista: { label: string, value: VistaCalendario }[] = [
  { label: 'Día', value: 'dia' },
  { label: 'Semana', value: 'semana' },
  { label: 'Mes', value: 'mes' }
]
</script>

<template>
  <div class="p-4 sm:p-6 flex flex-col gap-5">
    <PageHeader
      titulo="Agenda"
      descripcion="Vencimientos, recogidas, citas y seguimientos en un solo calendario."
      icono="i-lucide-calendar"
    >
      <template #actions>
        <UButton
          label="Gestionar tipos de cita"
          color="neutral"
          variant="outline"
          icon="i-lucide-tags"
          @click="() => { modalTiposAbierto = true }"
        />
        <UButton
          label="Nuevo evento"
          color="primary"
          icon="i-lucide-plus"
          @click="nuevoEvento()"
        />
      </template>
    </PageHeader>

    <!-- Barra de herramientas -->
    <div class="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 dark:border-gray-700/60 bg-white dark:bg-gray-900 px-4 py-3">
      <div class="flex items-center rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <button
          v-for="opcion in itemsVista"
          :key="opcion.value"
          class="px-3 py-1.5 text-xs font-medium transition-colors"
          :class="vista === opcion.value
            ? 'bg-primary text-white'
            : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'"
          @click="cambiarVista(opcion.value)"
        >
          {{ opcion.label }}
        </button>
      </div>

      <div class="flex items-center gap-1">
        <UButton
          label="Hoy"
          color="neutral"
          variant="subtle"
          size="sm"
          @click="irHoy"
        />
        <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="ghost"
          size="sm"
          title="Anterior"
          @click="navegar(-1)"
        />
        <span class="ml-2 text-sm font-semibold capitalize">{{ mesLegible }}</span>
        <UButton
          icon="i-lucide-chevron-right"
          color="neutral"
          variant="ghost"
          size="sm"
          title="Siguiente"
          @click="navegar(1)"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2 ml-auto">
        <USelect
          v-model="filtroTipo"
          :items="itemsTipoFiltro"
          size="sm"
          class="w-44"
        />
        <USelect
          v-model="filtroEstado"
          :items="itemsEstadoFiltro"
          size="sm"
          class="w-44"
        />
        <div
          v-if="resumen"
          class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400"
        >
          <UBadge
            size="sm"
            variant="subtle"
            color="info"
          >
            {{ resumen.total_dia }} hoy
          </UBadge>
          <UBadge
            size="sm"
            variant="subtle"
            color="neutral"
          >
            {{ resumen.total_mes }} en el mes
          </UBadge>
        </div>
      </div>
    </div>

    <!-- Vistas -->
    <div
      v-if="vista === 'dia'"
      class="max-w-3xl"
    >
      <ListaEventos
        :eventos="eventosDelDia"
        :tipos-cita="tiposCita"
        :titulo="`Eventos del ${fechaSeleccionada}`"
        :vacio="'No hay eventos para este día.'"
        :class="{ 'opacity-60': loading }"
        @editar="editarEvento"
        @completar="completarEvento"
        @cancelar="cancelarEvento"
        @eliminar="pedirEliminarEvento"
      />
    </div>

    <div
      v-else
      class="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5"
    >
      <CalendarioMensual
        v-if="vista === 'mes'"
        :fecha="fechaSeleccionada"
        :eventos-por-fecha="eventosPorFecha"
        :tipos-cita="tiposCita"
        @seleccionar="seleccionarFecha"
        @crear="nuevoEvento"
        @evento="editarEvento"
      />
      <CalendarioSemanal
        v-else
        :fecha="fechaSeleccionada"
        :eventos-por-fecha="eventosPorFecha"
        :tipos-cita="tiposCita"
        @seleccionar="seleccionarFecha"
        @crear="nuevoEvento"
        @evento="editarEvento"
      />

      <div class="rounded-2xl border border-gray-200 dark:border-gray-700/60 bg-white dark:bg-gray-900 p-4">
        <ListaEventos
          :eventos="eventosDelDia"
          :tipos-cita="tiposCita"
          :titulo="`Eventos del ${fechaSeleccionada}`"
          :vacio="'Selecciona un día con eventos o crea uno nuevo.'"
          @editar="editarEvento"
          @completar="completarEvento"
          @cancelar="cancelarEvento"
          @eliminar="pedirEliminarEvento"
        />
      </div>
    </div>

    <EventoModal
      :open="modalEventoAbierto"
      :evento="eventoEditando"
      :fecha-default="fechaModal"
      :tipos-cita="tiposCita"
      :guardando="guardandoEvento"
      @update:open="modalEventoAbierto = $event"
      @guardar="guardarEvento"
    />

    <TipoCitaModal
      :open="modalTiposAbierto"
      :tipos-cita="tiposCita"
      :guardando="guardandoTipo"
      @update:open="modalTiposAbierto = $event"
      @crear="guardarTipoCita"
      @actualizar="editarTipoCita"
      @eliminar="borrarTipoCita"
    />

    <ConfirmDialog
      :open="!!confirmarEliminarEvento"
      titulo="Eliminar evento"
      :mensaje="`¿Eliminar el evento ${confirmarEliminarEvento?.titulo ?? ''}?`"
      @update:open="(v: boolean) => !v && (confirmarEliminarEvento = null)"
      @confirmar="confirmarEliminar"
    />
  </div>
</template>
