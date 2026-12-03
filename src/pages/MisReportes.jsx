import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChipsEtiquetas, InsigniaEstado } from '../components/Estado.jsx'
import { formatearFecha } from '../lib/formato.js'
import { listarMisIncidencias } from '../services/incidencias.js'

export default function MisReportes() {
  const [estado, setEstado] = useState({ cargando: true, error: null, lista: [] })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    listarMisIncidencias()
      .then((lista) => activo && setEstado({ cargando: false, error: null, lista }))
      .catch((e) => activo && setEstado((a) => ({ ...a, cargando: false, error: e.message })))
    return () => {
      activo = false
    }
  }, [intento])

  const actualizar = useCallback(() => {
    setEstado((a) => ({ ...a, cargando: true, error: null }))
    setIntento((n) => n + 1)
  }, [])

  const { cargando, error, lista } = estado
  const pendientes = lista.filter((i) => i.estado === 'pendiente').length

  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mis reportes</h1>
          {!cargando && !error && lista.length > 0 && (
            <p className="mt-1 text-sm text-slate-600">
              {lista.length} {lista.length === 1 ? 'reporte' : 'reportes'} · {pendientes}{' '}
              {pendientes === 1 ? 'pendiente' : 'pendientes'}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={actualizar}
          disabled={cargando}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-marca-500 disabled:opacity-50"
        >
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          {error}{' '}
          <button type="button" onClick={actualizar} className="font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {cargando && lista.length === 0 && <Esqueleto />}

      {!cargando && !error && lista.length === 0 && (
        <div className="mt-8 rounded-2xl bg-white px-6 py-10 text-center ring-1 ring-slate-200">
          <p className="font-semibold text-slate-900">Aún no has enviado reportes</p>
          <p className="mt-1 text-sm text-slate-600">Cuando reportes una incidencia, aparecerá aquí.</p>
          <Link
            to="/nueva"
            className="mt-5 inline-block rounded-xl bg-marca-700 px-5 py-3 font-semibold text-white hover:bg-marca-800"
          >
            Hacer un reporte
          </Link>
        </div>
      )}

      {lista.length > 0 && (
        <ul className={`mt-4 space-y-3 ${cargando ? 'opacity-60' : ''}`}>
          {lista.map((inc) => (
            <TarjetaReporte key={inc.id} incidencia={inc} />
          ))}
        </ul>
      )}
    </section>
  )
}

function TarjetaReporte({ incidencia: inc }) {
  return (
    <li className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-slate-200">
        {inc.miniatura ? (
          <img src={inc.miniatura} alt={`Foto del reporte en ${inc.laboratorio}`} className="size-full object-cover" loading="lazy" />
        ) : (
          <span className="flex size-full items-center justify-center text-xs text-slate-500">Sin foto</span>
        )}
        {inc.totalFotos > 1 && (
          <span className="absolute right-1 bottom-1 rounded-md bg-black/60 px-1.5 text-xs font-medium text-white">
            {inc.totalFotos}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-slate-900">{inc.laboratorio}</p>
          <InsigniaEstado estado={inc.estado} />
        </div>
        <p className="text-xs text-slate-500">{formatearFecha(inc.creada_en)}</p>
        <div className="mt-2">
          <ChipsEtiquetas etiquetas={inc.etiquetas} />
        </div>
        {inc.observacion && <p className="mt-2 line-clamp-2 text-sm text-slate-700">{inc.observacion}</p>}
        {inc.estado === 'atendida' && inc.atendida_en && (
          <p className="mt-2 text-xs font-medium text-emerald-700">Atendida el {formatearFecha(inc.atendida_en)}</p>
        )}
      </div>
    </li>
  )
}

function Esqueleto() {
  return (
    <ul className="mt-4 space-y-3" aria-hidden>
      {[1, 2, 3].map((n) => (
        <li key={n} className="flex animate-pulse gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
          <div className="size-20 rounded-xl bg-slate-200" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-4 w-1/3 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-200" />
            <div className="h-5 w-2/3 rounded bg-slate-200" />
          </div>
        </li>
      ))}
    </ul>
  )
}
