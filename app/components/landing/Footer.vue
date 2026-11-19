<script setup lang="ts">
import { CONTACTO, NAV_SECCIONES, REDES_SOCIALES } from '#shared/config/landing'

const anio = new Date().getFullYear()

const legales = [
  { etiqueta: 'Política de privacidad', href: '#' },
  { etiqueta: 'Términos del servicio', href: '#' },
  { etiqueta: 'Política de cookies', href: '#' }
]
</script>

<template>
  <footer
    id="footer"
    class="relative border-t border-white/10 bg-[#07040f]"
  >
    <div class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

    <div class="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
      <div class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5">
            <AppLogo />
          </span>
          <span class="font-display text-lg font-bold text-white">
            LoanSoft
          </span>
        </div>
        <p class="max-w-xs text-sm leading-relaxed text-white/50">
          Plataforma profesional de gestión de préstamos: originación, cartera,
          cobranza y reportes en un solo lugar.
        </p>
        <div class="flex items-center gap-2">
          <a
            v-for="red in REDES_SOCIALES"
            :key="red.nombre"
            :href="red.url"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="red.nombre"
            class="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 transition hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-white"
          >
            <UIcon
              :name="red.icono"
              class="size-4"
            />
          </a>
        </div>
      </div>

      <div>
        <p class="text-sm font-semibold uppercase tracking-wider text-white/80">
          Accesos rápidos
        </p>
        <ul class="mt-4 space-y-2.5">
          <li
            v-for="seccion in NAV_SECCIONES"
            :key="seccion.href"
          >
            <a
              :href="seccion.href"
              class="text-sm text-white/50 transition hover:text-white"
            >
              {{ seccion.etiqueta }}
            </a>
          </li>
          <li>
            <NuxtLink
              to="/solicitud"
              class="text-sm text-white/50 transition hover:text-white"
            >
              Solicitar préstamo
            </NuxtLink>
          </li>
          <li>
            <NuxtLink
              to="/login"
              class="text-sm text-white/50 transition hover:text-white"
            >
              Ingresar al sistema
            </NuxtLink>
          </li>
        </ul>
      </div>

      <div>
        <p class="text-sm font-semibold uppercase tracking-wider text-white/80">
          Contacto
        </p>
        <ul class="mt-4 space-y-3 text-sm text-white/50">
          <li class="flex items-center gap-2.5">
            <UIcon
              name="i-lucide-mail"
              class="size-4 shrink-0 text-violet-400"
            />
            <a
              :href="`mailto:${CONTACTO.email}`"
              class="transition hover:text-white"
            >
              {{ CONTACTO.email }}
            </a>
          </li>
          <li class="flex items-center gap-2.5">
            <UIcon
              name="i-lucide-phone"
              class="size-4 shrink-0 text-violet-400"
            />
            <a
              :href="`tel:${CONTACTO.telefono.replace(/\s/g, '')}`"
              class="transition hover:text-white"
            >
              {{ CONTACTO.telefono }}
            </a>
          </li>
          <li class="flex items-center gap-2.5">
            <UIcon
              name="i-lucide-map-pin"
              class="size-4 shrink-0 text-violet-400"
            />
            {{ CONTACTO.ciudad }}
          </li>
        </ul>
      </div>

      <div>
        <p class="text-sm font-semibold uppercase tracking-wider text-white/80">
          Legal
        </p>
        <ul class="mt-4 space-y-2.5">
          <li
            v-for="link in legales"
            :key="link.etiqueta"
          >
            <a
              :href="link.href"
              class="text-sm text-white/50 transition hover:text-white"
            >
              {{ link.etiqueta }}
            </a>
          </li>
        </ul>
        <div class="mt-5 flex flex-wrap gap-2">
          <span class="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/60">
            Datos cifrados
          </span>
          <span class="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/60">
            Backup diario
          </span>
        </div>
      </div>
    </div>

    <div class="border-t border-white/5">
      <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-white/40 sm:flex-row sm:px-6">
        <p>© {{ anio }} LoanSoft. Todos los derechos reservados.</p>
        <p>Hecho con estándares de seguridad financiera.</p>
      </div>
    </div>
  </footer>
</template>
