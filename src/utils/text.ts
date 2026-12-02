/** Vitesse de référence pour le temps de lecture estimé (mots/min). */
export const BASE_WPM = 230

/** Découpe un texte en mots (séparés par des espaces). */
export function tokenize(text: string): string[] {
  return text.split(/\s+/).filter(Boolean)
}

export function countWords(text: string): number {
  let n = 0
  let inWord = false
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    const space = c === 32 || (c >= 9 && c <= 13) || c === 160 || c === 0x2028 || c === 0x2029 || c === 0xfeff
    if (!space && !inWord) n++
    inWord = !space
  }
  return n
}

/** Temps de lecture estimé en minutes pour `words` mots à `wpm` mots/min. */
export function readingMinutes(words: number, wpm: number = BASE_WPM): number {
  return wpm > 0 ? words / wpm : 0
}

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes < 1) return '< 1 min'
  const m = Math.round(totalMinutes)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} Ko`
  return `${(n / 1024 / 1024).toFixed(1)} Mo`
}

/** Détection grossière fr/en à partir de mots outils fréquents. */
export function detectLanguage(text: string): string {
  const sample = text.slice(0, 20000).toLowerCase().match(/\p{L}+/gu) ?? []
  const fr = new Set(['le', 'la', 'les', 'des', 'une', 'est', 'que', 'qui', 'dans', 'pour', 'pas', 'sur', 'avec', 'au', 'du', 'et', 'je', 'il', 'elle'])
  const en = new Set(['the', 'and', 'of', 'to', 'in', 'is', 'that', 'it', 'for', 'was', 'with', 'as', 'on', 'he', 'she', 'this'])
  let f = 0
  let e = 0
  for (const w of sample) {
    if (fr.has(w)) f++
    else if (en.has(w)) e++
  }
  return e > f * 1.2 ? 'en' : 'fr'
}
