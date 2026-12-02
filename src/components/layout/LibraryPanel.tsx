import { NavLink, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../services/db'
import { Icon } from '../ui/Icon'

export function LibraryPanel({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate()
  const docs = useLiveQuery(() => db.documents.orderBy('updatedAt').reverse().toArray(), [])

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Bibliothèque</h2>
        <button
          onClick={() => { navigate('/bibliotheque?import=1'); onNavigate?.() }}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Importer des documents"
          aria-label="Importer des documents"
        >
          <Icon name="plus" />
        </button>
      </div>
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {docs === undefined && <li className="px-2 text-sm text-slate-500">Chargement…</li>}
        {docs?.length === 0 && (
          <li className="px-2 text-sm text-slate-500">Aucun document. Cliquez sur « + » pour importer.</li>
        )}
        {docs?.map((d) => (
          <li key={d.id}>
            <NavLink
              to={`/lecteur/${d.id}`}
              onClick={onNavigate}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm ${
                  isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`
              }
            >
              <div className="truncate font-medium">{d.title}</div>
              <div className="mt-0.5 flex items-center justify-between text-xs text-slate-500">
                <span>{d.wordCount} mots</span>
                <span>{Math.round(d.progress * 100)} %</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                <div className="h-full bg-indigo-500" style={{ width: `${d.progress * 100}%` }} />
              </div>
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
