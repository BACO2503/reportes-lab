import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ChipsEtiquetas, InsigniaEstado } from '../components/Estado.jsx'
import { formatearFecha } from '../lib/formato.js'
import { marcarAtendida, obtenerIncidencia } from '../services/incidencias.js'

export default function DetalleIncidencia() {
  const { id } = useParams()
  const location = useLocation()
  const volverA = location.state?.volverA ?? '/panel'
  const [estado, setEstado] = useState({ cargando: true, error: null, incidencia: null, para: null })
  const [version, setVersion] = useState(0)
  const [confirmando, setConfirmando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const guardandoRef = useRef(false) // evita dobles toques
  const [aviso, setAviso] = useState(null)
  const [fotoAbierta, setFotoAbierta] = useState(null) // índice de la foto en pantalla completa

  const pedido = `${id}|${version}`
  useEffect(() => {
    let activo = true
    obtenerIncidencia(Number(id))
      .then((incidencia) => activo && setEstado({ cargando: false, error: null, incidencia, para: pedido }))
      .catch((e) => activo && setEstado((a) => ({ ...a, cargando: false, error: e.message, para: pedido })))
    return () => {
      activo = false
    }
  }, [id, pedido])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const confirmar = async () => {
    if (guardandoRef.current) return
    guardandoRef.current = true
    setGuardando(true)
    setAviso(null)
    try {
      const cambio = await marcarAtendida(Number(id))
      setAviso(
        cambio
          ? { tipo: 'exito', texto: 'Incidencia marcada como atendida.' }
          : { tipo: 'info', texto: 'Esta incidencia ya había sido atendida.' },
      )
      setConfirmando(false)
      recargar()
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      guardandoRef.current = false
      setGuardando(false)
    }
  }

  const cargando = estado.para !== pedido
  const inc = estado.incidencia

  return (
    <section>
      <Link to={volverA} className="inline-flex items-center gap-1 text-sm font-medium text-marca-700 hover:underline">
        ← Volver al panel
      </Link>

      {cargando && !inc && <p className="mt-8 text-center text-sm text-slate-500">Cargando incidencia…</p>}

      {!cargando && estado.error && !inc && (
        <div role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          {estado.error}{' '}
          <button type="button" onClick={recargar} className="font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !estado.error && !inc && (
        <div className="mt-6 rounded-2xl bg-white px-6 py-10 text-center ring-1 ring-slate-200">
          <p className="font-semibold text-slate-900">Esta incidencia no existe</p>
          <p className="mt-1 text-sm text-slate-600">Puede que el número sea incorrecto.</p>
        </div>
      )}

      {inc && (
        <div className="mt-4 space-y-4">
          {aviso && <Aviso {...aviso} />}

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">Incidencia #{inc.id}</p>
                <h1 className="text-2xl font-bold text-slate-900">{inc.laboratorio}</h1>
              </div>
              <InsigniaEstado estado={inc.estado} />
            </div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-slate-500">Reportó</dt>
              <dd className="font-medium text-slate-900">{inc.docente}</dd>
              <dt className="text-slate-500">Fecha</dt>
              <dd className="text-slate-900">{formatearFecha(inc.creada_en)}</dd>
            </dl>
            <div className="mt-3">
              <ChipsEtiquetas etiquetas={inc.etiquetas} />
            </div>
            <p className={`mt-3 text-sm whitespace-pre-line ${inc.observacion ? 'text-slate-800' : 'text-slate-400 italic'}`}>
              {inc.observacion || 'Sin observación.'}
            </p>
          </div>

          {/* Fotos */}
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-semibold text-slate-900">
              Fotos <span className="font-normal text-slate-500">({inc.fotos.length})</span>
            </h2>
            {inc.fotos.length === 0 ? (
              <p className="text-sm text-slate-500">Esta incidencia no tiene fotos.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-2">
                {inc.fotos.map((foto, i) => (
                  <li key={foto.ruta}>
                    <button
                      type="button"
                      onClick={() => setFotoAbierta(i)}
                      className="block aspect-square w-full overflow-hidden rounded-xl bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-500"
                      aria-label={`Ampliar foto ${i + 1}`}
                    >
                      {foto.url ? (
                        <img src={foto.url} alt={`Foto ${i + 1}`} className="size-full object-cover" loading="lazy" />
                      ) : (
                        <span className="text-xs text-slate-500">No disponible</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Atender */}
          {inc.estado === 'pendiente' ? (
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              {!confirmando ? (
                <button
                  type="button"
                  onClick={() => setConfirmando(true)}
                  className="w-full rounded-xl bg-emerald-600 py-4 text-lg font-semibold text-white hover:bg-emerald-700"
                >
                  Marcar como atendida
                </button>
              ) : (
                <div>
                  <p className="text-center font-medium text-slate-900">¿Confirmas que esta incidencia ya se atendió?</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmando(false)}
                      disabled={guardando}
                      className="rounded-xl border-2 border-slate-300 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={confirmar}
                      disabled={guardando}
                      className="rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {guardando ? 'Guardando…' : 'Sí, atendida'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200">
              Atendida el <strong>{formatearFecha(inc.atendida_en)}</strong>
              {inc.atendio && (
                <>
                  {' '}
                  por <strong>{inc.atendio}</strong>
                </>
              )}
              .
            </div>
          )}
        </div>
      )}

      {inc && fotoAbierta !== null && (
        <VisorFotos fotos={inc.fotos} indice={fotoAbierta} onCambiar={setFotoAbierta} onCerrar={() => setFotoAbierta(null)} />
      )}
    </section>
  )
}

// Foto en pantalla completa, con flechas para pasar entre fotos.
function VisorFotos({ fotos, indice, onCambiar, onCerrar }) {
  const total = fotos.length
  const anterior = useCallback(() => onCambiar((indice - 1 + total) % total), [indice, total, onCambiar])
  const siguiente = useCallback(() => onCambiar((indice + 1) % total), [indice, total, onCambiar])

  useEffect(() => {
    const alTeclear = (e) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'ArrowLeft') anterior()
      if (e.key === 'ArrowRight') siguiente()
    }
    document.addEventListener('keydown', alTeclear)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = overflow
    }
  }, [anterior, siguiente, onCerrar])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Visor de fotos">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="text-sm">
          Foto {indice + 1} de {total}
        </span>
        <button type="button" onClick={onCerrar} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/20">
          Cerrar ✕
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6">
        {fotos[indice].url && <img src={fotos[indice].url} alt={`Foto ${indice + 1}`} className="max-h-full max-w-full object-contain" />}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={anterior}
              aria-label="Foto anterior"
              className="absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/30"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={siguiente}
              aria-label="Foto siguiente"
              className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/30"
            >
              ›
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function Aviso({ tipo, texto }) {
  const estilos = {
    exito: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    info: 'bg-amber-50 text-amber-800 ring-amber-200',
    error: 'bg-red-50 text-red-800 ring-red-200',
  }
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ring-1 ${estilos[tipo]}`}>
      {texto}
    </p>
  )
}
