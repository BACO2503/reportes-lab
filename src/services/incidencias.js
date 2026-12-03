import imageCompression from 'browser-image-compression'
import { supabase } from '../lib/supabase.js'

const BUCKET = 'evidencias'

// Lista de laboratorios ordenada por nombre.
export async function obtenerLaboratorios() {
  const { data, error } = await supabase.from('laboratorios').select('id, nombre').order('nombre')
  if (error) throw new Error('No se pudieron cargar los laboratorios.')
  return data
}

// Reduce una foto a máximo 1280 px y ~0.5 MB, en formato JPG.
async function comprimir(archivo) {
  if (!archivo.type.startsWith('image/')) {
    throw new Error(`"${archivo.name}" no es una imagen.`)
  }
  try {
    return await imageCompression(archivo, {
      maxWidthOrHeight: 1280,
      maxSizeMB: 0.5,
      fileType: 'image/jpeg',
      initialQuality: 0.8,
      useWebWorker: true,
    })
  } catch {
    throw new Error(`No se pudo procesar la foto "${archivo.name}". Prueba con otra imagen.`)
  }
}

/**
 * Crea una incidencia con sus fotos.
 *  1. Comprime las fotos (antes de guardar nada).
 *  2. Guarda la incidencia y obtiene su número (id).
 *  3. Sube cada foto a evidencias/{docente}/{incidencia}/{n}.jpg
 *  4. Registra las fotos en la tabla fotos.
 * Si algo falla después del paso 2, borra lo que alcanzó a guardar para no
 * dejar reportes incompletos, y lanza un error con un mensaje en español.
 *
 * onProgreso({ fase, actual, total }) avisa el avance:
 *   fase = 'comprimiendo' | 'subiendo' | 'guardando'
 */
export async function crearIncidencia({ laboratorioId, etiquetas, observacion, archivos }, onProgreso = () => {}) {
  const total = archivos.length

  // 1. Comprimir
  const comprimidas = []
  for (let i = 0; i < total; i++) {
    onProgreso({ fase: 'comprimiendo', actual: i + 1, total })
    comprimidas.push(await comprimir(archivos[i]))
  }

  const { data: sesion } = await supabase.auth.getSession()
  const docenteId = sesion.session?.user?.id
  if (!docenteId) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.')

  // 2. Guardar la incidencia
  onProgreso({ fase: 'guardando', actual: 0, total })
  const { data: incidencia, error: errorIncidencia } = await supabase
    .from('incidencias')
    .insert({
      laboratorio_id: laboratorioId,
      etiquetas,
      observacion: observacion.trim() || null,
    })
    .select('id')
    .single()
  if (errorIncidencia) throw new Error(mensajeDeError(errorIncidencia, 'No se pudo guardar el reporte.'))

  const subidas = []
  try {
    // 3. Subir fotos
    for (let i = 0; i < total; i++) {
      onProgreso({ fase: 'subiendo', actual: i + 1, total })
      const ruta = `${docenteId}/${incidencia.id}/${i + 1}.jpg`
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(ruta, comprimidas[i], { contentType: 'image/jpeg', upsert: false })
      if (error) throw new Error(mensajeDeError(error, `No se pudo subir la foto ${i + 1}.`))
      subidas.push(ruta)
    }

    // 4. Registrar fotos
    onProgreso({ fase: 'guardando', actual: total, total })
    const { error: errorFotos } = await supabase
      .from('fotos')
      .insert(subidas.map((ruta) => ({ incidencia_id: incidencia.id, ruta })))
    if (errorFotos) throw new Error(mensajeDeError(errorFotos, 'No se pudieron registrar las fotos.'))

    return incidencia.id
  } catch (error) {
    // Deshacer: borrar fotos subidas y la incidencia (las filas de fotos se borran en cascada).
    if (subidas.length) await supabase.storage.from(BUCKET).remove(subidas)
    await supabase.from('incidencias').delete().eq('id', incidencia.id)
    throw error
  }
}

// URL temporal (1 hora) para mostrar una foto del bucket privado.
export async function obtenerUrlFoto(ruta) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(ruta, 3600)
  if (error) return null
  return data.signedUrl
}

function mensajeDeError(error, porDefecto) {
  const texto = `${error?.message ?? ''}`.toLowerCase()
  if (texto.includes('fetch') || texto.includes('network') || texto.includes('failed to')) {
    return 'No hay conexión. Revisa tu internet y vuelve a intentarlo.'
  }
  if (texto.includes('jwt') || texto.includes('session')) {
    return 'Tu sesión terminó. Vuelve a iniciar sesión.'
  }
  return porDefecto
}

// Incidencias del docente que inició sesión, de la más reciente a la más antigua.
// Cada una trae el nombre del laboratorio y la URL de su primera foto.
export async function listarMisIncidencias() {
  const { data: sesion } = await supabase.auth.getSession()
  const docenteId = sesion.session?.user?.id
  if (!docenteId) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.')

  const { data, error } = await supabase
    .from('incidencias')
    .select('id, creada_en, etiquetas, observacion, estado, atendida_en, laboratorios(nombre), fotos(ruta)')
    .eq('docente_id', docenteId)
    .order('creada_en', { ascending: false })
    .limit(50)
  if (error) throw new Error(mensajeDeError(error, 'No se pudieron cargar tus reportes.'))

  return agregarMiniaturas(data)
}

