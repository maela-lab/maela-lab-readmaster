import { Icon } from '../ui/Icon'

interface Props {
  /** Progression 0..1 de la position sauvegardée. */
  progress: number
  /** Numéro de page (1-based) de la position sauvegardée. */
  page: number
  totalPages: number
  chapterTitle?: string
  onResume: () => void
  onRestart: () => void
  onDismiss: () => void
}

/**
 * Dialogue de reprise : « Reprendre là où vous vous êtes arrêté ? »
 * Affiché au-dessus du texte quand une position sauvegardée existe.
 */
export function ResumeDialog({ progress, page, totalPages, chapterTitle, onResume, onRestart, onDismiss }: Props) {
  const pct = Math.round(progress * 100)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-label="Reprendre la lecture">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900">
            <Icon name="resume" className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">Reprendre la lecture ?</h2>
            <p className="text-sm text-slate-500">
              Page {page}/{totalPages} · {pct} %
              {chapterTitle && <span> · {chapterTitle}</span>}
            </p>
          </div>
        </div>

        {/* Barre de progression */}
        <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={onResume}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Reprendre
          </button>
          <button
            onClick={onRestart}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Recommencer
          </button>
        </div>
        <button
          onClick={onDismiss}
          className="mt-2 w-full text-center text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          Fermer
        </button>
      </div>
    </div>
  )
}
