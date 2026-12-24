<script setup lang="ts">
import type { CuotaProyeccion } from '#shared/types/prestamo'

const props = withDefaults(defineProps<{
  cuotas: CuotaProyeccion[]
  titulo?: string
  etiquetaValor?: string
  mostrarEstado?: boolean
}>(), {
  titulo: 'Cuotas proyectadas',
  etiquetaValor: 'Cuota',
  mostrarEstado: false
})

const formateo = useFormatters()

const hayEstado = computed(() =>
  props.mostrarEstado || props.cuotas.some(c => c.estado || c.nota)
)
const hayAplicado = computed(() => props.cuotas.some(c => c.aplicado != null))
const hayMora = computed(() => props.cuotas.some(c => (c.mora ?? 0) > 0))
</script>

<template>
  <div class="space-y-2">
    <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
      {{ titulo }} ({{ cuotas.length }})
    </p>
    <div class="max-h-64 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
      <table class="w-full text-xs sm:text-sm">
        <thead class="sticky top-0 bg-gray-50 dark:bg-gray-800">
          <tr class="text-left text-gray-500 dark:text-gray-400">
            <th class="px-2 py-1.5 font-medium">
              #
            </th>
            <th class="px-2 py-1.5 font-medium">
              Vence
            </th>
            <th class="px-2 py-1.5 font-medium text-right">
              Capital
            </th>
            <th class="px-2 py-1.5 font-medium text-right">
              Interés
            </th>
            <th
              v-if="hayMora"
              class="px-2 py-1.5 font-medium text-right"
            >
              Mora
            </th>
            <th class="px-2 py-1.5 font-medium text-right">
              {{ etiquetaValor }}
            </th>
            <th
              v-if="hayAplicado"
              class="px-2 py-1.5 font-medium text-right"
            >
              Aplicado
            </th>
            <th
              v-if="hayEstado"
              class="px-2 py-1.5 font-medium"
            >
              Estado
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
          <tr
            v-for="c in cuotas"
            :key="`${c.numero_cuota}-${c.fecha_vencimiento}`"
            class="text-gray-700 dark:text-gray-200"
          >
            <td class="px-2 py-1.5 whitespace-nowrap">
              {{ c.numero_cuota }}
            </td>
            <td class="px-2 py-1.5 whitespace-nowrap">
              {{ formateo.formatoFecha(c.fecha_vencimiento) }}
            </td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap tabular-nums">
              {{ formateo.formatoMoneda(c.capital ?? 0) }}
            </td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap tabular-nums">
              {{ formateo.formatoMoneda(c.interes ?? 0) }}
            </td>
            <td
              v-if="hayMora"
              class="px-2 py-1.5 text-right whitespace-nowrap tabular-nums"
            >
              {{ formateo.formatoMoneda(c.mora ?? 0) }}
            </td>
            <td class="px-2 py-1.5 text-right whitespace-nowrap tabular-nums font-medium">
              {{ formateo.formatoMoneda(c.valor_cuota) }}
            </td>
            <td
              v-if="hayAplicado"
              class="px-2 py-1.5 text-right whitespace-nowrap tabular-nums text-success"
            >
              {{ (c.aplicado ?? 0) > 0 ? formateo.formatoMoneda(c.aplicado ?? 0) : '—' }}
            </td>
            <td
              v-if="hayEstado"
              class="px-2 py-1.5 whitespace-nowrap"
            >
              <span
                v-if="c.estado"
                class="text-xs capitalize"
              >{{ c.estado }}</span>
              <span
                v-if="c.nota"
                class="block text-[11px] text-gray-400"
              >{{ c.nota }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
