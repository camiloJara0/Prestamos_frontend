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
        class="h-44 rounded-2xl bg-white/5"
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
        class="group relative overflow-hidden rounded-2xl border p-5 text-left transition duration-300"
        :class="seleccion === p.id
          ? 'border-violet-400/60 bg-violet-500/10 shadow-xl shadow-violet-600/20'
          : 'border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:border-violet-400/35 hover:bg-white/[0.06]'"
        @click="seleccion = p.id"
      >
        <span
          v-if="seleccion === p.id"
          class="absolute right-3.5 top-3.5 flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 text-white"
        >
          <UIcon
            name="i-lucide-check"
            class="size-3.5"
          />
        </span>

        <div class="flex items-start gap-2 pr-8">
          <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 transition group-hover:bg-violet-500/25">
            <UIcon
              name="i-lucide-wallet-cards"
              class="size-5"
            />
          </span>
          <div class="min-w-0">
            <p class="font-display truncate font-semibold text-white">
              {{ p.nombre }}
            </p>
            <span class="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
              {{ p.interes_mensual }}% / cuota
            </span>
          </div>
        </div>

        <p
          v-if="p.descripcion"
          class="mt-3 line-clamp-2 text-sm leading-relaxed text-white/50"
        >
          {{ p.descripcion }}
        </p>

        <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/5 pt-3 text-xs text-white/55">
          <span class="inline-flex items-center gap-1.5">
            <UIcon
              name="i-lucide-calendar-clock"
              class="size-3.5 text-violet-300"
            />
            Hasta {{ p.max_cuotas }} cuotas
          </span>
          <span class="inline-flex items-center gap-1.5">
            <UIcon
              name="i-lucide-repeat"
              class="size-3.5 text-violet-300"
            />
            Pago {{ p.frecuencia }}
          </span>
        </div>

        <p
          v-if="seleccion === p.id"
          class="mt-3 text-xs font-semibold text-violet-200"
        >
          Plan seleccionado
        </p>
      </button>
    </div>

    <div
      v-else
      class="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center"
    >
      <span class="mx-auto flex size-12 items-center justify-center rounded-2xl bg-white/5 text-white/40">
        <UIcon
          name="i-lucide-inbox"
          class="size-6"
        />
      </span>
      <p class="mt-3 text-sm text-white/55">
        No hay planes disponibles en este momento. Vuelve pronto.
      </p>
    </div>
  </div>
</template>
