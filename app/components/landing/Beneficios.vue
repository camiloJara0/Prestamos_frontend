<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'

const beneficios = [
  {
    icono: 'i-lucide-zap',
    titulo: 'Aprobaciones rápidas',
    detalle: 'Scoring integrado y flujo de decisión para aprobar o rechazar en minutos, no en días.',
    tono: 'violeta'
  },
  {
    icono: 'i-lucide-route',
    titulo: 'Seguimiento completo',
    detalle: 'Cada préstamo con su calendario, saldos y estado en tiempo real, desde el origen hasta el cierre.',
    tono: 'cielo'
  },
  {
    icono: 'i-lucide-refresh-cw',
    titulo: 'Gestión automática de pagos',
    detalle: 'Registro de abonos, aplicación por cuota y conciliación sin hojas de cálculo.',
    tono: 'verde'
  },
  {
    icono: 'i-lucide-bell-ring',
    titulo: 'Alertas y recordatorios',
    detalle: 'Notificaciones por WhatsApp, SMS y correo antes del vencimiento y ante la mora.',
    tono: 'ambar'
  },
  {
    icono: 'i-lucide-history',
    titulo: 'Historial financiero organizado',
    detalle: 'El recorrido completo de cada cliente: préstamos, pagos, moras y renovaciones en una sola línea de tiempo.',
    tono: 'violeta'
  },
  {
    icono: 'i-lucide-eye',
    titulo: 'Transparencia total',
    detalle: 'Intereses, comisiones y moras calculados con tus parámetros y visibles en cada recibo.',
    tono: 'cielo'
  },
  {
    icono: 'i-lucide-shield-check',
    titulo: 'Seguridad de la información',
    detalle: 'Roles por usuario, auditoría de acciones y respaldo diario de tus datos.',
    tono: 'verde'
  },
  {
    icono: 'i-lucide-smartphone',
    titulo: 'Acceso desde cualquier dispositivo',
    detalle: 'Funciona en escritorio, tablet y móvil con aplicación instalable.',
    tono: 'ambar'
  }
] as const

const tonos: Record<string, string> = {
  violeta: 'bg-violet-500/12 text-violet-300 group-hover:bg-violet-500/20 group-hover:text-violet-200',
  cielo: 'bg-sky-500/12 text-sky-300 group-hover:bg-sky-500/20 group-hover:text-sky-200',
  verde: 'bg-emerald-500/12 text-emerald-300 group-hover:bg-emerald-500/20 group-hover:text-emerald-200',
  ambar: 'bg-amber-500/12 text-amber-300 group-hover:bg-amber-500/20 group-hover:text-amber-200'
}
</script>

<template>
  <section
    id="beneficios"
    class="relative scroll-mt-24 py-20 sm:py-28"
  >
    <div class="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Beneficios
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Todo lo que tu operación necesita,
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            en un solo lugar
          </span>
        </h2>
        <p class="mt-4 text-base leading-relaxed text-white/55">
          Diseñado para prestamistas que quieren crecer sin perder el control
          de su cartera.
        </p>
      </Reveal>

      <div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Reveal
          v-for="(beneficio, i) in beneficios"
          :key="beneficio.titulo"
          :delay="i * 0.06"
        >
          <article class="group h-full rounded-2xl border border-white/8 bg-white/[0.03] p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[0.06] hover:shadow-xl hover:shadow-violet-950/40">
            <span
              class="flex size-11 items-center justify-center rounded-xl transition duration-300"
              :class="tonos[beneficio.tono]"
            >
              <UIcon
                :name="beneficio.icono"
                class="size-5"
              />
            </span>
            <h3 class="font-display mt-4 text-[15px] font-semibold text-white">
              {{ beneficio.titulo }}
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-white/50">
              {{ beneficio.detalle }}
            </p>
          </article>
        </Reveal>
      </div>
    </div>
  </section>
</template>
