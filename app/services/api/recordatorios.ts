import type {
  DestinatariosOut,
  RecordatorioEnvioIn,
  RecordatorioEnvioOut,
  RecordatorioPreview,
  TipoRecordatorio
} from '#shared/types/recordatorio'

export const getDestinatarios = (tipo: TipoRecordatorio, dias: number) => {
  return useApi().apiGet<DestinatariosOut>('/recordatorios/destinatarios', { query: { tipo, dias } })
}

export const previsualizarRecordatorio = (plantillaId: number, tipo: TipoRecordatorio, dias: number) => {
  return useApi().apiGet<RecordatorioPreview>('/recordatorios/preview', {
    query: { plantilla_id: plantillaId, tipo, dias }
  })
}

export const enviarRecordatorio = (data: RecordatorioEnvioIn) => {
  return useApi().apiPost<RecordatorioEnvioOut>('/recordatorios/enviar', data)
}
