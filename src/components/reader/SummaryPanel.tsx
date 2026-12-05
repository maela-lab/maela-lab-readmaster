import { useState, useMemo, useCallback } from 'react'
import { summarize, type SummaryLength } from '../../services/summarize'
import { generateClozeCards, saveCards } from '../../services/flashcards'
import { Icon } from '../ui/Icon'
import type { ID } from '../../types/types'

interface Props {
  text: string
  documentId?: ID
}

const LENGTH_LABELS: Record<SummaryLength, string> = {
  short: 'Court',
  medium: 'Moyen',
  detailed: 'Détaillé',
}

export function SummaryPanel({ text, documentId }: Props) {
  const [length, setLength] = useState<SummaryLength>('medium')
  const [flashcardsMsg, setFlashcardsMsg] = useState<string | null>(null)

  const result = useMemo(() => {
    if (!text || text.length < 100) return null
    return summarize(text, length)
  }, [text, length])

  const handleGenerateFlashcards = useCallback(async () => {
    if (!text) return
    const cards = generateClozeCards(text, documentId)
    if (cards.length === 0) {
      setFlashcardsMsg('Pas assez de contenu pour générer des flashcards.')
      return
    }
    await saveCards(cards)
    setFlashcardsMsg(`${cards.length} flashcard(s) créée(s) !`)
    setTimeout(() => setFlashcardsMsg(null), 3000)
  }, [text, documentId])

  if (!text || text.length < 100) {
    return (
      <p className="p-2 text-sm text-slate-500">
        Le document doit contenir au moins 100 caractères pour générer un résumé.
      </p>
    )
  }

  return (
    <div className="space-y-4 text-sm">
      {/* Sélecteur de longueur */}
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
          Longueur du résumé
        </label>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
          {(Object.keys(LENGTH_LABELS) as SummaryLength[]).map((l) => (
            <button
              key={l}
              onClick={() => setLength(l)}
              className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                length === l
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                  : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {LENGTH_LABELS[l]}
            </button>
          ))}
        </div>
      </div>

      {/* Résumé */}
      {result && (
        <>
          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Résumé ({result.sentences.length} phrases)
            </h4>
            <div className="rounded-lg bg-slate-50 p-3 leading-relaxed text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              {result.sentences.map((s, i) => (
                <span key={i}>
                  {i > 0 && ' '}
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Mots-clés */}
          {result.keywords.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Mots-clés
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {result.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Définitions */}
          {result.definitions.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Définitions trouvées
              </h4>
              <ul className="space-y-1.5">
                {result.definitions.map((def, i) => (
                  <li
                    key={i}
                    className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-300"
                  >
                    {def}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bouton flashcards */}
          <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
            <button
              onClick={handleGenerateFlashcards}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
            >
              <Icon name="cards" className="h-4 w-4" />
              Générer des flashcards à trous
            </button>
            {flashcardsMsg && (
              <p className="mt-2 text-center text-xs text-emerald-600 dark:text-emerald-400">
                {flashcardsMsg}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
