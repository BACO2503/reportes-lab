import PaginaPendiente from '../components/PaginaPendiente.jsx'

export default function Panel() {
  return (
    <PaginaPendiente
      titulo="Panel del encargado"
      descripcion="Aquí el encargado ve todas las incidencias, las filtra y revisa cuántas están pendientes."
      paso={8}
    />
  )
}
