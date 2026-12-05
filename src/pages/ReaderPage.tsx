import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSettings } from '../store/settingsStore'
import { useReaderStore } from '../store/readerStore'
import { useReader } from '../hooks/useReader'
import { usePlayback } from '../hooks/usePlayback'
import { useRsvpPlayback } from '../hooks/useRsvpPlayback'
import { useReadAloud } from '../hooks/useReadAloud'
import { useSessionRecorder } from '../hooks/useSessionRecorder'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { ResumeDialog } from '../components/reader/ResumeDialog'
import { ModeChooser } from '../components/reader/ModeChooser'
import { HighlightedText } from '../components/reader/HighlightedText'
import { ChunkedText } from '../components/reader/ChunkedText'
import { PacerOverlay } from '../components/reader/PacerOverlay'
import { RsvpDisplay } from '../components/reader/RsvpDisplay'
import { AudioBar } from '../components/reader/AudioBar'
import { ReadAloudDisplay } from '../components/reader/ReadAloudDisplay'
import { ReadingRuler } from '../components/reader/ReadingRuler'
import { pageForWord } from '../services/position'
import { chunkWords } from '../services/chunking'

export default function ReaderPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const docId = id ? Number(id) : undefined
  const r = useSettings((s) => s.settings.reader)
  const a11y = useSettings((s) => s.settings.accessibility)
  const updateReader = useSettings((s) => s.updateReader)
  const [state, actions] = useReader(docId)
  const sync = useReaderStore((s) => s.sync)
  const clear = useReaderStore((s) => s.clear)

  const showModeChooser = useSettings((s) => s.settings.showModeChooser)
  // Afficher le sélecteur de mode quand un nouveau document est chargé
  const [modeChooserVisible, setModeChooserVisible] = useState(false)
  const modeChooserShownForDoc = useRef<number | undefined>(undefined)

  const { doc } = state
  const isRsvp = r.mode === 'rsvp'
  const isChunk = r.mode === 'chunk'
  const isListen = r.mode === 'listen'
  const isListenRead = r.mode === 'listen-read'
  const isReadAloud = r.mode === 'read-aloud'
  const usesTts = isListen || isListenRead

  // Offset global du premier mot de la page courante
  const pageStart = doc?.pages?.[state.currentPage]?.startWord ?? 0

  // Chunks pour la page courante (calculés quand le mode chunk est actif)
  const pageChunks = useMemo(
    () => (isChunk || r.chunk.enabled) ? chunkWords(state.pageWords, r.chunk.maxSize) : undefined,
    [state.pageWords, r.chunk.maxSize, r.chunk.enabled, isChunk],
  )

  // Callback quand la lecture atteint la fin de la page → passer à la suivante
  const handlePlaybackEnd = useCallback(() => {
    if (state.currentPage < state.totalPages - 1) {
      actions.nextPage()
    }
  }, [state.currentPage, state.totalPages, actions])

  // --- Enregistrement des sessions de lecture ---
  const recorder = useSessionRecorder({ documentId: docId, mode: r.mode })
  const recorderRef = useRef(recorder)
  recorderRef.current = recorder

  // Callback à chaque tick (pour sauvegarder la position globale)
  const handleTick = useCallback(
    (globalIndex: number) => {
      actions.goToWord(globalIndex)
      recorderRef.current.onTick(globalIndex)
    },
    [actions],
  )

  // --- Moteur scroll/pacer (toujours appelé, React exige un appel inconditionnel) ---
  const [pb, pbActions] = usePlayback(state.pageWords, pageStart, {
    wpm: r.wpm,
    smartPacing: r.smartPacing,
    onEnd: handlePlaybackEnd,
    onTick: handleTick,
  })

  // --- Moteur RSVP (toujours appelé) ---
  const [rsvp, rsvpActions] = useRsvpPlayback(state.pageWords, pageStart, {
    wpm: r.wpm,
    wordsPerFlash: r.rsvp.wordsPerFlash,
    smartPacing: r.smartPacing,
    chunks: isRsvp && pageChunks ? pageChunks : undefined,
    onEnd: handlePlaybackEnd,
    onTick: handleTick,
  })

  // --- Moteur TTS (mode écouter, toujours appelé) ---
  const handleTtsWord = useCallback(
    (globalIndex: number) => {
      actions.goToWord(globalIndex)
      recorderRef.current.onTick(globalIndex)
    },
    [actions],
  )
  const [tts, ttsActions] = useSpeechSynthesis(state.pageWords, pageStart, {
    rate: r.audio.rate,
    volume: r.audio.volume,
    voiceName: r.audio.voiceName,
    onWord: handleTtsWord,
    onEnd: handlePlaybackEnd,
  })

  // --- Moteur lecture à voix haute (mode read-aloud, toujours appelé) ---
  const [readAloudState, readAloudActions] = useReadAloud(isReadAloud ? state.pageWords : [])

  // Sélectionner le moteur actif
  const ttsStatusToPlayback = tts.status === 'speaking' ? 'playing' as const : tts.status === 'paused' ? 'paused' as const : 'idle' as const
  const activeStatus = usesTts ? ttsStatusToPlayback : isRsvp ? rsvp.status : pb.status
  const activePlay = usesTts ? ttsActions.speak : isRsvp ? rsvpActions.play : pbActions.play
  const activePause = usesTts ? ttsActions.pause : isRsvp ? rsvpActions.pause : pbActions.pause
  const activeResume = usesTts ? ttsActions.resume : isRsvp ? rsvpActions.resume : pbActions.resume
  const activeStop = usesTts ? ttsActions.stop : isRsvp ? rsvpActions.stop : pbActions.stop

  // --- Suivi des changements de status pour l'enregistrement ---
  const prevRecordedStatus = useRef(activeStatus)
  useEffect(() => {
    if (prevRecordedStatus.current !== activeStatus) {
      recorder.onStatusChange(activeStatus)
      prevRecordedStatus.current = activeStatus
    }
  }, [activeStatus, recorder])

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
        playbackStatus: activeStatus,
        goToChapter: actions.goToChapter,
        goToPage: actions.goToPage,
        nextPage: actions.nextPage,
        prevPage: actions.prevPage,
        play: activePlay,
        pause: activePause,
        resume: activeResume,
        stop: activeStop,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    docId,
    state.currentPage,
    state.currentChapter?.id,
    state.totalPages,
    state.progress,
    activeStatus,
    isRsvp,
    isListenRead,
  ])

  // Afficher le sélecteur de mode une seule fois par document chargé
  useEffect(() => {
    if (doc && docId && showModeChooser && modeChooserShownForDoc.current !== docId) {
      modeChooserShownForDoc.current = docId
      setModeChooserVisible(true)
    }
  }, [doc, docId, showModeChooser])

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
        if (activeStatus === 'playing') activePause()
        else if (activeStatus === 'paused') activeResume()
        else activePlay()
        break
      case 'Escape':
        e.preventDefault()
        activeStop()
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
        if (isRsvp) {
          e.preventDefault()
          rsvpActions.nextSentence()
        } else if (activeStatus === 'idle') {
          e.preventDefault()
          actions.nextPage()
        }
        break
      case 'ArrowLeft':
      case 'PageUp':
        if (isRsvp) {
          e.preventDefault()
          rsvpActions.prevSentence()
        } else if (activeStatus === 'idle') {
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
      actions.goToWord(pageStart + localIndex)
    }
  }

  // Clic sur un mot en mode listen-read → pause auto + seek
  const handleListenReadWordClick = (localIndex: number) => {
    const globalIndex = pageStart + localIndex
    // Pause automatique quand l'utilisateur clique dans le texte
    if (tts.status === 'speaking') {
      ttsActions.pause()
    }
    ttsActions.seekWord(globalIndex)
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
          {/* Badge du mode */}
          {isRsvp && (
            <span className="rounded bg-purple-100 px-1.5 py-0.5 font-medium text-purple-800 dark:bg-purple-900 dark:text-purple-200">
              RSVP
            </span>
          )}
          {isChunk && (
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
              Chunks
            </span>
          )}
          {isListen && (
            <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
              🎧 Écouter
            </span>
          )}
          {isListenRead && (
            <span className="rounded bg-teal-100 px-1.5 py-0.5 font-medium text-teal-800 dark:bg-teal-900 dark:text-teal-200">
              📖🎧 Lire+Écouter
            </span>
          )}
          {isReadAloud && (
            <span className="rounded bg-rose-100 px-1.5 py-0.5 font-medium text-rose-800 dark:bg-rose-900 dark:text-rose-200">
              🎤 Je lis
            </span>
          )}
          {/* Indicateur de lecture */}
          {activeStatus !== 'idle' && (
            <span className="rounded bg-yellow-100 px-1.5 py-0.5 font-medium text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              {activeStatus === 'playing' ? '▶ Lecture' : '⏸ Pause'}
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
      <div className="relative min-h-0 flex-1 overflow-y-auto" id="reader-scroll-container" tabIndex={0} aria-label="Zone de lecture">
        {/* Règle de lecture */}
        {a11y.readingRuler && !isRsvp && !isReadAloud && (
          <ReadingRuler
            visibleLines={a11y.rulerLines}
            lineHeightPx={r.fontSize * r.lineHeight}
            containerId="reader-scroll-container"
          />
        )}

        {/* Mode « Je lis et l'app me suit » */}
        {isReadAloud && (
          <ReadAloudDisplay
            state={readAloudState}
            actions={readAloudActions}
            paragraphStarts={doc.paragraphStarts}
            globalOffset={pageStart}
          />
        )}

        {/* Mode RSVP : affichage plein-écran centré */}
        {!isReadAloud && isRsvp && (
          <RsvpDisplay
            flash={rsvp.flash}
            status={rsvp.status}
            background={r.rsvp.background}
            fontSize={r.rsvp.fontSize}
            flashIndex={rsvp.flashIndex}
            totalFlashes={rsvp.totalFlashes}
            onPrevSentence={rsvpActions.prevSentence}
            onNextSentence={rsvpActions.nextSentence}
          />
        )}

        {/* Mode scroll/pacer/chunk/listen : texte classique */}
        {!isRsvp && !isReadAloud && (
          <>
            {/* Guide visuel Pacer */}
            {r.mode === 'pacer' && (
              <PacerOverlay
                activeIndex={pb.localIndex}
                status={pb.status}
                guideType={r.pacer.guideType}
                color={r.pacer.color}
                thickness={r.pacer.thickness}
                scrollContainerId="reader-scroll-container"
              />
            )}
            <article
              className="mx-auto px-6 py-8"
              style={{
                maxWidth: `${r.maxWidthCh}ch`,
                fontFamily: family,
                fontSize: `${r.fontSize}px`,
                lineHeight: r.lineHeight,
              }}
            >
              {isChunk && pageChunks ? (
                <ChunkedText
                  words={state.pageWords}
                  paragraphStarts={doc.paragraphStarts}
                  globalOffset={pageStart}
                  activeIndex={pb.localIndex}
                  status={pb.status}
                  onWordClick={handleWordClick}
                  maxChunkSize={r.chunk.maxSize}
                  displayMode={r.chunk.displayMode}
                />
              ) : (
                <HighlightedText
                  words={state.pageWords}
                  paragraphStarts={doc.paragraphStarts}
                  globalOffset={pageStart}
                  activeIndex={
                    usesTts
                      ? (tts.currentWordIndex >= 0 ? tts.currentWordIndex - pageStart : -1)
                      : pb.localIndex
                  }
                  status={
                    usesTts
                      ? (tts.status === 'speaking' ? 'playing' : tts.status === 'paused' ? 'paused' : 'idle')
                      : pb.status
                  }
                  onWordClick={
                    isListenRead
                      ? handleListenReadWordClick
                      : isListen
                        ? (localIndex: number) => ttsActions.seekWord(pageStart + localIndex)
                        : handleWordClick
                  }
                />
              )}
            </article>
          </>
        )}
      </div>

      {/* Barre audio (modes Écouter et Lire+Écouter) */}
      {usesTts && (
        <AudioBar
          status={tts.status}
          rate={r.audio.rate}
          volume={r.audio.volume}
          voiceName={r.audio.voiceName}
          voices={tts.voices}
          onPlay={() => ttsActions.speak()}
          onPause={ttsActions.pause}
          onResume={ttsActions.resume}
          onStop={ttsActions.stop}
          onRateChange={(rate) => updateReader({ audio: { ...r.audio, rate } })}
          onVolumeChange={(volume) => updateReader({ audio: { ...r.audio, volume } })}
          onVoiceChange={(voiceName) => updateReader({ audio: { ...r.audio, voiceName } })}
        />
      )}

      {/* Navigation bas (masquée en RSVP car le composant a sa propre nav) */}
      {!isRsvp && (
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
      )}

      {/* Sélecteur de mode (Module 0) */}
      {modeChooserVisible && (
        <ModeChooser
          readability={doc.readability?.level}
          onChoose={(mode) => {
            updateReader({ mode })
            setModeChooserVisible(false)
          }}
          onDismiss={() => setModeChooserVisible(false)}
        />
      )}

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
