import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import DetalleIncidencia from './pages/DetalleIncidencia.jsx'
import Login from './pages/Login.jsx'
import MisReportes from './pages/MisReportes.jsx'
import NoEncontrada from './pages/NoEncontrada.jsx'
import NuevaIncidencia from './pages/NuevaIncidencia.jsx'
import Panel from './pages/Panel.jsx'

// Rutas de la app.
//  /login            Inicio de sesión
//  /nueva            Nuevo reporte (docente)
//  /mis-reportes     Mis reportes (docente)
//  /panel            Panel (encargado)
//  /incidencia/:id   Detalle de una incidencia (encargado)
// Paso 4: se protegen por rol y "/" redirige según quién inició sesión.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/nueva" element={<NuevaIncidencia />} />
        <Route path="/mis-reportes" element={<MisReportes />} />
        <Route path="/panel" element={<Panel />} />
        <Route path="/incidencia/:id" element={<DetalleIncidencia />} />
      </Route>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  )
}
