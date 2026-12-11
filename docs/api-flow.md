# DARSH GPT — API Flow & Endpoints

All endpoints return a consistent JSON envelope:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "...",
  "data": {}
}
```

## Endpoints

### Authentication (`/api/auth`)
- `POST /register` — Create user, hash password (bcrypt), return JWT.
- `POST /login` — Verify credentials, return JWT.
- `POST /logout` — Protected; stateless logout confirmation.
- `GET /me` — Protected; return current user profile.
- `PATCH /me` — Protected; update profile fields.

### Subjects (`/api/subjects`) — Protected
- `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` (cascades notes, chunks, and Pinecone vectors).

### Notes (`/api/notes`) — Protected
- `POST /upload` — Multipart `file` (PDF/TXT, max 10 MB) + `subjectId` + optional `title`. Extracts text page-by-page, chunks with overlap, and indexes vectors in Pinecone.
- `GET /` — Filter by `subjectId`, `search`, `status`.
- `GET /:id` — Full note including `extractedText` and `pages`.
- `PATCH /:id` — Rename or move note.
- `DELETE /:id` — Deletes note, chunks, and Pinecone vectors.

### RAG Study Chat (`/api/chat`) — Protected
- `GET /conversations`, `POST /conversations`, `GET /conversations/:id/messages`, `DELETE /conversations/:id`
- `POST /ask` (AI rate-limited) — Embeds question, queries Pinecone with `userId` filter, returns grounded answer with page citations or explicit `notFoundInNotes: true`.

### Quizzes (`/api/quizzes`) — Protected
- `POST /generate` (AI rate-limited) — Generates MCQ/True-False quiz from notes; strips `correctAnswer` and `explanation` before returning.
- `GET /`, `GET /:id` — Returns sanitized quiz for taking.
- `POST /:id/submit` — Grades answers server-side, stores `QuizAttempt`, invalidates dashboard cache, returns score + review.
- `GET /attempts` — Returns attempt history.

### Analytics & Revision (`/api/analytics`, `/api/revision`) — Protected
- `GET /api/analytics/dashboard` — Redis-cached (5 min) dashboard KPIs, weak/strong topics, trends, and adaptive recommendations.
- `GET/POST/DELETE /api/revision/flashcards`, `POST /flashcards/generate` (AI rate-limited), `PATCH /flashcards/:id/review`
- `POST /api/revision/summary` (AI rate-limited)
- `POST /api/revision/schedules/sync`, `GET /api/revision/schedules`, `PATCH /api/revision/schedules/:id/revise`
- `GET /api/revision/study-plans`, `POST /api/revision/study-plans/generate` (AI rate-limited), `PATCH /api/revision/study-plans/:id`, `DELETE /api/revision/study-plans/:id`
