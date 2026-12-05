/**
 * Résumé extractif local — algorithme TextRank simplifié.
 *
 * 1. Découpage en phrases.
 * 2. Chaque phrase → vecteur TF (bag-of-words normalisé).
 * 3. Matrice de similarité cosinus entre phrases.
 * 4. Itération PageRank pour classer les phrases par importance.
 * 5. Sélection des N meilleures phrases dans l'ordre du texte.
 *
 * + Extraction de mots-clés (TF-IDF simplifié).
 * + Détection de phrases de définition.
 */

/* ------------------------------------------------------------------ */
/*  Stopwords français                                                 */
/* ------------------------------------------------------------------ */

const STOPWORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'au', 'aux',
  'ce', 'cet', 'cette', 'ces', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes',
  'son', 'sa', 'ses', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs',
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles',
  'me', 'te', 'se', 'lui', 'y', 'en',
  'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car', 'que', 'qui', 'quoi',
  'dont', 'où', 'si', 'ne', 'pas', 'plus', 'moins', 'très', 'trop',
  'dans', 'sur', 'sous', 'avec', 'sans', 'pour', 'par', 'entre', 'vers',
  'chez', 'avant', 'après', 'pendant', 'depuis', 'contre', 'selon',
  'est', 'sont', 'était', 'été', 'être', 'avoir', 'a', 'ai', 'as',
  'ont', 'avait', 'avaient', 'fait', 'faire', 'peut', 'tout', 'tous',
  'toute', 'toutes', 'autre', 'autres', 'même', 'aussi', 'bien',
  'comme', 'alors', 'encore', 'déjà', 'là', 'ici', 'cela', 'ceci',
  'celui', 'celle', 'ceux', 'celles', 'quand', 'comment', 'pourquoi',
  'chaque', 'quelque', 'quelques', 'quel', 'quelle', 'quels', 'quelles',
  'peu', 'beaucoup', 'trop', 'assez', 'tant', 'jamais', 'rien',
  'deux', 'trois', 'ces', 'cette', 'c', 'd', 'l', 'n', 's', 'qu',
])

/* ------------------------------------------------------------------ */
/*  Utilitaires NLP légers                                             */
/* ------------------------------------------------------------------ */

/** Découpe un texte en phrases. */
export function splitSentences(text: string): string[] {
  // Découper sur . ! ? suivi d'un espace ou fin de texte, en gardant les phrases non vides
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10) // ignorer les fragments trop courts
}

/** Tokenise et normalise une phrase (minuscules, sans ponctuation, sans stopwords). */
function tokenize(sentence: string): string[] {
  return sentence
    .toLowerCase()
    .replace(/['']/g, "'")
    .replace(/[^\p{L}\p{N}' -]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
}

/** Vecteur TF (fréquence brute). */
function tfVector(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>()
  for (const t of tokens) {
    tf.set(t, (tf.get(t) ?? 0) + 1)
  }
  // Normaliser
  const max = Math.max(...tf.values(), 1)
  for (const [k, v] of tf) tf.set(k, v / max)
  return tf
}

/** Similarité cosinus entre deux vecteurs TF. */
function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0
  let normA = 0
  let normB = 0
  for (const [k, va] of a) {
    dot += va * (b.get(k) ?? 0)
    normA += va * va
  }
  for (const vb of b.values()) normB += vb * vb
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 0 : dot / denom
}

/* ------------------------------------------------------------------ */
/*  TextRank                                                           */
/* ------------------------------------------------------------------ */

const DAMPING = 0.85
const ITERATIONS = 30
const CONVERGENCE = 0.0001

/**
 * Classe les phrases par importance via TextRank.
 * Retourne les indices des phrases triés par score décroissant.
 */
function textRank(sentences: string[]): number[] {
  const n = sentences.length
  if (n === 0) return []
  if (n === 1) return [0]

  // Vecteurs TF par phrase
  const vectors = sentences.map((s) => tfVector(tokenize(s)))

  // Matrice de similarité
  const sim: number[][] = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const s = cosineSimilarity(vectors[i], vectors[j])
      sim[i][j] = s
      sim[j][i] = s
    }
  }

  // Somme des poids sortants
  const outSum = sim.map((row) => row.reduce((a, b) => a + b, 0))

  // Scores initiaux
  const scores = new Array(n).fill(1 / n)

  // Itération PageRank
  for (let iter = 0; iter < ITERATIONS; iter++) {
    const newScores = new Array(n).fill(0)
    let maxDelta = 0

    for (let i = 0; i < n; i++) {
      let sum = 0
      for (let j = 0; j < n; j++) {
        if (j !== i && outSum[j] > 0) {
          sum += (sim[j][i] / outSum[j]) * scores[j]
        }
      }
      newScores[i] = (1 - DAMPING) / n + DAMPING * sum
      maxDelta = Math.max(maxDelta, Math.abs(newScores[i] - scores[i]))
    }

    for (let i = 0; i < n; i++) scores[i] = newScores[i]
    if (maxDelta < CONVERGENCE) break
  }

  // Indices triés par score décroissant
  return scores
    .map((s, i) => ({ i, s }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.i)
}

