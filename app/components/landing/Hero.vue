<script setup lang="ts">
import { Motion, useScroll, useTransform } from 'motion-v'

const { scrollY } = useScroll()
const yCartera = useTransform(scrollY, [0, 700], [0, -70])
const yAprobacion = useTransform(scrollY, [0, 700], [0, -120])
const yCobranza = useTransform(scrollY, [0, 700], [0, -45])

const entrada = (delay: number) => ({
  initial: { opacity: 0, y: 26 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.21, 0.47, 0.32, 0.98] as const }
})

const barrasCartera = [38, 55, 42, 70, 58, 82, 66, 90]
</script>

<template>
  <section class="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
    <div
      class="hero-bg"
      aria-hidden="true"
    >
      <div class="hero-grid" />
      <div class="hero-orb hero-orb--violet" />
      <div class="hero-orb hero-orb--sky" />
      <div class="hero-orb hero-orb--green" />
      <div class="hero-vignette" />
    </div>

    <div class="relative mx-auto max-w-7xl px-4 sm:px-6">
      <div class="mx-auto max-w-3xl text-center">
        <Motion v-bind="entrada(0)">
          <span class="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-violet-200 backdrop-blur-sm">
            <UIcon
              name="i-lucide-sparkles"
              class="size-3.5"
            />
            Plataforma de crédito todo en uno
          </span>
        </Motion>

        <Motion
          v-bind="entrada(0.12)"
          class="mt-6"
        >
          <h1 class="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Otorga más préstamos.
            <span class="block bg-gradient-to-r from-violet-300 via-indigo-200 to-sky-300 bg-clip-text text-transparent">
              Recupera a tiempo.
            </span>
            Decide con datos.
          </h1>
        </Motion>

        <Motion
          v-bind="entrada(0.24)"
          class="mt-5"
        >
          <p class="mx-auto max-w-2xl text-base leading-relaxed text-white/60 sm:text-lg">
            LoanSoft reúne originación, cartera, cobranza y reportes en una
            plataforma segura — para que tu negocio de préstamos crezca sin
            perder el control.
          </p>
        </Motion>

        <Motion
          v-bind="entrada(0.36)"
          class="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <NuxtLink
            to="/solicitud"
            class="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-violet-600/30 transition hover:from-violet-500 hover:to-indigo-400 hover:shadow-violet-500/50 sm:w-auto"
          >
            Solicitar cotización
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4 transition-transform group-hover:translate-x-1"
            />
          </NuxtLink>
          <a
            href="#demo"
            class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-7 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition hover:border-white/30 hover:bg-white/10 sm:w-auto"
          >
            <UIcon
              name="i-lucide-play"
              class="size-4 text-violet-300"
            />
            Ver demostración
          </a>
        </Motion>

        <Motion
          v-bind="entrada(0.48)"
          class="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-white/45"
        >
          <span class="inline-flex items-center gap-1.5">
            <UIcon
              name="i-lucide-check"
              class="size-3.5 text-emerald-400"
            />
            Sin tarjeta de crédito
          </span>
          <span class="inline-flex items-center gap-1.5">
            <UIcon
              name="i-lucide-check"
              class="size-3.5 text-emerald-400"
            />
            Configuración en minutos
          </span>
          <span class="inline-flex items-center gap-1.5">
            <UIcon
              name="i-lucide-check"
              class="size-3.5 text-emerald-400"
            />
            Soporte humano
          </span>
        </Motion>
      </div>

      <!-- Elementos flotantes con parallax -->
      <Motion
        :style="{ y: yAprobacion }"
        :initial="{ opacity: 0, y: 40 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.8, delay: 0.7 }"
        class="pointer-events-none absolute right-4 top-8 hidden xl:block"
      >
        <div class="float-card w-60 animate-[float_6s_ease-in-out_infinite]">
          <div class="flex items-center gap-3">
            <span class="flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <UIcon
                name="i-lucide-circle-check-big"
                class="size-5"
              />
            </span>
            <div>
              <p class="text-[11px] font-medium uppercase tracking-wide text-white/45">
                Préstamo aprobado
              </p>
              <p class="font-display text-lg font-bold text-white">
                $ 12.400.000
              </p>
            </div>
          </div>
          <div class="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
            <span class="text-[11px] text-white/40">María G. · Personal</span>
            <span class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              2 min
            </span>
          </div>
        </div>
      </Motion>

      <Motion
        :style="{ y: yCartera }"
        :initial="{ opacity: 0, y: 40 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.8, delay: 0.85 }"
        class="pointer-events-none absolute left-4 top-56 hidden xl:block"
      >
        <div class="float-card w-56 animate-[float_7s_ease-in-out_infinite_reverse]">
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-medium uppercase tracking-wide text-white/45">
              Cartera activa
            </p>
            <span class="text-[11px] font-bold text-emerald-400">+18%</span>
          </div>
          <p class="mt-1 font-display text-xl font-bold text-white">
            $ 84.2M
          </p>
          <div class="mt-3 flex h-12 items-end gap-1.5">
            <span
              v-for="(alto, i) in barrasCartera"
              :key="i"
              class="flex-1 rounded-t-sm bg-gradient-to-t from-violet-600/60 to-violet-400"
              :style="{ height: `${alto}%` }"
            />
          </div>
        </div>
      </Motion>

      <Motion
        :style="{ y: yCobranza }"
        :initial="{ opacity: 0, y: 40 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.8, delay: 1 }"
        class="pointer-events-none absolute bottom-4 right-16 hidden xl:block"
      >
        <div class="float-card w-52 animate-[float_6.5s_ease-in-out_infinite]">
          <div class="flex items-center gap-2.5">
            <span class="flex size-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <UIcon
                name="i-lucide-bell-ring"
                class="size-4"
              />
            </span>
            <div>
              <p class="text-[11px] font-medium uppercase tracking-wide text-white/45">
                Cobranza de hoy
              </p>
              <p class="font-display text-base font-bold text-white">
                $ 3.2M <span class="text-xs font-medium text-white/40">/ $4M</span>
              </p>
            </div>
          </div>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div class="h-full w-4/5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" />
          </div>
        </div>
      </Motion>
    </div>
  </section>
</template>

<style scoped>
.hero-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.hero-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(75% 65% at 50% 35%, black, transparent);
}

.hero-orb {
  position: absolute;
  border-radius: 999px;
  filter: blur(90px);
  opacity: 0.5;
}

.hero-orb--violet {
  width: 34rem;
  height: 34rem;
  top: -12rem;
  left: -8rem;
  background: radial-gradient(circle, rgba(124, 58, 237, 0.55), transparent 65%);
  animation: drift 14s ease-in-out infinite alternate;
}

.hero-orb--sky {
  width: 28rem;
  height: 28rem;
  top: 10%;
  right: -10rem;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.32), transparent 65%);
  animation: drift 18s ease-in-out infinite alternate-reverse;
}

.hero-orb--green {
  width: 22rem;
  height: 22rem;
  bottom: -8rem;
  left: 35%;
  background: radial-gradient(circle, rgba(0, 193, 106, 0.2), transparent 65%);
  animation: drift 16s ease-in-out infinite alternate;
}

.hero-vignette {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, transparent 60%, #07040f 100%);
}

.float-card {
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(15, 10, 30, 0.75);
  backdrop-filter: blur(16px);
  padding: 0.9rem 1rem;
  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.6);
}

@keyframes drift {
  from {
    transform: translate(0, 0) scale(1);
  }
  to {
    transform: translate(2.5rem, 1.5rem) scale(1.08);
  }
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-12px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-orb,
  .float-card {
    animation: none !important;
  }
}
</style>
