<script setup lang="ts">
const props = withDefaults(defineProps<{
  titulo: string
  valor: string
  icono?: string
  color?: string
  footer?: string
}>(), {
  color: 'primary'
})

const raizStyle = computed(() => ({
  '--stat-color': `var(--color-${props.color}-500)`,
  '--stat-color-soft': `color-mix(in srgb, var(--color-${props.color}-500) 14%, transparent)`
}))

const chipStyle = computed(() => ({
  background: `color-mix(in srgb, var(--color-${props.color}-500) 14%, transparent)`,
  color: `var(--color-${props.color}-500)`,
  boxShadow: `0 0 22px -8px var(--color-${props.color}-500)`
}))
</script>

<template>
  <div
    class="stat-card group relative overflow-hidden rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-gray-900/70 p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-black/30"
    :style="raizStyle"
  >
    <span class="stat-accent" />
    <UIcon
      v-if="icono"
      :name="icono"
      class="stat-watermark"
    />

    <div class="relative flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 truncate">
          <span class="stat-led" />
          {{ titulo }}
        </p>
        <p class="font-display text-2xl font-bold tabular-nums tracking-tight text-gray-900 dark:text-white mt-2 truncate">
          {{ valor }}
        </p>
        <p
          v-if="footer"
          class="text-xs text-gray-400 dark:text-gray-500 mt-1.5 truncate"
        >
          {{ footer }}
        </p>
      </div>
      <div
        v-if="icono"
        class="stat-chip shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
        :style="chipStyle"
      >
        <UIcon
          :name="icono"
          class="text-xl"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  background-image:
    radial-gradient(120% 90% at 100% 0%, var(--stat-color-soft), transparent 55%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0));
}

.dark .stat-card {
  background-image:
    radial-gradient(120% 90% at 100% 0%, var(--stat-color-soft), transparent 55%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0));
}

.stat-accent {
  position: absolute;
  inset-inline: 0;
  top: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--stat-color), transparent 85%);
  opacity: 0.9;
}

.stat-led {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--stat-color);
  box-shadow: 0 0 8px -1px var(--stat-color);
  flex: none;
}

.stat-watermark {
  position: absolute;
  right: -0.75rem;
  bottom: -1rem;
  width: 7rem;
  height: 7rem;
  color: var(--stat-color);
  opacity: 0.07;
  transform: rotate(-12deg);
  transition: opacity 0.3s ease, transform 0.3s ease;
  pointer-events: none;
}

.group:hover .stat-watermark {
  opacity: 0.12;
  transform: rotate(-8deg) scale(1.05);
}
</style>
