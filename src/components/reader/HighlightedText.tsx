import { useEffect, useRef, useCallback } from 'react'
import type { PlaybackStatus } from '../../hooks/usePlayback'

interface Props {
  /** Mots de la page courante. */
  words: string[]
  /** Index des premiers mots de chaque paragraphe (index globaux). */
  paragraphStarts: number[]
  /** Offset global du premier mot de la page. */
  globalOffset: number
  /** Index local du mot courant (dans le tableau words). */
  activeIndex: number
  /** État de la lecture. */
  status: PlaybackStatus
  /** Appelé quand l'utilisateur clique sur un mot (index local). */
  onWordClick?: (localIndex: number) => void
  /** Style CSS. */
  style?: React.CSSProperties
}

/**
 * Affiche le texte de la page avec surlignage dynamique :
 * - Mot courant : fond jaune
 * - Mots lus : gris
 * - Mots restants : couleur normale
 *
 * Défilement automatique pour garder le mot courant visible.
 */
export function HighlightedText({
  words,
  paragraphStarts,
  globalOffset,
  activeIndex,
  status,
  onWordClick,
  style,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLSpanElement>(null)

  // Défilement automatique vers le mot courant
  useEffect(() => {
    if (status !== 'playing' && status !== 'paused') return
    if (!activeRef.current || !containerRef.current) return

    const el = activeRef.current
    const container = containerRef.current
    const elRect = el.getBoundingClientRect()
    const contRect = container.getBoundingClientRect()

    // Si le mot est en dehors de la zone visible, scroller
    if (elRect.top < contRect.top + 40 || elRect.bottom > contRect.bottom - 40) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [activeIndex, status])

  // Découpage en paragraphes (selon paragraphStarts)
  const paragraphs = buildParagraphs(words, paragraphStarts, globalOffset)

  const handleClick = useCallback(
    (localIdx: number) => {
      onWordClick?.(localIdx)
    },
    [onWordClick],
  )

  const isActive = status === 'playing' || status === 'paused'

  return (
    <div ref={containerRef} style={style}>
      {paragraphs.map((para, pi) => (
        <p key={pi} className="mb-4 last:mb-0">
          {para.map(({ word, localIdx }) => {
            const isCurrent = isActive && localIdx === activeIndex
            const isRead = isActive && localIdx < activeIndex
            const isRemaining = !isActive || localIdx > activeIndex

            return (
              <span key={localIdx}>
                <span
                  ref={isCurrent ? activeRef : undefined}
                  onClick={() => handleClick(localIdx)}
                  className={[
                    'cursor-pointer rounded-sm transition-colors duration-100',
                    isCurrent && 'bg-yellow-300 text-slate-900 dark:bg-yellow-400 dark:text-slate-900 px-0.5 -mx-0.5',
                    isRead && 'text-slate-400 dark:text-slate-600',
                    isRemaining && 'text-slate-900 dark:text-slate-100',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  role={isActive ? 'mark' : undefined}
                  aria-current={isCurrent ? 'true' : undefined}
                >
                  {word}
                </span>
                {/* Espace entre les mots */}
                {' '}
              </span>
            )
          })}
        </p>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

interface WordEntry {
  word: string
  localIdx: number
}

/**
 * Regroupe les mots en paragraphes en utilisant les paragraphStarts globaux.
 */
function buildParagraphs(
  words: string[],
  paragraphStarts: number[],
  globalOffset: number,
): WordEntry[][] {
  if (words.length === 0) return []

  // Trouver les index locaux qui commencent un nouveau paragraphe
  const localParaStarts = new Set<number>()
  for (const start of paragraphStarts) {
    const local = start - globalOffset
    if (local > 0 && local < words.length) {
      localParaStarts.add(local)
    }
  }

  const paragraphs: WordEntry[][] = [[]]
  for (let i = 0; i < words.length; i++) {
    if (i > 0 && localParaStarts.has(i)) {
      paragraphs.push([])
    }
    paragraphs[paragraphs.length - 1].push({ word: words[i], localIdx: i })
  }

  return paragraphs
}
