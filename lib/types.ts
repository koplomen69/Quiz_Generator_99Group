export interface QuestionOption {
  id: string; // "A" | "B" | "C" | "D"
  text: string; // bilingual: "English / Bahasa Indonesia"
}

export interface Question {
  id: number;
  question: string; // bilingual: "English? / Bahasa Indonesia?"
  options: QuestionOption[];
  correctOptionId: string; // "A" | "B" | "C" | "D"
  explanation?: string; // bilingual explanation
}

export interface Quiz {
  id: string;
  topic: string;
  questions: Question[];
  createdAt: string;
}

export interface QuizResult {
  quizId: string;
  answers: Record<number, string>; // questionId -> optionId
  score: number;
  total: number;
  completedAt: string;
}
