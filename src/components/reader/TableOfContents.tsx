import type { Chapter } from '../../types'
import { Icon } from '../ui/Icon'

interface Props {
  chapters: Chapter[]
  currentChapterId?: string
  onSelect: (chapterId: string) => void
}

/**
 * Table des matières du document.
 * Affiche les chapitres avec le chapitre courant surligné.
 */
export function TableOfContents({ chapters, currentChapterId, onSelect }: Props) {
  if (chapters.length === 0) {
    return (
      <p className="px-4 py-3 text-sm text-slate-500">
        Aucun chapitre détecté dans ce document.
      </p>
    )
  }

  return (
    <nav aria-label="Table des matières">
      <ul className="space-y-0.5">
        {chapters.map((ch) => {
          const active = ch.id === currentChapterId
          return (
            <li key={ch.id}>
              <button
                onClick={() => onSelect(ch.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
                aria-current={active ? 'location' : undefined}
              >
                <Icon name="chevronRight" className="h-3.5 w-3.5 shrink-0 opacity-50" />
                <span className="truncate">{ch.title}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
