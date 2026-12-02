import { NextRequest, NextResponse } from "next/server";
import { listQuizzes } from "@/lib/store";

export async function GET() {
  try {
    const quizzes = (await listQuizzes()).map((q) => ({
      id: q.id,
      topic: q.topic,
      questionCount: q.questions.length,
      createdAt: q.createdAt,
    }));
    return NextResponse.json({ quizzes });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to list quizzes" },
      { status: 500 }
    );
  }
}
