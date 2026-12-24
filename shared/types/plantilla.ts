export type CanalMensaje = 'email' | 'sms' | 'whatsapp'

export type AdjuntoPlantilla = 'comprobante_pago'

export interface Plantilla {
  id: number
  clave: string
  canal: CanalMensaje
  nombre: string
  asunto: string | null
  cuerpo: string
  activa: boolean
  fija?: boolean
  adjunto?: AdjuntoPlantilla | null
  created_at?: string | null
  updated_at?: string | null
}

export type PlantillaCreate = Omit<Plantilla, 'id' | 'created_at' | 'updated_at'>

export type PlantillaUpdate = Partial<Omit<Plantilla, 'id' | 'clave' | 'canal' | 'created_at' | 'updated_at'>>

export interface PlantillaPreview {
  clave: string
  canal: CanalMensaje
  asunto?: string | null
  cuerpo: string
  contexto: Record<string, string>
}

export interface PlantillaPreviewOut {
  asunto: string
  cuerpo: string
  variables: string[]
  /** Ejemplo renderizado con valores representativos. */
  cuerpo_ejemplo?: string | null
  /** Variables usadas que no pertenecen al catálogo. */
  variables_no_reconocidas?: string[]
}

export interface VariablePlantilla {
  variable: string
  descripcion: string
  ejemplo: string
}

export interface GrupoVariables {
  categoria: string
  variables: VariablePlantilla[]
}

export interface ConteoPorEstado {
  enviado: number
  omitido: number
  fallido: number
  total?: number
}

export interface MetricaEnvios {
  periodo: string
  resumen: ConteoPorEstado & { total: number, tasa_exito: number }
  por_canal: Record<string, ConteoPorEstado>
  por_plantilla: (ConteoPorEstado & { clave: string, nombre: string })[]
}

export type EstadoEnvio = 'enviado' | 'entregado' | 'leido' | 'pendiente' | 'omitido' | 'fallido'

export interface EnvioHistorial {
  id: number
  fecha: string
  canal: CanalMensaje
  destinatario: string
  asunto: string | null
  estado: EstadoEnvio
  motivo: string | null
  plantilla_id: number | null
  clave: string | null
}

export interface FiltroEnvios {
  plantilla_id?: number
  canal?: CanalMensaje | string
  desde?: string
  hasta?: string
  limit?: number
}
