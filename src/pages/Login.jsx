import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconoReporte } from '../components/Iconos.jsx'
import { configuracionCompleta, SUPABASE_KEY, SUPABASE_URL } from '../lib/supabase.js'

// Paso 3: pantalla provisional. Revisa que la app pueda hablar con Supabase
// y deja enlaces temporales para ver las demás pantallas.
// Paso 4: aquí va el formulario de inicio de sesión.
export default function Login() {
  const estado = useEstadoConexion()

  return (
    <div className="flex min-h-dvh items-center justify-center bg-marca-700 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-marca-50 text-marca-700">
            <IconoReporte className="size-8" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Reportes de Laboratorio</h1>
          <p className="mt-1 text-sm text-slate-600">Laboratorios de cómputo CC1 a CC4</p>
        </div>

        <MensajeConexion estado={estado} />

        <p className="mt-6 rounded-lg bg-marca-50 px-3 py-2 text-center text-sm font-medium text-marca-700">
          El inicio de sesión se programa en el Paso 4
        </p>

        {/* TEMPORAL: se quita en el Paso 4 */}
        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Vista previa de pantallas (temporal)
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <EnlacePrevio to="/nueva" texto="Nuevo reporte" />
            <EnlacePrevio to="/mis-reportes" texto="Mis reportes" />
            <EnlacePrevio to="/panel" texto="Panel" />
            <EnlacePrevio to="/incidencia/1" texto="Detalle #1" />
          </ul>
        </div>
      </div>
    </div>
  )
}

function EnlacePrevio({ to, texto }) {
  return (
    <li>
      <Link
        to={to}
        className="block rounded-lg border border-slate-200 px-3 py-2 text-center hover:border-marca-500 hover:text-marca-700"
      >
        {texto}
      </Link>
    </li>
  )
}

// Comprueba que la URL y la llave de Supabase respondan.
function useEstadoConexion() {
  const [estado, setEstado] = useState(configuracionCompleta ? 'revisando' : 'sin-configurar')

  useEffect(() => {
    if (!configuracionCompleta) return
    let cancelado = false
    fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => !cancelado && setEstado(r.ok ? 'ok' : 'error'))
      .catch(() => !cancelado && setEstado('error'))
    return () => {
      cancelado = true
    }
  }, [])

  return estado
}

function MensajeConexion({ estado }) {
  const mensajes = {
    'sin-configurar': ['bg-red-50 text-red-800 ring-red-200', 'Falta configurar .env.local con la URL y la llave de Supabase.'],
    revisando: ['bg-slate-50 text-slate-700 ring-slate-200', 'Revisando la conexión con Supabase…'],
    ok: ['bg-emerald-50 text-emerald-800 ring-emerald-200', 'Conexión con Supabase correcta.'],
    error: ['bg-red-50 text-red-800 ring-red-200', 'Supabase no respondió. Revisen la URL y la llave en .env.local.'],
  }
  const [clases, texto] = mensajes[estado]
  return <p className={`mt-6 rounded-lg px-3 py-2 text-center text-sm ring-1 ${clases}`}>{texto}</p>
}
