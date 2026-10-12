<script setup lang="ts">
import type { EventoAgenda, TipoCita } from '#shared/types/agenda'
import EventoCard from '~/components/agenda/EventoCard.vue'

withDefaults(defineProps<{
  eventos: EventoAgenda[]
  tiposCita?: TipoCita[]
  titulo?: string
  vacio?: string
}>(), {
  tiposCita: () => [],
  titulo: 'Eventos',
  vacio: 'No hay eventos programados.'
})

const emit = defineEmits<{
  editar: [evento: EventoAgenda]
  completar: [id: number]
  cancelar: [id: number]
  eliminar: [id: number]
}>()
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-semibold text-gray-700 dark:text-gray-200">
        {{ titulo }}
      </h3>
      <span class="text-xs text-gray-400">{{ eventos.length }}</span>
    </div>

    <div
      v-if="eventos.length === 0"
      class="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 px-4 py-8 text-center text-sm text-gray-400 dark:text-gray-500"
    >
      {{ vacio }}
    </div>

    <EventoCard
      v-for="evento in eventos"
      :key="evento.id"
      :evento="evento"
      :tipos-cita="tiposCita"
      @editar="emit('editar', $event)"
      @completar="emit('completar', $event)"
      @cancelar="emit('cancelar', $event)"
      @eliminar="emit('eliminar', $event)"
    />
  </div>
</template>
