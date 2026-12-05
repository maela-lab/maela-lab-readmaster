import { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { Icon } from '../components/ui/Icon'
import { useSettings } from '../store/settingsStore'
import { downloadBackup, importFromFile, getDataStats, type DataStats, type ImportMode } from '../services/backup'
import { testGeminiKey, clearAICache, getAICacheCount } from '../services/ai'
import type { LearningGoal, LearningPreference, ThemeMode } from '../types'

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'system', label: 'Système' },
]

const PREFERENCE_OPTIONS: { value: LearningPreference; label: string }[] = [
  { value: 'read', label: '📖 Lire' },
  { value: 'listen', label: '🎧 Écouter' },
  { value: 'listen-read', label: '📖🎧 Lire + Écouter' },
  { value: 'read-aloud', label: '🎤 Lire à voix haute' },
  { value: 'auto', label: '🤖 Automatique' },
]

const GOAL_OPTIONS: { value: LearningGoal; label: string }[] = [
  { value: 'speed', label: '⚡ Lire plus vite' },
  { value: 'comprehension', label: '🧠 Mieux comprendre' },
  { value: 'memorize', label: '💡 Mieux mémoriser' },
  { value: 'fatigue', label: '👁️ Réduire la fatigue' },
  { value: 'general', label: '🎯 Amélioration générale' },
]

