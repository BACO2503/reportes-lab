import PaginaPendiente from '../components/PaginaPendiente.jsx'

export default function NuevaIncidencia() {
  return (
    <PaginaPendiente
      titulo="Nuevo reporte"
      descripcion="Aquí el docente elige el laboratorio, agrega fotos, marca etiquetas y envía la incidencia."
      paso={6}
    />
  )
}
