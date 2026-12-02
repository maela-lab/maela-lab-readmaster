import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../services/db'
import { PageHeader } from '../components/ui/PageHeader'

export default function HomePage() {
  const last = useLiveQuery(() => db.documents.orderBy('lastOpenedAt').reverse().first(), [])
  const card = 'rounded-xl border border-slate-200 p-4 hover:border-indigo-400 dark:border-slate-800'
  return (
    <div className="mx-auto max-w-3xl p-6">
      <PageHeader title="Bienvenue sur ReadMaster" subtitle="Lisez plus vite, comprenez mieux." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/bibliotheque" className={card}>
          <h2 className="font-semibold">Bibliothèque</h2>
          <p className="text-sm text-slate-500">Vos documents et leur progression.</p>
        </Link>
        <Link to={last?.id ? `/lecteur/${last.id}` : '/lecteur'} className={card}>
          <h2 className="font-semibold">Reprendre la lecture</h2>
          <p className="text-sm text-slate-500">{last ? last.title : 'Aucun document ouvert récemment.'}</p>
        </Link>
        <Link to="/entrainement" className={card}>
          <h2 className="font-semibold">Entraînement</h2>
          <p className="text-sm text-slate-500">Exercices de vitesse et de compréhension.</p>
        </Link>
        <Link to="/statistiques" className={card}>
          <h2 className="font-semibold">Statistiques</h2>
          <p className="text-sm text-slate-500">Suivez vos progrès jour après jour.</p>
        </Link>
      </div>
    </div>
  )
}
