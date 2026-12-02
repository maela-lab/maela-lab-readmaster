import { PageHeader } from '../components/ui/PageHeader'
import { useSettings } from '../store/settingsStore'
import type { ThemeMode } from '../types'

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'system', label: 'Système' },
]

export default function SettingsPage() {
  const { settings, setTheme, updateReader } = useSettings()
  const { reader } = settings
  return (
    <div className="mx-auto max-w-3xl space-y-8 p-6">
      <PageHeader title="Réglages" />
      <section>
        <h2 className="mb-2 font-semibold">Thème</h2>
        <div className="inline-flex rounded-lg border border-slate-300 p-0.5 dark:border-slate-700">
          {THEMES.map((t) => (
            <button
              key={t.value}
              onClick={() => setTheme(t.value)}
              className={`rounded-md px-3 py-1.5 text-sm ${settings.theme === t.value ? 'bg-indigo-600 text-white' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">Lecture</h2>
        <label className="block text-sm">
          Taille du texte : {reader.fontSize}px
          <input type="range" min={14} max={32} value={reader.fontSize} onChange={(e) => updateReader({ fontSize: Number(e.target.value) })} className="mt-1 block w-full accent-indigo-600" />
        </label>
        <label className="block text-sm">
          Vitesse par défaut : {reader.wpm} mots/min
          <input type="range" min={100} max={1000} step={10} value={reader.wpm} onChange={(e) => updateReader({ wpm: Number(e.target.value) })} className="mt-1 block w-full accent-indigo-600" />
        </label>
      </section>
    </div>
  )
}
