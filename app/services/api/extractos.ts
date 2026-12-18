import type { ResultadoImportacion } from '#shared/types/extracto'
import { getAccessToken } from '~/utils/authStorage'

export const importarExtracto = async (archivo: File): Promise<ResultadoImportacion> => {
  const formData = new FormData()
  formData.append('file', archivo)

  const config = useRuntimeConfig()
  const token = getAccessToken()

  const response = await $fetch<unknown>(`${config.public.apiBase}/conciliacion/procesar-extracto`, {
    method: 'POST',
    body: formData,
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })

  return response as ResultadoImportacion
}
