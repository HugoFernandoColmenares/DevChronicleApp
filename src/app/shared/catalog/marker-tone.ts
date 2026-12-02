export const MARKER_TONES = ['gold', 'rose', 'mint', 'sky'] as const;

export type MarkerTone = (typeof MARKER_TONES)[number];

/** Un resaltador estable por título: el mismo texto siempre cae en el mismo color. */
export function markerTone(seed: string): MarkerTone {
  let sum = 0;
  for (let index = 0; index < seed.length; index += 1) sum += seed.charCodeAt(index);
  return MARKER_TONES[sum % MARKER_TONES.length];
}
