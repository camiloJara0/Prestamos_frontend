<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'
import { Motion } from 'motion-v'

const vistas = [
  { id: 'dashboard', etiqueta: 'Dashboard', icono: 'i-lucide-layout-dashboard' },
  { id: 'clientes', etiqueta: 'Clientes', icono: 'i-lucide-users' },
  { id: 'agenda', etiqueta: 'Agenda', icono: 'i-lucide-calendar-days' },
  { id: 'cobranza', etiqueta: 'Cobranza', icono: 'i-lucide-phone-call' }
] as const

const activa = ref<(typeof vistas)[number]['id']>('dashboard')

const kpis = [
  { etiqueta: 'Capital actual', valor: '$ 12.450.000', delta: '+4.2%', tono: 'emerald' },
  { etiqueta: 'Cartera activa', valor: '$ 84.200.000', delta: '+12%', tono: 'violet' },
  { etiqueta: 'Mora del día', valor: '$ 640.000', delta: '-8%', tono: 'rose' }
]

const barras = [42, 58, 47, 72, 63, 86, 74, 92, 81, 96, 88, 100]

const clientes = [
  { nombre: 'María Gómez', cedula: '1.024.556.789', prestamos: 3, estado: 'Activo', saldo: '$ 12.4M' },
  { nombre: 'Carlos Ruiz', cedula: '79.884.221', prestamos: 1, estado: 'Activo', saldo: '$ 4.8M' },
  { nombre: 'Ana Torres', cedula: '1.101.332.098', prestamos: 2, estado: 'Revisión', saldo: '$ 8.1M' },
  { nombre: 'Luis Fernández', cedula: '80.221.445', prestamos: 1, estado: 'Activo', saldo: '$ 2.2M' }
]

const agenda = [
  { hora: '09:00', titulo: 'Visita · María Gómez', tipo: 'visita', color: 'violet' },
  { hora: '11:30', titulo: 'Llamada · Carlos Ruiz', tipo: 'llamada', color: 'sky' },
  { hora: '15:00', titulo: 'Cobro en efectivo · Ana', tipo: 'cobro', color: 'emerald' }
]

const cobranza = [
  { cliente: 'Luis Fernández', cuota: '#3 de 6', valor: '$ 420.000', estado: 'Vencida', dias: 4 },
  { cliente: 'Ana Torres', cuota: '#5 de 12', valor: '$ 310.000', estado: 'Por vencer', dias: 2 },
  { cliente: 'María Gómez', cuota: '#7 de 12', valor: '$ 540.000', estado: 'Al día', dias: 0 }
]
</script>

