"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { encodeSegment } from "@/lib/types";
import { cn } from "@/lib/utils";

type QuizItem = {
  index: number;
  noteSlug: string;
  type: "choice" | "fill" | "app";
  question: string;
  options?: string[];
  correctAnswer: string;
  difficulty?: string;
};

type AnswerInfo = {
  index: number;
  question: string;
  userAnswer: string | null;
  isCorrect: number | null;
  explanation: string | null;
  correctAnswer: string;
  noteSlug: string;
};

type Props = {
  record: { id: string; status: string; quiz: QuizItem[] } | null;
  initialAnswers: AnswerInfo[];
};

type HistoryRecord = {
  id: string;
  date: string;
  status: string;
  questionCount: number;
  correctCount: number;
};

export function PracticeClient({ record, initialAnswers }: Props) {
  const [status, setStatus] = useState<"idle" | "generating" | "answering" | "submitting" | "result">(
    record ? (record.status === "submitted" ? "result" : "answering") : "idle"
  );
  const [quiz, setQuiz] = useState<QuizItem[]>(record?.quiz ?? []);
  const [recordId, setRecordId] = useState(record?.id ?? "");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [results, setResults] = useState<AnswerInfo[]>(initialAnswers);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [viewingHistory, setViewingHistory] = useState<{ id: string; quiz: QuizItem[]; results: AnswerInfo[] } | null>(null);

  useEffect(() => {
    fetch("/api/practice/history")
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: HistoryRecord[] }) => {
        if (json.ok && json.data) setHistory(json.data);
      })
      .catch(() => {});
  }, []);

  const viewHistory = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/practice/${id}`);
      const json = (await res.json()) as {
        ok: boolean;
        data?: { record: { quiz: QuizItem[] }; answers: (AnswerInfo & { questionIndex: number })[] };
        error?: string;
      };
      if (!json.ok) throw new Error(json.error ?? "加载失败");
      const answersList = json.data!.answers.map((a) => ({
        index: a.questionIndex,
        question: a.question,
        userAnswer: a.userAnswer,
        isCorrect: a.isCorrect,
        explanation: a.explanation,
        correctAnswer: a.correctAnswer,
        noteSlug: a.noteSlug,
      }));
      setViewingHistory({ id, quiz: json.data!.record.quiz, results: answersList });
    } catch (e) {
      setError(e instanceof Error ? e.message : "网络错误");
    }
  }, []);

  const generate = useCallback(async () => {
    setStatus("generating");
    setError("");
    try {
      const res = await fetch("/api/practice/generate", { method: "POST" });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { record: { id: string; quiz: QuizItem[] } };
        error?: string;
      };
      if (!json.ok) throw new Error(json.error ?? "生成失败");
      setQuiz(json.data!.record.quiz);
      setRecordId(json.data!.record.id);
      setAnswers({});
      setResults([]);
      setStatus("answering");
    } catch (e) {
      setError(e instanceof Error ? e.message : "网络错误");
      setStatus("idle");
    }
  }, []);

  const submit = useCallback(async () => {
    if (quiz.length === 0) return;
    setStatus("submitting");
    setError("");
    try {
      const userAnswers = quiz.map((q) => ({
        index: q.index,
        answer: answers[q.index] ?? "",
      }));
      const res = await fetch(`/api/practice/${recordId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: userAnswers }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { results: AnswerInfo[] };
        error?: string;
      };
      if (!json.ok) throw new Error(json.error ?? "判卷失败");
      setResults(json.data!.results);
      setStatus("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "网络错误");
      setStatus("answering");
    }
  }, [quiz, answers, recordId]);

  const handleRetry = useCallback(() => {
    setAnswers({});
    setResults([]);
    setStatus("answering");
  }, []);

  return (
    <div className="container-blog max-w-[var(--container-narrow)] py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">每日练习</h1>
        <p className="mt-2 text-muted-foreground">
          AI 依据笔记生成 10 道题，帮你巩固知识。
        </p>
      </header>

      {error && (
        <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {status === "idle" && (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="mb-4 text-muted-foreground">今日练习还没生成</p>
          <button
            onClick={generate}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            开始今日练习
          </button>
        </div>
      )}

      {status === "generating" && (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="animate-pulse text-muted-foreground">AI 正在根据笔记出题，请稍候……</p>
        </div>
      )}

      {status === "answering" && quiz.length > 0 && (
        <div>
          <div className="mb-6 space-y-6">
            {quiz.map((q) => (
              <div key={q.index} className="rounded-lg border border-border p-5">
                <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded bg-muted px-1.5 py-0.5">
                    {q.index + 1}/{quiz.length}
                  </span>
                  <span className="rounded bg-muted px-1.5 py-0.5">
                    {q.type === "choice" ? "选择题" : q.type === "fill" ? "填空题" : "应用题"}
                  </span>
                  {q.difficulty && (
                    <span className="rounded bg-muted px-1.5 py-0.5">
                      {q.difficulty === "hard" ? "困难" : q.difficulty === "medium" ? "中等" : "基础"}
                    </span>
                  )}
                </div>
                <p className="mb-3 text-sm leading-relaxed">{q.question}</p>
                {q.type === "choice" && q.options && (
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => (
                      <label
                        key={oi}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-sm transition-colors",
                          answers[q.index] === String.fromCharCode(65 + oi)
                            ? "border-primary bg-primary/5"
                            : "hover:bg-muted"
                        )}
                      >
                        <input
                          type="radio"
                          name={`q-${q.index}`}
                          value={String.fromCharCode(65 + oi)}
                          checked={answers[q.index] === String.fromCharCode(65 + oi)}
                          onChange={() =>
                            setAnswers((a) => ({ ...a, [q.index]: String.fromCharCode(65 + oi) }))
                          }
                          className="text-primary"
                        />
                        <span className="font-medium">{String.fromCharCode(65 + oi)}.</span>
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {q.type === "fill" && (
                  <input
                    type="text"
                    placeholder="输入答案……"
                    value={answers[q.index] ?? ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.index]: e.target.value }))}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary"
                  />
                )}
                {q.type !== "choice" && q.type !== "fill" && (
                  <textarea
                    placeholder="输入你的解答……"
                    rows={3}
                    value={answers[q.index] ?? ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.index]: e.target.value }))}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary"
                  />
                )}
              </div>
            ))}
          </div>
          <button
            onClick={submit}
            className="w-full rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            提交答案
          </button>
        </div>
      )}

      {status === "submitting" && (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="animate-pulse text-muted-foreground">AI 正在判卷，请稍候……</p>
        </div>
      )}

      {status === "result" && results.length > 0 && (
        <div>
          <div className="mb-6 flex items-center justify-between rounded-lg bg-muted p-4">
            <div>
              <span className="text-lg font-semibold">
                正确率：{(results.filter((r) => r.isCorrect).length / results.length) * 100}%
              </span>
              <span className="ml-3 text-sm text-muted-foreground">
                {results.filter((r) => r.isCorrect).length} / {results.length}
              </span>
            </div>
            <button
              onClick={handleRetry}
              className="text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              重新答题
            </button>
          </div>
          <div className="space-y-4">
            {results.map((r) => (
              <div
                key={r.index}
                className={cn(
                  "rounded-lg border p-5",
                  r.isCorrect ? "border-green-500/30" : "border-red-500/30"
                )}
              >
                <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-medium",
                      r.isCorrect ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                    )}
                  >
                    {r.isCorrect ? "✓ 正确" : "✗ 错误"}
                  </span>
                  <span>第 {r.index + 1} 题</span>
                </div>
                <p className="mb-2 text-sm">{r.question}</p>
                <div className="space-y-1 text-sm">
                  {!r.isCorrect && (
                    <p>
                      <span className="text-muted-foreground">你的答案：</span>
                      <span className="text-red-600">{r.userAnswer ?? "未作答"}</span>
                    </p>
                  )}
                  <p>
                    <span className="text-muted-foreground">正确答案：</span>
                    <span className={r.isCorrect ? "text-green-600" : "text-foreground"}>
                      {r.correctAnswer}
                    </span>
                  </p>
                  {r.explanation && (
                    <p className="mt-2 rounded-md bg-muted p-2.5 leading-relaxed text-muted-foreground">
                      {r.explanation}
                    </p>
                  )}
                  <p className="mt-1">
                    <Link
                      href={`/notes/${encodeSegment(r.noteSlug)}`}
                      className="text-xs text-primary transition-colors hover:text-primary/80"
                    >
                      查看笔记 →
                    </Link>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewingHistory ? (
        <div className="mt-12 border-t border-border pt-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold">历史试卷回顾</h2>
            <button
              onClick={() => setViewingHistory(null)}
              className="text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              ← 返回列表
            </button>
          </div>
          <div className="space-y-4">
            {viewingHistory.results.map((r) => (
              <div
                key={r.index}
                className={cn(
                  "rounded-lg border p-5",
                  r.isCorrect ? "border-green-500/30" : "border-red-500/30"
                )}
              >
                <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-medium",
                      r.isCorrect ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                    )}
                  >
                    {r.isCorrect ? "✓ 正确" : "✗ 错误"}
                  </span>
                  <span>第 {r.index + 1} 题</span>
                </div>
                <p className="mb-2 text-sm">{r.question}</p>
                <div className="space-y-1 text-sm">
                  {!r.isCorrect && (
                    <p>
                      <span className="text-muted-foreground">你的答案：</span>
                      <span className="text-red-600">{r.userAnswer ?? "未作答"}</span>
                    </p>
                  )}
                  <p>
                    <span className="text-muted-foreground">正确答案：</span>
                    <span className={r.isCorrect ? "text-green-600" : "text-foreground"}>
                      {r.correctAnswer}
                    </span>
                  </p>
                  {r.explanation && (
                    <p className="mt-2 rounded-md bg-muted p-2.5 leading-relaxed text-muted-foreground">
                      {r.explanation}
                    </p>
                  )}
                  <p className="mt-1">
                    <Link
                      href={`/notes/${encodeSegment(r.noteSlug)}`}
                      className="text-xs text-primary transition-colors hover:text-primary/80"
                    >
                      查看笔记 →
                    </Link>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        history.length > 0 && (
          <div className="mt-12 border-t border-border pt-8">
            <h2 className="mb-4 text-lg font-semibold">历史记录</h2>
            <ul className="space-y-1">
              {history.map((h) => (
                <li key={h.id}>
                  <button
                    onClick={() => viewHistory(h.id)}
                    className="group flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted"
                  >
                    <span className="text-sm">{h.date}</span>
                    <span className="text-sm text-muted-foreground">
                      {h.status === "submitted"
                        ? `${h.correctCount} / ${h.questionCount}`
                        : "未完成"}
                    </span>
                    <span className="text-xs text-muted-foreground transition-colors group-hover:text-primary">
                      查看 →
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
    </div>
  );
}