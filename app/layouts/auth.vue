<template>
  <div class="min-h-screen w-full bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white">
    <div class="flex min-h-screen">
      <!-- Panel de marca (solo desktop) -->
      <aside class="auth-brand relative hidden lg:flex lg:w-[46%] xl:w-[44%] flex-col justify-between overflow-hidden p-12 xl:p-14">
        <div class="auth-brand__grid" />
        <div class="auth-brand__glow" />

        <div class="relative z-10 flex items-center gap-3">
          <div class="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-center justify-center">
            <AppLogo />
          </div>
          <div>
            <p class="font-display font-bold text-lg text-white leading-tight">
              LoanSoft
            </p>
            <p class="text-[11px] uppercase tracking-widest text-indigo-200/70">
              Gestión de préstamos
            </p>
          </div>
        </div>

        <div class="relative z-10 max-w-md">
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300/80 mb-4">
            Plataforma de crédito
          </p>
          <h1 class="font-display text-4xl xl:text-[2.75rem] leading-[1.1] font-bold text-white">
            Tu cartera,
            <span class="block bg-linear-to-r from-violet-300 via-indigo-200 to-sky-200 bg-clip-text text-transparent">
              bajo control total.
            </span>
          </h1>
          <p class="mt-4 text-sm leading-relaxed text-indigo-100/70">
            Cobra a tiempo, controla la mora en tiempo real y mira tus números
            con reportes claros, todo en un solo lugar.
          </p>

          <ul class="mt-8 space-y-3">
            <li
              v-for="item in beneficios"
              :key="item.titulo"
              class="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm"
            >
              <span class="mt-0.5 w-7 h-7 shrink-0 rounded-lg bg-indigo-400/20 border border-indigo-300/30 flex items-center justify-center">
                <UIcon
                  :name="item.icono"
                  class="w-4 h-4 text-indigo-200"
                />
              </span>
              <span class="min-w-0">
                <span class="block text-sm font-semibold text-white">
                  {{ item.titulo }}
                </span>
                <span class="block text-xs text-indigo-100/60 mt-0.5">
                  {{ item.detalle }}
                </span>
              </span>
            </li>
          </ul>
        </div>

        <div class="relative z-10 flex flex-wrap items-center gap-2">
          <span class="auth-chip">
            <UIcon
              name="i-lucide-shield-check"
              class="w-3.5 h-3.5"
            />
            Cifrado en tránsito
          </span>
          <span class="auth-chip">
            <UIcon
              name="i-lucide-lock-keyhole"
              class="w-3.5 h-3.5"
            />
            Datos protegidos
          </span>
          <span class="auth-chip">
            <UIcon
              name="i-lucide-server"
              class="w-3.5 h-3.5"
            />
            Operación 24/7
          </span>
        </div>
      </aside>

      <!-- Contenido (formulario) -->
      <main class="relative flex-1 flex items-center justify-center px-4 py-10 sm:px-8">
        <div class="w-full">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
const beneficios = [
  {
    icono: 'i-lucide-timer',
    titulo: 'Mora en tiempo real',
    detalle: 'Cálculo automático con tus parámetros, al día de hoy.'
  },
  {
    icono: 'i-lucide-hand-coins',
    titulo: 'Cobranza organizada',
    detalle: 'Agenda, recordatorios y seguimiento de cada cuota.'
  },
  {
    icono: 'i-lucide-chart-no-axes-combined',
    titulo: 'Reportes claros',
    detalle: 'Cartera, ganancias y vencidos exportables en un clic.'
  }
]
</script>

<style scoped>
.auth-brand {
  background:
    radial-gradient(90% 70% at 15% 10%, rgba(124, 58, 237, 0.55), transparent 60%),
    radial-gradient(70% 60% at 90% 90%, rgba(56, 189, 248, 0.25), transparent 55%),
    linear-gradient(160deg, #1e1b4b 0%, #312e81 45%, #4c1d95 100%);
}

.auth-brand__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(80% 70% at 50% 40%, black, transparent);
}

.auth-brand__glow {
  position: absolute;
  width: 26rem;
  height: 26rem;
  right: -7rem;
  top: 28%;
  border-radius: 999px;
  background: radial-gradient(circle, rgba(167, 139, 250, 0.35), transparent 65%);
  filter: blur(12px);
}

.auth-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(224, 231, 255, 0.85);
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 0.35rem 0.7rem;
  backdrop-filter: blur(8px);
}
</style>
