export const CHARSET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;!?\'"-+&/#@'.split('')

export function nextChar(c: string): string {
  const idx = CHARSET.indexOf(c)
  const safeIdx = idx === -1 ? 0 : idx
  return CHARSET[(safeIdx + 1) % CHARSET.length]
}

export function sanitizeChar(c: string): string {
  const upper = c.toUpperCase()
  return CHARSET.includes(upper) ? upper : ' '
}
