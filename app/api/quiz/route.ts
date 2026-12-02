import { NextRequest, NextResponse } from "next/server";
import { generateQuiz } from "@/lib/llm";
import { saveQuiz } from "@/lib/store";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = String(body?.topic || "").trim();
    if (!topic) {
      return NextResponse.json(
        { error: "Topic is required" },
        { status: 400 }
      );
    }

    const quiz = await generateQuiz(topic);
    saveQuiz(quiz);
    return NextResponse.json(quiz);
  } catch (err: any) {
    console.error("Quiz generation failed:", err);
    const message =
      err?.message || "Failed to generate quiz. Check your NVIDIA_API_KEY.";
    const status = message.includes("NVIDIA_API_KEY") ? 500 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
