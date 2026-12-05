import { useEffect, useRef, useCallback, useMemo } from 'react'
import type { PlaybackStatus } from '../../hooks/usePlayback'
import type { ChunkDisplayMode } from '../../types'
import { chunkWords, type Chunk } from '../../services/chunking'

interface Props {
  words: string[]
  paragraphStarts: number[]
  globalOffset: number
  activeIndex: number
  status: PlaybackStatus
  onWordClick?: (localIndex: number) => void
  /** Taille maximale des chunks (2-5). */
  maxChunkSize: number
  /** Mode d'affichage des chunks. */
  displayMode: ChunkDisplayMode
  style?: React.CSSProperties
}

/**
 * Affiche le texte découpé en blocs de sens (chunks).
 *
 * Deux modes d'affichage :
 * - `separator` : séparateurs visuels fins entre les blocs
 * - `highlight` : fond coloré alterné (pair/impair)
 *
 * Compatible avec le surlignage dynamique (mot courant en jaune, lus en gris).
 */
export function ChunkedText({
  words,
  paragraphStarts,
  globalOffset,
  activeIndex,
  status,
  onWordClick,
  maxChunkSize,
  displayMode,
  style,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLSpanElement>(null)

  // Auto-scroll vers le mot actif
  useEffect(() => {
    if (status !== 'playing' && status !== 'paused') return
    if (!activeRef.current || !containerRef.current) return

    const el = activeRef.current
    const container = containerRef.current
    const elRect = el.getBoundingClientRect()
    const contRect = container.getBoundingClientRect()

    if (elRect.top < contRect.top + 40 || elRect.bottom > contRect.bottom - 40) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [activeIndex, status])

  // Calculer les chunks
  const chunks = useMemo(() => chunkWords(words, maxChunkSize), [words, maxChunkSize])

  // Index rapide : mot → index du chunk auquel il appartient
  const wordToChunk = useMemo(() => {
    const map = new Map<number, number>()
    for (let ci = 0; ci < chunks.length; ci++) {
      const c = chunks[ci]
      for (let j = 0; j < c.length; j++) {
        map.set(c.start + j, ci)
      }
    }
    return map
  }, [chunks])

  // Découpage en paragraphes
  const localParaStarts = useMemo(() => {
    const s = new Set<number>()
    for (const start of paragraphStarts) {
      const local = start - globalOffset
      if (local > 0 && local < words.length) s.add(local)
    }
    return s
  }, [paragraphStarts, globalOffset, words.length])

  const handleClick = useCallback(
    (localIdx: number) => onWordClick?.(localIdx),
    [onWordClick],
  )

  const isActive = status === 'playing' || status === 'paused'

  // Regrouper les chunks en paragraphes
  const paragraphs = useMemo(() => {
    const paras: Chunk[][] = [[]]
    for (const chunk of chunks) {
      // Vérifier si un mot de ce chunk commence un nouveau paragraphe
      for (let j = 0; j < chunk.length; j++) {
        const wi = chunk.start + j
        if (j === 0 && localParaStarts.has(wi) && paras[paras.length - 1].length > 0) {
          paras.push([])
        }
      }
      paras[paras.length - 1].push(chunk)
    }
    return paras
  }, [chunks, localParaStarts])

  return (
    <div ref={containerRef} style={style}>
      {paragraphs.map((paraChunks, pi) => (
        <p key={pi} className="mb-4 last:mb-0">
          {paraChunks.map((chunk, ci) => {
            // Index global du chunk dans la liste complète (pour alternance couleur)
            const globalChunkIdx = wordToChunk.get(chunk.start) ?? 0

            return (
              <span key={chunk.start} className="inline">
                {/* Séparateur entre blocs (sauf le premier du paragraphe) */}
                {displayMode === 'separator' && ci > 0 && (
                  <span
                    className="mx-0.5 inline-block h-[1em] w-px align-middle opacity-25"
                    style={{ backgroundColor: 'currentColor' }}
                    aria-hidden
                  />
                )}
                <span
                  className={
                    displayMode === 'highlight'
                      ? `inline rounded-sm px-0.5 ${
                          globalChunkIdx % 2 === 0
                            ? 'bg-indigo-50 dark:bg-indigo-950'
                            : 'bg-amber-50 dark:bg-amber-950'
                        }`
                      : 'inline'
                  }
                >
                  {renderChunkWords(
                    words,
                    chunk,
                    activeIndex,
                    isActive,
                    activeRef,
                    handleClick,
                  )}
                </span>
                {/* Espace après le chunk */}
                {displayMode === 'separator' && ' '}
              </span>
            )
          })}
        </p>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Rendu des mots d'un chunk                                           */
/* ------------------------------------------------------------------ */

function renderChunkWords(
  words: string[],
  chunk: Chunk,
  activeIndex: number,
  isActive: boolean,
  activeRef: React.RefObject<HTMLSpanElement | null>,
  onClick: (i: number) => void,
) {
  const result: React.ReactNode[] = []
  for (let j = 0; j < chunk.length; j++) {
    const localIdx = chunk.start + j
    const word = words[localIdx]
    const isCurrent = isActive && localIdx === activeIndex
    const isRead = isActive && localIdx < activeIndex
    const isRemaining = !isActive || localIdx > activeIndex

    result.push(
      <span key={localIdx}>
        <span
          ref={isCurrent ? activeRef : undefined}
          onClick={() => onClick(localIdx)}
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
        {j < chunk.length - 1 ? ' ' : ''}
      </span>,
    )
  }
  return result
}
