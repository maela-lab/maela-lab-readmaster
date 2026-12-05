import { create } from 'zustand'
import {
  getProfile,
  recordEvent,
  type GamificationEvent,
  type BadgeNotification,
} from '../services/gamification'
import type { GamificationProfile } from '../types/types'

interface GamificationState {
  profile: GamificationProfile | null
  /** Notifications de badges en attente d'affichage. */
  pendingNotifications: BadgeNotification[]
  /** Charger le profil depuis la DB. */
  loadProfile: () => Promise<void>
  /** Enregistrer un événement et déclencher les notifications. */
  emit: (event: GamificationEvent) => Promise<void>
  /** Vider les notifications affichées. */
  clearNotifications: () => void
}

export const useGamification = create<GamificationState>((set) => ({
  profile: null,
  pendingNotifications: [],

  loadProfile: async () => {
    const profile = await getProfile()
    set({ profile })
  },

  emit: async (event) => {
    const newBadges = await recordEvent(event)
    const profile = await getProfile()
    set((state) => ({
      profile,
      pendingNotifications: [...state.pendingNotifications, ...newBadges],
    }))
  },

  clearNotifications: () => set({ pendingNotifications: [] }),
}))
