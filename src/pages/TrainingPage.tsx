import { useState } from 'react'
import { PageHeader } from '../components/ui/PageHeader'
import SchulteTable from '../components/training/SchulteTable'
import FlashExercise from '../components/training/FlashExercise'
import PeripheralExercise from '../components/training/PeripheralExercise'
import DetectionExercise from '../components/training/DetectionExercise'
import AntiRegressionExercise from '../components/training/AntiRegressionExercise'

type Tab = 'schulte' | 'flash' | 'peripheral' | 'detection' | 'anti-regression'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'schulte',          label: 'Schulte',         icon: '🔢' },
  { id: 'flash',            label: 'Flash',            icon: '⚡' },
  { id: 'peripheral',       label: 'Périphérique',     icon: '👁' },
  { id: 'detection',        label: 'Détection',        icon: '🎯' },
  { id: 'anti-regression',  label: 'Anti-régression',  icon: '🚫' },
]

export default function TrainingPage() {
  const [tab, setTab] = useState<Tab>('schulte')

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <PageHeader
        title="Entraînement"
        subtitle="Exercices visuels pour améliorer votre empan et votre vitesse de lecture."
      />

      {/* Onglets */}
      <nav className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition ${
              tab === t.id
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <span>{t.icon}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Contenu de l'onglet */}
      {tab === 'schulte' && <SchulteTable />}
      {tab === 'flash' && <FlashExercise />}
      {tab === 'peripheral' && <PeripheralExercise />}
      {tab === 'detection' && <DetectionExercise />}
      {tab === 'anti-regression' && <AntiRegressionExercise />}
    </div>
  )
}
