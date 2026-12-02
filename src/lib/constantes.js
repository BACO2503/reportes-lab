// Etiquetas fijas de las incidencias. "valor" es lo que se guarda en la base de
// datos (debe coincidir con la restricción de la tabla incidencias); "texto" es lo
// que ve el usuario.
export const ETIQUETAS = [
  { valor: 'equipo_computo', texto: 'Equipo de cómputo' },
  { valor: 'mobiliario', texto: 'Mobiliario' },
  { valor: 'instalaciones', texto: 'Instalaciones' },
  { valor: 'limpieza', texto: 'Limpieza' },
  { valor: 'otro', texto: 'Otro' },
]

export const textoEtiqueta = (valor) =>
  ETIQUETAS.find((e) => e.valor === valor)?.texto ?? valor

export const ESTADOS = {
  pendiente: { texto: 'Pendiente', clases: 'bg-amber-100 text-amber-800 ring-amber-200' },
  atendida: { texto: 'Atendida', clases: 'bg-emerald-100 text-emerald-800 ring-emerald-200' },
}

export const MAX_FOTOS = 5
export const MAX_OBSERVACION = 300
