import { sanitizeChar } from './charset'

export function toTargets(text: string, rows: number, cols: number): string[] {
  const lines = text.split('\n')
  const cells: string[] = []
  for (let r = 0; r < rows; r++) {
    const line = lines[r] ?? ''
    for (let c = 0; c < cols; c++) {
      cells.push(sanitizeChar(line[c] ?? ' '))
    }
  }
  return cells
}

export function resizeArray<T>(arr: T[], size: number, fill: T): T[] {
  if (arr.length === size) return arr
  const next = arr.slice(0, size)
  while (next.length < size) next.push(fill)
  return next
}
