<script setup lang="ts" generic="T extends Record<string, unknown>">
import type { TableColumn } from '@nuxt/ui'

type ContextoCelda = { row: { original: Record<string, unknown> } }

interface ColumnaTabla {
  id?: string
  accessorKey?: string
  header?: unknown
  cell?: (ctx: ContextoCelda) => unknown
}

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  data: T[]
  columns: ColumnaTabla[]
}>()

defineSlots<{
  [name: string]: ((props: { row: { original: T } }) => void) | undefined
}>()

const slots = useSlots()

const columnasTabla = computed(() => props.columns as unknown as TableColumn<T, unknown>[])

function idColumna(col: ColumnaTabla, i: number): string {
  return col.id ?? col.accessorKey ?? `col-${i}`
}

function tieneSlot(col: ColumnaTabla, i: number): boolean {
  return !!slots[`${idColumna(col, i)}-cell`]
}

function etiqueta(col: ColumnaTabla): string {
  if (typeof col.header === 'string') return col.header
  if (col.accessorKey) return col.accessorKey
  return ''
}

function texto(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (typeof valor === 'object') return ''
  return String(valor)
}

function valor(row: T, col: ColumnaTabla): unknown {
  if (col.cell) {
    try {
      const resultado = col.cell({ row: { original: row } })
      if (resultado !== undefined && resultado !== null && resultado !== '') return resultado
    } catch {
      // celda defectuosa: se usa el valor del accessorKey
    }
  }
  if (col.accessorKey) return row[col.accessorKey]
  return ''
}
</script>

<template>
  <div>
    <!-- Móvil: tarjetas en lugar de filas -->
    <div class="space-y-3 md:hidden">
      <p
        v-if="!props.data.length"
        class="text-sm text-gray-500 dark:text-gray-400 py-4 text-center"
      >
        Sin registros
      </p>
      <div
        v-for="(row, i) in props.data"
        :key="i"
        class="rounded-xl border border-gray-200 dark:border-gray-800 p-3 space-y-1.5"
      >
        <div
          v-for="(col, ci) in props.columns"
          :key="idColumna(col, ci)"
          class="text-sm"
          :class="tieneSlot(col, ci)
            ? 'pt-1 border-t border-gray-100 dark:border-gray-800'
            : 'flex items-start justify-between gap-3'"
        >
          <slot
            v-if="tieneSlot(col, ci)"
            :name="`${idColumna(col, ci)}-cell`"
            :row="{ original: row }"
          />
          <template v-else>
            <span class="text-gray-500 dark:text-gray-400 shrink-0">{{ etiqueta(col) }}</span>
            <span class="font-medium text-right break-words min-w-0">{{ texto(valor(row, col)) }}</span>
          </template>
        </div>
      </div>
    </div>

    <!-- Escritorio: tabla -->
    <UTable
      v-bind="$attrs"
      :data="props.data"
      :columns="columnasTabla"
      class="hidden md:block"
    >
      <template
        v-for="(_, name) in $slots"
        #[name]="d"
      >
        <slot
          :name="name"
          v-bind="d || {}"
        />
      </template>
    </UTable>
  </div>
</template>
