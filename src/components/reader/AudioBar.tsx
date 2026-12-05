/**
 * Barre de contrôle audio pour le mode Écouter.
 * Affichée en bas du lecteur quand le mode est « listen ».
 */
import { Icon } from '../ui/Icon'
import type { TtsStatus } from '../../hooks/useSpeechSynthesis'

export interface AudioBarProps {
  status: TtsStatus
  rate: number
  volume: number
  voiceName: string
  voices: SpeechSynthesisVoice[]
  onPlay: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onRateChange: (rate: number) => void
  onVolumeChange: (volume: number) => void
  onVoiceChange: (name: string) => void
  /** Lire le paragraphe courant (optionnel). */
  onPlayParagraph?: () => void
}

const RATE_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]

export function AudioBar({
  status,
  rate,
  volume,
  voiceName,
  voices,
  onPlay,
  onPause,
  onResume,
  onStop,
  onRateChange,
  onVolumeChange,
  onVoiceChange,
  onPlayParagraph,
}: AudioBarProps) {
  const isActive = status !== 'idle'
  const btn = 'rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30'

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-blue-200 bg-blue-50 px-4 py-2 dark:border-blue-800 dark:bg-blue-950">
      {/* Contrôles lecture */}
      <div className="flex items-center gap-1">
        {!isActive ? (
          <button
            onClick={onPlay}
            className="rounded-full bg-blue-600 p-2 text-white hover:bg-blue-500"
            aria-label="Écouter"
            title="Écouter la page"
          >
            <Icon name="play" className="h-5 w-5" />
          </button>
        ) : status === 'speaking' ? (
          <button
            onClick={onPause}
            className="rounded-full bg-blue-600 p-2 text-white hover:bg-blue-500"
            aria-label="Pause"
          >
            <Icon name="pause" className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={onResume}
            className="rounded-full bg-blue-600 p-2 text-white hover:bg-blue-500"
            aria-label="Reprendre"
          >
            <Icon name="play" className="h-5 w-5" />
          </button>
        )}

        <button
          className={btn}
          onClick={onStop}
          disabled={!isActive}
          aria-label="Arrêter"
        >
          <Icon name="stop" className="h-4 w-4" />
        </button>

        {onPlayParagraph && (
          <button
            className={`${btn} text-xs font-medium text-blue-700 dark:text-blue-300`}
            onClick={onPlayParagraph}
            title="Lire le paragraphe courant"
          >
            ¶
          </button>
        )}
      </div>

      {/* Vitesse */}
      <div className="flex items-center gap-1.5">
        <label className="text-xs font-medium text-blue-700 dark:text-blue-300">Vitesse</label>
        <select
          value={rate}
          onChange={(e) => onRateChange(Number(e.target.value))}
          className="rounded border border-blue-200 bg-white px-1.5 py-0.5 text-xs dark:border-blue-700 dark:bg-blue-900 dark:text-blue-200"
        >
          {RATE_PRESETS.map((r) => (
            <option key={r} value={r}>
              {r}x
            </option>
          ))}
        </select>
      </div>

      {/* Volume */}
      <div className="flex items-center gap-1.5">
        <Icon name="volume" className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          className="w-16 accent-blue-600"
          aria-label="Volume"
        />
      </div>

      {/* Voix */}
      {voices.length > 1 && (
        <div className="flex items-center gap-1.5">
          <label className="text-xs font-medium text-blue-700 dark:text-blue-300">Voix</label>
          <select
            value={voiceName}
            onChange={(e) => onVoiceChange(e.target.value)}
            className="max-w-[150px] truncate rounded border border-blue-200 bg-white px-1.5 py-0.5 text-xs dark:border-blue-700 dark:bg-blue-900 dark:text-blue-200"
          >
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Indicateur statut */}
      <span className="ml-auto text-xs font-medium text-blue-600 dark:text-blue-400">
        {status === 'speaking' && '🔊 Lecture en cours'}
        {status === 'paused' && '⏸ En pause'}
        {status === 'idle' && '🎧 Mode Écouter'}
      </span>
    </div>
  )
}
