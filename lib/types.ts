export interface QuestionOption {
  id: string; // "A" | "B" | "C" | "D"
  textEn: string;
  textId: string; // Bahasa Indonesia
}

export interface Question {
  id: number;
  questionEn: string;
  questionId: string; // Bahasa Indonesia
  options: QuestionOption[];
  correctOptionId: string; // "A" | "B" | "C" | "D"
  explanationEn?: string;
  explanationId?: string; // Bahasa Indonesia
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
