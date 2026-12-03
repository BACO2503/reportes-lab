import { ESTADOS, textoEtiqueta } from '../lib/constantes.js'

// Insignia de estado: ámbar "Pendiente" o verde "Atendida".
export function InsigniaEstado({ estado }) {
  const { texto, clases } = ESTADOS[estado] ?? ESTADOS.pendiente
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${clases}`}>{texto}</span>
}

// Etiquetas de una incidencia como chips pequeños.
export function ChipsEtiquetas({ etiquetas }) {
  return (
    <ul className="flex flex-wrap gap-1">
      {etiquetas.map((e) => (
        <li key={e} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
          {textoEtiqueta(e)}
        </li>
      ))}
    </ul>
  )
}
