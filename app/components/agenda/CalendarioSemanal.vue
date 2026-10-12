<script setup lang="ts">
import type { EventoAgenda, TipoCita } from '#shared/types/agenda'
import { colorDeEvento } from '~/composables/domain/useAgenda'

const props = withDefaults(defineProps<{
  fecha: string
  eventosPorFecha: Map<string, EventoAgenda[]>
  tiposCita?: TipoCita[]
}>(), {
  tiposCita: () => []
})

const emit = defineEmits<{
  seleccionar: [fecha: string]
  crear: [fecha: string]
  evento: [evento: EventoAgenda]
}>()

const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

type Dia = {
  fecha: string
  numero: number
  esHoy: boolean
}

function aFechaISO(d: Date): string {
  const anio = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

function parsearISO(fecha: string): [number, number, number] {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return [anio ?? 1970, mes ?? 1, dia ?? 1]
}

const hoyISO = aFechaISO(new Date())

const dias = computed<Dia[]>(() => {
  const [anio, mes, diaSel] = parsearISO(props.fecha)
  const seleccionada = new Date(anio, mes - 1, diaSel)
  const offset = (seleccionada.getDay() + 6) % 7
  const inicio = new Date(anio, mes - 1, diaSel - offset)

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)
    const iso = aFechaISO(d)
    return { fecha: iso, numero: d.getDate(), esHoy: iso === hoyISO }
  })
})

function eventosDe(fecha: string): EventoAgenda[] {
  return props.eventosPorFecha.get(fecha) ?? []
}
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700/60 bg-white dark:bg-gray-900">
    <div class="grid grid-cols-7 gap-px bg-gray-100 dark:bg-gray-800">
      <div
        v-for="(dia, idx) in dias"
        :key="dia.fecha"
        class="flex min-h-72 flex-col bg-white dark:bg-gray-900"
        :class="[
          dia.fecha === fecha
            ? 'ring-1 ring-inset ring-primary/40 bg-primary/5 dark:bg-primary/10'
            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
        ]"
      >
        <button
          class="flex items-center justify-between border-b border-gray-100 px-2 py-2 text-left dark:border-gray-800"
          @click="emit('seleccionar', dia.fecha)"
        >
          <span class="text-xs font-semibold text-gray-500 dark:text-gray-400">{{ DIAS_SEMANA[idx] }}</span>
          <span
            class="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold"
            :class="dia.esHoy ? 'bg-primary text-white' : 'text-gray-700 dark:text-gray-300'"
          >{{ dia.numero }}</span>
        </button>

        <div class="flex flex-1 flex-col gap-1 p-1.5">
          <button
            v-for="evento in eventosDe(dia.fecha)"
            :key="evento.id"
            class="rounded-md border-l-2 px-1.5 py-1 text-left transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
            :style="{ borderLeftColor: colorDeEvento(evento, tiposCita) }"
            :title="evento.titulo"
            @click="emit('evento', evento)"
          >
            <span class="block truncate text-[11px] font-medium text-gray-700 dark:text-gray-300">
              <template v-if="evento.hora_inicio">
                <span class="font-mono text-gray-400">{{ evento.hora_inicio }}</span>
              </template>
              {{ evento.titulo }}
            </span>
            <span
              v-if="evento.cliente_nombre"
              class="block truncate text-[10px] text-gray-400"
            >{{ evento.cliente_nombre }}</span>
          </button>

          <button
            class="mt-auto rounded-md border border-dashed border-gray-200 py-1 text-[11px] text-gray-400 transition-colors hover:border-primary/40 hover:text-primary dark:border-gray-700"
            @click="emit('crear', dia.fecha)"
          >
            + Evento
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
