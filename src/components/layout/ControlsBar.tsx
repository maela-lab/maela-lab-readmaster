import { useSettings } from '../../store/settingsStore'
import { useReaderStore } from '../../store/readerStore'
import { Icon } from '../ui/Icon'

/** Barre de contrôles du bas : lecture, navigation, vitesse. */
export function ControlsBar() {
  const wpm = useSettings((s) => s.settings.reader.wpm)
  const updateReader = useSettings((s) => s.updateReader)
  const activeDocId = useReaderStore((s) => s.activeDocId)
  const currentPage = useReaderStore((s) => s.currentPage)
  const totalPages = useReaderStore((s) => s.totalPages)
  const progress = useReaderStore((s) => s.progress)
  const prevPage = useReaderStore((s) => s.prevPage)
  const nextPage = useReaderStore((s) => s.nextPage)
  const playbackStatus = useReaderStore((s) => s.playbackStatus)
  const togglePlay = useReaderStore((s) => s.togglePlay)
  const stop = useReaderStore((s) => s.stop)

  const btn = 'rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30'

  const speedStep = (delta: number) => {
    const next = Math.max(100, Math.min(1000, wpm + delta))
    updateReader({ wpm: next })
  }

  return (
    <div className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 sm:gap-4 sm:px-6">
      {/* Contrôles de lecture */}
      <div className="flex items-center gap-1">
        <button
          className={btn}
          aria-label="Page précédente"
          onClick={prevPage}
          disabled={!activeDocId || currentPage <= 0}
        >
          <Icon name="back" />
        </button>

        {/* Play / Pause */}
        <button
          className="rounded-full bg-indigo-600 p-2.5 text-white hover:bg-indigo-500 disabled:opacity-30"
          onClick={togglePlay}
          disabled={!activeDocId}
          aria-label={
            playbackStatus === 'playing'
              ? 'Pause'
              : playbackStatus === 'paused'
                ? 'Reprendre'
                : 'Lecture'
          }
        >
          <Icon name={playbackStatus === 'playing' ? 'pause' : 'play'} />
        </button>

        {/* Stop */}
        <button
          className={btn}
          aria-label="Stop"
          onClick={stop}
          disabled={!activeDocId || playbackStatus === 'idle'}
        >
          <Icon name="stop" />
        </button>

        <button
          className={btn}
          aria-label="Page suivante"
          onClick={nextPage}
          disabled={!activeDocId || currentPage >= totalPages - 1}
        >
          <Icon name="forward" />
        </button>
      </div>

      {/* Page / progression */}
      <span className="hidden text-xs tabular-nums text-slate-500 sm:block">
        {activeDocId ? `${currentPage + 1}/${totalPages}` : '—'}
      </span>

      {activeDocId && (
        <div className="hidden h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200 sm:block dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}

      {/* Vitesse */}
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none sm:w-56">
        <button
          className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          onClick={() => speedStep(-25)}
          aria-label="Ralentir"
        >
          <Icon name="minus" className="h-3.5 w-3.5" />
        </button>
        <input
          type="range"
          min={100}
          max={1000}
          step={10}
          value={wpm}
          onChange={(e) => updateReader({ wpm: Number(e.target.value) })}
          className="min-w-0 flex-1 accent-indigo-600"
          aria-label="Vitesse de lecture"
        />
        <button
          className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          onClick={() => speedStep(25)}
          aria-label="Accélérer"
        >
          <Icon name="plus" className="h-3.5 w-3.5" />
        </button>
        <span className="w-16 shrink-0 text-right text-xs tabular-nums text-slate-600 dark:text-slate-400">
          {wpm} mpm
        </span>
      </div>
    </div>
  )
}
