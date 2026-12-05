import { useEffect } from 'react'
import { useGamification } from '../store/gamificationStore'
import {
  BADGES,
  BADGE_CATEGORIES,
  xpForLevel,
  levelProgress,
  getLevelTitle,
  badgeProgress,
  type BadgeDefinition,
} from '../services/gamification'

export default function GamificationPage() {
  const profile = useGamification((s) => s.profile)
  const loadProfile = useGamification((s) => s.loadProfile)

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  if (!profile) {
    return <div className="p-6 text-center text-slate-500">Chargement…</div>
  }

  const { unlocked, total } = badgeProgress(profile)
  const unlockedSet = new Set(profile.badges.map((b) => b.badgeId))
  const progress = levelProgress(profile.xp)
  const nextXp = xpForLevel(profile.level + 1)

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      {/* En-tête profil */}
      <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-indigo-50 to-purple-50 p-6 dark:border-slate-700 dark:from-indigo-900/20 dark:to-purple-900/20">
        <div className="flex items-center gap-4">
          {/* Niveau */}
          <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-2xl font-bold text-white shadow-lg">
            {profile.level}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {getLevelTitle(profile.level)}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Niveau {profile.level} · {profile.xp.toLocaleString('fr-FR')} XP
            </p>
            {/* Barre XP */}
            <div className="mt-2">
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <p className="mt-0.5 text-right text-[10px] text-slate-400">
                {nextXp.toLocaleString('fr-FR')} XP pour le niveau {profile.level + 1}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Badges"
          value={`${unlocked}/${total}`}
          icon="🏅"
        />
        <StatCard
          label="Mots lus"
          value={profile.counters.totalWordsRead.toLocaleString('fr-FR')}
          icon="📖"
        />
        <StatCard
          label="Meilleur MPM"
          value={`${profile.counters.bestEffectiveWpm}`}
          icon="⚡"
          sub="effectif"
        />
        <StatCard
          label="Streak"
          value={`${profile.counters.currentStreakDays}j`}
          icon="🔥"
          sub={`record : ${profile.counters.longestStreakDays}j`}
        />
      </div>

      {/* Badges par catégorie */}
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Badges ({unlocked}/{total})
        </h2>

        {BADGE_CATEGORIES.map((cat) => {
          const catBadges = BADGES.filter((b) => b.category === cat.key)
          if (catBadges.length === 0) return null
          return (
            <div key={cat.key}>
              <h3 className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-400">
                {cat.label}
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {catBadges.map((badge) => (
                  <BadgeCard
                    key={badge.id}
                    badge={badge}
                    unlocked={unlockedSet.has(badge.id)}
                    unlockedAt={
                      profile.badges.find((b) => b.badgeId === badge.id)
                        ?.unlockedAt
                    }
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ================================================================ */
/*  Sous-composants                                                   */
/* ================================================================ */

function StatCard({
  label,
  value,
  icon,
  sub,
}: {
  label: string
  value: string
  icon: string
  sub?: string
}) {
  return (
    <div className="rounded-lg border border-slate-200 p-3 text-center dark:border-slate-700">
      <div className="text-xl">{icon}</div>
      <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
      <p className="text-[11px] text-slate-500">{label}</p>
      {sub && <p className="text-[10px] text-slate-400">{sub}</p>}
    </div>
  )
}

function BadgeCard({
  badge,
  unlocked,
  unlockedAt,
}: {
  badge: BadgeDefinition
  unlocked: boolean
  unlockedAt?: number
}) {
  return (
    <div
      className={`rounded-lg border p-3 text-center transition-all ${
        unlocked
          ? 'border-amber-200 bg-amber-50/50 dark:border-amber-700/40 dark:bg-amber-900/10'
          : 'border-slate-200 opacity-40 grayscale dark:border-slate-700'
      }`}
    >
      <div className={`text-2xl ${unlocked ? '' : 'grayscale'}`}>
        {badge.icon}
      </div>
      <p
        className={`mt-1 text-xs font-semibold ${
          unlocked
            ? 'text-slate-900 dark:text-white'
            : 'text-slate-400 dark:text-slate-500'
        }`}
      >
        {badge.name}
      </p>
      <p className="mt-0.5 text-[10px] leading-tight text-slate-500 dark:text-slate-400">
        {badge.description}
      </p>
      {unlocked && unlockedAt && (
        <p className="mt-1 text-[9px] text-amber-600 dark:text-amber-400">
          {new Date(unlockedAt).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>
      )}
    </div>
  )
}
