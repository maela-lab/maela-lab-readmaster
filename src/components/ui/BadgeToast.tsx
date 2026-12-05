import { useState, useEffect } from 'react'
import type { BadgeNotification } from '../../services/gamification'

/**
 * Notification toast discrète pour les badges débloqués.
 * S'affiche en haut à droite, disparaît après 4 secondes.
 */
export function BadgeToast({
  notification,
  onDone,
}: {
  notification: BadgeNotification
  onDone: () => void
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Entrée
    requestAnimationFrame(() => setVisible(true))
    const timer = setTimeout(() => {
      setVisible(false)
      setTimeout(onDone, 300) // attendre la fin de l'animation
    }, 4000)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3 shadow-lg transition-all duration-300 dark:border-amber-700/50 dark:bg-slate-800 ${
        visible
          ? 'translate-y-0 opacity-100'
          : '-translate-y-2 opacity-0'
      }`}
    >
      <span className="text-3xl">{notification.badge.icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
          Badge débloqué !
        </p>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          {notification.badge.name}
        </p>
        <p className="text-[10px] text-slate-500">
          {notification.badge.description} · +{notification.xpGained} XP
        </p>
      </div>
    </div>
  )
}

/**
 * Container de toasts : empile les notifications de badges.
 * À placer une seule fois dans le layout (AppShell).
 */
export function BadgeToastContainer({
  notifications,
  onClear,
}: {
  notifications: BadgeNotification[]
  onClear: () => void
}) {
  const [queue, setQueue] = useState<BadgeNotification[]>([])

  useEffect(() => {
    if (notifications.length > 0) {
      setQueue((q) => [...q, ...notifications])
      onClear()
    }
  }, [notifications, onClear])

  const handleDone = () => {
    setQueue((q) => q.slice(1))
  }

  if (queue.length === 0) return null

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex flex-col gap-2" role="status" aria-live="polite" aria-label="Notifications de badges">
      {queue.slice(0, 3).map((n, i) => (
        <BadgeToast
          key={`${n.badge.id}-${i}`}
          notification={n}
          onDone={handleDone}
        />
      ))}
    </div>
  )
}
