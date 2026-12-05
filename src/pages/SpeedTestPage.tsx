import { useState, useRef, useCallback, useEffect } from 'react'
import { SPEED_TEST_TEXTS, type SpeedTestText, type SpeedTestQuestion } from '../data/speedTestTexts'
import {
  calculateSpeedTest,
  saveSpeedTestResult,
  getLevelLabel,
  getSpeedTestHistory,
  LEVEL_THRESHOLDS,
} from '../services/speedTest'
import type { ReadingLevel, SpeedTestResult } from '../types'
import { Icon } from '../components/ui/Icon'

/* ------------------------------------------------------------------ */
/* Types internes                                                      */
/* ------------------------------------------------------------------ */

type Phase = 'choose' | 'reading' | 'quiz' | 'results' | 'history'

/* ------------------------------------------------------------------ */
/* Couleurs et icônes par niveau                                       */
/* ------------------------------------------------------------------ */

const LEVEL_STYLES: Record<ReadingLevel, { bg: string; text: string; ring: string }> = {
  debutant: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300', ring: 'ring-slate-400' },
  intermediaire: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-700 dark:text-blue-300', ring: 'ring-blue-400' },
  avance: { bg: 'bg-amber-100 dark:bg-amber-900', text: 'text-amber-700 dark:text-amber-300', ring: 'ring-amber-400' },
  expert: { bg: 'bg-emerald-100 dark:bg-emerald-900', text: 'text-emerald-700 dark:text-emerald-300', ring: 'ring-emerald-400' },
}

/* ------------------------------------------------------------------ */
/* Composant principal                                                 */
/* ------------------------------------------------------------------ */

