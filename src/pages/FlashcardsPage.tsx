import { useState, useEffect, useCallback } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  getAllCards,
  getDueCards,
  reviewCard,
  updateCard,
  deleteCard,
  exportCSV,
  exportJSON,
  downloadFile,
} from '../services/flashcards'
import type { Flashcard } from '../types/types'
import { Icon } from '../components/ui/Icon'

type View = 'deck' | 'review' | 'list'

const QUALITY_LABELS = [
  { q: 0, label: 'Blackout', color: 'bg-red-600', desc: 'Aucun souvenir' },
  { q: 1, label: 'Raté', color: 'bg-red-500', desc: 'Mauvaise réponse' },
  { q: 2, label: 'Difficile', color: 'bg-orange-500', desc: 'Réponse avec beaucoup d’effort' },
  { q: 3, label: 'OK', color: 'bg-yellow-500', desc: 'Correct avec difficulté' },
  { q: 4, label: 'Bien', color: 'bg-emerald-500', desc: 'Correct avec hésitation' },
  { q: 5, label: 'Parfait', color: 'bg-emerald-600', desc: 'Parfaitement rappelé' },
]

export default function FlashcardsPage() {
  const allCards = useLiveQuery(() => getAllCards()) ?? []
  const dueCards = useLiveQuery(() => getDueCards()) ?? []
  const [view, setView] = useState<View>('deck')

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Flashcards</h1>
        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
            {dueCards.length} à réviser
          </span>
          <span className="text-slate-500">{allCards.length} total</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
        {([
          { key: 'deck' as View, label: 'Révision' },
          { key: 'list' as View, label: 'Toutes les cartes' },
        ]).map((t) => (
          <button
            key={t.key}
            onClick={() => setView(t.key)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              view === t.key
                ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                : 'text-slate-600 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === 'deck' && <ReviewSession cards={dueCards} onDone={() => setView('list')} />}
      {view === 'list' && <CardList cards={allCards} />}
    </div>
  )
}

/* ================================================================ */
/*  Review Session                                                   */
/* ================================================================ */

function ReviewSession({ cards, onDone }: { cards: Flashcard[]; onDone: () => void }) {
  const [queue, setQueue] = useState<Flashcard[]>([])
  const [current, setCurrent] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [done, setDone] = useState(false)
  const [stats, setStats] = useState({ correct: 0, total: 0 })

  useEffect(() => {
    if (cards.length > 0) {
      setQueue([...cards])
      setCurrent(0)
      setRevealed(false)
      setDone(false)
      setStats({ correct: 0, total: 0 })
    }
  }, [cards])

  const handleRate = useCallback(
    async (quality: number) => {
      const card = queue[current]
      if (!card?.id) return
      await reviewCard(card.id, quality)
      const newStats = {
        correct: stats.correct + (quality >= 3 ? 1 : 0),
        total: stats.total + 1,
      }
      setStats(newStats)

      if (current + 1 >= queue.length) {
        setDone(true)
      } else {
        setCurrent((c) => c + 1)
        setRevealed(false)
      }
    },
    [queue, current, stats],
  )

  if (cards.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 p-8 text-center dark:border-slate-700">
        <div className="mb-3 text-4xl">🎉</div>
        <h3 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">
          Rien à réviser !
        </h3>
        <p className="text-sm text-slate-500">
          Toutes vos cartes sont à jour. Lisez un document pour en générer de nouvelles.
        </p>
      </div>
    )
  }

  if (done) {
    const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0
    return (
      <div className="rounded-xl border border-slate-200 p-8 text-center dark:border-slate-700">
        <div className="mb-3 text-4xl">✅</div>
        <h3 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">
          Session terminée
        </h3>
        <p className="mb-4 text-sm text-slate-500">
          {stats.correct}/{stats.total} correct ({pct} %)
        </p>
        <button
          onClick={onDone}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Voir toutes les cartes
        </button>
      </div>
    )
  }

  const card = queue[current]
  if (!card) return null

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="flex items-center gap-3 text-xs text-slate-500">
        <span>
          {current + 1} / {queue.length}
        </span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{ width: `${((current + 1) / queue.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Card */}
      <div
        className="cursor-pointer rounded-xl border-2 border-slate-200 p-6 text-center transition-all dark:border-slate-700"
        onClick={() => setRevealed(true)}
      >
        <div className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
          {revealed ? 'Réponse' : 'Question'}
        </div>
        <p className="text-lg leading-relaxed text-slate-800 dark:text-slate-200">
          {revealed ? card.back : card.front}
        </p>
        {!revealed && (
          <p className="mt-4 text-xs text-slate-400">Cliquez pour révéler la réponse</p>
        )}
      </div>

      {/* Quality buttons */}
      {revealed && (
        <div className="space-y-2">
          <p className="text-center text-xs text-slate-500">Comment avez-vous trouvé ?</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {QUALITY_LABELS.map(({ q, label, color }) => (
              <button
                key={q}
                onClick={() => handleRate(q)}
                className={`${color} rounded-lg px-2 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90`}
              >
                <span className="block text-lg">{q}</span>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ================================================================ */
/*  Card List                                                        */
/* ================================================================ */

function CardList({ cards }: { cards: Flashcard[] }) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editFront, setEditFront] = useState('')
  const [editBack, setEditBack] = useState('')

  const startEdit = (card: Flashcard) => {
    setEditingId(card.id as number)
    setEditFront(card.front)
    setEditBack(card.back)
  }

  const saveEdit = async () => {
    if (editingId == null) return
    await updateCard(editingId, { front: editFront, back: editBack })
    setEditingId(null)
  }

  const handleDelete = async (id: number) => {
    await deleteCard(id)
  }

  const handleExportCSV = () => {
    const csv = exportCSV(cards)
    downloadFile(csv, 'flashcards-readmaster.csv', 'text/csv;charset=utf-8')
  }

  const handleExportJSON = () => {
    const json = exportJSON(cards)
    downloadFile(json, 'flashcards-readmaster.json', 'application/json')
  }

  if (cards.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 p-8 text-center dark:border-slate-700">
        <p className="text-sm text-slate-500">
          Aucune flashcard. Ouvrez un document et utilisez le panneau Résumé pour en générer.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Export buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Icon name="download" className="h-3.5 w-3.5" />
          CSV (Anki)
        </button>
        <button
          onClick={handleExportJSON}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Icon name="download" className="h-3.5 w-3.5" />
          JSON
        </button>
      </div>

      {/* Cards */}
      <div className="space-y-2">
        {cards.map((card) => (
          <div
            key={card.id}
            className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"
          >
            {editingId === card.id ? (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">Question</label>
                <textarea
                  value={editFront}
                  onChange={(e) => setEditFront(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
                  rows={2}
                />
                <label className="block text-xs font-medium text-slate-500">Réponse</label>
                <input
                  value={editBack}
                  onChange={(e) => setEditBack(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
                />
                <div className="flex gap-2">
                  <button
                    onClick={saveEdit}
                    className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    Enregistrer
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="rounded-md border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-700 dark:text-slate-300">{card.front}</p>
                  <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    → {card.back}
                  </p>
                  <div className="mt-1 flex gap-3 text-[10px] text-slate-400">
                    <span>EF: {card.easeFactor}</span>
                    <span>Intervalle: {card.interval}j</span>
                    <span>Révisions: {card.totalReviews}</span>
                    <span>Prochaine: {card.nextReview}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => startEdit(card)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700"
                    title="Modifier"
                  >
                    <Icon name="edit" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(card.id as number)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                    title="Supprimer"
                  >
                    <Icon name="trash" className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
