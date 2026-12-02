# ReadMaster — Étapes 1-2 (initialisation + import)

Vite + React 19 + TypeScript + Tailwind CSS 4, React Router, Dexie (IndexedDB), Zustand.

## Lancer

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de production
npm run preview    # servir le build
npm test           # tests d'import (txt, pdf, docx, epub, erreurs) et de migration
```

## Structure

```
src/
  components/layout/   AppShell (3 colonnes), LibraryPanel, SidePanel, ControlsBar
  components/ui/       Icon, Drawer (tiroirs mobiles), PageHeader
  pages/               Home, Library, Reader, Training, Stats, Settings
  hooks/               useTheme, useMediaQuery
  services/            db.ts (Dexie), documents.ts
  store/               settingsStore.ts (Zustand, persisté dans Dexie)
  types/               types.ts (modèle de données complet)
  utils/               text.ts
```

## Routes

`/` Accueil · `/bibliotheque` · `/lecteur/:id?` · `/entrainement` · `/statistiques` · `/reglages`

## Base locale (IndexedDB « readmaster »)

Tables : `documents`, `positions` (index unique sur `documentId`), `sessions`, `settings` (ligne unique `main`).

## Thème

Clair / sombre / système, classe `dark` sur `<html>`, script anti-flash dans `index.html`.

## Import de documents (étape 2)

Formats : texte collé, `.txt`, `.pdf` (PDF.js, build *legacy*), `.docx` (mammoth), `.epub` (JSZip). Les bibliothèques
lourdes sont chargées à la demande.

Pipeline : `services/import/` → extracteur (`extractors/*`) → blocs (titres/paragraphes) → `structure.ts`
(chapitres, paragraphes, pages de ~300 mots, mots, temps de lecture à 230 mots/min, lisibilité) → IndexedDB.

- **Difficulté** : indice de Kandel & Moles (adaptation française de Flesch) :
  `207 − 1,015 × mots/phrase − 73,6 × syllabes/mot`, de « Très difficile » (< 30) à « Très facile » (≥ 90).
  Les syllabes sont estimées par heuristique (groupes de voyelles, e muet final) : c'est un indice, pas une mesure exacte.
- **Erreurs gérées** (`ImportError`) : PDF scanné sans texte, PDF protégé, EPUB avec DRM, fichier corrompu ou
  mal nommé, `.doc` ancien format, fichier vide, > 50 Mo.
- **Migration** : la base passe en v2 ; les documents de l'étape 1 sont recalculés automatiquement.
- `tests/make_fixtures.py` régénère les fichiers de test (`tests/fixtures`).

Limites connues : pas d'OCR ; PDF à plusieurs colonnes lus ligne à ligne ; EPUB sans titres dans le texte
nommés « Chapitre n » (la table des matières NCX/nav n'est pas encore lue).
