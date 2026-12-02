/**
 * Hook centralisant la logique du lecteur :
 * - chargement du document et de sa position ;
 * - navigation par page, chapitre, paragraphe ;
 * - sauvegarde automatique de la position (debounced) ;
 * - découpe du contenu visible (page courante).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../services/db'
import {
  getPosition,
  savePosition,
  markOpened,
  pageForWord,
  paragraphForWord,
  chapterForWord,
  computeProgress,
} from '../services/position'
import type { Document, ReadingPosition, Chapter } from '../types'

/* ------------------------------------------------------------------ */
/* Types exposés                                                       */
/* ------------------------------------------------------------------ */

export interface ReaderState {
  /** Le document, ou `undefined` si pas encore chargé ou id invalide. */
  doc: Document | undefined
  /** Position sauvegardée restaurée (peut contenir bookmarks etc.). */
  position: ReadingPosition | undefined
  /** Index du premier mot affiché (= début de la page courante). */
  wordIndex: number
  /** Numéro de page courante (0-based). */
  currentPage: number
  /** Nombre total de pages. */
  totalPages: number
  /** Numéro de paragraphe courant (0-based). */
  currentParagraph: number
  /** Chapitre courant. */
  currentChapter: Chapter | undefined
  /** Progression 0..1. */
  progress: number
  /** Les mots de la page courante à afficher. */
  pageWords: string[]
  /** Le texte brut de la page courante, prêt à afficher. */
  pageText: string
  /** `true` s'il y a une position sauvegardée et qu'on vient d'ouvrir le document. */
  hasResumablePosition: boolean
  /** Chargement en cours. */
  loading: boolean
}

export interface ReaderActions {
  /** Aller au premier mot d'une page (0-based). */
  goToPage: (page: number) => void
  /** Page suivante. */
  nextPage: () => void
  /** Page précédente. */
  prevPage: () => void
  /** Aller au début d'un chapitre (par id). */
  goToChapter: (chapterId: string) => void
  /** Aller au début d'un paragraphe (0-based). */
  goToParagraph: (paraIndex: number) => void
  /** Aller à un index de mot arbitraire. */
  goToWord: (wordIndex: number) => void
  /** Reprendre à la position sauvegardée. */
  resume: () => void
  /** Recommencer depuis le début. */
  restart: () => void
  /** Fermer le dialogue de reprise sans reprendre. */
  dismissResume: () => void
}

/* ------------------------------------------------------------------ */
/* Découpage du texte en mots                                          */
/* ------------------------------------------------------------------ */

