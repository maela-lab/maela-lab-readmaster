/**
 * ModeChooser — dialogue affiché à l'ouverture d'un document.
 * Présélectionne un mode selon la préférence utilisateur et la recommandation IA.
 * Affiche une phrase explicative et permet de changer le mode avant de lire.
 */

import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../ui/Icon'
import { useSettings } from '../../store/settingsStore'
import { recommendMode, type RecommendationInput } from '../../services/modeRecommendation'
import { getLatestEffectiveWpm } from '../../services/stats'
import type { ModeRecommendation, ReadabilityLevel, ReadingMode } from '../../types'

/* ------------------------------------------------------------------ */
/* Types et constantes                                                 */
/* ------------------------------------------------------------------ */

interface ModeChooserProps {
  readability?: ReadabilityLevel
  onChoose: (mode: ReadingMode) => void
  onDismiss: () => void
}

interface ModeOption {
  value: ReadingMode
  emoji: string
  label: string
  desc: string
}

const MODE_OPTIONS: ModeOption[] = [
  { value: 'scroll', emoji: '📖', label: 'Scroll', desc: 'Lecture classique avec surlignage' },
  { value: 'pacer', emoji: '👁️', label: 'Pacer', desc: 'Guide visuel sur le texte' },
  { value: 'chunk', emoji: '🧩', label: 'Chunk', desc: 'Lecture par groupes de mots' },
  { value: 'rsvp', emoji: '⚡', label: 'RSVP', desc: 'Un mot à la fois, vitesse maximale' },
  { value: 'listen', emoji: '🎧', label: 'Écouter', desc: 'Synthèse vocale' },
  { value: 'listen-read', emoji: '📖🎧', label: 'Lire + Écouter', desc: 'Double canal : lire et écouter' },
  { value: 'read-aloud', emoji: '🎤', label: 'Je lis à voix haute', desc: 'L\'app suit votre voix' },
]

/* ------------------------------------------------------------------ */
/* Composant                                                           */
/* ------------------------------------------------------------------ */

export function ModeChooser({ readability, onChoose, onDismiss }: ModeChooserProps) {
  const settings = useSettings((s) => s.settings)
  const [selected, setSelected] = useState<ReadingMode>(settings.reader.mode)
  const [recommendation, setRecommendation] = useState<ModeRecommendation | null>(null)

  // Charger les données nécessaires à la recommandation
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const effectiveWpm = await getLatestEffectiveWpm()
      if (cancelled) return
      const input: RecommendationInput = {
        preference: settings.learningPreference,
        goal: settings.learningGoal,
        effectiveWpm: effectiveWpm ?? 0,
        avgComprehension: -1, // TODO: récupérer depuis les stats
        readability,
      }
      const rec = recommendMode(input)
      setRecommendation(rec)
      setSelected(rec.mode)
    })()
    return () => { cancelled = true }
  }, [settings.learningPreference, settings.learningGoal, readability])

  const selectedOption = useMemo(
    () => MODE_OPTIONS.find((m) => m.value === selected),
    [selected],
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
        {/* En-tête */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Choisissez votre mode de lecture
          </h2>
          <button
            onClick={onDismiss}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Fermer"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        {/* Recommandation IA */}
        {recommendation && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950">
            <p className="text-xs font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
              🤖 Recommandation
            </p>
            <p className="mt-1 text-sm text-indigo-900 dark:text-indigo-200">
              {recommendation.reason}
            </p>
          </div>
        )}

        {/* Grille de modes */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MODE_OPTIONS.map((opt) => {
            const isRecommended = recommendation?.mode === opt.value
            const isSelected = selected === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => setSelected(opt.value)}
                className={`relative rounded-xl border-2 p-3 text-left transition-all ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
                }`}
              >
                {isRecommended && (
                  <span className="absolute -top-2 right-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Recommandé
                  </span>
                )}
                <span className="text-xl">{opt.emoji}</span>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {opt.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
              </button>
            )
          })}
        </div>

        {/* Boutons */}
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-500">
            <input
              type="checkbox"
              className="rounded accent-indigo-600"
              onChange={(e) => {
                // Si coché, ne plus afficher ce dialogue
                useSettings.getState().update({ showModeChooser: !e.target.checked })
              }}
            />
            Ne plus afficher
          </label>
          <button
            onClick={() => onChoose(selected)}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 font-semibold text-white hover:bg-indigo-500"
          >
            {selectedOption?.emoji} Lire en mode {selectedOption?.label}
          </button>
        </div>
      </div>
    </div>
  )
}
