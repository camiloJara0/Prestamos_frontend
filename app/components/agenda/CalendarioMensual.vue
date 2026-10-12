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

type Celda = {
  fecha: string
  dia: number
  enMesActual: boolean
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

const celdas = computed<Celda[]>(() => {
  const [anio, mes] = parsearISO(props.fecha)
  const primero = new Date(anio, mes - 1, 1)
  const offset = (primero.getDay() + 6) % 7
  const inicio = new Date(anio, mes - 1, 1 - offset)
  const diasEnMes = new Date(anio, mes, 0).getDate()
  const total = Math.ceil((offset + diasEnMes) / 7) * 7

  const resultado: Celda[] = []
  for (let i = 0; i < total; i++) {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)
    const iso = aFechaISO(d)
    resultado.push({
      fecha: iso,
      dia: d.getDate(),
      enMesActual: d.getMonth() === mes - 1,
      esHoy: iso === hoyISO
    })
  }
  return resultado
})

function eventosDe(fecha: string): EventoAgenda[] {
  return props.eventosPorFecha.get(fecha) ?? []
}
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700/60 bg-white dark:bg-gray-900">
    <div class="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700/60 bg-gray-50 dark:bg-gray-800/50">
      <div
        v-for="dia in DIAS_SEMANA"
        :key="dia"
        class="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
      >
        {{ dia }}
      </div>
    </div>

    <div class="grid grid-cols-7">
      <div
        v-for="celda in celdas"
        :key="celda.fecha"
        class="min-h-24 border-r border-b border-gray-100 p-1.5 transition-colors last:border-r-0 dark:border-gray-800"
        :class="[
          celda.fecha === fecha
            ? 'bg-primary/5 ring-1 ring-inset ring-primary/30'
            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40',
          !celda.enMesActual && 'bg-gray-50/70 dark:bg-gray-950/40'
        ]"
        @click="emit('seleccionar', celda.fecha)"
        @dblclick="emit('crear', celda.fecha)"
      >
        <div class="mb-1 flex items-center justify-between">
          <span
            class="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-medium"
            :class="[
              celda.esHoy
                ? 'bg-primary text-white'
                : celda.enMesActual
                  ? 'text-gray-700 dark:text-gray-300'
                  : 'text-gray-400 dark:text-gray-600'
            ]"
          >{{ celda.dia }}</span>
          <button
            class="hidden h-5 w-5 items-center justify-center rounded-md text-gray-400 hover:bg-primary/10 hover:text-primary group-hover:flex"
            title="Crear evento en este día"
            @click.stop="emit('crear', celda.fecha)"
          >
            <UIcon
              name="i-lucide-plus"
              class="h-3.5 w-3.5"
            />
          </button>
        </div>

        <div class="flex flex-col gap-1">
          <button
            v-for="evento in eventosDe(celda.fecha).slice(0, 3)"
            :key="evento.id"
            class="flex items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
            :title="evento.titulo"
            @click.stop="emit('evento', evento)"
          >
            <span
              class="h-2 w-2 shrink-0 rounded-full"
              :style="{ backgroundColor: colorDeEvento(evento, tiposCita) }"
            />
            <span
              class="truncate text-xs"
              :class="evento.estado === 'completado' || evento.estado === 'cancelado'
                ? 'text-gray-400 line-through dark:text-gray-600'
                : 'text-gray-600 dark:text-gray-300'"
            >{{ evento.hora_inicio ? `${evento.hora_inicio} ` : '' }}{{ evento.titulo }}</span>
          </button>
          <span
            v-if="eventosDe(celda.fecha).length > 3"
            class="px-1 text-[11px] text-gray-400"
          >+{{ eventosDe(celda.fecha).length - 3 }} más</span>
        </div>
      </div>
    </div>
  </div>
</template>
