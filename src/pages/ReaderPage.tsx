import { useCallback, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSettings } from '../store/settingsStore'
import { useReaderStore } from '../store/readerStore'
import { useReader } from '../hooks/useReader'
import { usePlayback } from '../hooks/usePlayback'
import { ResumeDialog } from '../components/reader/ResumeDialog'
import { HighlightedText } from '../components/reader/HighlightedText'
import { pageForWord } from '../services/position'

export default function ReaderPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const docId = id ? Number(id) : undefined
  const r = useSettings((s) => s.settings.reader)
  const updateReader = useSettings((s) => s.updateReader)
  const [state, actions] = useReader(docId)
  const sync = useReaderStore((s) => s.sync)
  const clear = useReaderStore((s) => s.clear)

  const { doc } = state

  // Offset global du premier mot de la page courante
  const pageStart = doc?.pages?.[state.currentPage]?.startWord ?? 0

  // Callback quand la lecture atteint la fin de la page → passer à la suivante
  const handlePlaybackEnd = useCallback(() => {
    if (state.currentPage < state.totalPages - 1) {
      actions.nextPage()
    }
  }, [state.currentPage, state.totalPages, actions])

  // Callback à chaque tick (pour sauvegarder la position globale)
  const handleTick = useCallback(
    (globalIndex: number) => {
      actions.goToWord(globalIndex)
    },
    [actions],
  )

  const [pb, pbActions] = usePlayback(state.pageWords, pageStart, {
    wpm: r.wpm,
    smartPacing: r.smartPacing,
    onEnd: handlePlaybackEnd,
    onTick: handleTick,
  })

  // Synchroniser l'état vers le store partagé
  useEffect(() => {
    if (doc && docId) {
      sync({
        activeDocId: docId,
        currentChapter: state.currentChapter,
        currentPage: state.currentPage,
        totalPages: state.totalPages,
        progress: state.progress,
        chapters: doc.chapters,
        playbackStatus: pb.status,
        goToChapter: actions.goToChapter,
        goToPage: actions.goToPage,
        nextPage: actions.nextPage,
        prevPage: actions.prevPage,
        play: pbActions.play,
        pause: pbActions.pause,
        resume: pbActions.resume,
        stop: pbActions.stop,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    docId,
    state.currentPage,
    state.currentChapter?.id,
    state.totalPages,
    state.progress,
    pb.status,
  ])

  // Nettoyer à la fermeture
  useEffect(() => {
    return () => {
      clear()
    }
  }, [clear])

  const family = {
    serif: 'var(--font-reader, Georgia, "Times New Roman", serif)',
    sans: 'system-ui, -apple-system, sans-serif',
    mono: 'ui-monospace, "Cascadia Code", monospace',
    dyslexic: '"OpenDyslexic", system-ui, sans-serif',
  }[r.fontFamily]

  // Pas de doc sélectionné
  if (!docId) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg text-slate-500">Sélectionnez un document dans la bibliothèque.</p>
        <button
          onClick={() => navigate('/bibliotheque')}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Ouvrir la bibliothèque
        </button>
      </div>
    )
  }

  // Chargement
  if (state.loading && !doc) {
    return <p className="p-6 text-slate-500">Chargement…</p>
  }

  // Document introuvable
  if (!doc) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg text-slate-500">Document introuvable.</p>
        <button
          onClick={() => navigate('/bibliotheque')}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Retour à la bibliothèque
        </button>
      </div>
    )
  }

  // Dialogue de reprise
  const savedPage = state.position ? pageForWord(doc.pages, state.position.wordIndex) + 1 : 1
  const savedChapter = state.position
    ? doc.chapters.find((c) => c.id === state.position!.chapterId)
    : undefined
  const savedProgress =
    state.position && doc.wordCount > 0
      ? Math.min(1, state.position.wordIndex / doc.wordCount)
      : 0

  // Raccourcis clavier
  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ne pas intercepter si un input est focusé
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

    switch (e.key) {
      case ' ':
        e.preventDefault()
        if (pb.status === 'playing') pbActions.pause()
        else if (pb.status === 'paused') pbActions.resume()
        else pbActions.play()
        break
      case 'Escape':
        e.preventDefault()
        pbActions.stop()
        break
      case 'ArrowUp':
        e.preventDefault()
        updateReader({ wpm: Math.min(1000, r.wpm + 25) })
        break
      case 'ArrowDown':
        e.preventDefault()
        updateReader({ wpm: Math.max(100, r.wpm - 25) })
        break
      case 'ArrowRight':
      case 'PageDown':
        if (pb.status === 'idle') {
          e.preventDefault()
          actions.nextPage()
        }
        break
      case 'ArrowLeft':
      case 'PageUp':
        if (pb.status === 'idle') {
          e.preventDefault()
          actions.prevPage()
        }
        break
    }
  }

  // Clic sur un mot → placer le curseur et mettre en pause
  const handleWordClick = (localIndex: number) => {
    pbActions.seekLocal(localIndex)
    if (pb.status === 'idle') {
      // Mettre à jour la position globale
      actions.goToWord(pageStart + localIndex)
    }
  }

  return (
    <div className="relative flex h-full flex-col outline-none" tabIndex={0} onKeyDown={handleKeyDown}>
      {/* En-tête du lecteur */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {doc.title}
          </h1>
          {doc.author && <p className="truncate text-xs text-slate-500">{doc.author}</p>}
        </div>
        <div className="ml-3 flex items-center gap-3 text-xs text-slate-500">
          {/* Indicateur de mode lecture */}
          {pb.status !== 'idle' && (
            <span className="rounded bg-yellow-100 px-1.5 py-0.5 font-medium text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              {pb.status === 'playing' ? '▶ Lecture' : '⏸ Pause'}
            </span>
          )}
          {state.currentChapter && (
            <span className="hidden truncate sm:block" style={{ maxWidth: '10rem' }}>
              {state.currentChapter.title}
            </span>
          )}
          <span className="tabular-nums">
            {state.currentPage + 1}/{state.totalPages}
          </span>
          <span className="tabular-nums">{Math.round(state.progress * 100)} %</span>
        </div>
      </div>

      {/* Barre de progression fine */}
      <div className="h-0.5 bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full bg-indigo-500 transition-all duration-300"
          style={{ width: `${state.progress * 100}%` }}
        />
      </div>

      {/* Zone de lecture */}
      <div className="min-h-0 flex-1 overflow-y-auto" id="reader-scroll-container">
        <article
          className="mx-auto px-6 py-8"
          style={{
            maxWidth: `${r.maxWidthCh}ch`,
            fontFamily: family,
            fontSize: `${r.fontSize}px`,
            lineHeight: r.lineHeight,
          }}
        >
          <HighlightedText
            words={state.pageWords}
            paragraphStarts={doc.paragraphStarts}
            globalOffset={pageStart}
            activeIndex={pb.localIndex}
            status={pb.status}
            onWordClick={handleWordClick}
          />
        </article>
      </div>

      {/* Navigation bas */}
      <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 dark:border-slate-800">
        <button
          onClick={actions.prevPage}
          disabled={state.currentPage <= 0}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          ← Précédente
        </button>
        <span className="text-xs tabular-nums text-slate-500">
          Page {state.currentPage + 1} sur {state.totalPages}
        </span>
        <button
          onClick={actions.nextPage}
          disabled={state.currentPage >= state.totalPages - 1}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Suivante →
        </button>
      </div>

      {/* Dialogue de reprise */}
      {state.hasResumablePosition && (
        <ResumeDialog
          progress={savedProgress}
          page={savedPage}
          totalPages={state.totalPages}
          chapterTitle={savedChapter?.title}
          onResume={actions.resume}
          onRestart={actions.restart}
          onDismiss={actions.dismissResume}
        />
      )}
    </div>
  )
}
