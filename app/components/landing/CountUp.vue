<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    valor: number
    prefijo?: string
    sufijo?: string
    decimales?: number
    duracion?: number
  }>(),
  {
    prefijo: '',
    sufijo: '',
    decimales: 0,
    duracion: 1600
  }
)

const el = ref<HTMLElement | null>(null)
const visible = ref(false)
const actual = ref(0)

let observer: IntersectionObserver | null = null
let frame = 0

const formato = computed(() =>
  new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: props.decimales,
    maximumFractionDigits: props.decimales
  }).format(actual.value)
)

function animar() {
  const inicio = performance.now()
  const desde = 0
  const hasta = props.valor
  const duracion = props.duracion

  const paso = (ahora: number) => {
    const t = Math.min((ahora - inicio) / duracion, 1)
    const suave = 1 - Math.pow(1 - t, 3)
    actual.value = Math.round(desde + (hasta - desde) * suave)
    if (t < 1) frame = requestAnimationFrame(paso)
  }

  frame = requestAnimationFrame(paso)
}

onMounted(() => {
  if (!el.value) return
  observer = new IntersectionObserver(
    (entradas) => {
      if (entradas.some(e => e.isIntersecting) && !visible.value) {
        visible.value = true
        animar()
        observer?.disconnect()
      }
    },
    { threshold: 0.4 }
  )
  observer.observe(el.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <span
    ref="el"
    class="tabular-nums"
  >
    {{ prefijo }}{{ formato }}{{ sufijo }}
  </span>
</template>
