import { NextRequest, NextResponse } from "next/server";
import { getQuiz, saveResult } from "@/lib/store";
import type { QuizResult } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }
  return NextResponse.json(quiz);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  const body = await req.json();
  const answers: Record<number, string> = body?.answers || {};

  let score = 0;
  for (const q of quiz.questions) {
    if (answers[q.id] === q.correctOptionId) score++;
  }

  const result: QuizResult = {
    quizId: id,
    answers,
    score,
    total: quiz.questions.length,
    completedAt: new Date().toISOString(),
  };
  await saveResult(result);
  return NextResponse.json(result);
}
