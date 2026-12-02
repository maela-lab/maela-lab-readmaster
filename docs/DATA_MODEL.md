# Modèle de données ReadMaster

Base de données IndexedDB via Dexie v4, 14 tables, schéma version 10.

## Diagramme UML (Mermaid)

```mermaid
erDiagram
    Document {
        number id PK
        string title
        string author
        string format
        string language
        string content
        number wordCount
        number charCount
        string status
        boolean favorite
        number progress
        number estimatedMinutes
        number addedAt
        number updatedAt
        number lastOpenedAt
    }

    ReadingPosition {
        number id PK
        number documentId FK
        number wordIndex
        string chapterId
        number updatedAt
    }

    Session {
        number id PK
        string kind
        number documentId FK
        string mode
        string exercise
        number startedAt
        number endedAt
        number durationSec
        number wordsRead
        number avgWpm
        number comprehension
        number pauses
    }

    Settings {
        string id PK
        string theme
        string language
        boolean onboardingDone
        string learningPreference
        string learningGoal
        number updatedAt
    }

    SpeedTestResult {
        number id PK
        string textId
        number wpm
        number comprehension
        number effectiveWpm
        string level
        number durationSeconds
        number createdAt
    }

    SchulteResult {
        number id PK
        number gridSize
        number timeSec
        number errors
        number createdAt
    }

    VisualExerciseResult {
        number id PK
        string exercise
        number level
        number score
        number timeSec
        number createdAt
    }

    AdaptiveProgram {
        number id PK
        number initialWpm
        number currentTargetWpm
        number currentWeek
        number currentDay
        number avgComprehension
        boolean active
        number startedAt
        number updatedAt
    }

    DailySessionRecord {
        number id PK
        number programId FK
        number week
        number day
        string date
        string status
        number targetWpm
        number totalDurationSec
        number createdAt
    }

    Flashcard {
        number id PK
        number documentId FK
        string front
        string back
        number easeFactor
        number interval
        number repetitions
        string nextReview
        number createdAt
    }

    UserNote {
        number id PK
        number documentId FK
        number startWord
        number endWord
        string content
        string color
        number createdAt
    }

    StudySession {
        number id PK
        number documentId FK
        string method
        string currentStep
        boolean completed
        number startedAt
    }

    GamificationProfile {
        string id PK
        number xp
        number level
        number updatedAt
    }

    AICacheEntry {
        number id PK
        string cacheKey UK
        string requestType
        string provider
        string data
        number documentId FK
        number createdAt
    }

    Document ||--o| ReadingPosition : "position courante"
    Document ||--o{ Session : "sessions de lecture"
    Document ||--o{ Flashcard : "flashcards extraites"
    Document ||--o{ UserNote : "notes et surlignages"
    Document ||--o{ StudySession : "sessions d etude"
    Document ||--o{ AICacheEntry : "cache IA"
    AdaptiveProgram ||--o{ DailySessionRecord : "seances quotidiennes"
```

## Index

| Table | Index | Champs |
|-------|-------|--------|
| documents | PK auto | `++id` |
| documents | secondaires | `title, status, favorite, addedAt, updatedAt, lastOpenedAt, *tags` |
| positions | PK auto | `++id` |
| positions | unique | `&documentId` |
| sessions | PK auto | `++id` |
| sessions | secondaires | `kind, documentId, startedAt, exercise` |
| settings | PK fixe | `id` (valeur unique `'main'`) |
| speedTests | PK auto | `++id` |
| speedTests | secondaire | `textId, createdAt` |
| schulteResults | PK auto | `++id` |
| schulteResults | secondaire | `gridSize, createdAt` |
| visualExercises | PK auto | `++id` |
| visualExercises | secondaire | `exercise, level, createdAt` |
| adaptivePrograms | PK auto | `++id` |
| adaptivePrograms | secondaire | `active, startedAt` |
| dailySessions | PK auto | `++id` |
| dailySessions | secondaire | `programId, week, day, date, status` |
| flashcards | PK auto | `++id` |
| flashcards | secondaire | `documentId, nextReview, *tags` |
| userNotes | PK auto | `++id` |
| userNotes | secondaire | `documentId, createdAt` |
| studySessions | PK auto | `++id` |
| studySessions | secondaire | `documentId, method, completed, startedAt` |
| gamification | PK fixe | `id` (valeur unique `'main'`) |
| aiCache | PK auto | `++id` |
| aiCache | unique | `&cacheKey` |
| aiCache | secondaire | `requestType, documentId, createdAt` |

## Types embarqués (non tables)

| Type | Contenu dans | Description |
|------|-------------|-------------|
| `Chapter` | `Document.chapters[]` | Chapitres du document |
| `PageRange` | `Document.pages[]` | Pages logiques (~300 mots) |
| `Readability` | `Document.readability` | Score de lisibilité Kandel-Moles |
| `Bookmark` | `ReadingPosition.bookmarks[]` | Signets |
| `Highlight` | `ReadingPosition.highlights[]` | Surlignages |
| `ComprehensionAnswer` | `Session.answers[]` | Réponses QCM |
| `PlannedActivity` | `DailySessionRecord.activities[]` | Activités planifiées |
| `UnlockedBadge` | `GamificationProfile.badges[]` | Badges débloqués |

## Migrations

Le schéma a évolué en 10 versions :

| Version | Changement |
|---------|-----------|
| v1 | Tables initiales : documents, positions, sessions, settings |
| v2 | Pages, paragraphes, lisibilité, temps estimé (migration automatique) |
| v3 | Table speedTests |
| v4 | Table schulteResults |
| v5 | Table visualExercises |
| v6 | Tables adaptivePrograms + dailySessions |
| v7 | Table flashcards |
| v8 | Tables userNotes + studySessions |
| v9 | Table gamification |
| v10 | Table aiCache |
