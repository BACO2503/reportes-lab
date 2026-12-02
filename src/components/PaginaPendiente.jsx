// Contenido provisional de las pantallas que aún no se programan.
export default function PaginaPendiente({ titulo, descripcion, paso }) {
  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">{titulo}</h1>
      <p className="mt-2 text-slate-600">{descripcion}</p>
      <p className="mt-6 inline-block rounded-lg bg-marca-50 px-3 py-2 text-sm font-medium text-marca-700 ring-1 ring-marca-100">
        Se programa en el Paso {paso}
      </p>
    </section>
  )
}
