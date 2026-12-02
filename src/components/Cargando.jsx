// Indicador de carga a pantalla completa (evita mostrar una pantalla en blanco).
export default function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 text-slate-600" role="status">
      <span className="size-10 animate-spin rounded-full border-4 border-marca-100 border-t-marca-700" />
      <p className="text-sm">{texto}</p>
    </div>
  )
}
