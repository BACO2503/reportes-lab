import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import Cargando from '../components/Cargando.jsx'
import { IconoReporte } from '../components/Iconos.jsx'
import { rutaInicial, useAuth } from '../context/auth.js'
import { configuracionCompleta, SUPABASE_KEY, SUPABASE_URL } from '../lib/supabase.js'

export default function Login() {
  const { sesion, perfil, cargando, iniciarSesion } = useAuth()
  const conexion = useEstadoConexion()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [verContrasena, setVerContrasena] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  // Si ya hay sesión, ir directo a la pantalla de su rol.
  if (sesion && perfil) return <Navigate to={rutaInicial(perfil.rol)} replace />
  if (sesion && cargando) return <Cargando texto="Entrando…" />
  // Entró pero su perfil no se pudo cargar: la ruta protegida muestra el aviso.
  if (sesion) return <Navigate to="/nueva" replace />

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    setError(null)
    setEnviando(true)
    const mensaje = await iniciarSesion(correo, contrasena)
    setEnviando(false)
    if (mensaje) setError(mensaje)
    // Si entró bien, el cambio de sesión redirige solo.
  }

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

        <MensajeConexion estado={conexion} />

        <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="correo" className="block text-sm font-medium text-slate-700">
              Correo
            </label>
            <input
              id="correo"
              type="email"
              inputMode="email"
              autoComplete="username"
              required
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
              placeholder="nombre@correo.com"
            />
          </div>

          <div>
            <label htmlFor="contrasena" className="block text-sm font-medium text-slate-700">
              Contraseña
            </label>
            <div className="relative mt-1">
              <input
                id="contrasena"
                type={verContrasena ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                className="block w-full rounded-xl border border-slate-300 py-3 pr-20 pl-4 text-base outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
              />
              <button
                type="button"
                onClick={() => setVerContrasena((v) => !v)}
                className="absolute inset-y-0 right-0 px-4 text-sm font-medium text-marca-700"
              >
                {verContrasena ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando || !correo || !contrasena}
            className="w-full rounded-xl bg-marca-700 py-3 text-base font-semibold text-white hover:bg-marca-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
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

// Solo se muestra cuando hay un problema de conexión.
function MensajeConexion({ estado }) {
  const mensajes = {
    'sin-configurar': 'Falta configurar .env.local con la URL y la llave de Supabase.',
    error: 'No hay conexión con el servidor. Revisa tu internet o la configuración.',
  }
  if (!mensajes[estado]) return null
  return (
    <p className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-center text-sm text-red-800 ring-1 ring-red-200">
      {mensajes[estado]}
    </p>
  )
}
