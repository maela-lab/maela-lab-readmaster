import type { RsvpFlash, RsvpStatus } from '../../hooks/useRsvpPlayback'
import type { RsvpBackground } from '../../types'

interface Props {
  flash: RsvpFlash | null
  status: RsvpStatus
  background: RsvpBackground
  fontSize: number
  flashIndex: number
  totalFlashes: number
  onPrevSentence: () => void
  onNextSentence: () => void
}

/**
 * Affichage RSVP : mots centrés à l'écran avec point de fixation optimal.
 *
 * La lettre ORP est affichée en rouge, les autres en couleur normale.
 * Une ligne verticale rouge fine marque l'axe de fixation au centre.
 */
export function RsvpDisplay({
  flash,
  status,
  background,
  fontSize,
  flashIndex,
  totalFlashes,
  onPrevSentence,
  onNextSentence,
}: Props) {
  const isDark = background === 'dark'

  const containerClasses = [
    'flex flex-col items-center justify-center',
    'absolute inset-0 z-20 select-none',
    isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900',
  ].join(' ')

  // Pas de flash → écran d'attente
  if (!flash || status === 'idle') {
    return (
      <div className={containerClasses}>
        <p
          className="text-center opacity-40"
          style={{ fontSize: `${Math.max(16, fontSize * 0.4)}px` }}
        >
          Appuyez sur ▶ pour démarrer le mode RSVP
        </p>
        {/* Barre de progression */}
        <div className="absolute bottom-6 left-1/2 w-64 -translate-x-1/2">
          <div
            className={`h-1 w-full rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
          >
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-200"
              style={{
                width: totalFlashes > 0 ? `${(flashIndex / totalFlashes) * 100}%` : '0%',
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={containerClasses}>
      {/* Axe de fixation vertical */}
      <div
        className="absolute left-1/2 h-24 w-px -translate-x-1/2 opacity-20"
        style={{
          backgroundColor: isDark ? '#94a3b8' : '#475569',
          top: '50%',
          marginTop: `-${fontSize * 0.8}px`,
          height: `${fontSize * 1.6}px`,
        }}
      />

      {/* Zone d'affichage des mots */}
      <div
        className="relative flex items-center justify-center gap-[0.5em]"
        style={{ fontSize: `${fontSize}px`, fontFamily: 'inherit' }}
      >
        {flash.words.map((word, wi) => (
          <span key={`${flashIndex}-${wi}`} className="inline-block whitespace-nowrap">
            {renderWordWithORP(word, flash.orpIndices[wi], isDark)}
          </span>
        ))}
      </div>

      {/* Boutons de navigation phrase */}
      <div className="absolute bottom-16 flex items-center gap-6">
        <button
          onClick={onPrevSentence}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            isDark
              ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
          }`}
          aria-label="Phrase précédente"
        >
          ← Phrase préc.
        </button>
        <span
          className="text-xs tabular-nums opacity-50"
          style={{ fontSize: `${Math.max(12, fontSize * 0.25)}px` }}
        >
          {flashIndex + 1} / {totalFlashes}
        </span>
        <button
          onClick={onNextSentence}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            isDark
              ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
          }`}
          aria-label="Phrase suivante"
        >
          Phrase suiv. →
        </button>
      </div>

      {/* Barre de progression */}
      <div className="absolute bottom-6 left-1/2 w-64 -translate-x-1/2">
        <div
          className={`h-1 w-full rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
        >
          <div
            className="h-full rounded-full bg-indigo-500 transition-all duration-200"
            style={{
              width: totalFlashes > 0 ? `${((flashIndex + 1) / totalFlashes) * 100}%` : '0%',
            }}
          />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Rendu d'un mot avec la lettre ORP mise en couleur                   */
/* ------------------------------------------------------------------ */

function renderWordWithORP(word: string, orpIndex: number, _isDark: boolean) {
  if (word.length === 0) return null

  const orp = Math.min(orpIndex, word.length - 1)
  const before = word.slice(0, orp)
  const letter = word[orp]
  const after = word.slice(orp + 1)

  return (
    <>
      {before && <span>{before}</span>}
      <span className="font-bold" style={{ color: '#ef4444' }}>
        {letter}
      </span>
      {after && <span>{after}</span>}
    </>
  )
}
