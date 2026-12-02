import OpenAI from "openai";
import type { Question, Quiz } from "./types";

type Provider = "groq" | "nvidia";

function getProvider(): Provider {
  const explicit = (process.env.LLM_PROVIDER || "").toLowerCase();
  if (explicit === "groq" || explicit === "nvidia") return explicit;
  // Auto-detect: prefer Groq if its key is set
  if (process.env.GROQ_API_KEY) return "groq";
  return "nvidia";
}

const PROVIDER_CONFIG: Record<
  Provider,
  {
    envKey: string;
    envModel: string;
    envBaseURL: string;
    defaultModel: string;
    defaultBaseURL: string;
  }
> = {
  groq: {
    envKey: "GROQ_API_KEY",
    envModel: "GROQ_MODEL",
    envBaseURL: "GROQ_BASE_URL",
    defaultModel: "openai/gpt-oss-120b",
    defaultBaseURL: "https://api.groq.com/openai/v1",
  },
  nvidia: {
    envKey: "NVIDIA_API_KEY",
    envModel: "NVIDIA_MODEL",
    envBaseURL: "NVIDIA_BASE_URL",
    defaultModel: "minimaxai/minimax-m3.1-flash",
    defaultBaseURL: "https://integrate.api.nvidia.com/v1",
  },
};

export function getLlmClient(): OpenAI {
  const provider = getProvider();
  const cfg = PROVIDER_CONFIG[provider];
  const apiKey = process.env[cfg.envKey];
  if (!apiKey) {
    throw new Error(
      `${cfg.envKey} is not set. Copy .env.example to .env.local and add your key.`
    );
  }
  return new OpenAI({
    apiKey,
    baseURL: process.env[cfg.envBaseURL] || cfg.defaultBaseURL,
  });
}

export function getModel(): string {
  const provider = getProvider();
  const cfg = PROVIDER_CONFIG[provider];
  return process.env[cfg.envModel] || cfg.defaultModel;
}

function buildPrompt(topic: string, count: number): string {
  return `You are an expert quiz writer for 99.co, an Indonesian property marketplace company.

Generate a ${count}-question multiple-choice quiz for 99 Group employees on the following topic:
"${topic}"

The audience is Indonesian property industry professionals (agents, customer service, marketing).

STRICT REQUIREMENTS:
1. Every question must have BOTH an English version and a Bahasa Indonesia version as SEPARATE fields (questionEn and questionId).
2. Each question has exactly 4 options labeled A, B, C, D. Each option has a separate English text (textEn) and Bahasa Indonesia text (textId).
3. Exactly ONE correct option per question.
4. Include a short explanation for each question as separate English (explanationEn) and Bahasa Indonesia (explanationId) fields, 1-2 sentences each.
5. Difficulty should be appropriate for property industry employees.
6. Do NOT number the questions inside the text.

Return ONLY a valid JSON object with this exact structure (no markdown, no code fences):
{
  "questions": [
    {
      "questionEn": "English question?",
      "questionId": "Pertanyaan Bahasa Indonesia?",
      "options": [
        { "id": "A", "textEn": "English option", "textId": "Opsi Bahasa Indonesia" },
        { "id": "B", "textEn": "English option", "textId": "Opsi Bahasa Indonesia" },
        { "id": "C", "textEn": "English option", "textId": "Opsi Bahasa Indonesia" },
        { "id": "D", "textEn": "English option", "textId": "Opsi Bahasa Indonesia" }
      ],
      "correctOptionId": "A",
      "explanationEn": "English explanation",
      "explanationId": "Penjelasan Bahasa Indonesia"
    }
  ]
}`;
}

function parseQuestions(raw: unknown, topic: string): Quiz {
  let data: any = raw;
  if (typeof raw === "string") {
    const cleaned = raw
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    data = JSON.parse(cleaned);
  }
  const arr = data?.questions;
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error("LLM returned no questions");
  }

  const questions: Question[] = arr.slice(0, 20).map((q: any, i: number) => {
    const options = (q.options || []).slice(0, 4);
    const correct = q.correctOptionId || options[0]?.id || "A";
    return {
      id: i + 1,
      questionEn: String(q.questionEn || q.question || ""),
      questionId: String(q.questionId || q.question || ""),
      options: options.map((o: any) => ({
        id: String(o.id),
        textEn: String(o.textEn ?? o.text ?? ""),
        textId: String(o.textId ?? o.text ?? ""),
      })),
      correctOptionId: String(correct),
      explanationEn: q.explanationEn ? String(q.explanationEn) : undefined,
      explanationId: q.explanationId ? String(q.explanationId) : undefined,
    };
  });

  return {
    id: crypto.randomUUID(),
    topic,
    questions,
    createdAt: new Date().toISOString(),
  };
}

export async function generateQuiz(topic: string): Promise<Quiz> {
  const count = Math.min(
    Math.max(parseInt(process.env.QUIZ_QUESTION_COUNT || "10", 10) || 10, 3),
    20
  );
  const client = getLlmClient();

  const messages = [{ role: "user" as const, content: buildPrompt(topic, count) }];

  let completion;
  try {
    completion = await client.chat.completions.create({
      model: getModel(),
      messages,
      temperature: 0.7,
      max_tokens: 8192,
      response_format: { type: "json_object" },
    });
  } catch (err: any) {
    // Some NIM models don't support response_format — retry without it
    if (err?.status === 400 || err?.status === 422) {
      completion = await client.chat.completions.create({
        model: getModel(),
        messages,
        temperature: 0.7,
        max_tokens: 8192,
      });
    } else {
      throw err;
    }
  }

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("Empty response from LLM");

  return parseQuestions(JSON.parse(content), topic);
}
