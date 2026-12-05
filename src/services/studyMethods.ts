/**
 * Service méthodes d'étude — SQ3R, PQ4R, notes, surlignages.
 *
 * SQ3R : Survey → Question → Read → Recite → Review
 * PQ4R : Preview → Question → Read → Reflect → Recite → Review
 */
import { db } from './db'
import type {
  ID,
  UserNote,
  StudySession,
  StudyMethodType,
  StudyStep,
  SQ3RStep,
  PQ4RStep,
} from '../types/types'

/* ================================================================== */
/*  Définitions des étapes                                             */
/* ================================================================== */

export interface StepDefinition {
  key: string
  label: string
  icon: string
  instruction: string
  /** Type de saisie attendu. */
  inputType: 'checklist' | 'textarea' | 'reading' | 'review'
  /** Placeholder / indice. */
  placeholder?: string
}

export const SQ3R_STEPS: StepDefinition[] = [
  {
    key: 'survey',
    label: 'Survey (Survol)',
    icon: '👁️',
    instruction:
      'Survolez le document : lisez le titre, les sous-titres, les premières phrases de chaque paragraphe et les images. Notez les thèmes principaux que vous identifiez.',
    inputType: 'textarea',
    placeholder: 'Thèmes, structure, premières impressions…',
  },
  {
    key: 'question',
    label: 'Question',
    icon: '❓',
    instruction:
      'Transformez chaque sous-titre en question. Que voulez-vous apprendre ? Formulez 3 à 5 questions auxquelles le texte devrait répondre.',
    inputType: 'textarea',
    placeholder: 'Une question par ligne…',
  },
  {
    key: 'read',
    label: 'Read (Lecture)',
    icon: '📖',
    instruction:
      'Lisez le texte attentivement. Cherchez les réponses à vos questions. Surlignez les passages importants et prenez des notes.',
    inputType: 'reading',
  },
  {
    key: 'recite',
    label: 'Recite (Récitation)',
    icon: '🗣️',
    instruction:
      'Fermez le document mentalement. Récitez de mémoire les points principaux et les réponses à vos questions. Notez ce dont vous vous souvenez.',
    inputType: 'textarea',
    placeholder: 'Points principaux retenus, réponses à vos questions…',
  },
  {
    key: 'review',
    label: 'Review (Révision)',
    icon: '🔄',
    instruction:
      'Relisez vos notes et comparez avec le texte. Identifiez les lacunes. Résumez le document en quelques phrases.',
    inputType: 'textarea',
    placeholder: 'Résumé final, points à revoir…',
  },
]

export const PQ4R_STEPS: StepDefinition[] = [
  {
    key: 'preview',
    label: 'Preview (Aperçu)',
    icon: '🔍',
    instruction:
      'Parcourez rapidement le document : titres, sous-titres, tableaux, graphiques, conclusion. Identifiez la structure et le thème général.',
    inputType: 'textarea',
    placeholder: 'Structure observée, thème général…',
  },
  {
    key: 'question',
    label: 'Question',
    icon: '❓',
    instruction:
      'Formulez des questions à partir des titres et sous-titres. Que devez-vous retenir ? Quels sont les points essentiels ?',
    inputType: 'textarea',
    placeholder: 'Une question par ligne…',
  },
  {
    key: 'read',
    label: 'Read (Lecture)',
    icon: '📖',
    instruction:
      'Lisez activement en cherchant les réponses à vos questions. Surlignez, prenez des notes dans le panneau de droite.',
    inputType: 'reading',
  },
  {
    key: 'reflect',
    label: 'Reflect (Réflexion)',
    icon: '💭',
    instruction:
      'Réfléchissez au contenu. Comment se connecte-t-il à ce que vous savez déjà ? Quels exemples vous viennent à l’esprit ? Quelles implications ?',
    inputType: 'textarea',
    placeholder: 'Connexions, exemples personnels, implications…',
  },
  {
    key: 'recite',
    label: 'Recite (Récitation)',
    icon: '🗣️',
    instruction:
      'Sans regarder le texte, reformulez les idées principales avec vos propres mots. Répondez à vos questions initiales.',
    inputType: 'textarea',
    placeholder: 'Reformulation, réponses à vos questions…',
  },
  {
    key: 'review',
    label: 'Review (Révision)',
    icon: '🔄',
    instruction:
      'Vérifiez vos réponses, complétez vos notes. Créez un résumé final. Planifiez une révision ultérieure si nécessaire.',
    inputType: 'textarea',
    placeholder: 'Résumé final, lacunes, plan de révision…',
  },
]

export function getSteps(method: StudyMethodType): StepDefinition[] {
  return method === 'sq3r' ? SQ3R_STEPS : PQ4R_STEPS
}

