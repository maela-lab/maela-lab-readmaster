import { useCallback, useRef, useState } from 'react'
import { ACCEPT_ATTR, ImportError, importFile, importPastedText } from '../../services/import'
import { countWords, formatBytes } from '../../utils/text'
import { Icon } from '../ui/Icon'

type Status = 'working' | 'done' | 'error'
interface Item {
  key: number
  name: string
  size: number
  status: Status
  stage?: string
  message?: string
}

let counter = 0

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<'files' | 'paste'>('files')
  const [items, setItems] = useState<Item[]>([])
  const [dragging, setDragging] = useState(false)
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [pasteError, setPasteError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const patch = (key: number, p: Partial<Item>) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...p } : i)))

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files)
    if (!list.length) return
    const created: Item[] = list.map((f) => ({ key: ++counter, name: f.name, size: f.size, status: 'working', stage: 'En attente…' }))
    setItems((cur) => [...created, ...cur])
    setBusy(true)
    // séquentiel : évite de saturer la mémoire avec plusieurs gros PDF
    for (let i = 0; i < list.length; i++) {
      const key = created[i].key
      try {
        await importFile(list[i], (p) => patch(key, { stage: p.stage }))
        patch(key, { status: 'done', message: 'Importé' })
      } catch (e) {
        patch(key, { status: 'error', message: e instanceof ImportError ? e.message : 'Erreur inattendue pendant l’import.' })
      }
    }
    setBusy(false)
  }, [])

  const submitPaste = async () => {
    setPasteError(undefined)
    setBusy(true)
    try {
      await importPastedText(text, title)
      setText('')
      setTitle('')
      onClose()
    } catch (e) {
      setPasteError(e instanceof ImportError ? e.message : 'Erreur inattendue.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null
  const tabBtn = (t: 'files' | 'paste', label: string) => (
    <button
      onClick={() => setTab(t)}
      className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === t ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
    >
      {label}
    </button>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Importer des documents">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-t-2xl bg-white shadow-xl dark:bg-slate-900 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-800">
          <h2 className="font-semibold">Importer des documents</h2>
          <button onClick={onClose} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Fermer">
            <Icon name="close" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="flex gap-1">
            {tabBtn('files', 'Fichiers')}
            {tabBtn('paste', 'Texte collé')}
          </div>

          {tab === 'files' ? (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void handleFiles(e.dataTransfer.files) }}
                onClick={() => inputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center ${dragging ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950' : 'border-slate-300 dark:border-slate-700'}`}
              >
                <p className="font-medium">Glissez vos fichiers ici ou cliquez pour parcourir</p>
                <p className="mt-1 text-sm text-slate-500">.txt · .pdf · .docx · .epub (50 Mo max)</p>
                <input ref={inputRef} type="file" accept={ACCEPT_ATTR} multiple hidden onChange={(e) => { if (e.target.files) void handleFiles(e.target.files); e.target.value = '' }} />
              </div>
              {items.length > 0 && (
                <ul className="space-y-2">
                  {items.map((i) => (
                    <li key={i.key} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{i.name}</span>
                        <span className="shrink-0 text-xs text-slate-500">{formatBytes(i.size)}</span>
                      </div>
                      <p className={`mt-1 ${i.status === 'error' ? 'text-red-600 dark:text-red-400' : i.status === 'done' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`} role={i.status === 'error' ? 'alert' : undefined}>
                        {i.status === 'working' ? i.stage : i.message}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre (facultatif)" className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder="Collez votre texte ici…" className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{countWords(text)} mots</span>
                <button onClick={submitPaste} disabled={busy || !text.trim()} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50">
                  Importer
                </button>
              </div>
              {pasteError && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{pasteError}</p>}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <button onClick={onClose} disabled={busy} className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800">
            {busy ? 'Import en cours…' : 'Terminer'}
          </button>
        </div>
      </div>
    </div>
  )
}
