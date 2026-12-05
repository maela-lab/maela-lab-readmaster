import { useSettings } from '../../store/settingsStore'
import { Icon } from '../ui/Icon'

const LETTER_SPACING_PRESETS = [0, 0.05, 0.1, 0.15, 0.2, 0.3]
const WORD_SPACING_PRESETS = [0, 0.1, 0.2, 0.3, 0.5]
const FONT_SCALE_PRESETS = [1, 1.1, 1.25, 1.5, 1.75, 2]
const RULER_LINE_PRESETS = [1, 2, 3, 5, 7]

/**
 * Panneau de réglages d'accessibilité dans le SidePanel :
 * - Police OpenDyslexic
 * - Espacement lettres / mots
 * - Mode fort contraste
 * - Échelle de police
 * - Règle de lecture
 * - Réduction des animations
 */
export function AccessibilityPanel() {
  const a11y = useSettings((s) => s.settings.accessibility)
  const update = useSettings((s) => s.updateAccessibility)

  return (
    <div className="space-y-5 p-4" role="region" aria-label="Réglages d'accessibilité">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <Icon name="accessibility" className="h-5 w-5" />
        Accessibilité
      </h3>

      {/* Police OpenDyslexic */}
      <ToggleRow
        label="Police OpenDyslexic"
        description="Police conçue pour faciliter la lecture en cas de dyslexie"
        checked={a11y.dyslexicFont}
        onChange={(v) => update({ dyslexicFont: v })}
      />

      {/* Espacement des lettres */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Espacement des lettres
          </label>
          <span className="text-xs tabular-nums text-slate-500">{a11y.letterSpacing.toFixed(2)}em</span>
        </div>
        <input
          type="range"
          min={0}
          max={0.3}
          step={0.01}
          value={a11y.letterSpacing}
          onChange={(e) => update({ letterSpacing: Number(e.target.value) })}
          className="w-full accent-indigo-600"
          aria-label="Espacement des lettres"
        />
        <div className="mt-1 flex flex-wrap gap-1">
          {LETTER_SPACING_PRESETS.map((v) => (
            <button
              key={v}
              onClick={() => update({ letterSpacing: v })}
              className={`rounded px-2 py-0.5 text-xs ${
                Math.abs(a11y.letterSpacing - v) < 0.005
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {v === 0 ? 'Normal' : `+${v}`}
            </button>
          ))}
        </div>
      </div>

      {/* Espacement des mots */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Espacement des mots
          </label>
          <span className="text-xs tabular-nums text-slate-500">{a11y.wordSpacing.toFixed(2)}em</span>
        </div>
        <input
          type="range"
          min={0}
          max={0.5}
          step={0.05}
          value={a11y.wordSpacing}
          onChange={(e) => update({ wordSpacing: Number(e.target.value) })}
          className="w-full accent-indigo-600"
          aria-label="Espacement des mots"
        />
        <div className="mt-1 flex flex-wrap gap-1">
          {WORD_SPACING_PRESETS.map((v) => (
            <button
              key={v}
              onClick={() => update({ wordSpacing: v })}
              className={`rounded px-2 py-0.5 text-xs ${
                Math.abs(a11y.wordSpacing - v) < 0.025
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {v === 0 ? 'Normal' : `+${v}`}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-700" />

      {/* Mode fort contraste */}
      <ToggleRow
        label="Fort contraste"
        description="Noir sur blanc pur (ou blanc sur noir), sans nuances de gris"
        checked={a11y.highContrast}
        onChange={(v) => update({ highContrast: v })}
      />

      {/* Échelle de police globale */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Échelle globale
          </label>
          <span className="text-xs tabular-nums text-slate-500">{Math.round(a11y.fontScale * 100)} %</span>
        </div>
        <input
          type="range"
          min={1}
          max={2}
          step={0.05}
          value={a11y.fontScale}
          onChange={(e) => update({ fontScale: Number(e.target.value) })}
          className="w-full accent-indigo-600"
          aria-label="Échelle globale de police"
        />
        <div className="mt-1 flex flex-wrap gap-1">
          {FONT_SCALE_PRESETS.map((v) => (
            <button
              key={v}
              onClick={() => update({ fontScale: v })}
              className={`rounded px-2 py-0.5 text-xs ${
                Math.abs(a11y.fontScale - v) < 0.025
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {Math.round(v * 100)} %
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-700" />

      {/* Règle de lecture */}
      <ToggleRow
        label="Règle de lecture"
        description="Masque les lignes hors focus pour aider la concentration"
        checked={a11y.readingRuler}
        onChange={(v) => update({ readingRuler: v })}
      />

      {a11y.readingRuler && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Lignes visibles
            </label>
            <span className="text-xs tabular-nums text-slate-500">{a11y.rulerLines}</span>
          </div>
          <div className="flex gap-1.5">
            {RULER_LINE_PRESETS.map((n) => (
              <button
                key={n}
                onClick={() => update({ rulerLines: n })}
                className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition-colors ${
                  a11y.rulerLines === n
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-slate-200 dark:border-slate-700" />

      {/* Réduire les animations */}
      <ToggleRow
        label="Réduire les animations"
        description="Désactive les animations et transitions"
        checked={a11y.reduceMotion}
        onChange={(v) => update({ reduceMotion: v })}
      />

      {/* Bouton de réinitialisation */}
      <button
        onClick={() =>
          update({
            dyslexicFont: false,
            letterSpacing: 0,
            wordSpacing: 0,
            highContrast: false,
            fontScale: 1,
            readingRuler: false,
            rulerLines: 3,
            reduceMotion: false,
          })
        }
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        Réinitialiser l'accessibilité
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Composant Toggle réutilisable                                       */
/* ------------------------------------------------------------------ */
function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}
