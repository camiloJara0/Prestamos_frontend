export function useEsMovil() {
  const esMovil = useState<boolean>('es-movil', () => false)

  if (getCurrentInstance()) {
    onMounted(() => {
      const mq = window.matchMedia('(max-width: 767px)')
      const actualizar = () => {
        esMovil.value = mq.matches
      }
      actualizar()
      mq.addEventListener('change', actualizar)
      onUnmounted(() => mq.removeEventListener('change', actualizar))
    })
  }

  return esMovil
}
