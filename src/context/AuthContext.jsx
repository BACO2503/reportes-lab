import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { AuthContext } from './auth.js'

// Guarda quién inició sesión (sesion) y sus datos de la tabla perfiles
// (nombre y rol), y los comparte con toda la app.
export function AuthProvider({ children }) {
  // undefined = todavía no sabemos si hay sesión; null = no hay sesión.
  const [sesion, setSesion] = useState(supabase ? undefined : null)
  // Último perfil consultado: { id, datos, error }.
  const [perfilCargado, setPerfilCargado] = useState(null)

  // 1. Leer la sesión guardada y escuchar cuando alguien entra o sale.
  useEffect(() => {
    if (!supabase) return
    let activo = true
    supabase.auth.getSession().then(({ data }) => {
      if (activo) setSesion(data.session ?? null)
    })
    // Importante: dentro de este aviso no se llama a Supabase (solo se guarda la sesión).
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion ?? null)
    })
    return () => {
      activo = false
      data.subscription.unsubscribe()
    }
  }, [])

  // 2. Cada vez que cambia el usuario, cargar su perfil (nombre y rol).
  const usuarioId = sesion?.user?.id ?? null
  useEffect(() => {
    if (!usuarioId) return
    let activo = true
    supabase
      .from('perfiles')
      .select('id, nombre, rol')
      .eq('id', usuarioId)
      .single()
      .then(({ data, error }) => {
        if (!activo) return
        const fallo = error || !data
        setPerfilCargado({
          id: usuarioId,
          datos: fallo ? null : data,
          error: fallo ? 'No se encontró el perfil de este usuario.' : null,
        })
      })
    return () => {
      activo = false
    }
  }, [usuarioId])

  const iniciarSesion = useCallback(async (correo, contrasena) => {
    if (!supabase) return 'La app no está conectada a Supabase. Revisen .env.local.'
    const { error } = await supabase.auth.signInWithPassword({
      email: correo.trim(),
      password: contrasena,
    })
    if (!error) return null
    const texto = error.message?.toLowerCase() ?? ''
    if (texto.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
    if (texto.includes('fetch') || texto.includes('network')) {
      return 'No hay conexión. Revisa tu internet e inténtalo de nuevo.'
    }
    return 'No se pudo iniciar sesión. Inténtalo de nuevo.'
  }, [])

  const cerrarSesion = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
    setSesion(null)
  }, [])

  // Solo vale el perfil si corresponde al usuario actual.
  const actual = usuarioId && perfilCargado?.id === usuarioId ? perfilCargado : null
  // Cargando mientras no sabemos si hay sesión o mientras llega el perfil.
  const cargando = sesion === undefined || (usuarioId !== null && !actual)

  const valor = useMemo(
    () => ({
      sesion: sesion ?? null,
      usuario: sesion?.user ?? null,
      perfil: actual?.datos ?? null,
      errorPerfil: actual?.error ?? null,
      cargando,
      iniciarSesion,
      cerrarSesion,
    }),
    [sesion, actual, cargando, iniciarSesion, cerrarSesion],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
