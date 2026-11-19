<script setup lang="ts">
import { NAV_SECCIONES } from '#shared/config/landing'

const abierto = ref(false)
const comprimido = ref(false)

function onScroll() {
  comprimido.value = window.scrollY > 24
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})

function cerrar() {
  abierto.value = false
}
</script>

<template>
  <header
    class="fixed inset-x-0 top-0 z-50 transition-all duration-300"
    :class="comprimido ? 'py-2' : 'py-4'"
  >
    <nav
      class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-all duration-300 sm:px-6"
      :class="comprimido
        ? 'rounded-2xl border border-white/10 bg-[#07040f]/80 px-4 py-2.5 shadow-lg shadow-black/30 backdrop-blur-xl mx-3 sm:mx-6 lg:mx-auto'
        : 'px-0 py-1'"
    >
      <NuxtLink
        to="/landing"
        class="flex items-center gap-2.5"
        @click="cerrar"
      >
        <span class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5">
          <AppLogo />
        </span>
        <span class="font-display text-lg font-bold tracking-tight text-white">
          LoanSoft
        </span>
      </NuxtLink>

      <div class="hidden items-center gap-1 lg:flex">
        <a
          v-for="seccion in NAV_SECCIONES"
          :key="seccion.href"
          :href="seccion.href"
          class="rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/5 hover:text-white"
        >
          {{ seccion.etiqueta }}
        </a>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/login"
          class="hidden rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/5 hover:text-white sm:inline-flex"
        >
          Ingresar
        </NuxtLink>
        <NuxtLink
          to="/solicitud"
          class="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-indigo-400 hover:shadow-violet-500/40"
        >
          Solicitar cotización
          <UIcon
            name="i-lucide-arrow-right"
            class="size-4"
          />
        </NuxtLink>
        <button
          type="button"
          class="inline-flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white lg:hidden"
          :aria-expanded="abierto"
          aria-label="Abrir menú"
          @click="abierto = !abierto"
        >
          <UIcon
            :name="abierto ? 'i-lucide-x' : 'i-lucide-menu'"
            class="size-5"
          />
        </button>
      </div>
    </nav>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="-translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="-translate-y-2 opacity-0"
    >
      <div
        v-if="abierto"
        class="mx-3 mt-2 rounded-2xl border border-white/10 bg-[#0b0616]/95 p-3 backdrop-blur-xl lg:hidden"
      >
        <a
          v-for="seccion in NAV_SECCIONES"
          :key="seccion.href"
          :href="seccion.href"
          class="block rounded-lg px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/5 hover:text-white"
          @click="cerrar"
        >
          {{ seccion.etiqueta }}
        </a>
        <NuxtLink
          to="/login"
          class="mt-1 block rounded-lg px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/5 hover:text-white"
          @click="cerrar"
        >
          Ingresar
        </NuxtLink>
      </div>
    </Transition>
  </header>
</template>