/* ------------------------------------------------------------------ */
/*  API publique — résumés                                             */
/* ------------------------------------------------------------------ */

export type SummaryLength = 'short' | 'medium' | 'detailed'

const SUMMARY_RATIOS: Record<SummaryLength, number> = {
  short: 0.1,    // ~10 % des phrases
  medium: 0.25,  // ~25 %
  detailed: 0.45, // ~45 %
}

export interface Summary {
  sentences: string[]
  keywords: string[]
  definitions: string[]
}

/**
 * Génère un résumé extractif du texte donné.
 */
export function summarize(text: string, length: SummaryLength = 'medium'): Summary {
  const sentences = splitSentences(text)
  if (sentences.length === 0) {
    return { sentences: [], keywords: [], definitions: [] }
  }

  const ratio = SUMMARY_RATIOS[length]
  const count = Math.max(1, Math.round(sentences.length * ratio))

  const ranked = textRank(sentences)
  const selectedIndices = ranked.slice(0, count).sort((a, b) => a - b) // ordre du texte

  return {
    sentences: selectedIndices.map((i) => sentences[i]),
    keywords: extractKeywords(text, 10),
    definitions: extractDefinitions(text),
  }
}

/* ------------------------------------------------------------------ */
/*  Extraction de mots-clés (TF simplifié)                             */
/* ------------------------------------------------------------------ */

export function extractKeywords(text: string, maxCount = 10): string[] {
  const tokens = tokenize(text)
  const freq = new Map<string, number>()
  for (const t of tokens) {
    freq.set(t, (freq.get(t) ?? 0) + 1)
  }

  return [...freq.entries()]
    .filter(([, v]) => v >= 2) // au moins 2 occurrences
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxCount)
    .map(([k]) => k)
}

/* ------------------------------------------------------------------ */
/*  Détection de phrases de définition                                 */
/* ------------------------------------------------------------------ */

const DEFINITION_PATTERNS = [
  /[^.]*\best\s+un[e]?\s+[^.]+/gi,
  /[^.]*\bdésigne\s+[^.]+/gi,
  /[^.]*\bsignifie\s+[^.]+/gi,
  /[^.]*\bconsiste\s+[àa]\s+[^.]+/gi,
  /[^.]*\bse\s+définit\s+comme\s+[^.]+/gi,
  /[^.]*\breprésente\s+[^.]+/gi,
  /[^.]*\bcorrespond\s+[àa]\s+[^.]+/gi,
  /[^.]*\bpermet\s+de\s+[^.]+/gi,
]

export function extractDefinitions(text: string): string[] {
  const defs: string[] = []
  for (const pattern of DEFINITION_PATTERNS) {
    const matches = text.match(pattern)
    if (matches) {
      for (const m of matches) {
        const clean = m.trim()
        if (clean.length > 20 && clean.length < 300 && !defs.includes(clean)) {
          defs.push(clean)
        }
      }
    }
  }
  return defs.slice(0, 15)
}