export function getStepKeys(method: StudyMethodType): string[] {
  return getSteps(method).map((s) => s.key)
}

export function getNextStep(
  method: StudyMethodType,
  current: StudyStep,
): StudyStep | null {
  const keys = getStepKeys(method)
  const idx = keys.indexOf(current)
  return idx < keys.length - 1 ? (keys[idx + 1] as StudyStep) : null
}

export function getPrevStep(
  method: StudyMethodType,
  current: StudyStep,
): StudyStep | null {
  const keys = getStepKeys(method)
  const idx = keys.indexOf(current)
  return idx > 0 ? (keys[idx - 1] as StudyStep) : null
}

export function getFirstStep(method: StudyMethodType): SQ3RStep | PQ4RStep {
  return method === 'sq3r' ? 'survey' : 'preview'
}

/* ================================================================== */
/*  CRUD — Sessions d'étude                                            */
/* ================================================================== */

export async function createStudySession(
  documentId: ID,
  method: StudyMethodType,
): Promise<StudySession> {
  const session: StudySession = {
    documentId,
    method,
    currentStep: getFirstStep(method),
    stepData: {},
    completed: false,
    startedAt: Date.now(),
    updatedAt: Date.now(),
  }
  const id = await db.studySessions.add(session)
  return { ...session, id: id as number }
}

export async function getStudySession(id: ID): Promise<StudySession | undefined> {
  return db.studySessions.get(id)
}

export async function getActiveStudySession(
  documentId: ID,
): Promise<StudySession | undefined> {
  return db.studySessions
    .where('documentId')
    .equals(documentId)
    .filter((s) => !s.completed)
    .last()
}

export async function getStudySessions(documentId: ID): Promise<StudySession[]> {
  return db.studySessions.where('documentId').equals(documentId).reverse().sortBy('startedAt')
}

export async function updateStudyStep(
  id: ID,
  step: StudyStep,
  data: string[],
): Promise<void> {
  const session = await db.studySessions.get(id)
  if (!session) return
  const stepData = { ...session.stepData, [step]: data }
  await db.studySessions.update(id, {
    currentStep: step,
    stepData,
    updatedAt: Date.now(),
  })
}

export async function advanceStudyStep(
  id: ID,
  method: StudyMethodType,
  current: StudyStep,
  data: string[],
): Promise<StudyStep | null> {
  const next = getNextStep(method, current)
  const session = await db.studySessions.get(id)
  if (!session) return null

  const stepData = { ...session.stepData, [current]: data }
  const updates: Partial<StudySession> = {
    stepData,
    updatedAt: Date.now(),
  }

  if (next) {
    updates.currentStep = next
  } else {
    updates.completed = true
  }

  await db.studySessions.update(id, updates)
  return next
}

export async function deleteStudySession(id: ID): Promise<void> {
  await db.studySessions.delete(id)
}

/* ================================================================== */
/*  CRUD — Notes utilisateur                                           */
/* ================================================================== */

export async function createNote(
  note: Omit<UserNote, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<number> {
  return (await db.userNotes.add({
    ...note,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  } as UserNote)) as number
}

export async function getNotesByDocument(documentId: ID): Promise<UserNote[]> {
  return db.userNotes.where('documentId').equals(documentId).toArray()
}

export async function updateNote(
  id: ID,
  updates: Partial<Pick<UserNote, 'content' | 'color' | 'studyStep'>>,
): Promise<void> {
  await db.userNotes.update(id, { ...updates, updatedAt: Date.now() })
}

export async function deleteNote(id: ID): Promise<void> {
  await db.userNotes.delete(id)
}

/* ================================================================== */
/*  Export                                                             */
/* ================================================================== */

/** Export des notes en Markdown. */
export function exportNotesMarkdown(
  notes: UserNote[],
  documentTitle: string,
): string {
  const lines = [`# Notes — ${documentTitle}`, '', `> Exporté le ${new Date().toLocaleDateString('fr-FR')}`, '']

  for (const note of notes) {
    if (note.selectedText) {
      lines.push(`> ${note.selectedText}`)
      lines.push('')
    }
    lines.push(note.content)
    if (note.studyStep) {
      lines.push(`*Étape : ${note.studyStep}*`)
    }
    lines.push('')
    lines.push('---')
    lines.push('')
  }

  return lines.join('\n')
}

/** Export des notes en JSON. */
export function exportNotesJSON(notes: UserNote[]): string {
  const data = notes.map((n) => ({
    selectedText: n.selectedText ?? '',
    content: n.content,
    color: n.color,
    studyStep: n.studyStep ?? '',
    createdAt: new Date(n.createdAt).toISOString(),
  }))
  return JSON.stringify(data, null, 2)
}
