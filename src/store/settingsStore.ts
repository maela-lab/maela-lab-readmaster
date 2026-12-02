import { create } from 'zustand'
import type { Settings, ThemeMode } from '../types'
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../services/db'

interface SettingsState {
  settings: Settings
  loaded: boolean
  init: () => Promise<void>
  update: (patch: Partial<Settings>) => Promise<void>
  updateReader: (patch: Partial<Settings['reader']>) => Promise<void>
  setTheme: (theme: ThemeMode) => Promise<void>
  toggleLibrary: () => Promise<void>
  toggleSidePanel: () => Promise<void>
}

export const useSettings = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  init: async () => {
    const settings = await loadSettings()
    set({ settings, loaded: true })
  },

  update: async (patch) => {
    const next = { ...get().settings, ...patch }
    set({ settings: next })
    await saveSettings(next)
  },

  updateReader: async (patch) => {
    const s = get().settings
    await get().update({ reader: { ...s.reader, ...patch } })
  },

  setTheme: async (theme) => {
    try {
      localStorage.setItem('rm-theme', theme) // lu par le script anti-flash d'index.html
    } catch {
      /* stockage indisponible : on ignore */
    }
    await get().update({ theme })
  },

  toggleLibrary: async () => {
    const s = get().settings
    await get().update({ ui: { ...s.ui, showLibrary: !s.ui.showLibrary } })
  },

  toggleSidePanel: async () => {
    const s = get().settings
    await get().update({ ui: { ...s.ui, showSidePanel: !s.ui.showSidePanel } })
  },
}))
