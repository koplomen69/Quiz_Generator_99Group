import fs from "fs";
import path from "path";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { Quiz, QuizResult } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const QUIZZES_FILE = path.join(DATA_DIR, "quizzes.json");
const RESULTS_FILE = path.join(DATA_DIR, "results.json");
let database: NeonQueryFunction<false, false> | undefined;

async function getDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL) {
      throw new Error("DATABASE_URL must be configured on Vercel.");
    }
    return null;
  }

  database ??= neon(url);
  await database`CREATE TABLE IF NOT EXISTS quiz_records (
    id text PRIMARY KEY,
    kind text NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL
  )`;
  return database;
}

function readJson<T>(file: string, fallback: T): T {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, "utf-8")) as T;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, data: unknown) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Quizzes saved before the bilingual split have `question`/`text` fields
// instead of questionEn/questionId — treat them as invalid.
function isValidQuiz(q: any): q is Quiz {
  return (
    q &&
    Array.isArray(q.questions) &&
    q.questions.length > 0 &&
    typeof q.questions[0].questionEn === "string"
  );
}

export async function listQuizzes(): Promise<Quiz[]> {
  const sql = await getDatabase();
  if (sql) {
    const rows = await sql`
      SELECT data FROM quiz_records
      WHERE kind = 'quiz'
      ORDER BY created_at DESC
    `;
    return rows
      .map((row) => row.data as Quiz)
      .filter(isValidQuiz);
  }

  const quizzes = readJson<Quiz[]>(QUIZZES_FILE, []);
  return quizzes
    .filter(isValidQuiz)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getQuiz(id: string): Promise<Quiz | undefined> {
  const sql = await getDatabase();
  if (sql) {
    const rows = await sql`
      SELECT data FROM quiz_records
      WHERE kind = 'quiz' AND id = ${id}
      LIMIT 1
    `;
    const quiz = rows[0]?.data as Quiz | undefined;
    return quiz && isValidQuiz(quiz) ? quiz : undefined;
  }

  const quiz = readJson<Quiz[]>(QUIZZES_FILE, []).find((q) => q.id === id);
  return quiz && isValidQuiz(quiz) ? quiz : undefined;
}

export async function saveQuiz(quiz: Quiz): Promise<Quiz> {
  const sql = await getDatabase();
  if (sql) {
    await sql`
      INSERT INTO quiz_records (id, kind, data, created_at)
      VALUES (${quiz.id}, 'quiz', ${JSON.stringify(quiz)}::jsonb, ${quiz.createdAt})
    `;
    return quiz;
  }

  const quizzes = readJson<Quiz[]>(QUIZZES_FILE, []);
  quizzes.push(quiz);
  writeJson(QUIZZES_FILE, quizzes);
  return quiz;
}

export async function saveResult(result: QuizResult): Promise<QuizResult> {
  const sql = await getDatabase();
  if (sql) {
    await sql`
      INSERT INTO quiz_records (id, kind, data, created_at)
      VALUES (
        ${crypto.randomUUID()},
        'result',
        ${JSON.stringify(result)}::jsonb,
        ${result.completedAt}
      )
    `;
    return result;
  }

  const results = readJson<QuizResult[]>(RESULTS_FILE, []);
  results.push(result);
  writeJson(RESULTS_FILE, results);
  return result;
}

export async function listResults(): Promise<QuizResult[]> {
  const sql = await getDatabase();
  if (sql) {
    const rows = await sql`
      SELECT data FROM quiz_records
      WHERE kind = 'result'
      ORDER BY created_at DESC
    `;
    return rows.map((row) => row.data as QuizResult);
  }

  return readJson<QuizResult[]>(RESULTS_FILE, []).sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt)
  );
}
