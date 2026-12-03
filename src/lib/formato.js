// Fecha y hora en formato de México, por ejemplo: "2 dic 2026, 14:35".
const formatoFecha = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function formatearFecha(valor) {
  if (!valor) return ''
  return formatoFecha.format(new Date(valor)).replace(/\./g, '')
}
