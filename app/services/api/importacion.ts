import type {
  ColumnasOut,
  EntidadImportacion,
  ImportacionBitacora,
  ImportacionResultado,
  MapeoCatalogos,
  MapeoColumnas
} from '#shared/types/importacion'

function aFormulario(
  archivo: File,
  entidad: EntidadImportacion,
  mapeo: MapeoColumnas,
  homologaciones: MapeoCatalogos
): FormData {
  const form = new FormData()
  form.append('archivo', archivo)
  form.append('entidad', entidad)
  form.append('mapeo_columnas', JSON.stringify(mapeo))
  form.append('mapeo_catalogos', JSON.stringify(homologaciones))
  return form
}

/** Columnas del archivo + valores únicos (para mapeo y homologación). */
export const getColumnasImportacion = (archivo: File) => {
  const form = new FormData()
  form.append('archivo', archivo)
  return useApi().apiPost<ColumnasOut>('/importaciones/columnas', form)
}

export const previsualizarImportacion = (
  archivo: File,
  entidad: EntidadImportacion,
  mapeo: MapeoColumnas,
  homologaciones: MapeoCatalogos
) =>
  useApi().apiPost<ImportacionResultado>(
    '/importaciones/previsualizar',
    aFormulario(archivo, entidad, mapeo, homologaciones)
  )

export const ejecutarImportacion = (
  archivo: File,
  entidad: EntidadImportacion,
  mapeo: MapeoColumnas,
  homologaciones: MapeoCatalogos
) =>
  useApi().apiPost<ImportacionResultado>(
    '/importaciones/ejecutar',
    aFormulario(archivo, entidad, mapeo, homologaciones)
  )

/** Bitácora de importaciones ejecutadas. */
export const getBitacorasImportacion = () =>
  useApi().apiGet<ImportacionBitacora[]>('/importaciones/')
