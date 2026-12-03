import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconoNuevo } from '../components/Iconos.jsx'
import { ETIQUETAS, MAX_FOTOS, MAX_OBSERVACION } from '../lib/constantes.js'
import { crearIncidencia, obtenerLaboratorios } from '../services/incidencias.js'

let siguienteId = 1

export default function NuevaIncidencia() {
  const laboratorios = useLaboratorios()
  const [laboratorioId, setLaboratorioId] = useState(null)
  const [fotos, setFotos] = useState([]) // [{ id, archivo, url }]
  const [etiquetas, setEtiquetas] = useState([])
  const [observacion, setObservacion] = useState('')
  const [aviso, setAviso] = useState(null) // resultado del envío: { tipo: 'exito' | 'error', texto }
  const [avisoFotos, setAvisoFotos] = useState(null) // avisos al agregar fotos
  const [progreso, setProgreso] = useState(null)
  const enviandoRef = useRef(false)
  const camaraRef = useRef(null)
  const galeriaRef = useRef(null)
  const fotosRef = useRef(fotos)

  // Recordar las fotos actuales para liberar sus vistas previas al salir de la pantalla.
  useEffect(() => {
    fotosRef.current = fotos
  }, [fotos])
  useEffect(() => () => fotosRef.current.forEach((f) => URL.revokeObjectURL(f.url)), [])

  // Al terminar un envío, subir hasta el mensaje de resultado.
  useEffect(() => {
    if (aviso) window.scrollTo({ top: 0 })
  }, [aviso])

  const agregarFotos = (lista) => {
    const imagenes = [...lista].filter((a) => a.type.startsWith('image/'))
    const lugares = MAX_FOTOS - fotos.length
    if (imagenes.length < lista.length) {
      setAvisoFotos('Solo se pueden agregar imágenes.')
    } else if (imagenes.length > lugares) {
      setAvisoFotos(`Máximo ${MAX_FOTOS} fotos por reporte. Se agregaron solo ${Math.max(lugares, 0)}.`)
    } else {
      setAvisoFotos(null)
    }
    const nuevas = imagenes.slice(0, Math.max(lugares, 0)).map((archivo) => ({
      id: siguienteId++,
      archivo,
      url: URL.createObjectURL(archivo),
    }))
    if (nuevas.length) setFotos((actuales) => [...actuales, ...nuevas])
  }

  const alElegirArchivos = (e) => {
    if (e.target.files?.length) agregarFotos(e.target.files)
    e.target.value = '' // permite volver a elegir la misma foto
  }

  const quitarFoto = (id) => {
    setFotos((actuales) => {
      const foto = actuales.find((f) => f.id === id)
      if (foto) URL.revokeObjectURL(foto.url)
      return actuales.filter((f) => f.id !== id)
    })
    setAvisoFotos(null)
  }

  const alternarEtiqueta = (valor) =>
    setEtiquetas((actuales) =>
      actuales.includes(valor) ? actuales.filter((e) => e !== valor) : [...actuales, valor],
    )

  const faltantes = [
    !laboratorioId && 'el laboratorio',
    fotos.length === 0 && 'al menos una foto',
    etiquetas.length === 0 && 'al menos una etiqueta',
  ].filter(Boolean)
  const enviando = progreso !== null
  const listo = faltantes.length === 0 && !enviando

  const enviar = async (e) => {
    e.preventDefault()
    if (!listo || enviandoRef.current) return
    enviandoRef.current = true
    setAviso(null)
    setAvisoFotos(null)
    setProgreso({ fase: 'comprimiendo', actual: 0, total: fotos.length })
    try {
      await crearIncidencia(
        { laboratorioId, etiquetas, observacion, archivos: fotos.map((f) => f.archivo) },
        setProgreso,
      )
      fotos.forEach((f) => URL.revokeObjectURL(f.url))
      setFotos([])
      setEtiquetas([])
      setObservacion('')
      // El laboratorio se conserva: es común reportar varias cosas del mismo salón.
      setAviso({ tipo: 'exito', texto: 'Reporte enviado. El encargado ya puede verlo.' })
    } catch (error) {
      setAviso({ tipo: 'error', texto: `${error.message} Tus datos siguen aquí.` })
    } finally {
      setProgreso(null)
      enviandoRef.current = false
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-6" noValidate>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Nuevo reporte</h1>
        <p className="mt-1 text-slate-600">Reporta lo que encontraste en el laboratorio.</p>
      </div>

      {aviso && <Aviso {...aviso} onCerrar={() => setAviso(null)} />}

      <fieldset disabled={enviando} className="space-y-6 disabled:opacity-70">
        {/* 1. Laboratorio */}
        <Seccion numero={1} titulo="Laboratorio">
          {laboratorios.estado === 'cargando' && <p className="text-sm text-slate-500">Cargando laboratorios…</p>}
          {laboratorios.estado === 'error' && (
            <p className="text-sm text-red-700">
              No se pudieron cargar los laboratorios.{' '}
              <button type="button" onClick={laboratorios.reintentar} className="font-semibold underline">
                Reintentar
              </button>
            </p>
          )}
          {laboratorios.estado === 'listo' && (
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Laboratorio">
              {laboratorios.lista.map((lab) => {
                const activo = lab.id === laboratorioId
                return (
                  <button
                    key={lab.id}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => setLaboratorioId(lab.id)}
                    className={`rounded-xl border-2 py-3 text-base font-semibold transition ${
                      activo
                        ? 'border-marca-700 bg-marca-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-marca-500'
                    }`}
                  >
                    {lab.nombre}
                  </button>
                )
              })}
            </div>
          )}
        </Seccion>

        {/* 2. Fotos */}
        <Seccion numero={2} titulo="Fotos" detalle={`${fotos.length} de ${MAX_FOTOS}`}>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => camaraRef.current?.click()}
              disabled={fotos.length >= MAX_FOTOS}
              className="flex items-center justify-center gap-2 rounded-xl bg-marca-700 py-3.5 font-semibold text-white hover:bg-marca-800 disabled:opacity-50"
            >
              <IconoNuevo className="size-5" /> Tomar foto
            </button>
            <button
              type="button"
              onClick={() => galeriaRef.current?.click()}
              disabled={fotos.length >= MAX_FOTOS}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-marca-700 bg-white py-3 font-semibold text-marca-700 hover:bg-marca-50 disabled:opacity-50"
            >
              <IconoGaleria className="size-5" /> Subir de galería
            </button>
          </div>
          <input ref={camaraRef} type="file" accept="image/*" capture="environment" hidden onChange={alElegirArchivos} data-prueba="camara" />
          <input ref={galeriaRef} type="file" accept="image/*" multiple hidden onChange={alElegirArchivos} data-prueba="galeria" />

          {avisoFotos && (
            <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
              {avisoFotos}
            </p>
          )}

          {fotos.length > 0 && (
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {fotos.map((foto, i) => (
                <li key={foto.id} className="relative aspect-square overflow-hidden rounded-xl bg-slate-200">
                  <img src={foto.url} alt={`Foto ${i + 1}`} className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={() => quitarFoto(foto.id)}
                    aria-label={`Quitar foto ${i + 1}`}
                    className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-black/60 text-lg leading-none text-white hover:bg-black/80"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        {/* 3. Etiquetas */}
        <Seccion numero={3} titulo="Tipo de problema" detalle="Puedes elegir varias">
          <div className="flex flex-wrap gap-2">
            {ETIQUETAS.map(({ valor, texto }) => {
              const activa = etiquetas.includes(valor)
              return (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={activa}
                  onClick={() => alternarEtiqueta(valor)}
                  className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${
                    activa
                      ? 'border-marca-700 bg-marca-50 text-marca-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-marca-500'
                  }`}
                >
                  {activa ? '✓ ' : ''}
                  {texto}
                </button>
              )
            })}
          </div>
        </Seccion>

        {/* 4. Observación */}
        <Seccion numero={4} titulo="Observación" detalle="Opcional">
          <textarea
            id="observacion"
            rows={3}
            maxLength={MAX_OBSERVACION}
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            placeholder="Ej. La silla del lugar 12 tiene una pata rota."
            className="block w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
          />
          <p className="mt-1 text-right text-xs text-slate-500">
            {observacion.length}/{MAX_OBSERVACION}
          </p>
        </Seccion>
      </fieldset>

      <div>
        <button
          type="submit"
          disabled={!listo}
          className="w-full rounded-xl bg-marca-700 py-4 text-lg font-semibold text-white shadow-sm hover:bg-marca-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando ? textoProgreso(progreso) : 'Enviar reporte'}
        </button>
        {!enviando && faltantes.length > 0 && (
          <p className="mt-2 text-center text-sm text-slate-500">Falta {unirLista(faltantes)}.</p>
        )}
      </div>
    </form>
  )
}

function useLaboratorios() {
  const [estado, setEstado] = useState({ estado: 'cargando', lista: [] })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    obtenerLaboratorios()
      .then((lista) => activo && setEstado({ estado: 'listo', lista }))
      .catch(() => activo && setEstado({ estado: 'error', lista: [] }))
    return () => {
      activo = false
    }
  }, [intento])

  const reintentar = useCallback(() => {
    setEstado({ estado: 'cargando', lista: [] })
    setIntento((n) => n + 1)
  }, [])

  return { ...estado, reintentar }
}

function textoProgreso({ fase, actual, total }) {
  if (fase === 'comprimiendo') return `Preparando foto ${Math.max(actual, 1)} de ${total}…`
  if (fase === 'subiendo') return `Subiendo foto ${actual} de ${total}…`
  return 'Guardando…'
}

function unirLista(partes) {
  if (partes.length === 1) return partes[0]
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`
}

function Seccion({ numero, titulo, detalle, children }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="flex size-6 items-center justify-center rounded-full bg-marca-700 text-xs text-white">
            {numero}
          </span>
          {titulo}
        </h2>
        {detalle && <span className="text-xs text-slate-500">{detalle}</span>}
      </div>
      {children}
    </section>
  )
}

function Aviso({ tipo, texto, onCerrar }) {
  const estilos = {
    exito: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    error: 'bg-red-50 text-red-800 ring-red-200',
  }
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${estilos[tipo]}`}>
      <p className="flex-1">
        {texto}
        {tipo === 'exito' && (
          <>
            {' '}
            <Link to="/mis-reportes" className="font-semibold underline">
              Ver mis reportes
            </Link>
          </>
        )}
      </p>
      <button type="button" onClick={onCerrar} aria-label="Cerrar aviso" className="text-lg leading-none opacity-60 hover:opacity-100">
        ×
      </button>
    </div>
  )
}

function IconoGaleria(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 16-5-5-9 9" />
    </svg>
  )
}
