import "server-only";
import { getDb, ensureSchema } from "@/lib/db";

export type QuizItem = {
  index: number;
  noteSlug: string;
  type: "choice" | "fill" | "app";
  question: string;
  options?: string[];
  correctAnswer: string;
  kind?: "comprehensive" | "point";
  knowledgePointIds?: string[];
};

export type PracticeOptions = {
  count: number;
  mode: "comprehensive" | "point" | "mixed";
  compRatio: number;
};

export type PracticeRecord = {
  id: string;
  date: string;
  noteSlugs: string[];
  questionCount: number;
  correctCount: number;
  status: "pending" | "submitted";
  quiz: QuizItem[];
  createdAt: string;
  options?: PracticeOptions;
};

export type AnswerRow = {
  id: number;
  recordId: string;
  questionIndex: number;
  noteSlug: string;
  question: string;
  questionType: string;
  options: string | null;
  userAnswer: string | null;
  correctAnswer: string;
  isCorrect: number | null;
  explanation: string | null;
};

export type NotePracticeStats = {
  slug: string;
  totalAttempts: number;
  totalQuestions: number;
  correctCount: number;
  lastPracticeDate: string | null;
};

function mapRecord(row: Record<string, unknown>): PracticeRecord {
  return {
    id: String(row.id),
    date: String(row.date),
    noteSlugs: JSON.parse(String(row.note_slugs)),
    questionCount: Number(row.question_count),
    correctCount: Number(row.correct_count),
    status: String(row.status) as "pending" | "submitted",
    quiz: JSON.parse(String(row.quiz_json)),
    createdAt: String(row.created_at),
  };
}

function mapAnswerRow(row: Record<string, unknown>): AnswerRow {
  return {
    id: Number(row.id),
    recordId: String(row.record_id),
    questionIndex: Number(row.question_index),
    noteSlug: String(row.note_slug),
    question: String(row.question),
    questionType: String(row.question_type),
    options: row.options == null ? null : String(row.options),
    userAnswer: row.user_answer == null ? null : String(row.user_answer),
    correctAnswer: String(row.correct_answer),
    isCorrect: row.is_correct == null ? null : Number(row.is_correct),
    explanation: row.explanation == null ? null : String(row.explanation),
  };
}

export function todayLocalDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function getTodayRecord(): Promise<PracticeRecord | null> {
  await ensureSchema();
  const today = todayLocalDate();
  const rs = await getDb().execute({
    sql: "SELECT * FROM practice_records WHERE date = ? LIMIT 1",
    args: [today],
  });
  return rs.rows[0] ? mapRecord(rs.rows[0] as Record<string, unknown>) : null;
}

export async function getRecord(id: string): Promise<PracticeRecord | null> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM practice_records WHERE id = ? LIMIT 1",
    args: [id],
  });
  return rs.rows[0] ? mapRecord(rs.rows[0] as Record<string, unknown>) : null;
}

export async function listRecords(
  limit = 10,
  offset = 0
): Promise<PracticeRecord[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM practice_records ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?",
    args: [limit, offset],
  });
  return rs.rows.map((r) => mapRecord(r as Record<string, unknown>));
}

export async function countRecords(): Promise<number> {
  await ensureSchema();
  const rs = await getDb().execute("SELECT COUNT(*) as n FROM practice_records");
  return Number(rs.rows[0].n);
}

/** 最近 N 天出过的笔记 slug（用于多样性约束，避免连续重复） */
export async function getRecentPracticedSlugs(days: number): Promise<string[]> {
  await ensureSchema();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const y = cutoff.getFullYear();
  const m = String(cutoff.getMonth() + 1).padStart(2, "0");
  const d = String(cutoff.getDate()).padStart(2, "0");
  const dateStr = `${y}-${m}-${d}`;
  const rs = await getDb().execute({
    sql: "SELECT note_slugs FROM practice_records WHERE date >= ? ORDER BY date DESC",
    args: [dateStr],
  });
  const set = new Set<string>();
  for (const row of rs.rows) {
    const slugs = JSON.parse(String(row.note_slugs)) as string[];
    for (const s of slugs) set.add(s);
  }
  return [...set];
}

export async function createPracticeRecord(
  id: string,
  date: string,
  noteSlugs: string[],
  quiz: QuizItem[],
  options?: PracticeOptions
): Promise<void> {
  await ensureSchema();
  await getDb().execute({
    sql: `
      INSERT INTO practice_records (id, date, note_slugs, question_count, quiz_json, status)
      VALUES (?, ?, ?, ?, ?, 'pending')
    `,
    args: [id, date, JSON.stringify(noteSlugs), quiz.length, JSON.stringify(quiz)],
  });
  if (options) {
    await getDb().execute({
      sql: `INSERT INTO practice_options (record_id, options_json) VALUES (?, ?)
            ON CONFLICT(record_id) DO UPDATE SET options_json = excluded.options_json`,
      args: [id, JSON.stringify(options)],
    });
  }
}

