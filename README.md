# DARSH GPT — AI Study Assistant

**Tagline:** Your Personal AI-Powered Learning Companion.

---

## 1. Project Introduction
**DARSH GPT** is a full-stack, document-grounded AI learning platform built for college students, competitive exam aspirants, and self-learners. Instead of relying on generic AI chatbots that hallucinate answers, DARSH GPT lets students organize study materials by subject, upload PDF and TXT lecture notes, ask questions grounded strictly in their own documents with page-level citations, practice with answer-protected quizzes, track topic mastery, and follow adaptive revision and study plans.

---

## 2. Problem Statement
Students often struggle with scattered lecture PDFs, passive reading, and generic AI tools that:
- Invent plausible-sounding answers not backed by course materials.
- Do not track which specific topics a student repeatedly gets wrong.
- Offer no structured loop connecting **notes -> Q&A -> quizzes -> flashcards -> revision**.

---

## 3. Project Objectives
- Provide private, subject-organized workspaces for PDF and TXT study materials.
- Deliver genuine **Retrieval-Augmented Generation (RAG)** Q&A with verifiable page citations and explicit *"not found in your notes"* guardrails.
- Generate customizable quizzes where correct answers remain protected server-side until submission.
- Identify weak and strong topics deterministically from quiz performance and feed them into flashcards, revision queues, and study plans.
- Optimize dashboard performance and protect AI quotas using **Redis** caching and rate limiting.

---

## 4. Key Features
- **AI Study Tutor with RAG:** Embeds uploaded notes into **Pinecone** and retrieves relevant chunks filtered strictly to the user's account and selected notes.
- **PDF & TXT Study Material Uploads:** Memory-buffered Multer uploads (up to 10 MB) with page-aware PDF text extraction (`pdf-parse`) and overlapping chunking.
- **AI-Powered Conversational Chat:** Multi-turn study conversations with follow-up context and private conversation history.
- **Context-Aware Answers with Citations:** Displays source note titles, page numbers, and highlighted text snippets—or clearly reports when the answer is not in the uploaded material.
- **AI Quiz Generator:** Generates MCQ and True/False quizzes by difficulty (`easy`, `medium`, `hard`, `mixed`) with optional countdown timers.
- **Quiz Evaluation & Explanations:** Server-side grading with detailed post-submission explanations (answers are stripped prior to submission).
- **AI Flashcards:** AI-generated and manual flashcards with simple spaced-repetition review intervals (`1, 3, 7, 14, 30` days).
- **Revision Summaries:** Exam-ready structured summaries generated from uploaded subject notes.
- **Personalized Study Plans:** Goal-based, day-by-day study schedules factoring in available daily study minutes, target date, and identified weak topics.
- **Learning Analytics Dashboard:** Tracks total subjects, uploaded notes, quizzes attempted, average/best scores, score trends, subject-wise performance, and weakest/strongest topics.
- **Redis Dashboard Caching:** Caches `GET /api/analytics/dashboard` for 5 minutes (300 seconds) with automatic cache invalidation on quiz submission, subject changes, and note uploads/deletions.
- **Redis AI Rate Limiting:** Protects AI endpoints per user per minute (`AI_RATE_LIMIT_PER_MIN`) with graceful fail-open behavior when Redis is unavailable.

---

## 5. Complete Technology Stack
- **Frontend:** React, Vite, JavaScript, Tailwind CSS, Axios, React Router, Lucide Icons
- **Backend:** Node.js, Express.js (Modular MVC + Service Architecture), Joi, Multer, `pdf-parse`
- **Database:** MongoDB (Mongoose)
- **Caching & Rate Limiting:** Redis (`ioredis`)
- **AI & Embeddings:** Google Gemini (`gemini-3.5-flash-lite` & `gemini-embedding-001` via OpenAI-compatible SDK)
- **Vector Database:** Pinecone
- **Testing & CI/CD:** Jest, Supertest, GitHub Actions

---

## 6. System Architecture