export default function SpeedTestPage() {
  const [phase, setPhase] = useState<Phase>('choose')
  const [selectedText, setSelectedText] = useState<SpeedTestText | null>(null)
  const [startTime, setStartTime] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [results, setResults] = useState<SpeedTestCalc | null>(null)
  const [history, setHistory] = useState<SpeedTestResult[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Chronomètre temps réel
  useEffect(() => {
    if (phase === 'reading' && startTime > 0) {
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000))
      }, 200)
      return () => {
        if (timerRef.current) clearInterval(timerRef.current)
      }
    }
  }, [phase, startTime])

  // Charger l'historique
  const loadHistory = useCallback(async () => {
    const h = await getSpeedTestHistory()
    setHistory(h)
  }, [])

  /* ---------------------------------------------------------------- */
  /* Phase : choix du texte                                            */
  /* ---------------------------------------------------------------- */

  const startTest = useCallback((text: SpeedTestText) => {
    setSelectedText(text)
    setAnswers({})
    setResults(null)
    setPhase('reading')
    setStartTime(Date.now())
    setElapsed(0)
  }, [])

  /* ---------------------------------------------------------------- */
  /* Phase : fin de lecture → passage au quiz                          */
  /* ---------------------------------------------------------------- */

  const finishReading = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    const dur = Math.floor((Date.now() - startTime) / 1000)
    setElapsed(dur)
    setPhase('quiz')
  }, [startTime])

  /* ---------------------------------------------------------------- */
  /* Phase : soumission du quiz                                        */
  /* ---------------------------------------------------------------- */

  const submitQuiz = useCallback(async () => {
    if (!selectedText) return

    const correct = selectedText.questions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    )
    const total = selectedText.questions.length
    const calc = calculateSpeedTest(selectedText.wordCount, elapsed, correct, total)
    setResults(calc)

    // Sauvegarder
    await saveSpeedTestResult({
      textId: selectedText.id,
      wpm: calc.wpm,
      comprehension: calc.comprehension,
      effectiveWpm: calc.effectiveWpm,
      level: calc.level,
      wordCount: selectedText.wordCount,
      durationSeconds: elapsed,
      correctAnswers: calc.correctAnswers,
      totalQuestions: total,
      answers,
      createdAt: Date.now(),
    })

    setPhase('results')
  }, [selectedText, answers, elapsed])

  /* ---------------------------------------------------------------- */
  /* Format helpers                                                    */
  /* ---------------------------------------------------------------- */

  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  /* ---------------------------------------------------------------- */
  /* Rendu : choix du texte                                            */
  /* ---------------------------------------------------------------- */

  if (phase === 'history') {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Historique des tests</h1>
          <button
            onClick={() => setPhase('choose')}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950"
          >
            ← Retour
          </button>
        </div>

        {history.length === 0 ? (
          <p className="text-center text-slate-500">Aucun test enregistré.</p>
        ) : (
          <div className="space-y-3">
            {history.map((r) => {
              const st = LEVEL_STYLES[r.level]
              const txt = SPEED_TEST_TEXTS.find((t) => t.id === r.textId)
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {txt?.title ?? r.textId}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                        {r.effectiveWpm} <span className="text-xs font-normal text-slate-500">MPM eff.</span>
                      </p>
                      <p className="text-xs tabular-nums text-slate-500">
                        {r.wpm} MPM · {Math.round(r.comprehension * 100)} %
                      </p>
                    </div>
                    <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${st.bg} ${st.text}`}>
                      {getLevelLabel(r.level)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  if (phase === 'choose') {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Test de vitesse</h1>
            <p className="mt-1 text-sm text-slate-500">
              Choisissez un texte, lisez-le à votre rythme, puis répondez aux questions.
            </p>
          </div>
          <button
            onClick={() => {
              loadHistory()
              setPhase('history')
            }}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950"
          >
            Historique
          </button>
        </div>

        {/* Échelle de niveaux */}
        <div className="mb-6 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            Niveaux (vitesse effective)
          </p>
          <div className="grid grid-cols-4 gap-2">
            {LEVEL_THRESHOLDS.slice().reverse().map((t) => {
              const st = LEVEL_STYLES[t.level]
              return (
                <div
                  key={t.level}
                  className={`rounded-lg px-3 py-2 text-center ${st.bg} ${st.text}`}
                >
                  <p className="text-sm font-semibold">{t.label}</p>
                  <p className="text-xs opacity-70">{t.min}+ MPM</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Liste des textes */}
        <div className="space-y-3">
          {SPEED_TEST_TEXTS.map((t) => (
            <button
              key={t.id}
              onClick={() => startTest(t)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-4 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:hover:border-indigo-700 dark:hover:bg-indigo-950"
            >
              <div>
                <p className="font-medium text-slate-900 dark:text-white">{t.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t.wordCount} mots · {t.questions.length} questions
                </p>
              </div>
              <Icon name="chevronRight" className="h-5 w-5 text-slate-400" />
            </button>
          ))}
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------- */
  /* Phase : lecture chronométrée                                       */
  /* ---------------------------------------------------------------- */

  if (phase === 'reading' && selectedText) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        {/* En-tête avec chronomètre */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {selectedText.title}
          </h2>
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-bold tabular-nums text-red-700 dark:bg-red-900 dark:text-red-300">
              ⏱ {fmtTime(elapsed)}
            </span>
          </div>
        </div>

        {/* Indication */}
        <p className="mb-4 text-sm text-slate-500">
          Lisez le texte attentivement à votre rythme. Le chronomètre tourne.
        </p>

        {/* Texte */}
        <article className="mb-6 rounded-xl border border-slate-200 bg-white p-6 text-base leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {selectedText.text.split('\n\n').map((para, i) => (
            <p key={i} className="mb-4 last:mb-0">
              {para}
            </p>
          ))}
        </article>

        {/* Bouton « J'ai fini » */}
        <div className="text-center">
          <button
            onClick={finishReading}
            className="rounded-xl bg-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-lg hover:bg-indigo-500 active:scale-95"
          >
            J'ai fini de lire
          </button>
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------- */
  /* Phase : quiz                                                      */
  /* ---------------------------------------------------------------- */

  if (phase === 'quiz' && selectedText) {
    const allAnswered = selectedText.questions.every((q) => answers[q.id] !== undefined)

    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Questions de compréhension
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Répondez aux 5 questions sans regarder le texte. Temps de lecture : {fmtTime(elapsed)}.
          </p>
        </div>

        <div className="space-y-6">
          {selectedText.questions.map((q, qi) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={qi}
              selected={answers[q.id]}
              onSelect={(optIdx) => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
            />
          ))}
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={submitQuiz}
            disabled={!allAnswered}
            className="rounded-xl bg-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-lg hover:bg-indigo-500 disabled:opacity-40 active:scale-95"
          >
            Voir mes résultats
          </button>
          {!allAnswered && (
            <p className="mt-2 text-xs text-slate-500">
              Répondez à toutes les questions pour continuer.
            </p>
          )}
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------- */
  /* Phase : résultats                                                  */
  /* ---------------------------------------------------------------- */

  if (phase === 'results' && results && selectedText) {
    const st = LEVEL_STYLES[results.level]
    const lowComprehension = results.comprehension < 0.7

    return (
      <div className="mx-auto max-w-2xl p-6">
        <h2 className="mb-6 text-center text-xl font-bold text-slate-900 dark:text-white">
          Résultats du test
        </h2>

        {/* Carte principale */}
        <div className={`mb-6 rounded-2xl p-6 text-center ring-2 ${st.bg} ${st.text} ${st.ring}`}>
          <p className="text-sm font-medium uppercase tracking-wide opacity-70">Votre niveau</p>
          <p className="mt-1 text-3xl font-bold">{getLevelLabel(results.level)}</p>
          <p className="mt-2 text-5xl font-black tabular-nums">{results.effectiveWpm}</p>
          <p className="text-sm font-medium opacity-70">mots/min effectifs</p>
        </div>

        {/* Métriques détaillées */}
        <div className="mb-6 grid grid-cols-3 gap-3">
          <MetricCard label="Vitesse brute" value={`${results.wpm}`} unit="MPM" />
          <MetricCard
            label="Compréhension"
            value={`${Math.round(results.comprehension * 100)}`}
            unit="%"
            alert={lowComprehension}
          />
          <MetricCard label="Durée" value={fmtTime(elapsed)} unit="" />
        </div>

        {/* Formule */}
        <div className="mb-6 rounded-xl border border-slate-200 p-4 text-center dark:border-slate-700">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900 dark:text-white">{results.wpm}</span> MPM
            {' × '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {Math.round(results.comprehension * 100)} %
            </span>
            {' = '}
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {results.effectiveWpm} MPM effectifs
            </span>
          </p>
        </div>

        {/* Avertissement compréhension */}
        {lowComprehension && (
          <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
              ⚠ Compréhension inférieure à 70 %
            </p>
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
              Essayez de ralentir votre vitesse de lecture pour améliorer votre compréhension.
              Une bonne vitesse effective nécessite un équilibre entre rapidité et compréhension.
            </p>
          </div>
        )}

        {/* Détail des réponses */}
        <div className="mb-6">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Détail des réponses ({results.correctAnswers}/{selectedText.questions.length})
          </h3>
          <div className="space-y-2">
            {selectedText.questions.map((q) => {
              const userAnswer = answers[q.id]
              const isCorrect = userAnswer === q.correctIndex
              return (
                <div
                  key={q.id}
                  className={`rounded-lg p-3 text-sm ${
                    isCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950'
                      : 'bg-red-50 dark:bg-red-950'
                  }`}
                >
                  <p className="font-medium text-slate-900 dark:text-white">{q.text}</p>
                  <p className="mt-1 text-xs">
                    {isCorrect ? (
                      <span className="text-emerald-700 dark:text-emerald-300">
                        ✓ {q.options[userAnswer]}
                      </span>
                    ) : (
                      <>
                        <span className="text-red-700 dark:text-red-300">
                          ✗ {q.options[userAnswer]}
                        </span>
                        <span className="ml-2 text-emerald-700 dark:text-emerald-300">
                          → {q.options[q.correctIndex]}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-3">
          <button
            onClick={() => setPhase('choose')}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Nouveau test
          </button>
          <button
            onClick={() => {
              loadHistory()
              setPhase('history')
            }}
            className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Historique
          </button>
        </div>
      </div>
    )
  }

  return null
}

/* ------------------------------------------------------------------ */
/* Sous-composants                                                     */
/* ------------------------------------------------------------------ */

interface SpeedTestCalc {
  wpm: number
  comprehension: number
  effectiveWpm: number
  level: ReadingLevel
  correctAnswers: number
}

function QuestionCard({
  question,
  index,
  selected,
  onSelect,
}: {
  question: SpeedTestQuestion
  index: number
  selected: number | undefined
  onSelect: (idx: number) => void
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <p className="mb-3 text-sm font-medium text-slate-900 dark:text-white">
        <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
          {index + 1}
        </span>
        {question.text}
        <span className="ml-2 text-xs text-slate-400">
          ({question.type === 'vrai-faux' ? 'Vrai/Faux' : 'QCM'})
        </span>
      </p>
      <div className={`grid gap-2 ${question.type === 'vrai-faux' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {question.options.map((opt, oi) => (
          <button
            key={oi}
            onClick={() => onSelect(oi)}
            className={`rounded-lg px-4 py-2 text-left text-sm transition-colors ${
              selected === oi
                ? 'bg-indigo-600 font-medium text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  unit,
  alert,
}: {
  label: string
  value: string
  unit: string
  alert?: boolean
}) {
  return (
    <div
      className={`rounded-xl border p-3 text-center ${
        alert
          ? 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950'
          : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`mt-0.5 text-2xl font-bold tabular-nums ${
          alert ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </p>
      {unit && <p className="text-xs text-slate-500">{unit}</p>}
    </div>
  )
}
