import { Icon } from '../ui/Icon'
import type { ReadAloudState, ReadAloudActions } from '../../hooks/useReadAloud'

/**
 * Affichage du mode « Je lis et l'app me suit ».
 *
 * - Texte coloré : vert = correct, rouge = incorrect, jaune = omis, noir = en attente
 * - Barre de stats en temps réel (vitesse orale, précision, pauses)
 * - Contrôles (démarrer, pause, stop, recommencer)
 * - Message de compatibilité si le navigateur ne supporte pas SpeechRecognition
 */
export function ReadAloudDisplay({
  state,
  actions,
  paragraphStarts,
  globalOffset,
}: {
  state: ReadAloudState
  actions: ReadAloudActions
  paragraphStarts: number[]
  globalOffset: number
}) {
  if (state.status === 'unsupported') {
    return <UnsupportedMessage />
  }

  return (
    <div className="flex h-full flex-col">
      {/* Barre de contrôle + stats */}
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-700 dark:bg-slate-900">
        <ControlButtons status={state.status} actions={actions} />
        {state.status !== 'idle' && <StatsBar stats={state.stats} />}
      </div>

      {/* Transcription intermédiaire */}
      {state.status === 'listening' && state.interimText && (
        <div className="border-b border-blue-100 bg-blue-50 px-4 py-1.5 text-sm italic text-blue-600 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-400">
          🎤 {state.interimText}
        </div>
      )}

      {/* Texte coloré */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
        <ReadAloudText
          words={state.words}
          cursor={state.cursor}
          paragraphStarts={paragraphStarts}
          globalOffset={globalOffset}
        />
      </div>

      {/* Résumé final */}
      {state.status === 'finished' && <FinishedSummary stats={state.stats} onReset={actions.reset} />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sous-composants                                                     */
/* ------------------------------------------------------------------ */

function ControlButtons({
  status,
  actions,
}: {
  status: ReadAloudState['status']
  actions: ReadAloudActions
}) {
  const btn = 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors'

  if (status === 'idle') {
    return (
      <button
        onClick={actions.start}
        className={`${btn} bg-green-600 text-white hover:bg-green-500`}
      >
        <Icon name="play" className="h-4 w-4" />
        Commencer à lire
      </button>
    )
  }

  return (
    <div className="flex gap-2">
      {status === 'listening' && (
        <button
          onClick={actions.pause}
          className={`${btn} bg-amber-500 text-white hover:bg-amber-400`}
        >
          <Icon name="pause" className="h-4 w-4" />
          Pause
        </button>
      )}
      {status === 'paused' && (
        <button
          onClick={actions.resume}
          className={`${btn} bg-green-600 text-white hover:bg-green-500`}
        >
          <Icon name="play" className="h-4 w-4" />
          Reprendre
        </button>
      )}
      {(status === 'listening' || status === 'paused') && (
        <button
          onClick={actions.stop}
          className={`${btn} bg-red-600 text-white hover:bg-red-500`}
        >
          <Icon name="stop" className="h-4 w-4" />
          Arrêter
        </button>
      )}
      {status === 'finished' && (
        <button
          onClick={actions.reset}
          className={`${btn} bg-indigo-600 text-white hover:bg-indigo-500`}
        >
          <Icon name="back" className="h-4 w-4" />
          Recommencer
        </button>
      )}
    </div>
  )
}

function StatsBar({ stats }: { stats: ReadAloudState['stats'] }) {
  const items = [
    { label: 'Vitesse', value: `${stats.oralWpm} MPM`, color: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Précision', value: `${stats.accuracy}%`, color: stats.accuracy >= 80 ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400' },
    { label: 'Corrects', value: String(stats.correct), color: 'text-green-600 dark:text-green-400' },
    { label: 'Erreurs', value: String(stats.incorrect), color: 'text-red-600 dark:text-red-400' },
    { label: 'Omis', value: String(stats.skipped), color: 'text-amber-600 dark:text-amber-400' },
    { label: 'Pauses', value: String(stats.longPauses), color: 'text-slate-600 dark:text-slate-400' },
  ]

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1" role="status" aria-live="polite" aria-label="Statistiques de lecture orale">
      {items.map((item) => (
        <div key={item.label} className="text-xs">
          <span className="text-slate-500">{item.label} </span>
          <span className={`font-bold tabular-nums ${item.color}`}>{item.value}</span>
        </div>
      ))}
      <div className="text-xs">
        <span className="text-slate-500">Temps </span>
        <span className="font-bold tabular-nums text-slate-600 dark:text-slate-400">
          {formatTime(stats.elapsedSeconds)}
        </span>
      </div>
    </div>
  )
}

function ReadAloudText({
  words,
  cursor,
  paragraphStarts,
  globalOffset,
}: {
  words: ReadAloudState['words']
  cursor: number
  paragraphStarts: number[]
  globalOffset: number
}) {
  const paraSet = new Set(paragraphStarts.map((p) => p - globalOffset))

  return (
    <article className="leading-relaxed" aria-label="Texte de lecture orale">
      {words.map((w, i) => {
        const isParagraphStart = paraSet.has(i) && i > 0
        const isCurrent = i === cursor

        const colorClass = {
          pending: 'text-slate-800 dark:text-slate-200',
          correct: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
          incorrect: 'bg-red-100 text-red-700 underline decoration-red-400 dark:bg-red-900/40 dark:text-red-300',
          skipped: 'bg-amber-100 text-amber-700 line-through dark:bg-amber-900/40 dark:text-amber-300',
        }[w.status]

        return (
          <span key={i}>
            {isParagraphStart && <br />}
            {isParagraphStart && <br />}
            <span
              className={`rounded-sm px-0.5 ${colorClass} ${
                isCurrent ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
              }`}
              title={
                w.status === 'incorrect'
                  ? `Prononcé : « ${w.spoken} »`
                  : w.status === 'skipped'
                    ? 'Mot omis'
                    : undefined
              }
            >
              {w.expected}
            </span>{' '}
          </span>
        )
      })}
    </article>
  )
}

function FinishedSummary({
  stats,
  onReset,
}: {
  stats: ReadAloudState['stats']
  onReset: () => void
}) {
  const total = stats.correct + stats.incorrect + stats.skipped
  const grade =
    stats.accuracy >= 95
      ? { label: 'Excellent', emoji: '🏆', color: 'text-green-600 dark:text-green-400' }
      : stats.accuracy >= 80
        ? { label: 'Bien', emoji: '👍', color: 'text-blue-600 dark:text-blue-400' }
        : stats.accuracy >= 60
          ? { label: 'Peut mieux faire', emoji: '📖', color: 'text-amber-600 dark:text-amber-400' }
          : { label: 'À retravailler', emoji: '💪', color: 'text-red-600 dark:text-red-400' }

  return (
    <div className="border-t border-slate-200 bg-slate-50 px-4 py-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto flex max-w-lg flex-col items-center gap-3 text-center">
        <p className="text-2xl">{grade.emoji}</p>
        <p className={`text-lg font-bold ${grade.color}`}>{grade.label}</p>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{stats.oralWpm}</p>
            <p className="text-xs text-slate-500">mots/min</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.accuracy}%</p>
            <p className="text-xs text-slate-500">précision</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-700 dark:text-slate-300">{total}</p>
            <p className="text-xs text-slate-500">mots lus</p>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          {stats.correct} corrects · {stats.incorrect} erreurs · {stats.skipped} omis · {stats.longPauses} pause{stats.longPauses > 1 ? 's' : ''} longue{stats.longPauses > 1 ? 's' : ''} · {formatTime(stats.elapsedSeconds)}
        </p>
        <button
          onClick={onReset}
          className="mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Recommencer
        </button>
      </div>
    </div>
  )
}

function UnsupportedMessage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="rounded-full bg-amber-100 p-4 dark:bg-amber-900/30">
        <Icon name="microphone" className="h-10 w-10 text-amber-600 dark:text-amber-400" />
      </div>
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
        Navigateur non compatible
      </h2>
      <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
        La reconnaissance vocale (Web Speech API) n'est pas disponible dans votre navigateur.
        Ce mode fonctionne dans <strong>Chrome</strong>, <strong>Edge</strong> et <strong>Safari</strong>.
        Firefox ne supporte pas encore cette API.
      </p>
      <p className="text-xs text-slate-500">
        Essayez d'ouvrir ReadMaster dans Google Chrome ou Microsoft Edge pour utiliser ce mode.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