```mermaid
flowchart LR
    Client["React + Vite + Tailwind (Frontend)"] -->|HTTPS| API["Express.js Modular Monolith (Backend)"]

    subgraph Backend Services
        API --> Routes["Routes & Joi Validators"]
        Routes --> Controllers["Controllers"]
        Controllers --> Services["Services (Notes, RAG, Quiz, Analytics, Revision, Redis)"]
        Services --> Models["Mongoose Models"]
    end

    Services -->|5m Dashboard Cache & Rate Limit| Redis["Redis"]
    Models -->|Persistent Data| Mongo["MongoDB"]
    Services -->|Vector Upsert & Query| Pinecone["Pinecone Vector DB"]
    Services -->|Chat & Embeddings| Gemini["Google Gemini API"]
```

---

## 7. Project Folder Structure

```text
AI-STUDY-ASSISTANT/
├── .github/workflows/ci.yml
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   └── api-flow.md
├── sample-notes/
│   ├── Operating_Systems_Study_Notes.txt
│   └── DBMS_Study_Notes.txt
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, subject, note, rag, quiz, analytics, revision
│   │   ├── middleware/      # auth, validate, upload, aiRateLimit, errorHandler, notFound
│   │   ├── models/          # User, Subject, Note, DocumentChunk, Conversation, Message, Quiz, QuizAttempt, Flashcard, RevisionSchedule, StudyPlan
│   │   ├── routes/          # Express routers
│   │   ├── scripts/         # seedSampleNotes.js
│   │   ├── services/        # ai, rag, notes, quiz, analytics, revision, redis, auth
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler
│   │   ├── validators/      # Joi schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # Jest + Supertest suites (7 suites, 36 tests)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client
│   │   ├── components/      # Layout shell (collapsible sidebar, top nav)
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Landing, Auth, Dashboard, Workspace, Chat, Quiz, Revision, StudyPlan, Profile
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── .gitignore
└── README.md
```

---

## 8. Installation Instructions

```bash
# 1. Clone the repository
git clone https://github.com/darshanpm33/AI-STUDY-ASSISTANT.git
cd AI-STUDY-ASSISTANT

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install
```

---

## 9. Environment Variable Configuration

Create `backend/.env` from `backend/.env.example` and `frontend/.env` from `frontend/.env.example`. **Never commit `.env` files.**

### Backend (`backend/.env`)
```env
PORT=5005
NODE_ENV=development
CLIENT_URL=http://localhost:5175

MONGODB_URI=<your_mongodb_connection_uri>
JWT_SECRET=<your_random_secret_min_32_chars>
JWT_EXPIRES_IN=7d

GEMINI_API_KEY=<your_google_gemini_api_key>
OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
OPENAI_CHAT_MODEL=gemini-3.5-flash-lite
OPENAI_EMBEDDING_MODEL=gemini-embedding-001
AI_TIMEOUT_MS=25000

PINECONE_API_KEY=<your_pinecone_api_key>
PINECONE_INDEX_NAME=darsh-gpt-notes
PINECONE_DIMENSION=768

REDIS_URL=redis://127.0.0.1:6379
AI_RATE_LIMIT_PER_MIN=20
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5005/api
```

---

## 10. How to Run Frontend and Backend

### Run Backend
```bash
cd backend
npm run dev
```

### Optional: Seed Built-in Sample Study Notes
After registering an account, you can seed 2 sample subjects (*Operating Systems* and *Database Management Systems*) with 4 study notes:
```bash
cd backend
npm run seed
```

### Run Frontend
```bash
cd frontend
npm run dev
```

### Run Automated Tests & Production Build
```bash
# Backend tests (mocked AI, Pinecone, Redis, and Mongoose)
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```

---

## 11. API Endpoint Documentation

