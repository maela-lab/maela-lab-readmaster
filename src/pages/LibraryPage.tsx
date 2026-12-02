import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../services/db'
import { addSampleDocument } from '../services/documents'
import { PageHeader } from '../components/ui/PageHeader'
import { DocumentCard } from '../components/library/DocumentCard'
import { ImportDialog } from '../components/library/ImportDialog'

export default function LibraryPage() {
  const docs = useLiveQuery(() => db.documents.orderBy('addedAt').reverse().toArray(), [])
  const [params, setParams] = useSearchParams()
  const [importOpen, setImportOpen] = useState(false)

  // le bouton « + » du panneau gauche arrive ici avec ?import=1
  useEffect(() => {
    if (params.get('import')) {
      setImportOpen(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <PageHeader title="Bibliothèque" subtitle={docs ? `${docs.length} document${docs.length > 1 ? 's' : ''}` : undefined}>
        <button onClick={() => setImportOpen(true)} className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
          Importer des documents
        </button>
      </PageHeader>

      {docs?.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700">
          <p>Votre bibliothèque est vide.</p>
          <button onClick={() => addSampleDocument()} className="mt-2 text-sm text-indigo-600 hover:underline dark:text-indigo-400">
            Ajouter un texte d'exemple
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {docs?.map((d) => <DocumentCard key={d.id} doc={d} />)}
      </div>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  )
}
