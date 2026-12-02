/**
 * Store Zustand partagé entre le ReaderPage et les panneaux (SidePanel, ControlsBar).
 * Le ReaderPage écrit l'état ; les panneaux le lisent et appellent les actions.
 */
import { create } from 'zustand'
import type { Chapter } from '../types'
import type { PlaybackStatus } from '../hooks/usePlayback'

interface ReaderStore {
  /** ID du document actuellement ouvert dans le lecteur. */
  activeDocId: number | undefined
  currentChapter: Chapter | undefined
  currentPage: number
  totalPages: number
  progress: number
  /** Les chapitres du document actif. */
  chapters: Chapter[]

  /** État de la lecture guidée. */
  playbackStatus: PlaybackStatus

  // callbacks enregistrés par le ReaderPage
  _goToChapter: ((id: string) => void) | null
  _goToPage: ((page: number) => void) | null
  _nextPage: (() => void) | null
  _prevPage: (() => void) | null
  _play: (() => void) | null
  _pause: (() => void) | null
  _resume: (() => void) | null
  _stop: (() => void) | null

  /** Appelé par le ReaderPage pour publier son état. */
  sync: (data: {
    activeDocId: number
    currentChapter: Chapter | undefined
    currentPage: number
    totalPages: number
    progress: number
    chapters: Chapter[]
    playbackStatus: PlaybackStatus
    goToChapter: (id: string) => void
    goToPage: (page: number) => void
    nextPage: () => void
    prevPage: () => void
    play: () => void
    pause: () => void
    resume: () => void
    stop: () => void
  }) => void

  /** Appelé quand le lecteur se ferme. */
  clear: () => void

  // Actions déléguées
  goToChapter: (id: string) => void
  goToPage: (page: number) => void
  nextPage: () => void
  prevPage: () => void
  play: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  /** Toggle play/pause/resume. */
  togglePlay: () => void
}

export const useReaderStore = create<ReaderStore>((set, get) => ({
  activeDocId: undefined,
  currentChapter: undefined,
  currentPage: 0,
  totalPages: 0,
  progress: 0,
  chapters: [],
  playbackStatus: 'idle',
  _goToChapter: null,
  _goToPage: null,
  _nextPage: null,
  _prevPage: null,
  _play: null,
  _pause: null,
  _resume: null,
  _stop: null,

  sync: (data) =>
    set({
      activeDocId: data.activeDocId,
      currentChapter: data.currentChapter,
      currentPage: data.currentPage,
      totalPages: data.totalPages,
      progress: data.progress,
      chapters: data.chapters,
      playbackStatus: data.playbackStatus,
      _goToChapter: data.goToChapter,
      _goToPage: data.goToPage,
      _nextPage: data.nextPage,
      _prevPage: data.prevPage,
      _play: data.play,
      _pause: data.pause,
      _resume: data.resume,
      _stop: data.stop,
    }),

  clear: () =>
    set({
      activeDocId: undefined,
      currentChapter: undefined,
      currentPage: 0,
      totalPages: 0,
      progress: 0,
      chapters: [],
      playbackStatus: 'idle',
      _goToChapter: null,
      _goToPage: null,
      _nextPage: null,
      _prevPage: null,
      _play: null,
      _pause: null,
      _resume: null,
      _stop: null,
    }),

  goToChapter: (id) => get()._goToChapter?.(id),
  goToPage: (page) => get()._goToPage?.(page),
  nextPage: () => get()._nextPage?.(),
  prevPage: () => get()._prevPage?.(),
  play: () => get()._play?.(),
  pause: () => get()._pause?.(),
  resume: () => get()._resume?.(),
  stop: () => get()._stop?.(),
  togglePlay: () => {
    const s = get()
    if (s.playbackStatus === 'playing') s._pause?.()
    else if (s.playbackStatus === 'paused') s._resume?.()
    else s._play?.()
  },
}))