| Module | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Service health check |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` | Account registration, login, logout |
| **Profile** | `GET /api/auth/me`, `PATCH /api/auth/me` | Fetch and update student profile |
| **Subjects** | `POST/GET /api/subjects`, `GET/PATCH/DELETE /api/subjects/:id` | Manage subjects (cascades notes & vectors on delete) |
| **Notes** | `POST /api/notes/upload`, `GET /api/notes`, `GET/PATCH/DELETE /api/notes/:id` | Upload PDF/TXT, search, preview, rename, delete |
| **RAG Chat** | `GET/POST /api/chat/conversations`, `GET /api/chat/conversations/:id/messages`, `DELETE /api/chat/conversations/:id`, `POST /api/chat/ask` | Document-grounded Q&A with page citations |
| **Quizzes** | `POST /api/quizzes/generate`, `GET /api/quizzes`, `GET /api/quizzes/:id`, `POST /api/quizzes/:id/submit`, `GET /api/quizzes/attempts` | Answer-protected quiz generation & server-side grading |
| **Analytics** | `GET /api/analytics/dashboard` | Redis-cached KPIs, trends, weak/strong topics |
| **Revision** | `GET/POST /api/revision/flashcards`, `POST /api/revision/flashcards/generate`, `PATCH /api/revision/flashcards/:id/review`, `DELETE /api/revision/flashcards/:id` | Spaced-repetition flashcards |
| **Schedules & Plans** | `POST /api/revision/summary`, `POST /api/revision/schedules/sync`, `GET /api/revision/schedules`, `PATCH /api/revision/schedules/:id/revise`, `GET/POST/PATCH/DELETE /api/revision/study-plans` | Revision summaries, weak-topic queue, editable study plans |

---

## 12. Redis Configuration and Functionality
- **Dashboard Caching:** `GET /api/analytics/dashboard` caches the user's analytics payload under `dashboard:<userId>` with a `300`-second (5-minute) TTL. Cache is invalidated automatically on quiz submission, subject creation/deletion, and note upload/deletion.
- **AI Rate Limiting:** `aiRateLimit.middleware.js` increments `rl:ai:<userId>` with a `60`-second window and returns `429 Too Many Requests` when `AI_RATE_LIMIT_PER_MIN` is exceeded.
- **Resilience:** If `REDIS_URL` is unreachable, `redis.service.js` fails open safely so the application continues functioning without crashing.

---

## 13. MongoDB Configuration
- Uses **Mongoose** (`backend/src/config/db.js`) with indexed schemas for `User`, `Subject`, `Note`, `DocumentChunk`, `Conversation`, `Message`, `Quiz`, `QuizAttempt`, `Flashcard`, `RevisionSchedule`, and `StudyPlan`.
- Supports both local MongoDB (`mongodb://127.0.0.1:27017/darsh_gpt`) and **MongoDB Atlas** (`mongodb+srv://...`).

---

## 14. Gemini and Pinecone Setup
1. **Google Gemini:** Obtain an API key from Google AI Studio and set `GEMINI_API_KEY` in `backend/.env`. DARSH GPT uses Gemini's OpenAI-compatible endpoint (`https://generativelanguage.googleapis.com/v1beta/openai/`) with `gemini-3.5-flash-lite` for chat/quiz/plan generation and `gemini-embedding-001` (`768` dimensions) for embeddings.
2. **Pinecone:** Create a serverless index named `darsh-gpt-notes` with **768 dimensions** and **cosine** metric, then set `PINECONE_API_KEY` and `PINECONE_INDEX_NAME` in `backend/.env`.

---

## 15. Screenshots
- *(Placeholder)* Landing Page
- *(Placeholder)* Analytics Dashboard
- *(Placeholder)* Study Workspace & Note Preview
- *(Placeholder)* Page-Cited RAG Study Chat
- *(Placeholder)* AI Quiz Studio & Results Review

---

## 16. Future Enhancements
- OCR support for scanned/image-based PDFs.
- Exportable PDF study plans and flashcard decks (Anki/CSV).
- Collaborative study groups and shared subject packs.

---

## 17. Author & GitHub Repository
- **Author:** Darshan PM
- **GitHub Repository:** https://github.com/darshanpm33/AI-STUDY-ASSISTANT
- **Live Frontend (Vercel):** https://ai-study-assistant-mu-mauve.vercel.app
- **Live Backend (Render):** https://darsh-gpt-backend.onrender.com/api/health
