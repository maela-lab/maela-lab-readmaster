import { useSettings } from '../../store/settingsStore'
import { Icon } from '../ui/Icon'

const FONT_OPTIONS: { value: 'serif' | 'sans' | 'mono' | 'dyslexic'; label: string }[] = [
  { value: 'serif', label: 'Serif' },
  { value: 'sans', label: 'Sans-serif' },
  { value: 'mono', label: 'Mono' },
  { value: 'dyslexic', label: 'Dyslexie' },
]

const SIZE_PRESETS = [14, 16, 18, 20, 22, 24, 28, 32]
const LINE_HEIGHT_PRESETS = [1.2, 1.4, 1.5, 1.6, 1.7, 1.8, 2.0]
const WIDTH_PRESETS = [45, 55, 65, 75, 85, 100]

/**
 * Panneau de réglages d'affichage du lecteur :
 * police, taille, interligne, largeur de colonne.
 */
export function DisplaySettings() {
  const reader = useSettings((s) => s.settings.reader)
  const updateReader = useSettings((s) => s.updateReader)

  return (
    <div className="space-y-5">
      {/* Police */}
      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500">
          Police
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {FONT_OPTIONS.map((f) => (
            <button
              key={f.value}
              onClick={() => updateReader({ fontFamily: f.value })}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                reader.fontFamily === f.value
                  ? 'bg-indigo-100 font-medium text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Taille */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Taille
          </label>
          <span className="text-xs tabular-nums text-slate-500">{reader.fontSize}px</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateReader({ fontSize: Math.max(10, reader.fontSize - 2) })}
            className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Réduire la taille"
          >
            <Icon name="minus" className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={10}
            max={40}
            step={1}
            value={reader.fontSize}
            onChange={(e) => updateReader({ fontSize: Number(e.target.value) })}
            className="min-w-0 flex-1 accent-indigo-600"
            aria-label="Taille de police"
          />
          <button
            onClick={() => updateReader({ fontSize: Math.min(40, reader.fontSize + 2) })}
            className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Augmenter la taille"
          >
            <Icon name="plus" className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {SIZE_PRESETS.map((s) => (
            <button
              key={s}
              onClick={() => updateReader({ fontSize: s })}
              className={`rounded px-2 py-0.5 text-xs ${
                reader.fontSize === s
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Interligne */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Interligne
          </label>
          <span className="text-xs tabular-nums text-slate-500">{reader.lineHeight.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min={1.0}
          max={2.5}
          step={0.1}
          value={reader.lineHeight}
          onChange={(e) => updateReader({ lineHeight: Number(e.target.value) })}
          className="w-full accent-indigo-600"
          aria-label="Interligne"
        />
        <div className="mt-1 flex flex-wrap gap-1">
          {LINE_HEIGHT_PRESETS.map((lh) => (
            <button
              key={lh}
              onClick={() => updateReader({ lineHeight: lh })}
              className={`rounded px-2 py-0.5 text-xs ${
                Math.abs(reader.lineHeight - lh) < 0.05
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {lh.toFixed(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Largeur de colonne */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Largeur
          </label>
          <span className="text-xs tabular-nums text-slate-500">{reader.maxWidthCh} car.</span>
        </div>
        <input
          type="range"
          min={30}
          max={120}
          step={5}
          value={reader.maxWidthCh}
          onChange={(e) => updateReader({ maxWidthCh: Number(e.target.value) })}
          className="w-full accent-indigo-600"
          aria-label="Largeur de colonne"
        />
        <div className="mt-1 flex flex-wrap gap-1">
          {WIDTH_PRESETS.map((w) => (
            <button
              key={w}
              onClick={() => updateReader({ maxWidthCh: w })}
              className={`rounded px-2 py-0.5 text-xs ${
                reader.maxWidthCh === w
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
