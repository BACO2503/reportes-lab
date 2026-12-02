import { Link } from 'react-router-dom'

export default function NoEncontrada() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="text-5xl font-bold text-marca-700">404</p>
      <h1 className="mt-3 text-xl font-semibold">Esta página no existe</h1>
      <Link to="/" className="mt-6 rounded-xl bg-marca-700 px-5 py-3 font-semibold text-white hover:bg-marca-800">
        Ir al inicio
      </Link>
    </div>
  )
}
