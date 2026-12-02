import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { useSettings } from '../../store/settingsStore'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'
import { LibraryPanel } from './LibraryPanel'
import { SidePanel } from './SidePanel'
import { ControlsBar } from './ControlsBar'

export const NAV = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/bibliotheque', label: 'Bibliothèque', icon: 'library' },
  { to: '/lecteur', label: 'Lecteur', icon: 'book' },
  { to: '/entrainement', label: 'Entraînement', icon: 'training' },
  { to: '/statistiques', label: 'Statistiques', icon: 'stats' },
  { to: '/reglages', label: 'Réglages', icon: 'settings' },
] as const

const iconBtn = 'rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'

export function AppShell() {
  const { isDark, toggle } = useTheme()
  const showLibrary = useSettings((s) => s.settings.ui.showLibrary)
  const showSidePanel = useSettings((s) => s.settings.ui.showSidePanel)
  const toggleLibrary = useSettings((s) => s.toggleLibrary)
  const toggleSidePanel = useSettings((s) => s.toggleSidePanel)
  const [libOpen, setLibOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-950">
      {/* En-tête */}
      <header className="flex items-center gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <button className={`${iconBtn} lg:hidden`} onClick={() => setLibOpen(true)} aria-label="Ouvrir la bibliothèque">
          <Icon name="library" />
        </button>
        <button className={`${iconBtn} hidden lg:block`} onClick={toggleLibrary} aria-label="Afficher/masquer la bibliothèque">
          <Icon name="library" />
        </button>
        <span className="mr-2 font-bold text-indigo-600 dark:text-indigo-400">ReadMaster</span>
        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Navigation principale">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex-1 md:hidden" />
        <button className={iconBtn} onClick={toggle} aria-label="Basculer le thème clair/sombre">
          <Icon name={isDark ? 'sun' : 'moon'} />
        </button>
        <button className={`${iconBtn} lg:hidden`} onClick={() => setPanelOpen(true)} aria-label="Ouvrir le panneau">
          <Icon name="panel" />
        </button>
        <button className={`${iconBtn} hidden lg:block`} onClick={toggleSidePanel} aria-label="Afficher/masquer le panneau">
          <Icon name="panel" />
        </button>
      </header>

      {/* Corps : 3 colonnes sur desktop, colonne centrale seule sur mobile */}
      <div className="flex min-h-0 flex-1">
        {showLibrary && (
          <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 lg:block">
            <LibraryPanel />
          </aside>
        )}
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
        {showSidePanel && (
          <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 lg:block">
            <SidePanel />
          </aside>
        )}
      </div>

      <ControlsBar />

      {/* Navigation mobile (les 6 routes) */}
      <nav className="grid grid-cols-6 border-t border-slate-200 bg-white md:hidden dark:border-slate-800 dark:bg-slate-900" aria-label="Navigation mobile">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-1.5 text-[10px] ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'
              }`
            }
          >
            <Icon name={n.icon} className="h-5 w-5" />
            <span className="max-w-full truncate">{n.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Tiroirs mobiles */}
      <Drawer open={libOpen} onClose={() => setLibOpen(false)} side="left" title="Bibliothèque">
        <LibraryPanel onNavigate={() => setLibOpen(false)} />
      </Drawer>
      <Drawer open={panelOpen} onClose={() => setPanelOpen(false)} side="right" title="Panneau">
        <SidePanel />
      </Drawer>
    </div>
  )
}
