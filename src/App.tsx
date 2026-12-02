import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { useSettings } from './store/settingsStore'
import HomePage from './pages/HomePage'
import LibraryPage from './pages/LibraryPage'
import ReaderPage from './pages/ReaderPage'
import TrainingPage from './pages/TrainingPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  const init = useSettings((s) => s.init)
  const loaded = useSettings((s) => s.loaded)
  useEffect(() => {
    void init()
  }, [init])

  if (!loaded) return <div className="grid h-full place-items-center text-slate-500">Chargement…</div>

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="bibliotheque" element={<LibraryPage />} />
        <Route path="lecteur" element={<ReaderPage />} />
        <Route path="lecteur/:id" element={<ReaderPage />} />
        <Route path="entrainement" element={<TrainingPage />} />
        <Route path="statistiques" element={<StatsPage />} />
        <Route path="reglages" element={<SettingsPage />} />
        <Route path="*" element={<p className="p-6">Page introuvable.</p>} />
      </Route>
    </Routes>
  )
}
