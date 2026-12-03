import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChipsEtiquetas, InsigniaEstado } from '../components/Estado.jsx'
import { ETIQUETAS } from '../lib/constantes.js'
import { formatearFecha } from '../lib/formato.js'
import { contarPendientes, listarIncidencias, obtenerLaboratorios, POR_PAGINA } from '../services/incidencias.js'

const ACTUALIZAR_CADA_MS = 60_000
const OPCIONES_ESTADO = [
  { valor: 'pendiente', texto: 'Pendientes' },
  { valor: 'atendida', texto: 'Atendidas' },
  { valor: 'todas', texto: 'Todas' },
]

export default function Panel() {
  // Los filtros viven en la URL (?lab=2&etiqueta=limpieza&estado=todas) para que
  // se conserven al abrir una incidencia y volver al panel.
  const [params, setParams] = useSearchParams()
  const filtros = {
    lab: params.get('lab') ?? '',
    etiqueta: params.get('etiqueta') ?? '',
    estado: params.get('estado') ?? 'pendiente',
  }
  const cambiarFiltro = (clave, valor) => {
    const nuevos = new URLSearchParams(params)
    const porDefecto = clave === 'estado' ? 'pendiente' : ''
    if (valor === porDefecto) nuevos.delete(clave)
    else nuevos.set(clave, valor)
    setParams(nuevos, { replace: true })
  }
  const hayFiltros = filtros.lab || filtros.etiqueta || filtros.estado !== 'pendiente'

  const laboratorios = useListaLaboratorios()
  const { pendientes, lista, hayMas, cargando, cargandoMas, error, actualizar, cargarMas } = useIncidencias(filtros)

  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Panel</h1>
        <button
          type="button"
          onClick={actualizar}
          disabled={cargando}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-marca-500 disabled:opacity-50"
        >
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      {/* Contador de pendientes */}
      <button
        type="button"
        onClick={() => setParams(new URLSearchParams(), { replace: true })}
        className={`mt-4 flex w-full items-center gap-4 rounded-2xl p-4 text-left shadow-sm ring-1 transition ${
          pendientes > 0 ? 'bg-amber-50 ring-amber-200 hover:bg-amber-100' : 'bg-emerald-50 ring-emerald-200'
        }`}
        aria-label="Ver incidencias pendientes"
      >
        <span className={`text-4xl font-bold tabular-nums ${pendientes > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
          {pendientes ?? '–'}
        </span>
        <span className="text-sm font-medium text-slate-700">
          {pendientes === 1 ? 'incidencia pendiente' : 'incidencias pendientes'}
          {pendientes === 0 && <span className="block text-xs text-emerald-700">Todo está atendido</span>}
        </span>
      </button>

      {/* Filtros */}
      <div className="mt-4 space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Estado">
          {OPCIONES_ESTADO.map(({ valor, texto }) => (
            <button
              key={valor}
              type="button"
              role="radio"
              aria-checked={filtros.estado === valor}
              onClick={() => cambiarFiltro('estado', valor)}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                filtros.estado === valor ? 'bg-white text-marca-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {texto}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Selector
            etiqueta="Laboratorio"
            valor={filtros.lab}
            onCambio={(v) => cambiarFiltro('lab', v)}
            opciones={[{ valor: '', texto: 'Todos' }, ...laboratorios.map((l) => ({ valor: String(l.id), texto: l.nombre }))]}
          />
          <Selector
            etiqueta="Tipo de problema"
            valor={filtros.etiqueta}
            onCambio={(v) => cambiarFiltro('etiqueta', v)}
            opciones={[{ valor: '', texto: 'Todos' }, ...ETIQUETAS]}
          />
        </div>
        {hayFiltros && (
          <button
            type="button"
            onClick={() => setParams(new URLSearchParams(), { replace: true })}
            className="text-sm font-medium text-marca-700 underline"
          >
            Quitar filtros
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          {error}{' '}
          <button type="button" onClick={actualizar} className="font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {cargando && lista.length === 0 && <p className="mt-6 text-center text-sm text-slate-500">Cargando incidencias…</p>}

      {!cargando && !error && lista.length === 0 && (
        <div className="mt-6 rounded-2xl bg-white px-6 py-10 text-center ring-1 ring-slate-200">
          <p className="font-semibold text-slate-900">No hay incidencias</p>
          <p className="mt-1 text-sm text-slate-600">
            {hayFiltros ? 'Ninguna coincide con los filtros elegidos.' : 'No hay incidencias pendientes por ahora.'}
          </p>
        </div>
      )}

      {lista.length > 0 && (
        <ul className={`mt-4 space-y-3 ${cargando ? 'opacity-60' : ''}`}>
          {lista.map((inc) => (
            <TarjetaIncidencia key={inc.id} incidencia={inc} busqueda={params.toString()} />
          ))}
        </ul>
      )}

      {hayMas && (
        <button
          type="button"
          onClick={cargarMas}
          disabled={cargandoMas}
          className="mt-4 w-full rounded-xl border-2 border-marca-700 py-3 font-semibold text-marca-700 hover:bg-marca-50 disabled:opacity-50"
        >
          {cargandoMas ? 'Cargando…' : 'Cargar más'}
        </button>
      )}
    </section>
  )
}

// Carga el contador y la lista; se actualiza sola cada minuto y al volver a la pestaña.
function useIncidencias(filtros) {
  const clave = `${filtros.lab}|${filtros.etiqueta}|${filtros.estado}`
  // Cuántas filas mostrar; al cambiar los filtros se vuelve a la primera página.
  const [paginacion, setPaginacion] = useState({ clave, hasta: POR_PAGINA })
  const hasta = paginacion.clave === clave ? paginacion.hasta : POR_PAGINA
  const [version, setVersion] = useState(0)
  const pedido = `${clave}|${hasta}|${version}`
  const [datos, setDatos] = useState({ pedido: null, hasta: 0, pendientes: null, lista: [], hayMas: false, error: null })

  useEffect(() => {
    let activo = true
    const [lab, etiqueta, estado] = clave.split('|')
    Promise.all([
      contarPendientes(),
      listarIncidencias({
        laboratorioId: lab ? Number(lab) : null,
        etiqueta: etiqueta || null,
        estado: estado === 'todas' ? null : estado,
        hasta,
      }),
    ])
      .then(([pendientes, { lista, hayMas }]) => {
        if (activo) setDatos({ pedido, hasta, pendientes, lista, hayMas, error: null })
      })
      .catch((e) => {
        if (activo) setDatos((d) => ({ ...d, pedido, error: e.message }))
      })
    return () => {
      activo = false
    }
  }, [clave, hasta, version, pedido])

  const cargando = datos.pedido !== pedido
  const cargandoMas = cargando && hasta > datos.hasta && datos.lista.length > 0

  const actualizar = useCallback(() => setVersion((v) => v + 1), [])
  const cargarMas = useCallback(() => setPaginacion({ clave, hasta: hasta + POR_PAGINA }), [clave, hasta])

  // Actualización automática.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') setVersion((v) => v + 1)
    }, ACTUALIZAR_CADA_MS)
    const alVolver = () => document.visibilityState === 'visible' && setVersion((v) => v + 1)
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [])

  return { ...datos, cargando, cargandoMas, actualizar, cargarMas }
}

function useListaLaboratorios() {
  const [lista, setLista] = useState([])
  useEffect(() => {
    let activo = true
    obtenerLaboratorios()
      .then((l) => activo && setLista(l))
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])
  return lista
}

function Selector({ etiqueta, valor, onCambio, opciones }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-500">{etiqueta}</span>
      <select
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </label>
  )
}

function TarjetaIncidencia({ incidencia: inc, busqueda }) {
  return (
    <li>
      <Link
        to={`/incidencia/${inc.id}`}
        state={{ volverA: `/panel${busqueda ? `?${busqueda}` : ''}` }}
        className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 transition hover:ring-marca-500"
      >
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-slate-200">
          {inc.miniatura ? (
            <img src={inc.miniatura} alt={`Foto de la incidencia en ${inc.laboratorio}`} className="size-full object-cover" loading="lazy" />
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
          <p className="truncate text-xs text-slate-500">
            {inc.docente} · {formatearFecha(inc.creada_en)}
          </p>
          <div className="mt-2">
            <ChipsEtiquetas etiquetas={inc.etiquetas} />
          </div>
          {inc.observacion && <p className="mt-2 line-clamp-2 text-sm text-slate-700">{inc.observacion}</p>}
        </div>
      </Link>
    </li>
  )
}
