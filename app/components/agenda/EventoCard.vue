<script setup lang="ts">
import type { EventoAgenda, TipoCita } from '#shared/types/agenda'
import { ETIQUETAS_ESTADO, ETIQUETAS_EVENTO, colorDeEvento } from '~/composables/domain/useAgenda'

const props = withDefaults(defineProps<{
  evento: EventoAgenda
  tiposCita?: TipoCita[]
  compacto?: boolean
}>(), {
  tiposCita: () => [],
  compacto: false
})

const emit = defineEmits<{
  editar: [evento: EventoAgenda]
  completar: [id: number]
  cancelar: [id: number]
  eliminar: [id: number]
}>()

const color = computed(() => colorDeEvento(props.evento, props.tiposCita))

const terminado = computed(() => props.evento.estado === 'completado' || props.evento.estado === 'cancelado')

const colorEstado = computed(() => {
  const colores = {
    pendiente: 'info',
    completado: 'success',
    cancelado: 'neutral',
    vencido: 'error'
  } as const
  return colores[props.evento.estado]
})
</script>

<template>
  <div
    class="evento-card group flex items-start gap-2.5 rounded-xl border border-gray-200 dark:border-gray-700/60 bg-white dark:bg-gray-900 px-3 py-2 transition-colors hover:border-primary/40"
    :class="{ 'opacity-70': terminado }"
    :title="evento.descripcion || evento.titulo"
  >
    <span
      class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
      :style="{ backgroundColor: color }"
    />
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <span
          v-if="evento.hora_inicio"
          class="shrink-0 font-mono text-xs text-gray-500 dark:text-gray-400"
        >{{ evento.hora_inicio }}</span>
        <span
          class="truncate text-sm font-medium"
          :class="terminado ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-200'"
        >{{ evento.titulo }}</span>
      </div>
      <div class="mt-1 flex flex-wrap items-center gap-1.5">
        <UBadge
          size="xs"
          variant="subtle"
          :color="colorEstado"
        >
          {{ ETIQUETAS_ESTADO[evento.estado] }}
        </UBadge>
        <span class="text-xs text-gray-400 dark:text-gray-500">{{ ETIQUETAS_EVENTO[evento.tipo] }}</span>
        <span
          v-if="evento.cliente_nombre"
          class="truncate text-xs text-gray-400 dark:text-gray-500"
        >· {{ evento.cliente_nombre }}</span>
      </div>
    </div>
    <div class="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
      <UButton
        v-if="evento.estado === 'pendiente' || evento.estado === 'vencido'"
        icon="i-lucide-check"
        color="success"
        variant="ghost"
        size="xs"
        title="Marcar completado"
        @click="emit('completar', evento.id)"
      />
      <UButton
        v-if="evento.estado === 'pendiente' || evento.estado === 'vencido'"
        icon="i-lucide-x"
        color="warning"
        variant="ghost"
        size="xs"
        title="Cancelar evento"
        @click="emit('cancelar', evento.id)"
      />
      <UButton
        icon="i-lucide-pencil"
        color="neutral"
        variant="ghost"
        size="xs"
        title="Editar"
        @click="emit('editar', evento)"
      />
      <UButton
        v-if="evento.tipo !== 'cuota_vence'"
        icon="i-lucide-trash-2"
        color="error"
        variant="ghost"
        size="xs"
        title="Eliminar"
        @click="emit('eliminar', evento.id)"
      />
    </div>
  </div>
</template>
