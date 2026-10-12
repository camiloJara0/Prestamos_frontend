<script setup lang="ts">
import { z } from 'zod'
import type { Cliente } from '#shared/types/clientes'
import type { Prestamo } from '#shared/types/prestamo'
import type { EventoAgenda, EventoAgendaCreate, TipoCita, TipoEvento } from '#shared/types/agenda'
import { ETIQUETAS_EVENTO } from '~/composables/domain/useAgenda'
import { getClientes } from '~/services/api/clientes'
import { getPrestamos } from '~/services/api/prestamo'

const props = withDefaults(defineProps<{
  open: boolean
  evento?: EventoAgenda | null
  fechaDefault?: string
  tiposCita?: TipoCita[]
  guardando?: boolean
}>(), {
  evento: null,
  fechaDefault: '',
  tiposCita: () => [],
  guardando: false
})

const emit = defineEmits<{
  'update:open': [valor: boolean]
  'guardar': [data: EventoAgendaCreate]
}>()

const schema = z.object({
  tipo: z.enum(['cuota_vence', 'recogida', 'cita', 'seguimiento', 'otro']),
  titulo: z.string().trim().min(3, 'Mínimo 3 caracteres').max(200, 'Máximo 200 caracteres'),
  descripcion: z.string().max(500, 'Máximo 500 caracteres').optional().or(z.literal('')),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecciona una fecha'),
  hora_inicio: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM').optional().or(z.literal('')),
  hora_fin: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM').optional().or(z.literal('')),
  cliente_id: z.number().nullable().optional(),
  prestamo_id: z.number().nullable().optional(),
  tipo_cita_id: z.number().nullable().optional(),
  observaciones: z.string().max(500, 'Máximo 500 caracteres').optional().or(z.literal(''))
}).refine(
  d => !d.hora_inicio || !d.hora_fin || d.hora_fin > d.hora_inicio,
  { message: 'La hora final debe ser posterior a la inicial', path: ['hora_fin'] }
)

const form = reactive({
  tipo: 'seguimiento' as TipoEvento,
  titulo: '',
  descripcion: '',
  fecha: '',
  hora_inicio: '',
  hora_fin: '',
  cliente_id: undefined as number | undefined,
  prestamo_id: undefined as number | undefined,
  tipo_cita_id: undefined as number | undefined,
  observaciones: ''
})

const errores = ref<Record<string, string>>({})

const clientes = ref<Cliente[]>([])
const prestamos = ref<Prestamo[]>([])
const buscarCliente = ref('')
const cargandoPrestamos = ref(false)

const itemsTipo = (Object.keys(ETIQUETAS_EVENTO) as TipoEvento[]).map(t => ({
  label: ETIQUETAS_EVENTO[t],
  value: t
}))

const itemsTiposCita = computed(() =>
  props.tiposCita
    .filter(t => t.estado === 'activo')
    .map(t => ({ label: t.nombre, value: t.id }))
)

const clientesFiltrados = computed(() => {
  const q = buscarCliente.value.trim().toLowerCase()
  const base = q ? clientes.value.filter(c => c.nombre.toLowerCase().includes(q)) : clientes.value
  return base.slice(0, 80).map(c => ({ label: c.nombre, value: c.id }))
})

const itemsPrestamos = computed(() =>
  prestamos.value.map(p => ({
    label: `Préstamo #${p.id} · ${p.valor_cuota.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}`,
    value: p.id
  }))
)

const esCita = computed(() => form.tipo === 'cita')

watch(() => props.open, async (abierto) => {
  if (!abierto) return
  errores.value = {}
  buscarCliente.value = ''
  form.tipo = props.evento?.tipo ?? 'seguimiento'
  form.titulo = props.evento?.titulo ?? ''
  form.descripcion = props.evento?.descripcion ?? ''
  form.fecha = props.evento?.fecha ?? props.fechaDefault ?? new Date().toISOString().split('T')[0]
  form.hora_inicio = props.evento?.hora_inicio ?? ''
  form.hora_fin = props.evento?.hora_fin ?? ''
  form.cliente_id = props.evento?.cliente_id ?? undefined
  form.prestamo_id = props.evento?.prestamo_id ?? undefined
  form.tipo_cita_id = props.evento?.tipo_cita_id ?? undefined
  form.observaciones = props.evento?.observaciones ?? ''

  if (form.cliente_id) {
    await cargarPrestamos(form.cliente_id)
  } else {
    prestamos.value = []
  }

  if (clientes.value.length === 0) {
    try {
      clientes.value = (await getClientes({ page: 1, limit: 100 })).items
    } catch {
      clientes.value = []
    }
  }
})

