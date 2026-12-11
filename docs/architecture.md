# DARSH GPT — System Architecture

## Overview
DARSH GPT is a modular monolithic SaaS learning platform built with React + Vite + Tailwind CSS on the frontend and Node.js + Express.js on the backend.

```mermaid
flowchart LR
    Client["React + Vite + Tailwind (Vercel)"] -->|HTTPS + Bearer JWT| API["Express.js Modular Monolith (Render)"]

    subgraph Backend Layers
        API --> Routes["Routes & Joi Validators"]
        Routes --> Controllers["Controllers"]
        Controllers --> Services["Domain Services (Auth, Notes, RAG, Quiz, Analytics, Revision)"]
        Services --> Models["Mongoose Models"]
    end

    Services -->|5m Dashboard Cache + AI Rate Limit| Redis["Redis Cloud"]
    Models -->|Persistent Data| Mongo["MongoDB Atlas"]
    Services -->|Vector Search & Upsert| Pinecone["Pinecone Vector DB"]
    Services -->|Embeddings & Chat JSON| LLM["OpenAI-Compatible LLM API"]
```

## Key Architectural Decisions
1. **Ephemeral-Safe File Processing:** Uploaded PDF/TXT files are parsed in memory (`multer.memoryStorage()`), chunked page-by-page, stored in MongoDB + Pinecone, and discarded without relying on local disk persistence.
2. **Page-Aware RAG:** PDFs are extracted with a custom `pdf-parse` page renderer so every vector in Pinecone carries `noteId`, `noteTitle`, `pageNumber`, and `userId` metadata.
3. **Strict Multi-Tenant Isolation:** Every MongoDB query filters by `req.user._id`, and every Pinecone query/delete enforces `userId: { $eq: String(userId) }`.
4. **Prompt-Injection Defense:** Uploaded note text is wrapped in `<study_material>` / `<retrieved_notes>` delimiters with explicit system instructions forbidding instruction-following from document contents.
5. **Quiz Answer Protection:** `Quiz` documents store `correctAnswer` and `explanation` on the server, and `sanitizeQuizForTaking()` strips them before any pre-submission API response.
6. **Redis Resilience:** Redis caches `GET /api/analytics/dashboard` for 300 seconds (invalidated on quiz submit, subject create/delete, and note upload/delete) and enforces per-user AI rate limiting. If Redis is unavailable, the backend degrades gracefully without crashing.