// Agrega a cada incidencia: laboratorio (texto), totalFotos y miniatura (URL firmada
// de su primera foto). Pide todas las URLs en una sola llamada.
async function agregarMiniaturas(incidencias) {
  const primeras = incidencias.map((i) => [...(i.fotos ?? [])].map((f) => f.ruta).sort()[0]).filter(Boolean)
  const urls = {}
  if (primeras.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(primeras, 3600)
    for (const item of data ?? []) if (item.signedUrl) urls[item.path] = item.signedUrl
  }
  return incidencias.map((i) => {
    const rutas = [...(i.fotos ?? [])].map((f) => f.ruta).sort()
    return {
      ...i,
      laboratorio: i.laboratorios?.nombre ?? '—',
      totalFotos: rutas.length,
      miniatura: urls[rutas[0]] ?? null,
    }
  })
}

export const POR_PAGINA = 20

// Todas las incidencias (solo el encargado puede verlas todas, por los permisos
// de la base de datos), con filtros opcionales y de la más reciente a la más antigua.
// Devuelve { lista, hayMas }. "hasta" es cuántas filas traer desde el inicio.
export async function listarIncidencias({ laboratorioId, etiqueta, estado, hasta = POR_PAGINA }) {
  let consulta = supabase
    .from('incidencias')
    .select(
      'id, creada_en, etiquetas, observacion, estado, atendida_en, laboratorios(nombre), ' +
        'docente:perfiles!incidencias_docente_id_fkey(nombre), fotos(ruta)',
    )
  if (laboratorioId) consulta = consulta.eq('laboratorio_id', laboratorioId)
  if (etiqueta) consulta = consulta.contains('etiquetas', [etiqueta])
  if (estado) consulta = consulta.eq('estado', estado)

  // Se pide una fila de más para saber si hay otra página.
  const { data, error } = await consulta.order('creada_en', { ascending: false }).range(0, hasta)
  if (error) throw new Error(mensajeDeError(error, 'No se pudieron cargar las incidencias.'))

  const hayMas = data.length > hasta
  const lista = await agregarMiniaturas(hayMas ? data.slice(0, hasta) : data)
  return {
    lista: lista.map((i) => ({ ...i, docente: i.docente?.nombre ?? 'Docente' })),
    hayMas,
  }
}

// Número de incidencias pendientes (de todos los laboratorios).
export async function contarPendientes() {
  const { count, error } = await supabase
    .from('incidencias')
    .select('id', { count: 'exact', head: true })
    .eq('estado', 'pendiente')
  if (error) throw new Error(mensajeDeError(error, 'No se pudo contar las pendientes.'))
  return count ?? 0
}

// Una incidencia con todos sus datos y las URLs de todas sus fotos.
// Devuelve null si no existe o si el usuario no tiene permiso de verla.
export async function obtenerIncidencia(id) {
  const { data, error } = await supabase
    .from('incidencias')
    .select(
      'id, creada_en, etiquetas, observacion, estado, atendida_en, laboratorios(nombre), ' +
        'docente:perfiles!incidencias_docente_id_fkey(nombre), ' +
        'atendio:perfiles!incidencias_atendida_por_fkey(nombre), fotos(ruta)',
    )
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(mensajeDeError(error, 'No se pudo cargar la incidencia.'))
  if (!data) return null

  const rutas = [...(data.fotos ?? [])].map((f) => f.ruta).sort()
  let fotos = []
  if (rutas.length) {
    const { data: firmadas } = await supabase.storage.from(BUCKET).createSignedUrls(rutas, 3600)
    const porRuta = Object.fromEntries((firmadas ?? []).map((f) => [f.path, f.signedUrl]))
    fotos = rutas.map((ruta) => ({ ruta, url: porRuta[ruta] ?? null }))
  }
  return {
    ...data,
    laboratorio: data.laboratorios?.nombre ?? '—',
    docente: data.docente?.nombre ?? 'Docente',
    atendio: data.atendio?.nombre ?? null,
    fotos,
  }
}

// Marca una incidencia pendiente como atendida por el usuario actual.
// Solo el encargado tiene permiso (lo controla la base de datos).
export async function marcarAtendida(id) {
  const { data: sesion } = await supabase.auth.getSession()
  const usuarioId = sesion.session?.user?.id
  if (!usuarioId) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.')

  const { data, error } = await supabase
    .from('incidencias')
    .update({ estado: 'atendida', atendida_en: new Date().toISOString(), atendida_por: usuarioId })
    .eq('id', id)
    .eq('estado', 'pendiente')
    .select('id')
    .maybeSingle()
  if (error) throw new Error(mensajeDeError(error, 'No se pudo marcar como atendida.'))
  // Si no cambió ninguna fila, alguien más ya la había atendido o no hay permiso:
  // la pantalla vuelve a cargarla para mostrar su estado real.
  return Boolean(data)
}
