export type CanalMensaje = 'email' | 'sms' | 'whatsapp'

export interface Plantilla {
  id: number
  clave: string
  canal: CanalMensaje
  nombre: string
  asunto: string | null
  cuerpo: string
  activa: boolean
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
}
