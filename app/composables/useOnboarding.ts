import { getOnboardingEstado, marcarOnboardingCompletado } from '~/services/api/onboarding'

export function useOnboarding() {
  const needsOnboarding = ref(false)
  const pasoActual = ref(0)
  const completado = ref(false)
  const cargando = ref(false)
  const estadoServidor = ref<{ tipos_prestamo: number, tipos_pago: number, clientes: number, capital: number } | null>(null)

  const totalPasos = 4

  const pasos = [
    { id: 0, titulo: 'Tipos de préstamo', descripcion: 'Crea al menos un tipo de préstamo para comenzar.', icono: 'i-lucide-tags' },
    { id: 1, titulo: 'Tipos de pago', descripcion: 'Registra los métodos de pago que aceptas.', icono: 'i-lucide-credit-card' },
    { id: 2, titulo: 'Capital inicial', descripcion: 'Establece el capital disponible para préstamos.', icono: 'i-lucide-wallet' },
    { id: 3, titulo: 'Primeros clientes', descripcion: 'Agrega los primeros clientes del sistema.', icono: 'i-lucide-users' }
  ]

  /**
   * El estado de primer ingreso lo decide el BACKEND a partir de los datos
   * reales (tipos, clientes y capital). localStorage solo se usa como memoria
   * local del "omitir" mientras no haya datos que configuren el caso.
   */
  async function verificarEstado() {
    if (!import.meta.client) return
    const estado = await getOnboardingEstado()
    estadoServidor.value = {
      tipos_prestamo: estado.tipos_prestamo,
      tipos_pago: estado.tipos_pago,
      clientes: estado.clientes,
      capital: estado.capital
    }

    if (estado.primer_ingreso) {
      // Aún no hay nada configurado: salvo que el usuario haya omitido a mano
      // en esta sesión, el asistente debe aparecer.
      const omitidoLocal = localStorage.getItem('loansoft:onboarding_omitted') === 'true'
      completado.value = omitidoLocal
      needsOnboarding.value = !omitidoLocal
      return
    }

    completado.value = true
    needsOnboarding.value = false
    localStorage.setItem('loansoft:onboarding_completed', 'true')
  }

  function iniciar() {
    needsOnboarding.value = true
    pasoActual.value = 0
  }

  function avanzarPaso() {
    if (pasoActual.value < totalPasos - 1) {
      pasoActual.value++
    }
  }

  function retrocederPaso() {
    if (pasoActual.value > 0) {
      pasoActual.value--
    }
  }

  async function completar() {
    cargando.value = true
    try {
      await marcarOnboardingCompletado()
      completado.value = true
      needsOnboarding.value = false
      if (import.meta.client) {
        localStorage.setItem('loansoft:onboarding_completed', 'true')
        localStorage.removeItem('loansoft:onboarding_omitted')
      }
    } finally {
      cargando.value = false
    }
  }

  function omitir() {
    completado.value = true
    needsOnboarding.value = false
    if (import.meta.client) {
      // El "omitir" solo aplaca el asistente en este dispositivo; el backend
      // seguirá reportando primer_ingreso hasta que existan datos reales.
      localStorage.setItem('loansoft:onboarding_omitted', 'true')
    }
  }

  return {
    needsOnboarding,
    pasoActual,
    completado,
    cargando,
    estadoServidor,
    pasos,
    totalPasos,
    verificarEstado,
    iniciar,
    avanzarPaso,
    retrocederPaso,
    completar,
    omitir
  }
}
