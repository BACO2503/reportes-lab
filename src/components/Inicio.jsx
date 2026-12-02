import { Navigate } from 'react-router-dom'
import { rutaInicial, useAuth } from '../context/auth.js'
import Cargando from './Cargando.jsx'

// Ruta "/": manda a cada quien a su pantalla.
export default function Inicio() {
  const { sesion, perfil, cargando } = useAuth()
  if (cargando) return <Cargando />
  if (!sesion) return <Navigate to="/login" replace />
  if (!perfil) return <Navigate to="/nueva" replace /> // RutaProtegida mostrará el aviso
  return <Navigate to={rutaInicial(perfil.rol)} replace />
}
