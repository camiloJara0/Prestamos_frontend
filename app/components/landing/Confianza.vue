<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'
import CountUp from '~/components/landing/CountUp.vue'
import { getEstadisticasLanding } from '~/services/api/landing'
import { ESTADISTICAS_FALLBACK } from '#shared/config/landing'
import type { LandingEstadisticas } from '#shared/types/landing'

const datos = ref<LandingEstadisticas>({ ...ESTADISTICAS_FALLBACK })
const usandoFallback = ref(true)

onMounted(async () => {
  try {
    const reales = await getEstadisticasLanding()
    const hayDatos
      = reales.prestamos_gestionados > 0
        || reales.clientes_registrados > 0
        || reales.pagos_procesados > 0

    if (hayDatos) {
      datos.value = reales
      usandoFallback.value = false
    }
  } catch {
    usandoFallback.value = true
  }
})

const indicadores = computed(() => [
  {
    etiqueta: 'Préstamos gestionados',
    valor: datos.value.prestamos_gestionados,
    sufijo: '+',
    icono: 'i-lucide-hand-coins'
  },
  {
    etiqueta: 'Clientes registrados',
    valor: datos.value.clientes_registrados,
    sufijo: '+',
    icono: 'i-lucide-users'
  },
  {
    etiqueta: 'Pagos procesados',
    valor: datos.value.pagos_procesados,
    sufijo: '+',
    icono: 'i-lucide-receipt'
  },
  {
    etiqueta: 'Cartera originada',
    valor: Math.round(datos.value.monto_total_prestado / 1_000_000),
    sufijo: ' M',
    prefijo: '$ ',
    icono: 'i-lucide-vault'
  }
])

const confianzas = [
  { icono: 'i-lucide-lock-keyhole', etiqueta: 'Cifrado en tránsito' },
  { icono: 'i-lucide-database-backup', etiqueta: 'Respaldos diarios' },
  { icono: 'i-lucide-user-check', etiqueta: 'Roles y auditoría' },
  { icono: 'i-lucide-headphones', etiqueta: 'Soporte humano' }
]
</script>

<template>
  <section class="relative py-20 sm:py-28">
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="absolute inset-x-0 top-0 mx-auto h-px max-w-6xl bg-gradient-to-r from-transparent via-violet-500/40 to-transparent" />
      <div class="absolute left-1/2 top-1/2 h-72 w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/10 blur-[100px]" />
    </div>

    <div class="relative mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Confianza
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Números que hablan
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            por sí solos
          </span>
        </h2>
      </Reveal>

      <div class="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Reveal
          v-for="(indicador, i) in indicadores"
          :key="indicador.etiqueta"
          :delay="i * 0.08"
        >
          <div class="group rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-center transition duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[0.06] sm:p-6">
            <span class="mx-auto flex size-11 items-center justify-center rounded-xl bg-violet-500/12 text-violet-300 transition group-hover:bg-violet-500/20">
              <UIcon
                :name="indicador.icono"
                class="size-5"
              />
            </span>
            <p class="font-display mt-4 text-2xl font-bold text-white sm:text-3xl">
              <CountUp
                :valor="indicador.valor"
                :prefijo="indicador.prefijo ?? ''"
                :sufijo="indicador.sufijo"
              />
            </p>
            <p class="mt-1.5 text-xs font-medium uppercase tracking-wide text-white/45 sm:text-[13px]">
              {{ indicador.etiqueta }}
            </p>
          </div>
        </Reveal>
      </div>

      <Reveal
        class="mt-8 flex flex-wrap items-center justify-center gap-3"
        :delay="0.2"
      >
        <span
          v-for="item in confianzas"
          :key="item.etiqueta"
          class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/60"
        >
          <UIcon
            :name="item.icono"
            class="size-4 text-emerald-400"
          />
          {{ item.etiqueta }}
        </span>
      </Reveal>

      <p
        v-if="usandoFallback"
        class="mt-5 text-center text-[11px] text-white/25"
      >
        Cifras de referencia de la plataforma.
      </p>
    </div>
  </section>
</template>
