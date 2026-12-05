import { useCallback, useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Area, AreaChart,
} from 'recharts'
import { PageHeader } from '../components/ui/PageHeader'
import { Icon } from '../components/ui/Icon'
import type { DailyStat, StatsSummary } from '../types'
import { getDailyStats, getStatsSummary, getEffectiveWpmHistory, getLatestEffectiveWpm } from '../services/stats'

/* ------------------------------------------------------------------ */
/* Composant métrique                                                  */
/* ------------------------------------------------------------------ */

function MetricCard({
  label,
  value,
  unit,
  accent = false,
  icon,
}: {
  label: string
  value: string | number
  unit?: string
  accent?: boolean
  icon?: string
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        accent
          ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-950'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        {icon && <Icon name={icon} className="h-4 w-4" />}
        {label}
      </div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${accent ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Composant streak                                                    */
/* ------------------------------------------------------------------ */

function StreakBadge({ current, longest }: { current: number; longest: number }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950">
      <div className="text-3xl">🔥</div>
      <div>
        <div className="text-lg font-bold text-amber-700 dark:text-amber-400">
          {current} jour{current > 1 ? 's' : ''} consécutif{current > 1 ? 's' : ''}
        </div>
        <div className="text-xs text-amber-600 dark:text-amber-500">
          Record : {longest} jour{longest > 1 ? 's' : ''}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tooltip Recharts                                                    */
/* ------------------------------------------------------------------ */

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800">
      <p className="font-medium text-slate-600 dark:text-slate-300">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name} : <span className="font-bold">{typeof p.value === 'number' ? Math.round(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page principale                                                     */
/* ------------------------------------------------------------------ */

type Period = 7 | 14 | 30 | 90

export default function StatsPage() {
  const [summary, setSummary] = useState<StatsSummary | null>(null)
  const [daily, setDaily] = useState<DailyStat[]>([])
  const [effectiveHistory, setEffectiveHistory] = useState<{ date: string; effectiveWpm: number }[]>([])
  const [latestEffective, setLatestEffective] = useState<number | undefined>()
  const [period, setPeriod] = useState<Period>(30)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const [s, d, eh, le] = await Promise.all([
      getStatsSummary(),
      getDailyStats(period),
      getEffectiveWpmHistory(),
      getLatestEffectiveWpm(),
    ])
    setSummary(s)
    setDaily(d)
    setEffectiveHistory(eh)
    setLatestEffective(le)
    setLoading(false)
  }, [period])

  useEffect(() => {
    void load()
  }, [load])

  if (loading || !summary) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <PageHeader title="Tableau de bord" subtitle="Chargement…" />
      </div>
    )
  }

  const hasData = summary.totalSessions > 0
  const formatDate = (d: string) => {
    const parts = d.split('-')
    return `${parts[2]}/${parts[1]}`
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <PageHeader
        title="Tableau de bord"
        subtitle="Suivez votre progression en lecture rapide."
      />

      {/* Métriques principales */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <MetricCard
          label="Vitesse effective"
          value={latestEffective ?? '—'}
          unit={latestEffective ? 'MPM' : ''}
          accent
          icon="speed"
        />
        <MetricCard
          label="Vitesse moyenne"
          value={hasData ? summary.avgWpm : '—'}
          unit={hasData ? 'MPM' : ''}
          icon="speed"
        />
        <MetricCard
          label="Meilleure vitesse"
          value={hasData ? summary.bestWpm : '—'}
          unit={hasData ? 'MPM' : ''}
          icon="training"
        />
        <MetricCard
          label="Compréhension moy."
          value={summary.avgComprehension != null ? `${Math.round(summary.avgComprehension * 100)}` : '—'}
          unit={summary.avgComprehension != null ? '%' : ''}
          icon="check"
        />
        <MetricCard
          label="Mots lus"
          value={hasData ? summary.totalWords.toLocaleString('fr-FR') : '0'}
          icon="book"
        />
        <MetricCard
          label="Temps total"
          value={hasData ? formatDuration(summary.totalMinutes) : '0 min'}
          icon="timer"
        />
        <MetricCard
          label="Sessions"
          value={summary.totalSessions}
          icon="stats"
        />
        <MetricCard
          label="Documents terminés"
          value={summary.documentsFinished}
          icon="library"
        />
      </div>

      {/* Streak */}
      {(summary.currentStreakDays > 0 || summary.longestStreakDays > 0) && (
        <StreakBadge current={summary.currentStreakDays} longest={summary.longestStreakDays} />
      )}

      {/* Sélecteur de période */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Période :</span>
        {([7, 14, 30, 90] as Period[]).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`rounded-lg px-3 py-1 text-sm font-medium ${
              period === p
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {p}j
          </button>
        ))}
      </div>

      {!hasData ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-lg font-medium text-slate-500">Aucune donnée pour le moment.</p>
          <p className="mt-1 text-sm text-slate-400">
            Commencez à lire un document ou passez un test de vitesse pour voir vos statistiques ici.
          </p>
        </div>
      ) : (
        <>
          {/* Courbe de vitesse moyenne (quotidienne) */}
          <ChartSection title="Vitesse moyenne (MPM)" subtitle="Mots par minute, moyenne pondérée par jour">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={daily.filter((d) => d.sessions > 0)} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="gWpm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={formatDate} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="avgWpm"
                  name="Vitesse"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#gWpm)"
                  dot={{ r: 3, fill: '#6366f1' }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* Courbe de mots lus par jour */}
          <ChartSection title="Mots lus par jour" subtitle="Volume de lecture quotidien">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={daily} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="gWords" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={formatDate} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="words"
                  name="Mots"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#gWords)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* Courbe de vitesse effective (tests) */}
          {effectiveHistory.length > 1 && (
            <ChartSection title="Vitesse effective (tests)" subtitle="MPM × compréhension, mesurée via les tests de vitesse">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={effectiveHistory} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={formatDate} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="effectiveWpm"
                    name="Vitesse effective"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#f59e0b' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartSection>
          )}

          {/* Temps de lecture par jour */}
          <ChartSection title="Temps de lecture (min/jour)" subtitle="Minutes de lecture active par jour">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={daily} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="gMin" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={formatDate} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Minutes"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fill="url(#gMin)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartSection>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Composants utilitaires                                              */
/* ------------------------------------------------------------------ */

function ChartSection({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
      {subtitle && <p className="mb-3 text-xs text-slate-500">{subtitle}</p>}
      {children}
    </section>
  )
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}
