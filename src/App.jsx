import { Route, Routes } from 'react-router-dom'
import Inicio from './components/Inicio.jsx'
import Layout from './components/Layout.jsx'
import RutaProtegida from './components/RutaProtegida.jsx'
import DetalleIncidencia from './pages/DetalleIncidencia.jsx'
import Login from './pages/Login.jsx'
import MisReportes from './pages/MisReportes.jsx'
import NoEncontrada from './pages/NoEncontrada.jsx'
import NuevaIncidencia from './pages/NuevaIncidencia.jsx'
import Panel from './pages/Panel.jsx'

// Rutas de la app.
//  /                 Redirige según el rol
//  /login            Inicio de sesión
//  /nueva            Nuevo reporte          (solo docente)
//  /mis-reportes     Mis reportes           (solo docente)
//  /panel            Panel                  (solo encargado)
//  /incidencia/:id   Detalle de incidencia  (solo encargado)
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<Login />} />

      <Route element={<RutaProtegida />}>
        <Route element={<Layout />}>
          <Route element={<RutaProtegida rol="docente" />}>
            <Route path="/nueva" element={<NuevaIncidencia />} />
            <Route path="/mis-reportes" element={<MisReportes />} />
          </Route>
          <Route element={<RutaProtegida rol="encargado" />}>
            <Route path="/panel" element={<Panel />} />
            <Route path="/incidencia/:id" element={<DetalleIncidencia />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  )
}
