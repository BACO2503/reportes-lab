import { Navigate, Outlet } from 'react-router-dom'
import { rutaInicial, useAuth } from '../context/auth.js'
import Cargando from './Cargando.jsx'

// Deja pasar solo a usuarios con sesión iniciada.
// Si recibe "rol", además exige ese rol; si no coincide, manda al usuario
// a la pantalla inicial de su propio rol.
export default function RutaProtegida({ rol }) {
  const { sesion, perfil, errorPerfil, cargando, cerrarSesion } = useAuth()

  if (cargando) return <Cargando />
  if (!sesion) return <Navigate to="/login" replace />
  if (!perfil) return <SinPerfil mensaje={errorPerfil} onSalir={cerrarSesion} />
  if (rol && perfil.rol !== rol) return <Navigate to={rutaInicial(perfil.rol)} replace />
  return <Outlet />
}

function SinPerfil({ mensaje, onSalir }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-semibold">No pudimos cargar tu perfil</h1>
      <p className="mt-2 text-slate-600">
        {mensaje ?? 'Ocurrió un error.'} Pide al equipo que revise el usuario en Supabase.
      </p>
      <button
        type="button"
        onClick={onSalir}
        className="mt-6 rounded-xl bg-marca-700 px-5 py-3 font-semibold text-white hover:bg-marca-800"
      >
        Cerrar sesión
      </button>
    </div>
  )
}
