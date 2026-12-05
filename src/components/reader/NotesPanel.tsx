import { useState, useCallback } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  getNotesByDocument,
  createNote,
  updateNote,
  deleteNote,
  exportNotesMarkdown,
  exportNotesJSON,
} from '../../services/studyMethods'
import { downloadFile } from '../../services/flashcards'
import type { ID, UserNote } from '../../types/types'
import { Icon } from '../ui/Icon'

interface Props {
  documentId?: ID
  documentTitle?: string
}

const COLORS: { key: UserNote['color']; label: string; cls: string }[] = [
  { key: 'yellow', label: 'Jaune', cls: 'bg-yellow-200 dark:bg-yellow-700/40' },
  { key: 'green', label: 'Vert', cls: 'bg-emerald-200 dark:bg-emerald-700/40' },
  { key: 'blue', label: 'Bleu', cls: 'bg-blue-200 dark:bg-blue-700/40' },
  { key: 'pink', label: 'Rose', cls: 'bg-pink-200 dark:bg-pink-700/40' },
]

export function NotesPanel({ documentId, documentTitle }: Props) {
  const notes = useLiveQuery(
    () => (documentId ? getNotesByDocument(documentId) : Promise.resolve([])),
    [documentId],
  ) ?? []

  const [newNote, setNewNote] = useState('')
  const [newColor, setNewColor] = useState<UserNote['color']>('yellow')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editContent, setEditContent] = useState('')

  const handleAdd = useCallback(async () => {
    if (!documentId || !newNote.trim()) return
    await createNote({
      documentId,
      content: newNote.trim(),
      color: newColor,
    })
    setNewNote('')
  }, [documentId, newNote, newColor])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        handleAdd()
      }
    },
    [handleAdd],
  )

  const startEdit = (note: UserNote) => {
    setEditingId(note.id as number)
    setEditContent(note.content)
  }

  const saveEdit = async () => {
    if (editingId == null) return
    await updateNote(editingId, { content: editContent })
    setEditingId(null)
  }

  const handleDelete = async (id: number) => {
    await deleteNote(id)
  }

  const handleExportMd = () => {
    const md = exportNotesMarkdown(notes, documentTitle ?? 'Document')
    downloadFile(md, 'notes-readmaster.md', 'text/markdown;charset=utf-8')
  }

  const handleExportJSON = () => {
    const json = exportNotesJSON(notes)
    downloadFile(json, 'notes-readmaster.json', 'application/json')
  }

  if (!documentId) {
    return (
      <p className="p-2 text-sm text-slate-500">
        Ouvrez un document pour prendre des notes.
      </p>
    )
  }

  return (
    <div className="space-y-3 text-sm">
      {/* Ajout de note */}
      <div className="space-y-2">
        <textarea
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ajouter une note… (Ctrl+Entrée pour valider)"
          rows={3}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
        />
        <div className="flex items-center gap-2">
          {/* Sélection de couleur */}
          <div className="flex gap-1">
            {COLORS.map((c) => (
              <button
                key={c.key}
                onClick={() => setNewColor(c.key)}
                title={c.label}
                className={`h-5 w-5 rounded-full border-2 transition-all ${c.cls} ${
                  newColor === c.key
                    ? 'border-slate-600 dark:border-slate-300'
                    : 'border-transparent'
                }`}
              />
            ))}
          </div>
          <button
            onClick={handleAdd}
            disabled={!newNote.trim()}
            className="ml-auto flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
          >
            <Icon name="plus" className="h-3 w-3" />
            Ajouter
          </button>
        </div>
      </div>

      {/* Export */}
      {notes.length > 0 && (
        <div className="flex gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
          <button
            onClick={handleExportMd}
            className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Icon name="download" className="h-3 w-3" />
            Markdown
          </button>
          <button
            onClick={handleExportJSON}
            className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Icon name="download" className="h-3 w-3" />
            JSON
          </button>
        </div>
      )}

      {/* Liste des notes */}
      {notes.length === 0 ? (
        <p className="text-center text-xs text-slate-400">
          Aucune note pour ce document.
        </p>
      ) : (
        <div className="space-y-2">
          {notes
            .sort((a, b) => b.createdAt - a.createdAt)
            .map((note) => {
              const colorCls =
                COLORS.find((c) => c.key === note.color)?.cls ?? COLORS[0].cls
              return (
                <div
                  key={note.id}
                  className={`rounded-lg border border-slate-200/60 p-2.5 dark:border-slate-700/60 ${colorCls}`}
                >
                  {editingId === note.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={3}
                        className="w-full rounded border border-slate-300 bg-white/80 px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800/80"
                      />
                      <div className="flex gap-1">
                        <button
                          onClick={saveEdit}
                          className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-indigo-700"
                        >
                          OK
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded border border-slate-300 px-2 py-0.5 text-[10px] text-slate-600 dark:border-slate-600 dark:text-slate-400"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {note.selectedText && (
                        <p className="mb-1 border-l-2 border-slate-400/50 pl-2 text-[10px] italic text-slate-600/80 dark:text-slate-300/70">
                          « {note.selectedText} »
                        </p>
                      )}
                      <p className="whitespace-pre-wrap text-xs text-slate-800 dark:text-slate-200">
                        {note.content}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">
                          {new Date(note.createdAt).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => startEdit(note)}
                            className="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            title="Modifier"
                          >
                            <Icon name="edit" className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => handleDelete(note.id as number)}
                            className="rounded p-0.5 text-slate-400 hover:text-red-500"
                            title="Supprimer"
                          >
                            <Icon name="trash" className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
        </div>
      )}
    </div>
  )
}
