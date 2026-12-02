# 99.co Employee Property Quiz Builder

An AI-powered quiz generation system that creates **bilingual (English / Bahasa Indonesia)** multiple-choice quizzes on property industry topics for 99 Group employees — e.g. *"Top skills of a property agent in 2025"* or *"Property Market updates in Jakarta"*.

Built with Next.js + an **OpenAI-compatible LLM API**. Two free providers are supported and switchable via env vars:

- **Groq** (`openai/gpt-oss-120b`) — default; ~8s per 10-question quiz
- **NVIDIA NIM** (`minimaxai/minimax-m3.1-flash`) — alternative

## Features

- Topic → LLM-generated quiz with **bilingual questions, options, and explanations**
- Interactive quiz player with instant scoring and per-question answer review
- Quiz history + recent attempt scores persisted locally
- Provider, model, question count, and base URL all configurable via env vars
- Sample generated output in `samples/`

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` (see `.env.example`) — pick ONE provider:

   ```bash
   # Groq (recommended — fast)
   LLM_PROVIDER=groq
   GROQ_API_KEY=gsk-your-key-here    # free key: https://console.groq.com/keys
   GROQ_MODEL=openai/gpt-oss-120b

   # or NVIDIA NIM
   # LLM_PROVIDER=nvidia
   # NVIDIA_API_KEY=nvapi-your-key-here  # free key: https://build.nvidia.com/
   # NVIDIA_MODEL=minimaxai/minimax-m3.1-flash

   QUIZ_QUESTION_COUNT=10
   ```

3. Run:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000

## How it works

```
User enters topic
   → POST /api/quiz
      → lib/llm.ts builds a strict bilingual JSON prompt
      → Groq / NVIDIA NIM (OpenAI-compatible chat completions) returns questions
      → response is parsed/validated into typed Question[]
      → saved to data/quizzes.json
   → UI renders interactive quiz player
   → Submit → POST /api/quiz/[id] scores answers, saves to data/results.json
```

## Project structure

```
app/
  page.tsx               # single-page UI (generate / play / results / history)
  api/quiz/route.ts      # POST: generate a quiz from a topic
  api/quiz/[id]/route.ts # GET: load quiz, POST: submit answers + score
  api/quizzes/route.ts   # GET: list saved quizzes
  api/results/route.ts   # GET: list quiz attempts
lib/
  llm.ts                 # provider-aware LLM client + prompt + response parsing
  store.ts               # JSON-file persistence (data/)
  types.ts               # Quiz / Question / QuizResult types
data/                   # runtime storage (gitignored)
samples/                # example generated quiz output
```

## Notes / what could be improved

- Storage is a JSON file — fine for a demo; swap `lib/store.ts` for Postgres/Supabase for production.
- No auth — quizzes are visible to anyone who can reach the app.
- Generation relies on the model returning clean JSON; a retry/fallback parse handles most cases but a JSON-schema-constrained model would be more robust.
- NVIDIA NIM free-tier models are reasoning-heavy (~2 min for a 10-question quiz); Groq's gpt-oss-120b is much faster for this workload.
