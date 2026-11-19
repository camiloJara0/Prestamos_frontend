<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'

const modulos = [
  {
    nombre: 'Préstamos',
    icono: 'i-lucide-hand-coins',
    color: 'violeta',
    descripcion: 'Originación, aprobación, contratos y calendario de cuotas con saldo en vivo.',
    indicadores: ['Scoring', 'Contratos PDF', 'Renovaciones'],
    visual: 'prestamos'
  },
  {
    nombre: 'Clientes',
    icono: 'i-lucide-users',
    color: 'cielo',
    descripcion: 'Ficha completa con historial de crédito, documentos y estado de cada cliente.',
    indicadores: ['Historial', 'Cédula única', 'Kyc'],
    visual: 'clientes'
  },
  {
    nombre: 'Agenda',
    icono: 'i-lucide-calendar-days',
    color: 'verde',
    descripcion: 'Visitas, llamadas y compromisos de cobranza en un calendario compartido.',
    indicadores: ['Recordatorios', 'Vistas día/semana', 'Sync'],
    visual: 'agenda'
  },
  {
    nombre: 'Cobranza',
    icono: 'i-lucide-phone-call',
    color: 'ambar',
    descripcion: 'Cartera vencida priorizada, notas de contacto y promesas de pago.',
    indicadores: ['Priorización', 'Notas', 'Promesas'],
    visual: 'cobranza'
  },
  {
    nombre: 'Moras',
    icono: 'i-lucide-timer-reset',
    color: 'rojo',
    descripcion: 'Mora en tiempo real con días de gracia, tope y cálculo por tus parámetros.',
    indicadores: ['Tiempo real', 'Gracia configurable', 'Topes'],
    visual: 'moras'
  },
  {
    nombre: 'Auditoría',
    icono: 'i-lucide-scroll-text',
    color: 'violeta',
    descripcion: 'Trazabilidad de cada acción: quién, qué y cuándo, con exportación.',
    indicadores: ['Trazabilidad', 'Exportable', 'Por usuario'],
    visual: 'auditoria'
  },
  {
    nombre: 'Reportes',
    icono: 'i-lucide-chart-column-big',
    color: 'cielo',
    descripcion: 'Cartera, ganancias, vencidos y cobranza con gráficas y exportación.',
    indicadores: ['Excel/PDF', 'Fechas flexibles', 'KPIs'],
    visual: 'reportes'
  }
] as const

const tonos: Record<string, { icono: string, borde: string, punto: string }> = {
  violeta: { icono: 'bg-violet-500/12 text-violet-300', borde: 'group-hover:border-violet-400/35', punto: 'bg-violet-400' },
  cielo: { icono: 'bg-sky-500/12 text-sky-300', borde: 'group-hover:border-sky-400/35', punto: 'bg-sky-400' },
  verde: { icono: 'bg-emerald-500/12 text-emerald-300', borde: 'group-hover:border-emerald-400/35', punto: 'bg-emerald-400' },
  ambar: { icono: 'bg-amber-500/12 text-amber-300', borde: 'group-hover:border-amber-400/35', punto: 'bg-amber-400' },
  rojo: { icono: 'bg-rose-500/12 text-rose-300', borde: 'group-hover:border-rose-400/35', punto: 'bg-rose-400' }
}
</script>

