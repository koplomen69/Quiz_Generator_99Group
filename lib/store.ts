import fs from "fs";
import path from "path";
import type { Quiz, QuizResult } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const QUIZZES_FILE = path.join(DATA_DIR, "quizzes.json");
const RESULTS_FILE = path.join(DATA_DIR, "results.json");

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

export function listQuizzes(): Quiz[] {
  const quizzes = readJson<Quiz[]>(QUIZZES_FILE, []);
  return quizzes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getQuiz(id: string): Quiz | undefined {
  return readJson<Quiz[]>(QUIZZES_FILE, []).find((q) => q.id === id);
}

export function saveQuiz(quiz: Quiz): Quiz {
  const quizzes = readJson<Quiz[]>(QUIZZES_FILE, []);
  quizzes.push(quiz);
  writeJson(QUIZZES_FILE, quizzes);
  return quiz;
}

export function saveResult(result: QuizResult): QuizResult {
  const results = readJson<QuizResult[]>(RESULTS_FILE, []);
  results.push(result);
  writeJson(RESULTS_FILE, results);
  return result;
}

export function listResults(): QuizResult[] {
  return readJson<QuizResult[]>(RESULTS_FILE, []).sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt)
  );
}
