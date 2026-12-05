/**
 * Moteur de chunking (lecture par blocs de sens) pour le français.
 *
 * Regroupe les mots en blocs cohérents par règles locales, sans API :
 * 1. Déterminant + nom (+ adjectif)        : « le système », « une grande maison »
 * 2. Préposition + déterminant + nom        : « de gestion », « dans la ville »
 * 3. Expressions fréquentes / locutions     : « c'est-à-dire », « par rapport à »
 * 4. Pronoms / adverbes attachés au verbe   : « ne … pas », « il y a »
 *
 * L'algorithme est un greedy left-to-right : on essaie la règle la plus longue
 * d'abord, puis on recule. La taille des blocs est plafonnée par maxChunkSize.
 */

/* ------------------------------------------------------------------ */
/* Listes de mots-outils (lowercase, sans accents pour certains)       */
/* ------------------------------------------------------------------ */

/** Articles et déterminants. */
const DETERMINERS = new Set([
  'le', 'la', 'les', 'l', "l'",
  'un', 'une', 'des',
  'du', 'au', 'aux',
  'ce', 'cet', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses',
  'notre', 'nos', 'votre', 'vos', 'leur', 'leurs',
  'quel', 'quelle', 'quels', 'quelles',
  'tout', 'toute', 'tous', 'toutes',
  'chaque', 'plusieurs', 'quelques', 'certains', 'certaines',
  'aucun', 'aucune',
])

/** Prépositions simples. */
const PREPOSITIONS = new Set([
  'de', "d'", 'du', 'des',
  'à', 'au', 'aux',
  'en', 'dans', 'sur', 'sous', 'par', 'pour', 'avec', 'sans',
  'entre', 'vers', 'chez', 'contre', 'depuis', 'pendant',
  'avant', 'après', 'selon', 'malgré', 'durant',
])

/** Adjectifs très courants qui s'attachent au nom. */
const COMMON_ADJECTIVES = new Set([
  'grand', 'grande', 'grands', 'grandes',
  'petit', 'petite', 'petits', 'petites',
  'bon', 'bonne', 'bons', 'bonnes',
  'mauvais', 'mauvaise',
  'nouveau', 'nouvelle', 'nouveaux', 'nouvelles',
  'vieux', 'vieille', 'vieilles',
  'beau', 'belle', 'beaux', 'belles',
  'long', 'longue', 'longs', 'longues',
  'gros', 'grosse',
  'jeune', 'jeunes',
  'autre', 'autres',
  'même', 'mêmes',
  'premier', 'première', 'premiers', 'premières',
  'dernier', 'dernière', 'derniers', 'dernières',
  'seul', 'seule', 'seuls', 'seules',
  'propre', 'propres',
  'ancien', 'ancienne',
  'nombreux', 'nombreuses',
  'important', 'importante', 'importants', 'importantes',
  'différent', 'différente', 'différents', 'différentes',
])

/** Conjonctions et connecteurs qui ne se rattachent pas au bloc précédent. */
const SENTENCE_BREAKERS = new Set([
  'et', 'ou', 'mais', 'donc', 'car', 'ni', 'or',
  'puis', 'cependant', 'toutefois', 'néanmoins', 'pourtant',
  'alors', 'ensuite', 'enfin', 'ainsi',
  'qui', 'que', "qu'", 'dont', 'où',
  'si', 'quand', 'lorsque', 'comme', 'parce',
])

/**
 * Expressions figées (locutions) de 2 à 4 mots.
 * Stockées en lowercase, comparées en lowercase.
 */
const FIXED_EXPRESSIONS: string[][] = [
  // 4 mots
  ["c'est-à-dire", 'que'],
  ['par', 'rapport', 'à'],
  ['en', 'ce', 'qui', 'concerne'],
  ['au', 'fur', 'et', 'à', 'mesure'],
  ['tout', 'au', 'long', 'de'],
  ['en', 'train', 'de'],
  ['grâce', 'à'],
  ['à', 'cause', 'de'],
  ['afin', 'de'],
  ['au', 'lieu', 'de'],
  ['à', 'travers'],
  ['vis-à-vis', 'de'],
  ['quant', 'à'],
  ['face', 'à'],
  ['suite', 'à'],
  ['il', 'y', 'a'],
  ['il', "n'y", 'a'],
  ["n'est-ce", 'pas'],
  ['peut-être'],
  ["c'est"],
  ['bien', 'que'],
  ['alors', 'que'],
  ['tandis', 'que'],
  ['ainsi', 'que'],
  ['tel', 'que'],
  ['telle', 'que'],
  ['de', 'plus'],
  ['en', 'plus'],
  ['de', 'même'],
  ['en', 'effet'],
  ['en', 'fait'],
  ['en', 'outre'],
  ['par', 'exemple'],
  ['par', 'ailleurs'],
  ['par', 'contre'],
  ['au', 'contraire'],
  ['au', 'moins'],
  ['au', 'plus'],
  ['de', 'nouveau'],
  ['en', 'général'],
  ['tout', 'à', 'fait'],
  ['tout', 'de', 'suite'],
  ['de', 'temps', 'en', 'temps'],
  ['peu', 'à', 'peu'],
  ['pas', 'du', 'tout'],
  ['ne', 'pas'],
  ['ne', 'plus'],
  ['ne', 'jamais'],
  ['ne', 'rien'],
]

