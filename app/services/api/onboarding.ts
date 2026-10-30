export type EstadoOnboarding = {
  primer_ingreso: boolean
  tipos_prestamo: number
  tipos_pago: number
  clientes: number
  capital: number
  completado: boolean
}

/**
 * Estado real de la configuración inicial, calculado por el backend a partir de
 * los datos de la instancia (no por localStorage), de forma que si se migra o
 * purga la base el asistente vuelve a aparecer.
 */
export const getOnboardingEstado = async (): Promise<EstadoOnboarding> => {
  try {
    const response = await useApi().apiGet<EstadoOnboarding>('/onboarding/estado')
    return {
      primer_ingreso: response?.primer_ingreso ?? false,
      tipos_prestamo: response?.tipos_prestamo ?? 0,
      tipos_pago: response?.tipos_pago ?? 0,
      clientes: response?.clientes ?? 0,
      capital: response?.capital ?? 0,
      completado: response?.completado ?? false
    }
  } catch {
    // Sin backend o sin token: no bloquear la app asumiendo que ya está configurada.
    return {
      primer_ingreso: false,
      tipos_prestamo: 0,
      tipos_pago: 0,
      clientes: 0,
      capital: 0,
      completado: true
    }
  }
}

export const marcarOnboardingCompletado = async (): Promise<void> => {
  try {
    await useApi().apiPost('/onboarding/completar', {})
  } catch {
    // Compatibilidad: el estado real lo recalcula el backend.
  }
}