/** Noms français des tables pour l'affichage. */
const TABLE_LABELS: Record<string, string> = {
  settings: 'Réglages',
  documents: 'Documents',
  positions: 'Positions de lecture',
  sessions: 'Sessions',
  speedTests: 'Tests de vitesse',
  schulteResults: 'Tables de Schulte',
  visualExercises: 'Exercices visuels',
  adaptivePrograms: 'Programmes adaptatifs',
  dailySessions: 'Séances quotidiennes',
  flashcards: 'Flashcards',
  userNotes: 'Notes',
  studySessions: 'Sessions d\'étude',
  gamification: 'Gamification',
  aiCache: 'Cache IA',
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const { settings, setTheme, updateReader, updateAI, update, init } = useSettings()
  const { reader } = settings

  const btnBase = 'rounded-lg px-3 py-1.5 text-sm transition-colors'
  const btnActive = 'bg-indigo-600 text-white'
  const btnInactive = 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'

  // ---- Sauvegarde ----
  const fileRef = useRef<HTMLInputElement>(null)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importMode, setImportMode] = useState<ImportMode>('replace')
  const [stats, setStats] = useState<DataStats | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleExport = useCallback(async () => {
    setExporting(true)
    setMessage(null)
    try {
      await downloadBackup()
      setMessage({ type: 'success', text: 'Sauvegarde exportée avec succès.' })
    } catch (err) {
      setMessage({ type: 'error', text: `Erreur : ${err instanceof Error ? err.message : String(err)}` })
    } finally {
      setExporting(false)
    }
  }, [])

  const handleImport = useCallback(
    async (file: File) => {
      setImporting(true)
      setMessage(null)
      try {
        const result = await importFromFile(file, importMode)
        if (result.success) {
          setMessage({
            type: 'success',
            text: `Import réussi : ${result.totalRecords} enregistrements dans ${result.tablesImported.length} tables.`,
          })
          // Recharger les settings après import
          await init()
        } else {
          setMessage({
            type: 'error',
            text: `Import partiel. Erreurs : ${result.errors.join(', ')}`,
          })
        }
      } catch (err) {
        setMessage({ type: 'error', text: `Erreur : ${err instanceof Error ? err.message : String(err)}` })
      } finally {
        setImporting(false)
        if (fileRef.current) fileRef.current.value = ''
      }
    },
    [importMode, init],
  )

  const loadStats = useCallback(async () => {
    setStats(await getDataStats())
  }, [])

  // ---- PWA install ----
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null)

  // Écouter l'événement beforeinstallprompt (une seule fois)
  useState(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  })

  const handleInstall = useCallback(async () => {
    if (!installPrompt) return
    // deno-lint-ignore no-explicit-any
    const prompt = installPrompt as any
    prompt.prompt()
    await prompt.userChoice
    setInstallPrompt(null)
  }, [installPrompt])

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-6">
      <PageHeader title="Réglages" />

      {/* ---- Apprentissage (Module 0) ---- */}
      <section className="space-y-4">
        <h2 className="font-semibold text-slate-900 dark:text-white">Apprentissage</h2>

        {/* Préférence */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Préférence d'apprentissage
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PREFERENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => update({ learningPreference: opt.value })}
                className={`${btnBase} ${settings.learningPreference === opt.value ? btnActive : btnInactive}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Objectif */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Objectif principal
          </label>
          <div className="flex flex-wrap gap-1.5">
            {GOAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => update({ learningGoal: opt.value })}
                className={`${btnBase} ${settings.learningGoal === opt.value ? btnActive : btnInactive}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sélecteur de mode à l'ouverture */}
        <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={settings.showModeChooser}
            onChange={(e) => update({ showModeChooser: e.target.checked })}
            className="rounded accent-indigo-600"
          />
          Proposer le choix du mode à l'ouverture d'un document
        </label>

        {/* Relancer l'onboarding */}
        <button
          onClick={() => {
            update({ onboardingDone: false })
            navigate('/onboarding')
          }}
          className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Relancer l'assistant de configuration →
        </button>
      </section>

      {/* ---- Thème ---- */}
      <section>
        <h2 className="mb-2 font-semibold text-slate-900 dark:text-white">Thème</h2>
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

      {/* ---- Lecture ---- */}
      <section className="space-y-3">
        <h2 className="font-semibold text-slate-900 dark:text-white">Lecture</h2>
        <label className="block text-sm">
          Taille du texte : {reader.fontSize}px
          <input type="range" min={14} max={32} value={reader.fontSize} onChange={(e) => updateReader({ fontSize: Number(e.target.value) })} className="mt-1 block w-full accent-indigo-600" />
        </label>
        <label className="block text-sm">
          Vitesse par défaut : {reader.wpm} mots/min
          <input type="range" min={100} max={1000} step={10} value={reader.wpm} onChange={(e) => updateReader({ wpm: Number(e.target.value) })} className="mt-1 block w-full accent-indigo-600" />
        </label>
      </section>

      {/* ---- Installation PWA ---- */}
      {installPrompt && (
        <section className="rounded-xl border-2 border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-950">
          <h2 className="mb-2 flex items-center gap-2 font-semibold text-indigo-700 dark:text-indigo-300">
            <Icon name="download" className="h-5 w-5" />
            Installer ReadMaster
          </h2>
          <p className="mb-3 text-sm text-indigo-600 dark:text-indigo-400">
            Installez ReadMaster comme application sur votre appareil pour un accès rapide et un fonctionnement hors ligne complet.
          </p>
          <button
            onClick={handleInstall}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            Installer l'application
          </button>
        </section>
      )}

      {/* ---- Sauvegarde et restauration ---- */}
      <section className="space-y-4">
        <h2 className="font-semibold text-slate-900 dark:text-white">Sauvegarde et restauration</h2>
        <p className="text-sm text-slate-500">
          Exportez toutes vos données (documents, sessions, flashcards, statistiques…) en un fichier JSON. Vous pouvez ensuite importer ce fichier pour restaurer vos données sur un autre appareil ou après une réinstallation.
        </p>

        {/* Export */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
          >
            <Icon name="download" className="h-4 w-4" />
            {exporting ? 'Export en cours…' : 'Exporter les données'}
          </button>

          <button
            onClick={loadStats}
            className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Voir les statistiques de données
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
            <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              {stats.totalRecords} enregistrements au total
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
              {stats.tables
                .filter((t) => t.count > 0)
                .map((t) => (
                  <div key={t.name} className="flex justify-between">
                    <span>{TABLE_LABELS[t.name] || t.name}</span>
                    <span className="tabular-nums">{t.count}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Import */}
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Importer une sauvegarde
          </h3>

          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-500">Mode :</label>
            <label className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="radio"
                name="importMode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-indigo-600"
              />
              Remplacer
            </label>
            <label className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="radio"
                name="importMode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="accent-indigo-600"
              />
              Fusionner
            </label>
          </div>

          <p className="text-xs text-slate-500">
            {importMode === 'replace'
              ? '⚠️ Les données existantes seront effacées et remplacées par la sauvegarde.'
              : 'Les données de la sauvegarde seront ajoutées aux données existantes (upsert par clé).'}
          </p>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleImport(file)
            }}
          />

          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="flex items-center gap-2 rounded-lg border border-indigo-300 bg-white px-4 py-2 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-700 dark:bg-slate-800 dark:text-indigo-400 dark:hover:bg-slate-700"
          >
            <Icon name="download" className="h-4 w-4 rotate-180" />
            {importing ? 'Import en cours…' : 'Choisir un fichier JSON'}
          </button>
        </div>

        {/* Message de résultat */}
        {message && (
          <div
            role="alert"
            className={`rounded-lg px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'border border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300'
                : 'border border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300'
            }`}
          >
            {message.text}
          </div>
        )}
      </section>

      {/* ---- IA ---- */}
      <AISettingsSection
        geminiApiKey={settings.ai.geminiApiKey}
        onKeyChange={(key) => updateAI({ geminiApiKey: key })}
        onClearKey={() => updateAI({ geminiApiKey: '', privacyAccepted: false })}
      />

      {/* ---- Infos app ---- */}
      <section className="space-y-2 text-sm text-slate-500">
        <h2 className="font-semibold text-slate-900 dark:text-white">À propos</h2>
        <p>ReadMaster — Application de lecture rapide, compréhension et mémorisation.</p>
        <p>100 % gratuite, open source, sans API payante.</p>
        <p>Fonctionne hors ligne grâce au service worker.</p>
        <p className="text-xs">Données stockées localement dans IndexedDB.</p>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sous-composant : Réglages IA                                        */
/* ------------------------------------------------------------------ */

function AISettingsSection({
  geminiApiKey,
  onKeyChange,
  onClearKey,
}: {
  geminiApiKey: string
  onKeyChange: (key: string) => void
  onClearKey: () => void
}) {
  const [keyInput, setKeyInput] = useState(geminiApiKey)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)
  const [cacheCount, setCacheCount] = useState<number | null>(null)
  const [clearingCache, setClearingCache] = useState(false)

  const handleTestKey = useCallback(async () => {
    if (!keyInput.trim()) return
    setTesting(true)
    setTestResult(null)
    try {
      const ok = await testGeminiKey(keyInput.trim())
      setTestResult(ok ? 'success' : 'error')
      if (ok) onKeyChange(keyInput.trim())
    } catch {
      setTestResult('error')
    } finally {
      setTesting(false)
    }
  }, [keyInput, onKeyChange])

  const handleLoadCacheCount = useCallback(async () => {
    const count = await getAICacheCount()
    setCacheCount(count)
  }, [])

  const handleClearCache = useCallback(async () => {
    setClearingCache(true)
    await clearAICache()
    setCacheCount(0)
    setClearingCache(false)
  }, [])

  // Charger le compteur de cache au montage
  useState(() => { handleLoadCacheCount() })

  return (
    <section className="space-y-4">
      <h2 className="font-semibold text-slate-900 dark:text-white">Intelligence artificielle</h2>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Clé API Google Gemini</p>
        <p className="mt-1 text-xs text-slate-500">
          Obtenez une clé gratuite sur{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline dark:text-indigo-400">
            Google AI Studio
          </a>.
          La clé reste stockée localement dans votre navigateur.
        </p>

        <div className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => { setKeyInput(e.target.value); setTestResult(null) }}
              placeholder="AIza..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-10 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              title={showKey ? 'Masquer' : 'Afficher'}
            >
              <Icon name={showKey ? 'eye' : 'contrast'} className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={handleTestKey}
            disabled={testing || !keyInput.trim()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {testing ? '…' : 'Tester'}
          </button>
        </div>

        {testResult === 'success' && (
          <p className="mt-2 text-xs text-green-600 dark:text-green-400">✓ Clé valide ! Gemini est activé.</p>
        )}
        {testResult === 'error' && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">✗ Clé invalide ou quota dépassé.</p>
        )}

        {geminiApiKey && (
          <button
            onClick={() => { onClearKey(); setKeyInput(''); setTestResult(null) }}
            className="mt-2 text-xs text-red-600 hover:underline dark:text-red-400"
          >
            Supprimer la clé
          </button>
        )}
      </div>

      {/* Cache IA */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Cache IA</p>
            <p className="text-xs text-slate-500">
              {cacheCount !== null ? `${cacheCount} résultat(s) en cache` : 'Chargement…'}
            </p>
          </div>
          <button
            onClick={handleClearCache}
            disabled={clearingCache || cacheCount === 0}
            className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-200 disabled:opacity-50 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
          >
            {clearingCache ? '…' : 'Vider le cache'}
          </button>
        </div>
      </div>

      {/* Info confidentialité */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
        <p className="text-xs text-amber-800 dark:text-amber-300">
          <strong>Confidentialité :</strong> avec la clé Gemini, le texte est envoyé à Google et peut être utilisé pour améliorer leurs modèles. Sans clé, l'IA intégrée de Chrome est utilisée (données locales) ou les algorithmes locaux de ReadMaster.
        </p>
      </div>
    </section>
  )
}
