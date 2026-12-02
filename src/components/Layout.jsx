import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { IconoLista, IconoNuevo, IconoReporte, IconoSalir } from './Iconos.jsx'

// Marco común de las pantallas: encabezado arriba y, para el docente,
// barra de navegación abajo.
// Paso 4: el nombre y el rol saldrán de la sesión iniciada (AuthContext).
export default function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  // Temporal (Paso 3): la barra del docente se muestra en sus pantallas.
  // En el Paso 4 se decidirá por el rol del usuario.
  const esPantallaDocente = pathname === '/nueva' || pathname === '/mis-reportes'
  const nombreUsuario = 'Usuario de prueba'

  const cerrarSesion = () => {
    // Paso 4: aquí se cerrará la sesión de Supabase.
    navigate('/login')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-marca-700 text-white shadow-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <IconoReporte className="size-7 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold leading-tight">Reportes de Laboratorio</p>
            <p className="truncate text-xs text-marca-100">{nombreUsuario}</p>
          </div>
          <button
            type="button"
            onClick={cerrarSesion}
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <IconoSalir className="size-4" />
            <span className="sm:hidden">Salir</span>
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>
      </header>

      <main className={`mx-auto w-full max-w-3xl flex-1 px-4 py-6 ${esPantallaDocente ? 'pb-28' : ''}`}>
        <Outlet />
      </main>

      {esPantallaDocente && (
        <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid max-w-3xl grid-cols-2">
            <BotonNav to="/nueva" texto="Nuevo reporte" Icono={IconoNuevo} />
            <BotonNav to="/mis-reportes" texto="Mis reportes" Icono={IconoLista} />
          </div>
        </nav>
      )}
    </div>
  )
}

function BotonNav({ to, texto, Icono }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex flex-col items-center gap-1 py-3 text-sm font-medium ${
          isActive ? 'text-marca-700' : 'text-slate-500 hover:text-slate-800'
        }`
      }
    >
      <Icono className="size-6" />
      {texto}
    </NavLink>
  )
}
