<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'
import { Motion } from 'motion-v'

type Paso = { titulo: string, detalle: string, icono: string }

const pestanas = [
  { id: 'solicitud', etiqueta: 'Solicitud de préstamo', icono: 'i-lucide-file-signature' },
  { id: 'demo', etiqueta: 'Demostración del sistema', icono: 'i-lucide-monitor-play' }
] as const

const flujos: Record<string, Paso[]> = {
  solicitud: [
    { titulo: 'El cliente selecciona un plan', detalle: 'Desde tu enlace personalizado ve los planes disponibles y elige el que mejor se ajusta.', icono: 'i-lucide-layout-grid' },
    { titulo: 'Realiza la solicitud', detalle: 'Simula la cuota al instante y envía sus datos sin registro, con rate limiting y validación.', icono: 'i-lucide-send' },
    { titulo: 'El administrador recibe la solicitud', detalle: 'Llega una alerta al panel con toda la información del caso y su puntaje de scoring.', icono: 'i-lucide-inbox' },
    { titulo: 'Se analiza la información', detalle: 'Se revisa historial, capacidad de pago y documentación; el scoring sugiere una decisión.', icono: 'i-lucide-search-check' },
    { titulo: 'Se aprueba o rechaza', detalle: 'Se registra la decisión con motivo, quién la tomó y cuándo — todo queda en la auditoría.', icono: 'i-lucide-gavel' },
    { titulo: 'Se genera el préstamo', detalle: 'El contrato se firma y el sistema crea el calendario de cuotas y la cartera automáticamente.', icono: 'i-lucide-file-check-2' },
    { titulo: 'Seguimiento y cobranza', detalle: 'Pagos, recordatorios, mora en tiempo real y reportes hasta el cierre total del préstamo.', icono: 'i-lucide-line-chart' }
  ],
  demo: [
    { titulo: 'Explora los módulos', detalle: 'Recorre préstamos, clientes, agenda, cobranza y reportes con datos de ejemplo.', icono: 'i-lucide-layout-dashboard' },
    { titulo: 'Mira el video tutorial', detalle: 'Una recorrida completa por la plataforma en pocos minutos, desde el panel principal.', icono: 'i-lucide-circle-play' },
    { titulo: 'Prueba el simulador', detalle: 'Simula un crédito con los planes reales y envía una solicitud de prueba en un minuto.', icono: 'i-lucide-calculator' },
    { titulo: 'Solicita tu demo personalizada', detalle: 'Te acompañamos con una sesión en vivo adaptada a tu operación y tus números.', icono: 'i-lucide-users' }
  ]
}

const activa = ref<(typeof pestanas)[number]['id']>('solicitud')
const pasos = computed(() => flujos[activa.value] ?? [])
</script>

<template>
  <section
    id="como-funciona"
    class="relative scroll-mt-24 py-20 sm:py-28"
  >
    <div class="pointer-events-none absolute inset-x-0 top-0 mx-auto h-px max-w-5xl bg-gradient-to-r from-transparent via-white/10 to-transparent" />

    <div class="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Cómo funciona
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Del primer clic al cobro,
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            un flujo sin fricción
          </span>
        </h2>
      </Reveal>

      <Reveal
        class="mt-8 flex justify-center"
        :delay="0.1"
      >
        <div class="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-sm">
          <button
            v-for="pestana in pestanas"
            :key="pestana.id"
            type="button"
            class="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition"
            :class="activa === pestana.id
              ? 'bg-gradient-to-r from-violet-600 to-indigo-500 text-white shadow-lg shadow-violet-600/25'
              : 'text-white/55 hover:text-white'"
            @click="activa = pestana.id"
          >
            <UIcon
              :name="pestana.icono"
              class="size-4"
            />
            <span class="hidden sm:inline">{{ pestana.etiqueta }}</span>
            <span class="sm:hidden">{{ pestana.id === 'solicitud' ? 'Solicitud' : 'Demo' }}</span>
          </button>
        </div>
      </Reveal>

      <div class="relative mx-auto mt-12 max-w-3xl">
        <div
          class="absolute left-[19px] top-2 bottom-2 w-px bg-gradient-to-b from-violet-500/60 via-white/15 to-emerald-500/40 sm:left-[23px]"
          aria-hidden="true"
        />

        <ol class="space-y-7">
          <Motion
            v-for="(paso, i) in pasos"
            :key="`${activa}-${paso.titulo}`"
            :initial="{ opacity: 0, x: -18 }"
            :animate="{ opacity: 1, x: 0 }"
            :transition="{ duration: 0.45, delay: i * 0.08 }"
            as="li"
            class="relative flex gap-4 sm:gap-5"
          >
            <span
              class="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border font-display text-sm font-bold sm:size-12"
              :class="i === 0
                ? 'border-violet-400/50 bg-violet-500/20 text-violet-200 shadow-lg shadow-violet-600/30'
                : i === pasos.length - 1
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-[#0d0818] text-white/70'"
            >
              {{ i + 1 }}
            </span>
            <div class="min-w-0 flex-1 rounded-2xl border border-white/8 bg-white/[0.03] px-5 py-4 transition hover:border-violet-400/25 hover:bg-white/[0.055]">
              <div class="flex items-start gap-3">
                <span class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/12 text-violet-300">
                  <UIcon
                    :name="paso.icono"
                    class="size-4"
                  />
                </span>
                <div class="min-w-0">
                  <h3 class="font-display text-[15px] font-semibold text-white">
                    {{ paso.titulo }}
                  </h3>
                  <p class="mt-1 text-sm leading-relaxed text-white/50">
                    {{ paso.detalle }}
                  </p>
                </div>
              </div>
            </div>
          </Motion>
        </ol>
      </div>
    </div>
  </section>
</template>
