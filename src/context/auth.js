import { createContext, useContext } from 'react'

// Contexto de la sesión. El proveedor está en AuthContext.jsx.
export const AuthContext = createContext(null)

// Hook para leer la sesión desde cualquier pantalla.
export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return contexto
}

// Pantalla a la que entra cada rol al iniciar sesión.
export const rutaInicial = (rol) => (rol === 'encargado' ? '/panel' : '/nueva')
