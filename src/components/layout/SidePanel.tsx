import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../services/db'
import { useReaderStore } from '../../store/readerStore'
import { DisplaySettings } from '../reader/DisplaySettings'
import { TableOfContents } from '../reader/TableOfContents'
import { Icon } from '../ui/Icon'
import { formatDuration } from '../../utils/text'

type Tab = 'toc' | 'settings' | 'info'

/** Panneau de droite : table des matières, réglages d'affichage, infos du document. */
export function SidePanel() {
  const activeDocId = useReaderStore((s) => s.activeDocId)
  const chapters = useReaderStore((s) => s.chapters)
  const currentChapter = useReaderStore((s) => s.currentChapter)
  const goToChapter = useReaderStore((s) => s.goToChapter)
  const doc = useLiveQuery(() => (activeDocId ? db.documents.get(activeDocId) : undefined), [activeDocId])
  const [tab, setTab] = useState<Tab>('toc')

  const tabs: { key: Tab; label: string; iconName: string }[] = [
    { key: 'toc', label: 'Sommaire', iconName: 'library' },
    { key: 'settings', label: 'Affichage', iconName: 'type' },
    { key: 'info', label: 'Infos', iconName: 'book' },
  ]

  return (
    <div className="flex h-full flex-col">
      {/* Onglets */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex flex-1 items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-medium transition-colors ${
              tab === t.key
                ? 'border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Icon name={t.iconName as 'library' | 'type' | 'book'} className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Contenu */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'toc' && (
          chapters.length > 0 ? (
            <TableOfContents
              chapters={chapters}
              currentChapterId={currentChapter?.id}
              onSelect={goToChapter}
            />
          ) : (
            <p className="p-2 text-sm text-slate-500">
              {activeDocId
                ? 'Aucun chapitre détecté dans ce document.'
                : 'Ouvrez un document pour voir sa table des matières.'}
            </p>
          )
        )}
        {tab === 'settings' && <DisplaySettings />}
        {tab === 'info' && (
          doc ? (
            <div className="space-y-3 text-sm">
              <h3 className="font-semibold text-slate-900 dark:text-white">{doc.title}</h3>
              {doc.author && <p className="text-slate-500">{doc.author}</p>}
              <dl className="space-y-2 text-slate-600 dark:text-slate-400">
                <div className="flex justify-between">
                  <dt>Mots</dt>
                  <dd className="tabular-nums">{doc.wordCount.toLocaleString('fr-FR')}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Pages</dt>
                  <dd className="tabular-nums">{doc.pages.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Chapitres</dt>
                  <dd className="tabular-nums">{doc.chapters.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Paragraphes</dt>
                  <dd className="tabular-nums">{doc.paragraphStarts.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Temps estimé</dt>
                  <dd>{formatDuration(doc.estimatedMinutes)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Difficulté</dt>
                  <dd>{doc.readability.level}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Format</dt>
                  <dd className="uppercase">{doc.format}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Langue</dt>
                  <dd>{doc.language}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Progression</dt>
                  <dd className="tabular-nums">{Math.round(doc.progress * 100)} %</dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="p-2 text-sm text-slate-500">Ouvrez un document pour voir ses informations.</p>
          )
        )}
      </div>
    </div>
  )
}
