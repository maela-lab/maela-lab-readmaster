import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Document, ReadabilityLevel } from '../../types'
import { deleteDocument, toggleFavorite } from '../../services/documents'
import { LEVEL_LABEL } from '../../utils/readability'
import { formatBytes, formatDuration } from '../../utils/text'
import { Icon } from '../ui/Icon'

const LEVEL_STYLE: Record<ReadabilityLevel, string> = {
  'very-easy': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  easy: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  'fairly-easy': 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300',
  standard: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  'fairly-hard': 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  hard: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  'very-hard': 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
}

const FORMAT_LABEL: Record<Document['format'], string> = {
  txt: 'TXT', md: 'MD', html: 'HTML', epub: 'EPUB', pdf: 'PDF', docx: 'DOCX', paste: 'Collé', url: 'Web',
}

export function DocumentCard({ doc }: { doc: Document }) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string>()
  const r = doc.readability

  const remove = async () => {
    try {
      await deleteDocument(doc.id!)
    } catch {
      setError('Suppression impossible. Réessayez.')
      setConfirming(false)
    }
  }

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {FORMAT_LABEL[doc.format]}
          </span>
          <Link to={`/lecteur/${doc.id}`} className="mt-1 block truncate font-semibold hover:text-indigo-600 dark:hover:text-indigo-400" title={doc.title}>
            {doc.title}
          </Link>
          {doc.author && <p className="truncate text-sm text-slate-500">{doc.author}</p>}
        </div>
        <button onClick={() => toggleFavorite(doc.id!)} aria-label={doc.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} className={doc.favorite ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'}>
          <Icon name="star" />
        </button>
      </header>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        <dt className="text-slate-500">Mots</dt>
        <dd className="text-right tabular-nums">{doc.wordCount.toLocaleString('fr-FR')}</dd>
        <dt className="text-slate-500">Lecture (230 mots/min)</dt>
        <dd className="text-right tabular-nums">{formatDuration(doc.estimatedMinutes)}</dd>
        <dt className="text-slate-500">Structure</dt>
        <dd className="text-right tabular-nums">
          {doc.chapters.length > 0 && `${doc.chapters.length} chap. · `}
          {doc.pages.length} p. · {doc.paragraphStarts.length} §
        </dd>
        <dt className="text-slate-500">Difficulté</dt>
        <dd className="text-right">
          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[r.level]}`} title={`Indice Kandel-Moles : ${r.score}/100 · ${r.avgSentenceLength} mots/phrase · ${r.avgSyllablesPerWord} syll./mot`}>
            {LEVEL_LABEL[r.level]} · {r.score}
          </span>
        </dd>
      </dl>

      {doc.importWarnings?.map((w) => (
        <p key={w} className="mt-2 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">⚠ {w}</p>
      ))}
      {error && <p className="mt-2 text-xs text-red-600" role="alert">{error}</p>}

      <div className="mt-3 h-1.5 overflow-hidden rounded bg-slate-200 dark:bg-slate-700" aria-label={`Progression ${Math.round(doc.progress * 100)} %`}>
        <div className="h-full bg-indigo-500" style={{ width: `${doc.progress * 100}%` }} />
      </div>

      <footer className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>
          {new Date(doc.addedAt).toLocaleDateString('fr-FR')}
          {doc.fileSize ? ` · ${formatBytes(doc.fileSize)}` : ''}
        </span>
        {confirming ? (
          <span className="flex items-center gap-2">
            Supprimer ?
            <button onClick={remove} className="font-semibold text-red-600 hover:underline">Oui</button>
            <button onClick={() => setConfirming(false)} className="hover:underline">Non</button>
          </span>
        ) : (
          <button onClick={() => setConfirming(true)} className="hover:text-red-600" aria-label={`Supprimer ${doc.title}`}>
            Supprimer
          </button>
        )}
      </footer>
    </article>
  )
}
