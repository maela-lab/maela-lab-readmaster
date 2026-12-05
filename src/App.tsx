import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { useSettings } from './store/settingsStore'
import HomePage from './pages/HomePage'
import LibraryPage from './pages/LibraryPage'
import ReaderPage from './pages/ReaderPage'
import TrainingPage from './pages/TrainingPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'
import SpeedTestPage from './pages/SpeedTestPage'
import OnboardingPage from './pages/OnboardingPage'
import DailySessionPage from './pages/DailySessionPage'
import FlashcardsPage from './pages/FlashcardsPage'
import GamificationPage from './pages/GamificationPage'

export default function App() {
  const init = useSettings((s) => s.init)
  const loaded = useSettings((s) => s.loaded)
  const onboardingDone = useSettings((s) => s.settings.onboardingDone)
  useEffect(() => {
    void init()
  }, [init])

  if (!loaded) return <div className="grid h-full place-items-center text-slate-500">Chargement…</div>

  return (
    <Routes>
      {/* Onboarding (plein écran, sans AppShell) */}
      <Route path="onboarding" element={<OnboardingPage />} />

      <Route element={<OnboardingGuard done={onboardingDone} />}>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="bibliotheque" element={<LibraryPage />} />
          <Route path="lecteur" element={<ReaderPage />} />
          <Route path="lecteur/:id" element={<ReaderPage />} />
          <Route path="test-vitesse" element={<SpeedTestPage />} />
          <Route path="entrainement" element={<TrainingPage />} />
          <Route path="seance" element={<DailySessionPage />} />
          <Route path="flashcards" element={<FlashcardsPage />} />
          <Route path="succes" element={<GamificationPage />} />
          <Route path="statistiques" element={<StatsPage />} />
          <Route path="reglages" element={<SettingsPage />} />
          <Route path="*" element={<p className="p-6">Page introuvable.</p>} />
        </Route>
      </Route>
    </Routes>
  )
}

/** Redirige vers /onboarding si l'utilisateur n'a pas terminé l'onboarding. */
function OnboardingGuard({ done }: { done: boolean }) {
  const location = useLocation()
  // Laisser passer le test de vitesse (peut venir de l'onboarding)
  if (!done && !location.pathname.startsWith('/test-vitesse')) {
    return <Navigate to="/onboarding" replace />
  }
  return <Outlet />
}
