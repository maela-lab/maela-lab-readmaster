import { useState, useEffect, useCallback } from 'react'
import {
  getSteps,
  getActiveStudySession,
  createStudySession,
  advanceStudyStep,
  getPrevStep,
  type StepDefinition,
} from '../../services/studyMethods'
import type { ID, StudyMethodType, StudySession } from '../../types/types'
import { Icon } from '../ui/Icon'

interface Props {
  documentId?: ID
}

const METHOD_OPTIONS: { key: StudyMethodType; label: string; desc: string }[] = [
  {
    key: 'sq3r',
    label: 'SQ3R',
    desc: 'Survey · Question · Read · Recite · Review — 5 étapes pour une lecture approfondie.',
  },
  {
    key: 'pq4r',
    label: 'PQ4R',
    desc: 'Preview · Question · Read · Reflect · Recite · Review — 6 étapes avec réflexion.',
  },
]

export function StudyMethodPanel({ documentId }: Props) {
  const [session, setSession] = useState<StudySession | null>(null)
  const [loading, setLoading] = useState(true)

  // Charger une session active existante
  useEffect(() => {
    if (!documentId) {
      setSession(null)
      setLoading(false)
      return
    }
    setLoading(true)
    getActiveStudySession(documentId).then((s) => {
      setSession(s ?? null)
      setLoading(false)
    })
  }, [documentId])

  const handleStart = useCallback(
    async (method: StudyMethodType) => {
      if (!documentId) return
      const s = await createStudySession(documentId, method)
      setSession(s)
    },
    [documentId],
  )

  if (!documentId) {
    return (
      <p className="p-2 text-sm text-slate-500">
        Ouvrez un document pour démarrer une méthode d'étude.
      </p>
    )
  }

  if (loading) {
    return <p className="p-2 text-sm text-slate-500">Chargement…</p>
  }

  if (!session) {
    return <MethodChooser onStart={handleStart} />
  }

  return (
    <StepWizard
      session={session}
      onUpdate={setSession}
      onReset={() => setSession(null)}
    />
  )
}

/* ================================================================ */
/*  Sélecteur de méthode                                              */
/* ================================================================ */

function MethodChooser({ onStart }: { onStart: (m: StudyMethodType) => void }) {
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Choisissez une méthode
      </h4>
      {METHOD_OPTIONS.map((m) => (
        <button
          key={m.key}
          onClick={() => onStart(m.key)}
          className="block w-full rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-900/10"
        >
          <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            {m.label}
          </span>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {m.desc}
          </p>
        </button>
      ))}
    </div>
  )
}

/* ================================================================ */
/*  Assistant pas à pas                                               */
/* ================================================================ */

function StepWizard({
  session,
  onUpdate,
  onReset,
}: {
  session: StudySession
  onUpdate: (s: StudySession) => void
  onReset: () => void
}) {
  const steps = getSteps(session.method)
  const currentIdx = steps.findIndex((s) => s.key === session.currentStep)
  const stepDef = steps[currentIdx]
  const [input, setInput] = useState('')

  // Pré-remplir avec les données existantes
  useEffect(() => {
    const existing = session.stepData[session.currentStep]
    setInput(existing ? existing.join('\n') : '')
  }, [session.currentStep, session.stepData])

  const handleNext = useCallback(async () => {
    if (!session.id) return
    const data = input
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    const next = await advanceStudyStep(
      session.id,
      session.method,
      session.currentStep,
      data,
    )

    if (next) {
      onUpdate({
        ...session,
        currentStep: next,
        stepData: { ...session.stepData, [session.currentStep]: data },
      })
    } else {
      // Terminé
      onUpdate({
        ...session,
        completed: true,
        stepData: { ...session.stepData, [session.currentStep]: data },
      })
    }
  }, [session, input, onUpdate])

  const handlePrev = useCallback(async () => {
    const prev = getPrevStep(session.method, session.currentStep)
    if (prev) {
      onUpdate({ ...session, currentStep: prev })
    }
  }, [session, onUpdate])

  if (session.completed) {
    return <CompletedView session={session} steps={steps} onReset={onReset} />
  }

  return (
    <div className="space-y-3">
      {/* En-tête méthode */}
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
          {session.method.toUpperCase()}
        </span>
        <span className="text-xs text-slate-400">
          Étape {currentIdx + 1}/{steps.length}
        </span>
      </div>

      {/* Barre de progression */}
      <div className="flex gap-1">
        {steps.map((s, i) => (
          <div
            key={s.key}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              i < currentIdx
                ? 'bg-emerald-400 dark:bg-emerald-500'
                : i === currentIdx
                  ? 'bg-indigo-500'
                  : 'bg-slate-200 dark:bg-slate-700'
            }`}
          />
        ))}
      </div>

      {/* Étape courante */}
      {stepDef && (
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-lg">{stepDef.icon}</span>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              {stepDef.label}
            </h4>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {stepDef.instruction}
          </p>
        </div>
      )}

      {/* Zone de saisie */}
      {stepDef && stepDef.inputType === 'textarea' && (
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={stepDef.placeholder}
          rows={5}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
        />
      )}

      {stepDef && stepDef.inputType === 'reading' && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 text-xs text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/10 dark:text-indigo-300">
          📖 Lisez le document maintenant. Utilisez le panneau Notes pour surligner et annoter
          les passages importants. Cliquez « Suivant » quand vous avez terminé.
        </div>
      )}

      {stepDef && stepDef.inputType === 'review' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-900/10 dark:text-amber-300">
          🔄 Relisez vos notes ci-dessous et comparez avec le texte original.
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-2">
        {currentIdx > 0 && (
          <button
            onClick={handlePrev}
            className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Icon name="chevronLeft" className="h-3 w-3" />
            Précédent
          </button>
        )}
        <button
          onClick={handleNext}
          className="ml-auto flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
        >
          {currentIdx < steps.length - 1 ? 'Suivant' : 'Terminer'}
          <Icon name="chevronRight" className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}

/* ================================================================ */
/*  Vue terminée                                                      */
/* ================================================================ */

function CompletedView({
  session,
  steps,
  onReset,
}: {
  session: StudySession
  steps: StepDefinition[]
  onReset: () => void
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-emerald-50 p-3 text-center dark:bg-emerald-900/20">
        <div className="mb-1 text-2xl">✅</div>
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          {session.method.toUpperCase()} terminé !
        </p>
      </div>

      {/* Résumé des étapes */}
      <div className="space-y-2">
        {steps.map((step) => {
          const data = session.stepData[step.key] ?? []
          if (step.inputType === 'reading' || data.length === 0) return null
          return (
            <details key={step.key} className="group">
              <summary className="cursor-pointer text-xs font-medium text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
                {step.icon} {step.label}
              </summary>
              <ul className="mt-1 space-y-0.5 pl-6 text-xs text-slate-500 dark:text-slate-400">
                {data.map((d, i) => (
                  <li key={i}>• {d}</li>
                ))}
              </ul>
            </details>
          )
        })}
      </div>

      <button
        onClick={onReset}
        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        Nouvelle session d'étude
      </button>
    </div>
  )
}