<template>
  <section
    id="modulos"
    class="relative scroll-mt-24 py-20 sm:py-28"
  >
    <div class="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Módulos del sistema
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Siete módulos,
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            una sola plataforma
          </span>
        </h2>
        <p class="mt-4 text-base leading-relaxed text-white/55">
          Cada módulo resuelve una parte de tu operación y comparte los mismos
          datos en tiempo real.
        </p>
      </Reveal>

      <div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Reveal
          v-for="(modulo, i) in modulos"
          :key="modulo.nombre"
          :delay="i * 0.05"
          :class="i === 0 ? 'xl:col-span-2' : ''"
        >
          <article
            class="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] transition duration-300 hover:-translate-y-1"
            :class="tonos[modulo.color]?.borde"
          >
            <div class="flex items-start gap-3.5 p-5 pb-4">
              <span
                class="flex size-11 shrink-0 items-center justify-center rounded-xl"
                :class="tonos[modulo.color]?.icono"
              >
                <UIcon
                  :name="modulo.icono"
                  class="size-5"
                />
              </span>
              <div class="min-w-0 flex-1">
                <h3 class="font-display text-base font-semibold text-white">
                  {{ modulo.nombre }}
                </h3>
                <p class="mt-1 text-sm leading-relaxed text-white/50">
                  {{ modulo.descripcion }}
                </p>
              </div>
            </div>

            <!-- Mini indicadores -->
            <div class="flex flex-wrap gap-1.5 px-5">
              <span
                v-for="indicador in modulo.indicadores"
                :key="indicador"
                class="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/55"
              >
                <span
                  class="size-1.5 rounded-full"
                  :class="tonos[modulo.color]?.punto"
                />
                {{ indicador }}
              </span>
            </div>

            <!-- Mockup ilustrativo por módulo -->
            <div class="mt-4 flex-1 px-5 pb-5">
              <div class="h-full min-h-[118px] rounded-xl border border-white/8 bg-[#0a0614]/80 p-3.5">
                <template v-if="modulo.visual === 'prestamos'">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-semibold uppercase tracking-wide text-white/35">Cartera activa</span>
                    <span class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">+12%</span>
                  </div>
                  <p class="mt-1 font-display text-lg font-bold text-white">
                    $ 84.200.000
                  </p>
                  <div class="mt-3 flex items-end gap-1.5">
                    <span
                      v-for="(h, j) in [35, 52, 44, 68, 56, 78, 64, 88, 72, 95]"
                      :key="j"
                      class="flex-1 rounded-t-sm bg-gradient-to-t from-violet-600/50 to-violet-400/90"
                      :style="{ height: `${h * 0.62}px` }"
                    />
                  </div>
                </template>

                <template v-else-if="modulo.visual === 'clientes'">
                  <div
                    v-for="cliente in [
                      { n: 'María Gómez', e: 'Activo', c: 'emerald' },
                      { n: 'Carlos Ruiz', e: 'Activo', c: 'emerald' },
                      { n: 'Ana Torres', e: 'Revisión', c: 'amber' }
                    ]"
                    :key="cliente.n"
                    class="flex items-center gap-2.5 border-b border-white/5 py-1.5 last:border-0"
                  >
                    <span class="flex size-6 items-center justify-center rounded-full bg-sky-500/15 text-[9px] font-bold text-sky-300">
                      {{ cliente.n.charAt(0) }}
                    </span>
                    <span class="flex-1 truncate text-[11px] text-white/70">{{ cliente.n }}</span>
                    <span
                      class="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                      :class="cliente.c === 'emerald' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'"
                    >
                      {{ cliente.e }}
                    </span>
                  </div>
                </template>

                <template v-else-if="modulo.visual === 'agenda'">
                  <div class="grid grid-cols-7 gap-1 text-center">
                    <span
                      v-for="d in ['L', 'M', 'X', 'J', 'V', 'S', 'D']"
                      :key="d"
                      class="text-[9px] font-semibold text-white/35"
                    >{{ d }}</span>
                    <span
                      v-for="dia in 14"
                      :key="dia"
                      class="flex aspect-square items-center justify-center rounded-md text-[9px]"
                      :class="dia === 5
                        ? 'bg-violet-500/80 font-bold text-white'
                        : dia === 9
                          ? 'bg-emerald-500/20 font-semibold text-emerald-300'
                          : 'text-white/45'"
                    >{{ dia }}</span>
                  </div>
                </template>

                <template v-else-if="modulo.visual === 'cobranza'">
                  <div class="flex h-full flex-col justify-between gap-2">
                    <div
                      v-for="fila in [
                        { n: 'Cuota #4 · López', v: '$ 420.000', p: 100 },
                        { n: 'Cuota #2 · Díaz', v: '$ 310.000', p: 64 },
                        { n: 'Cuota #7 · Mora', v: '$ 185.000', p: 32 }
                      ]"
                      :key="fila.n"
                      class="space-y-1"
                    >
                      <div class="flex items-center justify-between text-[10px]">
                        <span class="text-white/60">{{ fila.n }}</span>
                        <span class="font-semibold text-white/80">{{ fila.v }}</span>
                      </div>
                      <div class="h-1.5 overflow-hidden rounded-full bg-white/8">
                        <div
                          class="h-full rounded-full"
                          :class="fila.p === 100 ? 'bg-emerald-400' : fila.p > 50 ? 'bg-amber-400' : 'bg-rose-400'"
                          :style="{ width: `${fila.p}%` }"
                        />
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="modulo.visual === 'moras'">
                  <div class="flex h-full flex-col items-center justify-center gap-1.5">
                    <span class="flex size-12 items-center justify-center rounded-full border-4 border-rose-400/30 border-t-rose-400 font-display text-sm font-bold text-white">
                      3
                    </span>
                    <p class="text-[11px] font-semibold text-rose-300">
                      días de mora
                    </p>
                    <p class="text-[10px] text-white/45">
                      Gracia: 2 días · Tope: 30%
                    </p>
                  </div>
                </template>

                <template v-else-if="modulo.visual === 'auditoria'">
                  <div
                    v-for="evento in [
                      { t: 'Préstamo #142 aprobado', u: 'admin', h: '10:24' },
                      { t: 'Pago registrado $ 420.000', u: 'prestamista', h: '09:58' },
                      { t: 'Cliente actualizado', u: 'usuario', h: '09:31' }
                    ]"
                    :key="evento.t"
                    class="flex items-center gap-2 border-b border-white/5 py-1.5 text-[10px] last:border-0"
                  >
                    <UIcon
                      name="i-lucide-activity"
                      class="size-3 shrink-0 text-violet-400"
                    />
                    <span class="flex-1 truncate text-white/65">{{ evento.t }}</span>
                    <span class="text-white/35">{{ evento.h }}</span>
                  </div>
                </template>

                <template v-else>
                  <div class="flex h-full items-end gap-2">
                    <div class="flex-1 space-y-1.5">
                      <div class="h-2 w-16 rounded bg-white/10" />
                      <div class="h-2 w-24 rounded bg-white/10" />
                      <div class="h-2 w-20 rounded bg-white/10" />
                    </div>
                    <div class="flex h-full flex-1 items-end gap-1">
                      <span
                        v-for="(h, j) in [40, 65, 50, 85, 70]"
                        :key="j"
                        class="flex-1 rounded-t bg-gradient-to-t from-sky-600/50 to-sky-400/90"
                        :style="{ height: `${h}%` }"
                      />
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </article>
        </Reveal>
      </div>
    </div>
  </section>
</template>
