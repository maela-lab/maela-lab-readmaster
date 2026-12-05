import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSettings } from '../store/settingsStore'
import { Icon } from '../components/ui/Icon'
import type { LearningGoal, LearningPreference } from '../types'

/* ------------------------------------------------------------------ */
/* Options                                                             */
/* ------------------------------------------------------------------ */

const PREFERENCE_OPTIONS: {
  value: LearningPreference
  emoji: string
  label: string
  desc: string
}[] = [
  {
    value: 'read',
    emoji: '📖',
    label: 'Je préfère lire',
    desc: 'Lecture visuelle classique avec surlignage et guide.',
  },
  {
    value: 'listen',
    emoji: '🎧',
    label: 'Je préfère écouter',
    desc: 'La synthèse vocale lit le document pour vous.',
  },
  {
    value: 'listen-read',
    emoji: '📖🎧',
    label: 'Lire et écouter en même temps',
    desc: 'Double canal : vous lisez pendant que l\'app lit à haute voix.',
  },
  {
    value: 'read-aloud',
    emoji: '🎤',
    label: 'Lire à voix haute',
    desc: 'Vous lisez à voix haute, l\'app suit votre progression.',
  },
  {
    value: 'auto',
    emoji: '🤖',
    label: 'Laisse l\'application choisir',
    desc: 'L\'app recommande le meilleur mode selon votre profil.',
  },
]

const GOAL_OPTIONS: {
  value: LearningGoal
  emoji: string
  label: string
}[] = [
  { value: 'speed', emoji: '⚡', label: 'Lire plus vite' },
  { value: 'comprehension', emoji: '🧠', label: 'Mieux comprendre' },
  { value: 'memorize', emoji: '💡', label: 'Mieux mémoriser' },
  { value: 'fatigue', emoji: '👁️', label: 'Réduire la fatigue visuelle' },
  { value: 'general', emoji: '🎯', label: 'Amélioration générale' },
]

/* ------------------------------------------------------------------ */
/* Composant                                                           */
/* ------------------------------------------------------------------ */

type Step = 'welcome' | 'preference' | 'goal' | 'done'

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { update } = useSettings()

  const [step, setStep] = useState<Step>('welcome')
  const [preference, setPreference] = useState<LearningPreference>('auto')
  const [goal, setGoal] = useState<LearningGoal>('general')

  const finish = async (skipTest: boolean) => {
    await update({
      onboardingDone: true,
      learningPreference: preference,
      learningGoal: goal,
    })
    if (skipTest) {
      navigate('/', { replace: true })
    } else {
      navigate('/test-vitesse?from=onboarding', { replace: true })
    }
  }

  /* ---- Welcome ---- */
  if (step === 'welcome') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="w-full max-w-lg space-y-8 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg">
            <Icon name="book" className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Bienvenue sur ReadMaster
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            Lisez plus vite, comprenez mieux, mémorisez plus longtemps.
          </p>
          <p className="text-sm text-slate-500">
            Quelques questions pour personnaliser votre expérience.
          </p>
          <button
            onClick={() => setStep('preference')}
            className="rounded-xl bg-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-md transition-colors hover:bg-indigo-500"
          >
            Commencer →
          </button>
        </div>
      </div>
    )
  }

  /* ---- Préférence ---- */
  if (step === 'preference') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="w-full max-w-lg space-y-6">
          <StepIndicator current={1} total={3} />
          <h2 className="text-center text-2xl font-bold text-slate-900 dark:text-white">
            Comment préférez-vous apprendre ?
          </h2>
          <div className="space-y-3">
            {PREFERENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPreference(opt.value)}
                className={`flex w-full items-start gap-4 rounded-xl border-2 p-4 text-left transition-all ${
                  preference === opt.value
                    ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                }`}
              >
                <span className="mt-0.5 text-2xl">{opt.emoji}</span>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{opt.label}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{opt.desc}</p>
                </div>
                {preference === opt.value && (
                  <Icon name="check" className="ml-auto mt-1 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                )}
              </button>
            ))}
          </div>
          <div className="flex justify-between pt-2">
            <button
              onClick={() => setStep('welcome')}
              className="rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              ← Retour
            </button>
            <button
              onClick={() => setStep('goal')}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 font-semibold text-white hover:bg-indigo-500"
            >
              Suivant →
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* ---- Objectif ---- */
  if (step === 'goal') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="w-full max-w-lg space-y-6">
          <StepIndicator current={2} total={3} />
          <h2 className="text-center text-2xl font-bold text-slate-900 dark:text-white">
            Quel est votre objectif principal ?
          </h2>
          <div className="space-y-3">
            {GOAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setGoal(opt.value)}
                className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all ${
                  goal === opt.value
                    ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                }`}
              >
                <span className="text-2xl">{opt.emoji}</span>
                <span className="font-semibold text-slate-900 dark:text-white">{opt.label}</span>
                {goal === opt.value && (
                  <Icon name="check" className="ml-auto h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                )}
              </button>
            ))}
          </div>
          <div className="flex justify-between pt-2">
            <button
              onClick={() => setStep('preference')}
              className="rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              ← Retour
            </button>
            <button
              onClick={() => setStep('done')}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 font-semibold text-white hover:bg-indigo-500"
            >
              Suivant →
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* ---- Done — proposition de test ---- */
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-lg space-y-6 text-center">
        <StepIndicator current={3} total={3} />
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-300">
          <Icon name="check" className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Parfait !
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Pour personnaliser au mieux votre expérience, nous vous proposons un court test de vitesse de lecture (≈ 2 minutes).
        </p>
        <p className="text-sm text-slate-500">
          Il mesurera votre vitesse, votre compréhension et déterminera votre niveau.
        </p>
        <div className="flex flex-col items-center gap-3 pt-2">
          <button
            onClick={() => finish(false)}
            className="w-full max-w-xs rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-md hover:bg-indigo-500"
          >
            <Icon name="timer" className="mr-2 inline h-5 w-5" />
            Passer le test de vitesse
          </button>
          <button
            onClick={() => finish(true)}
            className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          >
            Passer plus tard →
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Indicateur d'étape                                                  */
/* ------------------------------------------------------------------ */

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-all ${
            i + 1 <= current
              ? 'w-8 bg-indigo-500'
              : 'w-2 bg-slate-300 dark:bg-slate-600'
          }`}
        />
      ))}
    </div>
  )
}
