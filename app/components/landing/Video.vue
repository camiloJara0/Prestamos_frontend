<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'
import { Motion } from 'motion-v'
import { VIDEO_TITULO_FALLBACK, VIDEO_YOUTUBE_ID } from '#shared/config/landing'

const abierto = ref(false)
const tieneVideo = Boolean(VIDEO_YOUTUBE_ID)

const thumbnail = computed(() =>
  tieneVideo
    ? `https://i.ytimg.com/vi/${VIDEO_YOUTUBE_ID}/maxresdefault.jpg`
    : null
)

function abrir() {
  if (tieneVideo) abierto.value = true
}

function cerrar() {
  abierto.value = false
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') cerrar()
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <section
    id="video"
    class="relative scroll-mt-24 py-20 sm:py-28"
  >
    <div class="mx-auto max-w-5xl px-4 sm:px-6">
      <Reveal class="text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Video tutorial
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Conoce todas las funcionalidades
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            en un solo video
          </span>
        </h2>
        <p class="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/55">
          Un recorrido completo por el sistema: desde la originación de un
          préstamo hasta los reportes de cartera.
        </p>
      </Reveal>

      <Reveal
        class="mt-10"
        :delay="0.1"
      >
        <button
          type="button"
          class="group relative block w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0a0614] text-left shadow-2xl shadow-black/50 transition hover:border-violet-400/40"
          :class="tieneVideo ? 'cursor-pointer' : 'cursor-default'"
          @click="abrir"
        >
          <!-- Thumbnail -->
          <div class="relative aspect-video w-full overflow-hidden">
            <img
              v-if="thumbnail"
              :src="thumbnail"
              alt="Video tutorial de LoanSoft"
              loading="lazy"
              class="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.02] group-hover:opacity-95"
            >
            <div
              v-else
              class="video-placeholder absolute inset-0 flex flex-col items-center justify-center gap-4"
            >
              <span class="flex size-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10 backdrop-blur-sm">
                <UIcon
                  name="i-lucide-clapperboard"
                  class="size-8 text-white/80"
                />
              </span>
              <div class="text-center">
                <p class="font-display text-lg font-semibold text-white">
                  {{ VIDEO_TITULO_FALLBACK }}
                </p>
                <p class="mt-1 text-sm text-white/50">
                  Video en preparación — pronto disponible aquí.
                </p>
              </div>
            </div>
            <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

            <!-- Botón play -->
            <span
              v-if="tieneVideo"
              class="play-pulse absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-2xl transition duration-300 group-hover:scale-110 sm:size-20"
            >
              <UIcon
                name="i-lucide-play"
                class="ml-1 size-7 sm:size-8"
              />
            </span>

            <div class="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 p-4 sm:p-6">
              <div>
                <p class="font-display text-base font-semibold text-white sm:text-lg">
                  LoanSoft: guía completa de la plataforma
                </p>
                <p class="mt-0.5 text-xs text-white/50 sm:text-sm">
                  12 módulos · 8 min · Español
                </p>
              </div>
              <span
                v-if="tieneVideo"
                class="hidden rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition group-hover:bg-white/20 sm:inline-flex"
              >
                Reproducir
              </span>
            </div>
          </div>
        </button>
      </Reveal>

      <Reveal
        class="mt-6 flex flex-wrap items-center justify-center gap-3"
        :delay="0.15"
      >
        <NuxtLink
          to="/solicitud"
          class="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-indigo-400"
        >
          Probar el simulador
          <UIcon
            name="i-lucide-arrow-right"
            class="size-4"
          />
        </NuxtLink>
        <a
          href="#modulos"
          class="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
        >
          Ver módulos
        </a>
      </Reveal>
    </div>

    <!-- Modal de reproducción -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="abierto && tieneVideo"
          class="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Video tutorial"
          @click.self="cerrar"
        >
          <Motion
            :initial="{ opacity: 0, scale: 0.95 }"
            :animate="{ opacity: 1, scale: 1 }"
            :transition="{ duration: 0.25 }"
            class="w-full max-w-4xl"
          >
            <div class="flex items-center justify-between pb-3">
              <p class="font-display text-sm font-semibold text-white">
                Video tutorial de LoanSoft
              </p>
              <button
                type="button"
                class="flex size-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Cerrar video"
                @click="cerrar"
              >
                <UIcon
                  name="i-lucide-x"
                  class="size-5"
                />
              </button>
            </div>
            <div class="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
              <iframe
                :src="`https://www.youtube-nocookie.com/embed/${VIDEO_YOUTUBE_ID}?autoplay=1&rel=0`"
                title="Video tutorial de LoanSoft"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
                class="h-full w-full"
              />
            </div>
          </Motion>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<style scoped>
.video-placeholder {
  background:
    radial-gradient(70% 80% at 20% 15%, rgba(124, 58, 237, 0.4), transparent 60%),
    radial-gradient(60% 70% at 90% 90%, rgba(56, 189, 248, 0.25), transparent 55%),
    linear-gradient(150deg, #12102a 0%, #1e1b4b 55%, #312e81 100%);
}

.play-pulse::before {
  content: '';
  position: absolute;
  inset: -10px;
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  animation: pulse-ring 2s ease-out infinite;
}

@keyframes pulse-ring {
  0% {
    transform: scale(0.9);
    opacity: 0.8;
  }
  100% {
    transform: scale(1.35);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .play-pulse::before {
    animation: none;
  }
}
</style>
