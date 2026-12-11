# DARSH GPT — Database Schema & Relationships

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Subject : owns
    User ||--o{ Note : owns
    User ||--o{ Conversation : owns
    User ||--o{ Quiz : owns
    User ||--o{ QuizAttempt : submits
    User ||--o{ Flashcard : owns
    User ||--o{ RevisionSchedule : owns
    User ||--o{ StudyPlan : owns

    Subject ||--o{ Note : contains
    Subject ||--o{ Quiz : scopes
    Subject ||--o{ Flashcard : groups
    Subject ||--o{ StudyPlan : targets

    Note ||--o{ DocumentChunk : splits_into
    Conversation ||--o{ Message : contains
    Quiz ||--o{ QuizAttempt : graded_in
```

## Collections Summary
- **Users:** `name`, `email` (unique), `passwordHash` (`select: false`), `targetExam`, `studyGoal`, `dailyStudyMinutes`.
- **Subjects:** `userId`, `name`, `description`, `color`. Unique compound index `{ userId: 1, name: 1 }`.
- **Notes:** `userId`, `subjectId`, `title`, `originalFileName`, `fileType` (`pdf|txt`), `fileSizeBytes`, `extractedText`, `pages[]`, `pageCount`, `chunkCount`, `processingStatus`, `vectorIndexed`. Text index on `{ title, extractedText }`.
- **DocumentChunks:** `userId`, `subjectId`, `noteId`, `chunkIndex`, `pageNumber`, `text`, `vectorId` (unique).
- **Conversations & Messages:** Private chat threads with `citations[]` (`noteId`, `noteTitle`, `pageNumber`, `snippet`, `score`), `grounded`, and `notFoundInNotes`.
- **Quizzes & QuizAttempts:** Quiz questions with `correctAnswer` and `explanation` stored server-side; attempts store per-question `isCorrect`, `topic`, `difficulty`, `score`, and `submittedAt`.
- **Flashcards, RevisionSchedules & StudyPlans:** Spaced-repetition intervals (`1, 3, 7, 14, 30` days), weak-topic revision queue, and editable day-by-day study sessions.
