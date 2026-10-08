export interface Notificacion {
  id: number
  titulo: string
  mensaje: string
  url: string | null
  tipo: string
  leida: boolean
  push_enviado: boolean
  fecha: string
}

export interface NotificacionCount {
  no_leidas: number
}
