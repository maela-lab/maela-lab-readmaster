/**
 * Panneau IA — QCM, résumés et flashcards générés par IA.
 *
 * Affiche le fournisseur actif et permet de lancer les générations.
 * Cache les résultats dans IndexedDB.
 */

import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../ui/Icon'
import { useSettings } from '../../store/settingsStore'
import {
  generateQuiz,
  generateSummary,
  generateFlashcards,
  detectProvider,
  AIError,
} from '../../services/ai'
import { saveCards } from '../../services/flashcards'
import type { AIFlashcard, AIProviderType, AIQuizQuestion, AISummary, ID } from '../../types'

/* ------------------------------------------------------------------ */
/* Types locaux                                                        */
/* ------------------------------------------------------------------ */

interface Props {
  text: string
  documentId?: ID
}

type Tab = 'quiz' | 'summary' | 'flashcards'

const PROVIDER_LABELS: Record<AIProviderType, string> = {
  gemini: '✨ Gemini',
  'chrome-ai': '🌐 Chrome AI',
  local: '📄 Local',
}

const PROVIDER_COLORS: Record<AIProviderType, string> = {
  gemini: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  'chrome-ai': 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  local: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

/* ------------------------------------------------------------------ */
/* Composant principal                                                 */
/* ------------------------------------------------------------------ */

export function AIPanel({ text, documentId }: Props) {
  const geminiKey = useSettings((s) => s.settings.ai.geminiApiKey)
  const privacyAccepted = useSettings((s) => s.settings.ai.privacyAccepted)
  const updateAI = useSettings((s) => s.updateAI)

  const [tab, setTab] = useState<Tab>('quiz')
  const [detectedProvider, setDetectedProvider] = useState<AIProviderType>('local')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Résultats
  const [quiz, setQuiz] = useState<{ questions: AIQuizQuestion[]; provider: AIProviderType } | null>(null)
  const [summary, setSummary] = useState<{ summary: AISummary; provider: AIProviderType } | null>(null)
  const [flashcards, setFlashcards] = useState<{ cards: AIFlashcard[]; provider: AIProviderType } | null>(null)
  const [flashcardsSaved, setFlashcardsSaved] = useState(false)

  // Détection du fournisseur
  useEffect(() => {
    detectProvider(geminiKey || undefined).then(setDetectedProvider)
  }, [geminiKey])

  // Avertissement confidentialité
  const needsPrivacyWarning = !privacyAccepted && detectedProvider !== 'local'

  const handleAcceptPrivacy = useCallback(() => {
    updateAI({ privacyAccepted: true })
  }, [updateAI])

  // Générer le QCM
  const handleGenerateQuiz = useCallback(async () => {
    if (!text) return
    setLoading(true)
    setError(null)
    try {
      const result = await generateQuiz(text, geminiKey || undefined, documentId)
      setQuiz(result)
    } catch (e) {
      setError(e instanceof AIError ? e.message : 'Erreur lors de la génération.')
    } finally {
      setLoading(false)
    }
  }, [text, geminiKey, documentId])

  // Générer le résumé
  const handleGenerateSummary = useCallback(async () => {
    if (!text) return
    setLoading(true)
    setError(null)
    try {
      const result = await generateSummary(text, geminiKey || undefined, documentId)
      setSummary(result)
    } catch (e) {
      setError(e instanceof AIError ? e.message : 'Erreur lors de la génération.')
    } finally {
      setLoading(false)
    }
  }, [text, geminiKey, documentId])

  // Générer les flashcards
  const handleGenerateFlashcards = useCallback(async () => {
    if (!text) return
    setLoading(true)
    setError(null)
    setFlashcardsSaved(false)
    try {
      const result = await generateFlashcards(text, geminiKey || undefined, documentId)
      setFlashcards(result)
    } catch (e) {
      setError(e instanceof AIError ? e.message : 'Erreur lors de la génération.')
    } finally {
      setLoading(false)
    }
  }, [text, geminiKey, documentId])

  // Sauvegarder les flashcards
  const handleSaveFlashcards = useCallback(async () => {
    if (!flashcards) return
    const cards = flashcards.cards.map((c) => ({
      front: c.front,
      back: c.back,
      tags: c.tags,
      documentId,
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      nextReview: new Date().toISOString().slice(0, 10),
      totalReviews: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }))
    await saveCards(cards)
    setFlashcardsSaved(true)
  }, [flashcards, documentId])

  if (!text || text.length < 100) {
    return (
      <p className="p-2 text-sm text-slate-500">
        Le document doit contenir au moins 100 caractères.
      </p>
    )
  }

  return (
    <div className="space-y-3 text-sm">
      {/* Badge fournisseur */}
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PROVIDER_COLORS[detectedProvider]}`}>
          {PROVIDER_LABELS[detectedProvider]}
        </span>
        {!geminiKey && detectedProvider === 'local' && (
          <span className="text-xs text-slate-400">
            Ajoutez une clé Gemini dans les réglages pour de meilleurs résultats.
          </span>
        )}
      </div>

      {/* Avertissement confidentialité */}
      {needsPrivacyWarning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
          <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
            ⚠️ Confidentialité
          </p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
            Avec {PROVIDER_LABELS[detectedProvider]}, le texte est envoyé à {detectedProvider === 'gemini' ? 'Google' : 'votre navigateur'}. Les données peuvent être utilisées pour améliorer les modèles.
            Ne pas utiliser pour des documents confidentiels.
          </p>
          <button
            onClick={handleAcceptPrivacy}
            className="mt-2 rounded bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-500"
          >
            J'ai compris, continuer
          </button>
        </div>
      )}

      {/* Onglets */}
      <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
        {([
          { key: 'quiz' as Tab, label: 'QCM' },
          { key: 'summary' as Tab, label: 'Résumé' },
          { key: 'flashcards' as Tab, label: 'Flashcards' },
        ]).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
              tab === key
                ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                : 'text-slate-600 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Erreur */}
      {error && (
        <div className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Contenu par onglet */}
      {tab === 'quiz' && (
        <QuizTab
          quiz={quiz}
          loading={loading}
          disabled={needsPrivacyWarning && !privacyAccepted}
          onGenerate={handleGenerateQuiz}
        />
      )}
      {tab === 'summary' && (
        <SummaryTab
          summary={summary}
          loading={loading}
          disabled={needsPrivacyWarning && !privacyAccepted}
          onGenerate={handleGenerateSummary}
        />
      )}
      {tab === 'flashcards' && (
        <FlashcardsTab
          flashcards={flashcards}
          loading={loading}
          saved={flashcardsSaved}
          disabled={needsPrivacyWarning && !privacyAccepted}
          onGenerate={handleGenerateFlashcards}
          onSave={handleSaveFlashcards}
        />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sous-composants                                                     */
/* ------------------------------------------------------------------ */

function QuizTab({
  quiz,
  loading,
  disabled,
  onGenerate,
}: {
  quiz: { questions: AIQuizQuestion[]; provider: AIProviderType } | null
  loading: boolean
  disabled: boolean
  onGenerate: () => void
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [revealed, setRevealed] = useState(false)

  return (
    <div className="space-y-3">
      <button
        onClick={onGenerate}
        disabled={loading || disabled}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? (
          <span className="animate-pulse">Génération en cours…</span>
        ) : (
          <>
            <Icon name="training" className="h-4 w-4" />
            Générer un QCM
          </>
        )}
      </button>

      {quiz && quiz.questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {quiz.questions.length} question(s) · {PROVIDER_LABELS[quiz.provider]}
            </span>
            <button
              onClick={() => { setRevealed(true) }}
              className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Révéler les réponses
            </button>
          </div>

          {quiz.questions.map((q) => (
            <div key={q.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <p className="mb-2 font-medium text-slate-800 dark:text-white">{q.question}</p>
              <div className="space-y-1">
                {q.choices.map((choice, ci) => {
                  const selected = answers[q.id] === ci
                  const isCorrect = ci === q.correctIndex
                  const showResult = revealed || selected

                  return (
                    <button
                      key={ci}
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: ci }))}
                      className={`w-full rounded-md px-3 py-1.5 text-left text-xs transition-colors ${
                        showResult && isCorrect
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                          : showResult && selected && !isCorrect
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                            : selected
                              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {String.fromCharCode(97 + ci)}) {choice}
                    </button>
                  )
                })}
              </div>
              {(revealed || answers[q.id] !== undefined) && q.explanation && (
                <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">
                  💡 {q.explanation}
                </p>
              )}
            </div>
          ))}

          {revealed && (
            <div className="rounded-lg bg-indigo-50 p-3 text-center dark:bg-indigo-950">
              <p className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
                Score : {quiz.questions.filter((q) => answers[q.id] === q.correctIndex).length}/{quiz.questions.length}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SummaryTab({
  summary,
  loading,
  disabled,
  onGenerate,
}: {
  summary: { summary: AISummary; provider: AIProviderType } | null
  loading: boolean
  disabled: boolean
  onGenerate: () => void
}) {
  const [level, setLevel] = useState<'short' | 'medium' | 'detailed'>('medium')

  return (
    <div className="space-y-3">
      <button
        onClick={onGenerate}
        disabled={loading || disabled}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? (
          <span className="animate-pulse">Génération en cours…</span>
        ) : (
          <>
            <Icon name="summary" className="h-4 w-4" />
            Générer un résumé IA
          </>
        )}
      </button>

      {summary && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(['short', 'medium', 'detailed'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                    level === l
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
                >
                  {{ short: 'Court', medium: 'Moyen', detailed: 'Détaillé' }[l]}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400">{PROVIDER_LABELS[summary.provider]}</span>
          </div>

          <div className="rounded-lg bg-slate-50 p-3 leading-relaxed text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
            {summary.summary[level] || 'Résumé non disponible.'}
          </div>

          {summary.summary.keywords.length > 0 && (
            <div>
              <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Mots-clés</h4>
              <div className="flex flex-wrap gap-1">
                {summary.summary.keywords.map((kw) => (
                  <span key={kw} className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {summary.summary.concepts.length > 0 && (
            <div>
              <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Concepts</h4>
              <ul className="space-y-1">
                {summary.summary.concepts.map((c, i) => (
                  <li key={i} className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function FlashcardsTab({
  flashcards,
  loading,
  saved,
  disabled,
  onGenerate,
  onSave,
}: {
  flashcards: { cards: AIFlashcard[]; provider: AIProviderType } | null
  loading: boolean
  saved: boolean
  disabled: boolean
  onGenerate: () => void
  onSave: () => void
}) {
  const [visibleBack, setVisibleBack] = useState<Set<number>>(new Set())

  return (
    <div className="space-y-3">
      <button
        onClick={onGenerate}
        disabled={loading || disabled}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? (
          <span className="animate-pulse">Génération en cours…</span>
        ) : (
          <>
            <Icon name="cards" className="h-4 w-4" />
            Générer des flashcards IA
          </>
        )}
      </button>

      {flashcards && flashcards.cards.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {flashcards.cards.length} carte(s) · {PROVIDER_LABELS[flashcards.provider]}
            </span>
            <button
              onClick={onSave}
              disabled={saved}
              className="text-xs font-medium text-indigo-600 hover:underline disabled:text-green-600 disabled:no-underline dark:text-indigo-400 dark:disabled:text-green-400"
            >
              {saved ? '✓ Sauvegardées' : 'Sauvegarder dans mes flashcards'}
            </button>
          </div>

          <div className="space-y-2">
            {flashcards.cards.map((card, i) => (
              <div
                key={i}
                className="cursor-pointer rounded-lg border border-slate-200 p-3 transition-colors hover:border-indigo-300 dark:border-slate-700 dark:hover:border-indigo-600"
                onClick={() => {
                  setVisibleBack((prev) => {
                    const next = new Set(prev)
                    if (next.has(i)) next.delete(i)
                    else next.add(i)
                    return next
                  })
                }}
              >
                <p className="font-medium text-slate-800 dark:text-white">{card.front}</p>
                {visibleBack.has(i) && (
                  <p className="mt-1.5 text-slate-600 dark:text-slate-400">{card.back}</p>
                )}
                {card.tags.length > 0 && (
                  <div className="mt-1.5 flex gap-1">
                    {card.tags.map((t) => (
                      <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {!visibleBack.has(i) && (
                  <p className="mt-1 text-[10px] text-slate-400">Cliquez pour révéler</p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
