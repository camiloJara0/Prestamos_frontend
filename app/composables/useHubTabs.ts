export function useHubTabs(defecto: string, opciones: () => string[]) {
  const route = useRoute()
  const router = useRouter()

  const permitidas = computed(opciones)

  const desdeQuery = () => {
    const tab = route.query.tab
    return typeof tab === 'string' && permitidas.value.includes(tab) ? tab : defecto
  }

  const activa = ref(desdeQuery())

  function alCambiarTab(payload: string | number) {
    const valor = String(payload)
    activa.value = valor
    const esperado = valor === defecto ? undefined : valor
    if (route.query.tab !== esperado) {
      router.replace({ query: { ...route.query, tab: esperado } })
    }
  }

  watch(() => route.query.tab, () => {
    const valor = desdeQuery()
    if (activa.value !== valor) activa.value = valor
  })

  watch(permitidas, () => {
    const valor = desdeQuery()
    if (activa.value !== valor) activa.value = valor
  })

  return { activa, alCambiarTab }
}
