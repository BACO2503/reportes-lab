import { useParams } from 'react-router-dom'
import PaginaPendiente from '../components/PaginaPendiente.jsx'

export default function DetalleIncidencia() {
  const { id } = useParams()
  return (
    <PaginaPendiente
      titulo={`Incidencia #${id}`}
      descripcion="Aquí el encargado ve las fotos y los datos de la incidencia y la marca como atendida."
      paso={9}
    />
  )
}