async function alCambiarCliente(valor: number | null | undefined) {
  form.cliente_id = valor ?? undefined
  form.prestamo_id = undefined
  if (valor) {
    await cargarPrestamos(valor)
  } else {
    prestamos.value = []
  }
}

async function cargarPrestamos(clienteId: number) {
  cargandoPrestamos.value = true
  try {
    prestamos.value = (await getPrestamos({ cliente_id: clienteId, page: 1, limit: 100 })).items
  } catch {
    prestamos.value = []
  } finally {
    cargandoPrestamos.value = false
  }
}

function validar(): boolean {
  const resultado = schema.safeParse({ ...form })
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      errores.value[String(issue.path[0])] = issue.message
    }
    return false
  }
  errores.value = {}
  return true
}

function guardar() {
  if (!validar()) return
  const data: EventoAgendaCreate = {
    tipo: form.tipo,
    titulo: form.titulo.trim(),
    descripcion: form.descripcion || null,
    fecha: form.fecha,
    hora_inicio: form.hora_inicio || null,
    hora_fin: form.hora_fin || null,
    cliente_id: form.cliente_id ?? null,
    prestamo_id: form.prestamo_id ?? null,
    tipo_cita_id: esCita.value ? (form.tipo_cita_id ?? null) : null,
    observaciones: form.observaciones || null
  }
  emit('guardar', data)
}

function cerrar() {
  emit('update:open', false)
}
</script>

<template>
  <UModal
    :open="open"
    :ui="{ content: 'max-w-2xl' }"
    @update:open="emit('update:open', $event)"
  >
    <template #title>
      {{ evento ? 'Editar evento' : 'Nuevo evento' }}
    </template>

    <template #body>
      <form
        class="grid grid-cols-1 gap-4 sm:grid-cols-2"
        @submit.prevent="guardar"
      >
        <UFormField
          label="Tipo *"
          :error="errores.tipo"
          class="sm:col-span-1"
        >
          <USelect
            v-model="form.tipo"
            :items="itemsTipo"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Fecha *"
          :error="errores.fecha"
        >
          <UInput
            v-model="form.fecha"
            type="date"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Título *"
          :error="errores.titulo"
          class="sm:col-span-2"
        >
          <UInput
            v-model="form.titulo"
            placeholder="Ej: Recoger cuota en efectivo"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Descripción"
          :error="errores.descripcion"
          class="sm:col-span-2"
        >
          <UTextarea
            v-model="form.descripcion"
            :rows="2"
            class="w-full"
            placeholder="Detalles del evento"
          />
        </UFormField>

        <UFormField
          label="Hora inicio"
          :error="errores.hora_inicio"
        >
          <UInput
            v-model="form.hora_inicio"
            type="time"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Hora fin"
          :error="errores.hora_fin"
        >
          <UInput
            v-model="form.hora_fin"
            type="time"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Cliente"
          :error="errores.cliente_id"
        >
          <div class="w-full">
            <UInput
              v-model="buscarCliente"
              placeholder="Buscar cliente..."
              icon="i-lucide-search"
              class="w-full mb-1.5"
            />
            <USelect
              :model-value="form.cliente_id"
              :items="clientesFiltrados"
              placeholder="Sin cliente"
              class="w-full"
              @update:model-value="alCambiarCliente"
            />
          </div>
        </UFormField>

        <UFormField
          label="Préstamo"
          :error="errores.prestamo_id"
        >
          <USelect
            v-model="form.prestamo_id"
            :items="itemsPrestamos"
            :disabled="!form.cliente_id || cargandoPrestamos"
            :placeholder="form.cliente_id ? (cargandoPrestamos ? 'Cargando...' : 'Sin préstamo') : 'Selecciona un cliente'"
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-if="esCita"
          label="Tipo de cita"
          :error="errores.tipo_cita_id"
        >
          <USelect
            v-model="form.tipo_cita_id"
            :items="itemsTiposCita"
            placeholder="Sin tipo de cita"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Observaciones"
          :error="errores.observaciones"
          class="sm:col-span-2"
        >
          <UTextarea
            v-model="form.observaciones"
            :rows="2"
            class="w-full"
            placeholder="Notas internas"
          />
        </UFormField>
      </form>
    </template>

    <template #footer>
      <div class="flex justify-end gap-2 pt-2">
        <UButton
          label="Cancelar"
          color="neutral"
          variant="outline"
          :disabled="guardando"
          @click="cerrar"
        />
        <UButton
          label="Guardar"
          color="primary"
          icon="i-lucide-save"
          :loading="guardando"
          @click="guardar"
        />
      </div>
    </template>
  </UModal>
</template>
