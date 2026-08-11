export interface Slide {
  id: string
  text: string
  durationSec: number
}

export function createSlide(text = '', durationSec = 5): Slide {
  return { id: crypto.randomUUID(), text, durationSec }
}

export function defaultSlides(): Slide[] {
  return [
    createSlide('NOW BOARDING\nGATE B7', 6),
    createSlide('DEPARTED 14:32\nTRACK 9', 6),
    createSlide('WELCOME', 4),
  ]
}
