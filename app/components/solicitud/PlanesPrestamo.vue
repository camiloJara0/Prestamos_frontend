<script setup lang="ts">
import type { PlanPublico } from '#shared/types/solicitud'

defineProps<{ planes: PlanPublico[], cargando?: boolean }>()

const seleccion = defineModel<number | null>('modelValue', { default: null })
</script>

<template>
  <div>
    <div
      v-if="cargando"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-40 rounded-xl"
      />
    </div>

    <div
      v-else-if="planes.length"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <button
        v-for="p in planes"
        :key="p.id"
        type="button"
        class="text-left rounded-xl border p-4 transition-colors"
        :class="seleccion === p.id
          ? 'border-white bg-white/15 ring-2 ring-white/40'
          : 'border-white/20 bg-white/5 hover:bg-white/10'"
        @click="seleccion = p.id"
      >
        <div class="flex items-start justify-between gap-2">
          <p class="font-semibold text-white">
            {{ p.nombre }}
          </p>
          <UBadge
            color="warning"
            variant="subtle"
          >
            {{ p.interes_mensual }}% / cuota
          </UBadge>
        </div>
        <p
          v-if="p.descripcion"
          class="text-sm text-purple-100/80 mt-1"
        >
          {{ p.descripcion }}
        </p>
        <div class="flex items-center gap-4 mt-3 text-sm text-purple-100/90">
          <span class="inline-flex items-center gap-1">
            <UIcon
              name="i-lucide-calendar-clock"
              class="size-4"
            />
            Hasta {{ p.max_cuotas }} cuotas
          </span>
          <span class="inline-flex items-center gap-1">
            <UIcon
              name="i-lucide-repeat"
              class="size-4"
            />
            Pago {{ p.frecuencia }}
          </span>
        </div>
        <p
          v-if="seleccion === p.id"
          class="text-xs text-white mt-3 font-medium"
        >
          Plan seleccionado
        </p>
      </button>
    </div>

    <div
      v-else
      class="rounded-xl border border-white/20 bg-white/5 p-4 text-sm text-purple-100/80"
    >
      No hay planes disponibles en este momento. Vuelve pronto.
    </div>
  </div>
</template>