<template>
  <section
    id="demo"
    class="relative scroll-mt-24 py-20 sm:py-28"
  >
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="absolute left-1/2 top-1/3 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-violet-600/12 blur-[110px]" />
    </div>

    <div class="relative mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Demostración de la plataforma
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Así se ve LoanSoft
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            por dentro
          </span>
        </h2>
        <p class="mt-4 text-base leading-relaxed text-white/55">
          Mockups fieles a la interfaz real: tablas, indicadores y gráficas
          que usas a diario.
        </p>
      </Reveal>

      <Reveal
        class="mt-10"
        :delay="0.1"
      >
        <div class="overflow-hidden rounded-2xl border border-white/10 bg-[#0a0614] shadow-2xl shadow-black/50">
          <!-- Barra tipo navegador -->
          <div class="flex items-center gap-3 border-b border-white/8 bg-white/[0.03] px-4 py-3">
            <div class="flex gap-1.5">
              <span class="size-2.5 rounded-full bg-rose-400/80" />
              <span class="size-2.5 rounded-full bg-amber-400/80" />
              <span class="size-2.5 rounded-full bg-emerald-400/80" />
            </div>
            <div class="mx-auto flex max-w-sm flex-1 items-center gap-2 rounded-lg border border-white/8 bg-black/30 px-3 py-1.5 text-[11px] text-white/40">
              <UIcon
                name="i-lucide-lock"
                class="size-3 text-emerald-400"
              />
              app.loansoft.app/{{ activa }}
            </div>
          </div>

          <div class="flex">
            <!-- Sidebar falso -->
            <aside class="hidden w-14 shrink-0 flex-col items-center gap-1 border-r border-white/8 bg-[#0f0a1a]/80 py-4 md:flex">
              <span class="mb-3 flex size-8 items-center justify-center rounded-lg bg-violet-500/20">
                <span class="font-display text-[10px] font-bold text-violet-300">LS</span>
              </span>
              <span
                v-for="vista in vistas"
                :key="vista.id"
                class="flex size-9 items-center justify-center rounded-lg transition"
                :class="activa === vista.id ? 'bg-violet-500/25 text-violet-200' : 'text-white/35'"
              >
                <UIcon
                  :name="vista.icono"
                  class="size-4"
                />
              </span>
            </aside>

            <!-- Contenido -->
            <div class="min-w-0 flex-1">
              <!-- Tabs -->
              <div class="flex gap-1 overflow-x-auto border-b border-white/8 px-3 py-2.5">
                <button
                  v-for="vista in vistas"
                  :key="vista.id"
                  type="button"
                  class="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition"
                  :class="activa === vista.id
                    ? 'bg-violet-500/20 text-violet-100'
                    : 'text-white/45 hover:text-white/75'"
                  @click="activa = vista.id"
                >
                  <UIcon
                    :name="vista.icono"
                    class="size-3.5"
                  />
                  {{ vista.etiqueta }}
                </button>
              </div>

              <div class="min-h-[340px] p-4 sm:p-5">
                <Motion
                  :key="activa"
                  :initial="{ opacity: 0, y: 10 }"
                  :animate="{ opacity: 1, y: 0 }"
                  :transition="{ duration: 0.35 }"
                >
                  <!-- Dashboard -->
                  <template v-if="activa === 'dashboard'">
                    <div class="flex items-center justify-between">
                      <div>
                        <p class="font-display text-sm font-semibold text-white">
                          Panel principal
                        </p>
                        <p class="text-[11px] text-white/40">
                          Resumen de hoy · 12 nov 2026
                        </p>
                      </div>
                      <span class="rounded-lg bg-violet-500/15 px-2.5 py-1 text-[10px] font-bold text-violet-300">
                        + Nuevo préstamo
                      </span>
                    </div>

                    <div class="mt-4 grid grid-cols-3 gap-3">
                      <div
                        v-for="kpi in kpis"
                        :key="kpi.etiqueta"
                        class="rounded-xl border border-white/8 bg-white/[0.03] p-3"
                      >
                        <p class="text-[10px] font-medium uppercase tracking-wide text-white/40">
                          {{ kpi.etiqueta }}
                        </p>
                        <p class="mt-1 font-display text-sm font-bold text-white sm:text-base">
                          {{ kpi.valor }}
                        </p>
                        <span
                          class="mt-1 inline-block text-[10px] font-bold"
                          :class="kpi.tono === 'emerald' ? 'text-emerald-400' : kpi.tono === 'violet' ? 'text-violet-400' : 'text-rose-400'"
                        >{{ kpi.delta }} vs mes anterior</span>
                      </div>
                    </div>

                    <div class="mt-4 grid gap-3 sm:grid-cols-5">
                      <div class="rounded-xl border border-white/8 bg-white/[0.03] p-3.5 sm:col-span-3">
                        <div class="flex items-center justify-between">
                          <p class="text-[11px] font-semibold text-white/60">
                            Ingresos por cobranza
                          </p>
                          <span class="text-[10px] text-white/35">Últimos 12 meses</span>
                        </div>
                        <div class="mt-3 flex h-24 items-end gap-1.5">
                          <span
                            v-for="(alto, i) in barras"
                            :key="i"
                            class="flex-1 rounded-t bg-gradient-to-t from-violet-600/40 to-violet-400/90"
                            :style="{ height: `${alto}%` }"
                          />
                        </div>
                      </div>
                      <div class="rounded-xl border border-white/8 bg-white/[0.03] p-3.5 sm:col-span-2">
                        <p class="text-[11px] font-semibold text-white/60">
                          Distribución
                        </p>
                        <div class="mt-3 space-y-2.5">
                          <div
                            v-for="dist in [
                              { e: 'Activos', p: 68, c: 'bg-emerald-400' },
                              { e: 'Pagados', p: 24, c: 'bg-violet-400' },
                              { e: 'En mora', p: 8, c: 'bg-rose-400' }
                            ]"
                            :key="dist.e"
                          >
                            <div class="flex justify-between text-[10px]">
                              <span class="text-white/55">{{ dist.e }}</span>
                              <span class="font-bold text-white/80">{{ dist.p }}%</span>
                            </div>
                            <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8">
                              <div
                                class="h-full rounded-full"
                                :class="dist.c"
                                :style="{ width: `${dist.p}%` }"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </template>

                  <!-- Clientes -->
                  <template v-else-if="activa === 'clientes'">
                    <div class="flex items-center justify-between gap-3">
                      <p class="font-display text-sm font-semibold text-white">
                        Clientes
                      </p>
                      <div class="flex items-center gap-2 rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-[11px] text-white/40">
                        <UIcon
                          name="i-lucide-search"
                          class="size-3.5"
                        />
                        Buscar por nombre o cédula…
                      </div>
                    </div>
                    <div class="mt-4 overflow-hidden rounded-xl border border-white/8">
                      <table class="w-full text-left text-[11px]">
                        <thead class="bg-white/[0.04] text-white/45">
                          <tr>
                            <th class="px-3 py-2.5 font-semibold">
                              Cliente
                            </th>
                            <th class="hidden px-3 py-2.5 font-semibold sm:table-cell">
                              Cédula
                            </th>
                            <th class="px-3 py-2.5 font-semibold">
                              Préstamos
                            </th>
                            <th class="hidden px-3 py-2.5 font-semibold md:table-cell">
                              Saldo
                            </th>
                            <th class="px-3 py-2.5 font-semibold">
                              Estado
                            </th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-white/5">
                          <tr
                            v-for="cliente in clientes"
                            :key="cliente.cedula"
                            class="bg-white/[0.015] transition hover:bg-violet-500/[0.07]"
                          >
                            <td class="px-3 py-2.5">
                              <span class="flex items-center gap-2">
                                <span class="flex size-6 items-center justify-center rounded-full bg-violet-500/20 text-[9px] font-bold text-violet-200">
                                  {{ cliente.nombre.charAt(0) }}
                                </span>
                                <span class="font-medium text-white/85">{{ cliente.nombre }}</span>
                              </span>
                            </td>
                            <td class="hidden px-3 py-2.5 text-white/50 sm:table-cell">
                              {{ cliente.cedula }}
                            </td>
                            <td class="px-3 py-2.5 text-white/60">
                              {{ cliente.prestamos }}
                            </td>
                            <td class="hidden px-3 py-2.5 font-semibold text-white/85 md:table-cell">
                              {{ cliente.saldo }}
                            </td>
                            <td class="px-3 py-2.5">
                              <span
                                class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                :class="cliente.estado === 'Activo'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-amber-500/15 text-amber-400'"
                              >{{ cliente.estado }}</span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </template>

                  <!-- Agenda -->
                  <template v-else-if="activa === 'agenda'">
                    <div class="flex items-center justify-between">
                      <p class="font-display text-sm font-semibold text-white">
                        Agenda de hoy
                      </p>
                      <span class="text-[11px] text-white/40">Miércoles, 12 de noviembre</span>
                    </div>
                    <div class="mt-4 grid gap-4 sm:grid-cols-2">
                      <div class="grid grid-cols-7 gap-1.5">
                        <span
                          v-for="d in ['L', 'M', 'X', 'J', 'V', 'S', 'D']"
                          :key="d"
                          class="text-center text-[10px] font-semibold text-white/35"
                        >{{ d }}</span>
                        <span
                          v-for="dia in 28"
                          :key="dia"
                          class="flex aspect-square cursor-pointer items-center justify-center rounded-lg text-[11px] transition"
                          :class="dia === 12
                            ? 'bg-gradient-to-br from-violet-600 to-indigo-500 font-bold text-white shadow-lg shadow-violet-600/30'
                            : [5, 9, 18, 24].includes(dia)
                              ? 'bg-violet-500/12 font-semibold text-violet-200 hover:bg-violet-500/25'
                              : 'text-white/50 hover:bg-white/5'"
                        >{{ dia }}</span>
                      </div>
                      <div class="space-y-2.5">
                        <div
                          v-for="evento in agenda"
                          :key="evento.titulo"
                          class="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"
                        >
                          <span
                            class="flex size-8 items-center justify-center rounded-lg"
                            :class="evento.color === 'violet'
                              ? 'bg-violet-500/15 text-violet-300'
                              : evento.color === 'sky'
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'bg-emerald-500/15 text-emerald-300'"
                          >
                            <UIcon
                              :name="evento.tipo === 'visita' ? 'i-lucide-map-pin' : evento.tipo === 'llamada' ? 'i-lucide-phone' : 'i-lucide-banknote'"
                              class="size-4"
                            />
                          </span>
                          <div class="min-w-0 flex-1">
                            <p class="truncate text-[11px] font-medium text-white/85">
                              {{ evento.titulo }}
                            </p>
                            <p class="text-[10px] text-white/40">
                              {{ evento.hora }}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </template>

                  <!-- Cobranza -->
                  <template v-else>
                    <div class="flex flex-wrap items-center justify-between gap-3">
                      <p class="font-display text-sm font-semibold text-white">
                        Cobranza del día
                      </p>
                      <div class="flex gap-2">
                        <span class="rounded-full bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold text-rose-300">
                          1 vencida
                        </span>
                        <span class="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                          1 al día
                        </span>
                      </div>
                    </div>
                    <div class="mt-4 space-y-2.5">
                      <div
                        v-for="fila in cobranza"
                        :key="fila.cliente"
                        class="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 transition hover:border-violet-400/25"
                      >
                        <span
                          class="flex size-9 items-center justify-center rounded-full text-[11px] font-bold"
                          :class="fila.estado === 'Vencida'
                            ? 'bg-rose-500/15 text-rose-300'
                            : fila.estado === 'Por vencer'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'"
                        >
                          {{ fila.cliente.charAt(0) }}
                        </span>
                        <div class="min-w-0 flex-1">
                          <p class="truncate text-[12px] font-medium text-white/85">
                            {{ fila.cliente }}
                          </p>
                          <p class="text-[10px] text-white/40">
                            {{ fila.cuota }} · {{ fila.valor }}
                          </p>
                        </div>
                        <span
                          class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold"
                          :class="fila.estado === 'Vencida'
                            ? 'bg-rose-500/15 text-rose-300'
                            : fila.estado === 'Por vencer'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'"
                        >
                          {{ fila.dias > 0 ? `${fila.dias} días` : fila.estado }}
                        </span>
                        <button
                          type="button"
                          class="hidden shrink-0 rounded-lg bg-violet-500/20 px-2.5 py-1.5 text-[10px] font-bold text-violet-200 transition hover:bg-violet-500/35 sm:block"
                        >
                          Registrar pago
                        </button>
                      </div>
                    </div>
                  </template>
                </Motion>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  </section>
</template>
