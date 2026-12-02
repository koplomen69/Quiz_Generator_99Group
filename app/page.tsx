"use client";

import { useCallback, useEffect, useState } from "react";
import type { Quiz, QuizResult } from "@/lib/types";

const SUGGESTIONS = [
  "Top skills of a property agent in 2025",
  "Property Market updates in Jakarta",
  "KPR (mortgage) basics for property agents",
  "How to handle price negotiations with buyers",
  "99.co platform features and listing best practices",
  "Property tax (PBB) and legal documents in Indonesia",
];

type View =
  | { name: "home" }
  | { name: "loading"; topic: string }
  | { name: "quiz"; quiz: Quiz }
  | { name: "result"; quiz: Quiz; result: QuizResult }
  | { name: "history" };

type Lang = "en" | "id" | "both";

interface QuizSummary {
  id: string;
  topic: string;
  questionCount: number;
  createdAt: string;
}

export default function Home() {
  const [view, setView] = useState<View>({ name: "home" });
  const [topic, setTopic] = useState("");
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("both");

  const pick = useCallback(
    (en?: string, id?: string) => {
      if (lang === "en") return en || id || "";
      if (lang === "id") return id || en || "";
      return [en, id].filter(Boolean).join(" / ");
    },
    [lang]
  );

  const loadLists = useCallback(async () => {
    try {
      const [q, r] = await Promise.all([
        fetch("/api/quizzes").then((res) => res.json()),
        fetch("/api/results").then((res) => res.json()),
      ]);
      setQuizzes(q.quizzes || []);
      setResults(r.results || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  async function generate(t?: string) {
    const value = (t ?? topic).trim();
    if (!value) return;
    setError(null);
    setTopic(value);
    setView({ name: "loading", topic: value });
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setQuiz(data);
      setAnswers({});
      await loadLists();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
      setView({ name: "home" });
    }
  }

  function setQuiz(quiz: Quiz) {
    setView({ name: "quiz", quiz });
  }

  async function openQuiz(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/quiz/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Not found");
      setAnswers({});
      setView({ name: "quiz", quiz: data });
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function submitQuiz() {
    if (view.name !== "quiz") return;
    const quiz = view.quiz;
    setError(null);
    try {
      const res = await fetch(`/api/quiz/${quiz.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");
      await loadLists();
      setView({ name: "result", quiz, result: data });
    } catch (err: any) {
      setError(err.message);
    }
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="container">
      <header>
        <div className="logo">99</div>
        <div>
          <h1>Property Quiz Builder</h1>
        </div>
      </header>
      <p className="subtitle">
        Generate bilingual (English / Bahasa Indonesia) quizzes on property
        industry topics for 99 Group employees — powered by AI (Groq / NVIDIA NIM).
      </p>

      {view.name === "home" && (
        <>
          <div className="card">
            <label htmlFor="topic">Quiz topic</label>
            <input
              id="topic"
              type="text"
              placeholder='e.g. "Property Market updates in Jakarta"'
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && generate()}
            />
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  className="chip"
                  onClick={() => {
                    setTopic(s);
                    generate(s);
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              className="btn btn-primary"
              onClick={() => generate()}
              disabled={!topic.trim()}
            >
              Generate Quiz
            </button>
            {error && <div className="error">{error}</div>}
          </div>

          {quizzes.length > 0 && (
            <div className="card">
              <div className="section-title">Saved quizzes</div>
              <div className="quiz-list">
                {quizzes.map((q) => (
                  <div
                    key={q.id}
                    className="quiz-item"
                    onClick={() => openQuiz(q.id)}
                  >
                    <div>
                      <div className="topic">{q.topic}</div>
                      <div className="meta">
                        {q.questionCount} questions ·{" "}
                        {new Date(q.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.length > 0 && (
            <div className="card">
              <div className="section-title">Recent attempts</div>
              {results.slice(0, 8).map((r, i) => {
                const quiz = quizzes.find((q) => q.id === r.quizId);
                const pct = Math.round((r.score / r.total) * 100);
                return (
                  <div className="history-item" key={i}>
                    <span>{quiz?.topic || r.quizId}</span>
                    <span
                      className={`score-badge ${
                        pct >= 70 ? "good" : pct >= 50 ? "mid" : "bad"
                      }`}
                    >
                      {r.score}/{r.total}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {view.name === "loading" && (
        <div className="card">
          <div className="loading">
            <div className="spinner" />
            <div>Generating quiz on “{view.topic}”…</div>
            <div style={{ fontSize: "0.82rem" }}>
              This usually takes 5–20 seconds depending on the model.
            </div>
          </div>
        </div>
      )}

      {(view.name === "quiz" || view.name === "result") && (
        <div className="card">
          <div className="quiz-meta">
            <div className="quiz-topic">{view.quiz.topic}</div>
            <div className="quiz-count">
              {view.quiz.questions.length} questions
            </div>
          </div>

          <div className="lang-toggle">
            {(
              [
                ["en", "English"],
                ["id", "Indonesia"],
                ["both", "Both"],
              ] as [Lang, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                className={`lang-btn ${lang === value ? "active" : ""}`}
                onClick={() => setLang(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {view.name === "result" ? (
            <>
              <div className="result-score">
                {Math.round((view.result.score / view.result.total) * 100)}%
              </div>
              <div className="result-sub">
                {view.result.score} / {view.result.total} correct
              </div>
              {view.quiz.questions.map((q, i) => {
                const chosen = view.result.answers[q.id];
                return (
                  <div className="question" key={q.id}>
                    <div className="q-num">QUESTION {i + 1}</div>
                    <div className="q-text">
                      {pick(q.questionEn, q.questionId)}
                    </div>
                    <div className="options">
                      {q.options.map((o) => {
                        let cls = "option";
                        if (o.id === q.correctOptionId) cls += " correct";
                        else if (o.id === chosen) cls += " wrong";
                        return (
                          <div className={cls} key={o.id}>
                            <span className="opt-letter">{o.id}</span>
                            <span>{pick(o.textEn, o.textId)}</span>
                          </div>
                        );
                      })}
                    </div>
                    {(q.explanationEn || q.explanationId) && (
                      <div className="explanation">
                        {pick(q.explanationEn, q.explanationId)}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          ) : (
            <>
              {view.quiz.questions.map((q, i) => (
                <div className="question" key={q.id}>
                  <div className="q-num">QUESTION {i + 1}</div>
                  <div className="q-text">
                    {pick(q.questionEn, q.questionId)}
                  </div>
                  <div className="options">
                    {q.options.map((o) => (
                      <button
                        key={o.id}
                        className={`option ${
                          answers[q.id] === o.id ? "selected" : ""
                        }`}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: o.id }))
                        }
                      >
                        <span className="opt-letter">{o.id}</span>
                        <span>{pick(o.textEn, o.textId)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

          {error && <div className="error">{error}</div>}

          <div className="back-row">
            <button
              className="btn btn-secondary"
              onClick={() => {
                setView({ name: "home" });
                loadLists();
              }}
            >
              Back
            </button>
            {view.name === "quiz" && (
              <button
                className="btn btn-primary"
                onClick={submitQuiz}
                disabled={answeredCount < view.quiz.questions.length}
              >
                Submit Quiz ({answeredCount}/{view.quiz.questions.length})
              </button>
            )}
          </div>
          {view.name === "quiz" &&
            answeredCount < view.quiz.questions.length && (
              <p
                style={{
                  textAlign: "center",
                  color: "var(--muted)",
                  fontSize: "0.8rem",
                  marginTop: "0.5rem",
                }}
              >
                Answer all questions to submit.
              </p>
            )}
        </div>
      )}
    </div>
  );
}