/** 删除一份练习记录（重新生成时用），连带答案与配置 */
export async function deletePracticeRecord(id: string): Promise<void> {
  await ensureSchema();
  await getDb().execute({ sql: "DELETE FROM practice_options WHERE record_id = ?", args: [id] });
  await getDb().execute({ sql: "DELETE FROM practice_answers WHERE record_id = ?", args: [id] });
  await getDb().execute({ sql: "DELETE FROM practice_records WHERE id = ?", args: [id] });
}

export async function getAnswers(recordId: string): Promise<AnswerRow[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: "SELECT * FROM practice_answers WHERE record_id = ? ORDER BY question_index",
    args: [recordId],
  });
  return rs.rows.map((r) => mapAnswerRow(r as Record<string, unknown>));
}

export async function batchInsertAnswers(
  recordId: string,
  items: QuizItem[]
): Promise<void> {
  await ensureSchema();
  for (const item of items) {
    await getDb().execute({
      sql: `
        INSERT INTO practice_answers (record_id, question_index, note_slug, question, question_type, options, correct_answer)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        recordId,
        item.index,
        item.noteSlug,
        item.question,
        item.type,
        item.options ? JSON.stringify(item.options) : null,
        item.correctAnswer,
      ],
    });
  }
}

export async function submitAnswers(
  recordId: string,
  userAnswers: { index: number; answer: string }[]
): Promise<void> {
  await ensureSchema();
  for (const ua of userAnswers) {
    await getDb().execute({
      sql: "UPDATE practice_answers SET user_answer = ? WHERE record_id = ? AND question_index = ?",
      args: [ua.answer, recordId, ua.index],
    });
  }
  await getDb().execute({
    sql: "UPDATE practice_records SET status = 'submitted' WHERE id = ?",
    args: [recordId],
  });
}

export async function gradeAndUpdate(
  recordId: string,
  results: { index: number; isCorrect: boolean; explanation: string }[]
): Promise<void> {
  await ensureSchema();
  let correct = 0;
  for (const r of results) {
    if (r.isCorrect) correct++;
    await getDb().execute({
      sql: "UPDATE practice_answers SET is_correct = ?, explanation = ? WHERE record_id = ? AND question_index = ?",
      args: [r.isCorrect ? 1 : 0, r.explanation, recordId, r.index],
    });
  }
  await getDb().execute({
    sql: "UPDATE practice_records SET correct_count = ? WHERE id = ?",
    args: [correct, recordId],
  });
}

export async function getNotePracticeStats(slug: string): Promise<NotePracticeStats> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: `
      SELECT
        COUNT(*) as total_questions,
        COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) as correct_count,
        COALESCE(MAX(pr.date), '') as last_practice_date,
        COUNT(DISTINCT pr.id) as total_attempts
      FROM practice_answers pa
      JOIN practice_records pr ON pr.id = pa.record_id
      WHERE pa.note_slug = ? AND pa.is_correct IS NOT NULL
    `,
    args: [slug],
  });
  const row = rs.rows[0] as Record<string, unknown>;
  return {
    slug,
    totalAttempts: Number(row.total_attempts),
    totalQuestions: Number(row.total_questions),
    correctCount: Number(row.correct_count),
    lastPracticeDate: String(row.last_practice_date) || null,
  };
}

export async function getAllNotePracticeStats(): Promise<NotePracticeStats[]> {
  await ensureSchema();
  const rs = await getDb().execute({
    sql: `
      SELECT
        pa.note_slug as slug,
        COUNT(*) as total_questions,
        COALESCE(SUM(CASE WHEN pa.is_correct = 1 THEN 1 ELSE 0 END), 0) as correct_count,
        COALESCE(MAX(pr.date), '') as last_practice_date,
        COUNT(DISTINCT pr.id) as total_attempts
      FROM practice_answers pa
      JOIN practice_records pr ON pr.id = pa.record_id
      WHERE pa.is_correct IS NOT NULL
      GROUP BY pa.note_slug
    `,
  });
  return rs.rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      slug: String(row.slug),
      totalAttempts: Number(row.total_attempts),
      totalQuestions: Number(row.total_questions),
      correctCount: Number(row.correct_count),
      lastPracticeDate: String(row.last_practice_date) || null,
    };
  });
}

/** 根据历史正确率推导每篇笔记的难度级别（basic/medium/hard） */
export function difficultyFromStats(stats: NotePracticeStats[]): Map<string, "basic" | "medium" | "hard"> {
  const map = new Map<string, "basic" | "medium" | "hard">();
  for (const s of stats) {
    const rate = s.totalQuestions > 0 ? s.correctCount / s.totalQuestions : 0.5;
    if (rate < 0.4) map.set(s.slug, "basic");
    else if (rate > 0.7) map.set(s.slug, "hard");
    else map.set(s.slug, "medium");
  }
  return map;
}