// Pré-index : premier mot → liste d'expressions commençant par ce mot
const EXPR_INDEX = new Map<string, string[][]>()
for (const expr of FIXED_EXPRESSIONS) {
  const key = expr[0].toLowerCase()
  if (!EXPR_INDEX.has(key)) EXPR_INDEX.set(key, [])
  EXPR_INDEX.get(key)!.push(expr)
}
// Trier par longueur décroissante pour matcher le plus long d'abord
for (const list of EXPR_INDEX.values()) {
  list.sort((a, b) => b.length - a.length)
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface Chunk {
  /** Index de début dans le tableau de mots (local à la page). */
  start: number
  /** Nombre de mots dans le bloc. */
  length: number
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Normalise un mot pour la comparaison (lowercase, retire la ponctuation finale). */
function norm(word: string): string {
  return word.toLowerCase().replace(/[.,;:!?…»")\]]+$/, '')
}

/** Vérifie si un mot (normalisé) est un déterminant. */
function isDet(w: string): boolean {
  return DETERMINERS.has(norm(w))
}

/** Vérifie si un mot (normalisé) est une préposition. */
function isPrep(w: string): boolean {
  return PREPOSITIONS.has(norm(w))
}

/** Vérifie si un mot (normalisé) est un adjectif courant. */
function isAdj(w: string): boolean {
  return COMMON_ADJECTIVES.has(norm(w))
}

/** Vérifie si un mot (normalisé) casse le bloc courant. */
function isBreaker(w: string): boolean {
  return SENTENCE_BREAKERS.has(norm(w))
}

/** Vérifie si un mot se termine par une ponctuation forte (fin de phrase). */
function endsWithPunctuation(w: string): boolean {
  return /[.!?…]$/.test(w)
}

/* ------------------------------------------------------------------ */
/* Algorithme principal                                                */
/* ------------------------------------------------------------------ */

/**
 * Découpe un tableau de mots en chunks de sens.
 *
 * @param words     Les mots de la page (tokens).
 * @param maxSize   Taille maximale d'un chunk (2 à 5 mots).
 * @returns         Tableau de Chunk { start, length }.
 */
export function chunkWords(words: string[], maxSize: number): Chunk[] {
  const max = Math.max(2, Math.min(5, maxSize))
  const chunks: Chunk[] = []
  let i = 0

  while (i < words.length) {
    // 1. Essayer les expressions figées
    const exprLen = tryExpression(words, i, max)
    if (exprLen > 1) {
      chunks.push({ start: i, length: exprLen })
      i += exprLen
      continue
    }

    // 2. Préposition + (déterminant +) nom (+ adjectif)
    if (isPrep(words[i]) && i + 1 < words.length) {
      const len = tryPrepGroup(words, i, max)
      if (len > 1) {
        chunks.push({ start: i, length: len })
        i += len
        continue
      }
    }

    // 3. Déterminant + nom (+ adjectif)
    if (isDet(words[i]) && i + 1 < words.length) {
      const len = tryDetGroup(words, i, max)
      if (len > 1) {
        chunks.push({ start: i, length: len })
        i += len
        continue
      }
    }

    // 4. Mot isolé → chunk de 1
    chunks.push({ start: i, length: 1 })
    i++
  }

  return chunks
}

/**
 * Essaie de matcher une expression figée à partir de la position i.
 * Retourne la longueur de l'expression ou 0.
 */
function tryExpression(words: string[], i: number, maxSize: number): number {
  const key = norm(words[i])
  const candidates = EXPR_INDEX.get(key)
  if (!candidates) return 0

  for (const expr of candidates) {
    if (expr.length > maxSize) continue
    if (i + expr.length > words.length) continue

    let match = true
    for (let j = 0; j < expr.length; j++) {
      if (norm(words[i + j]) !== expr[j].toLowerCase()) {
        match = false
        break
      }
    }
    if (match) return expr.length
  }
  return 0
}

/**
 * Essaie un groupe prépositif : prép (+ dét) + nom (+ adj).
 * Retourne la longueur du groupe.
 */
function tryPrepGroup(words: string[], i: number, maxSize: number): number {
  let len = 1 // la préposition

  // Optionnel : déterminant après la préposition
  if (len < maxSize && i + len < words.length && isDet(words[i + len])) {
    len++
  }

  // Le mot suivant doit être un "nom" (ni dét, ni prép, ni breaker)
  if (len < maxSize && i + len < words.length && isContent(words[i + len])) {
    len++
  } else {
    return 1 // pas de nom → pas de groupe
  }

  // Couper si ponctuation forte
  if (endsWithPunctuation(words[i + len - 1])) return len

  // Optionnel : adjectif courant
  if (len < maxSize && i + len < words.length && isAdj(words[i + len]) && !isBreaker(words[i + len])) {
    len++
  }

  return len
}

/**
 * Essaie un groupe nominal : dét + (adj) + nom (+ adj).
 * Retourne la longueur du groupe.
 */
function tryDetGroup(words: string[], i: number, maxSize: number): number {
  let len = 1 // le déterminant

  // Optionnel : adjectif antéposé courant (« une grande maison »)
  if (len < maxSize && i + len < words.length && isAdj(words[i + len]) && !endsWithPunctuation(words[i + len])) {
    len++
  }

  // Le mot suivant doit être un "nom" (mot de contenu)
  if (len < maxSize && i + len < words.length && isContent(words[i + len])) {
    len++
  } else {
    return 1 // pas de nom → pas de groupe
  }

  // Couper si ponctuation forte
  if (endsWithPunctuation(words[i + len - 1])) return len

  // Optionnel : adjectif postposé (« la maison blanche »)
  if (len < maxSize && i + len < words.length && isAdj(words[i + len]) && !isBreaker(words[i + len])) {
    len++
  }

  return len
}

/** Un mot de contenu : ni déterminant, ni préposition, ni conjonction. */
function isContent(w: string): boolean {
  const n = norm(w)
  return !DETERMINERS.has(n) && !PREPOSITIONS.has(n) && !SENTENCE_BREAKERS.has(n)
}