function tokenize(content: string): string[] {
  return content.split(/\s+/).filter(Boolean)
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

const SAVE_DELAY_MS = 1500

export function useReader(docId: number | undefined): [ReaderState, ReaderActions] {
  const doc = useLiveQuery(() => (docId ? db.documents.get(docId) : undefined), [docId])
  const [position, setPosition] = useState<ReadingPosition | undefined>(undefined)
  const [wordIndex, setWordIndex] = useState(0)
  const [showResume, setShowResume] = useState(false)
  const [positionLoaded, setPositionLoaded] = useState(false)

  // Référence pour le debounce de sauvegarde
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestWordIndex = useRef(0)
  latestWordIndex.current = wordIndex

  // Tokenise le contenu une seule fois
  const allWords = useMemo(() => (doc ? tokenize(doc.content) : []), [doc?.content])

  // ---- Chargement de la position à l'ouverture ----
  useEffect(() => {
    if (!docId) return
    setPositionLoaded(false)
    setShowResume(false)
    setWordIndex(0)

    void (async () => {
      await markOpened(docId)
      const pos = await getPosition(docId)
      setPosition(pos ?? undefined)
      if (pos && pos.wordIndex > 0) {
        setShowResume(true)
      }
      setPositionLoaded(true)
    })()
  }, [docId])

  // ---- Sauvegarde automatique (debounced) ----
  useEffect(() => {
    if (!docId || !positionLoaded) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      const chapter = doc ? chapterForWord(doc.chapters, latestWordIndex.current) : undefined
      void savePosition(docId, latestWordIndex.current, chapter?.id)
    }, SAVE_DELAY_MS)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [docId, wordIndex, positionLoaded, doc])

  // ---- Sauvegarde immédiate au démontage ----
  useEffect(() => {
    return () => {
      if (docId && positionLoaded) {
        const chapter = doc ? chapterForWord(doc.chapters, latestWordIndex.current) : undefined
        void savePosition(docId, latestWordIndex.current, chapter?.id)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId, positionLoaded])

  // ---- Calculs dérivés ----
  const pages = doc?.pages ?? []
  const currentPage = pages.length > 0 ? pageForWord(pages, wordIndex) : 0
  const totalPages = pages.length
  const currentParagraph = doc ? paragraphForWord(doc.paragraphStarts, wordIndex) : 0
  const currentChapter = doc ? chapterForWord(doc.chapters, wordIndex) : undefined
  const progress = doc ? computeProgress(wordIndex, doc.wordCount) : 0

  // Mots de la page courante
  const pageWords = useMemo(() => {
    if (!pages.length) return allWords
    const page = pages[currentPage]
    if (!page) return []
    return allWords.slice(page.startWord, page.endWord)
  }, [allWords, pages, currentPage])

  // Texte brut de la page courante (reconstruit les paragraphes)
  const pageText = useMemo(() => {
    if (!doc || !pages.length) return doc?.content ?? ''
    const page = pages[currentPage]
    if (!page) return ''
    // On reconstitue le texte en regroupant les mots par paragraphe
    const paras: string[][] = [[]]
    for (let w = page.startWord; w < page.endWord; w++) {
      // Vérifier si ce mot commence un nouveau paragraphe
      if (w > page.startWord && doc.paragraphStarts.includes(w)) {
        paras.push([])
      }
      paras[paras.length - 1].push(allWords[w])
    }
    return paras.map((p) => p.join(' ')).join('\n\n')
  }, [doc, allWords, pages, currentPage])

  // ---- Actions ----
  const goToWord = useCallback(
    (wi: number) => {
      const clamped = Math.max(0, Math.min(wi, (doc?.wordCount ?? 1) - 1))
      setWordIndex(clamped)
    },
    [doc?.wordCount],
  )

  const goToPage = useCallback(
    (page: number) => {
      if (page < 0 || page >= pages.length) return
      goToWord(pages[page].startWord)
    },
    [pages, goToWord],
  )

  const nextPage = useCallback(() => goToPage(currentPage + 1), [currentPage, goToPage])
  const prevPage = useCallback(() => goToPage(currentPage - 1), [currentPage, goToPage])

  const goToChapter = useCallback(
    (chapterId: string) => {
      const ch = doc?.chapters.find((c) => c.id === chapterId)
      if (ch) goToWord(ch.startWord)
    },
    [doc?.chapters, goToWord],
  )

  const goToParagraph = useCallback(
    (paraIndex: number) => {
      if (!doc) return
      const starts = doc.paragraphStarts
      if (paraIndex >= 0 && paraIndex < starts.length) {
        goToWord(starts[paraIndex])
      }
    },
    [doc, goToWord],
  )

  const resume = useCallback(() => {
    if (position) {
      goToWord(position.wordIndex)
    }
    setShowResume(false)
  }, [position, goToWord])

  const restart = useCallback(() => {
    goToWord(0)
    setShowResume(false)
  }, [goToWord])

  const dismissResume = useCallback(() => {
    setShowResume(false)
  }, [])

  const state: ReaderState = {
    doc,
    position,
    wordIndex,
    currentPage,
    totalPages,
    currentParagraph,
    currentChapter,
    progress,
    pageWords,
    pageText,
    hasResumablePosition: showResume,
    loading: !positionLoaded || doc === undefined,
  }

  const actions: ReaderActions = {
    goToPage,
    nextPage,
    prevPage,
    goToChapter,
    goToParagraph,
    goToWord,
    resume,
    restart,
    dismissResume,
  }

  return [state, actions]
}
