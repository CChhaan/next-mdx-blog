import "server-only";
import { getPosts } from "@/lib/content";
import { chatCompletion } from "@/lib/ai/client";
import {
  getTodayRecord,
  createPracticeRecord,
  batchInsertAnswers,
  submitAnswers,
  gradeAndUpdate,
  getAllNotePracticeStats,
  getRecentWrongAnswers,
  difficultyFromStats,
  getRecord,
  todayLocalDate,
  type QuizItem,
  type NotePracticeStats,
} from "@/lib/practice-db";

const EXAM_REFERENCE = `
参考以下考试题型风格与考查方式：
- 中国计算机软考（系统架构设计师/软件设计师）：概念理解、原理分析、综合应用题
- 408 计算机考研：数据结构、操作系统、计算机组成原理的选择题与综合题
- 计算机等级考试：基础概念、操作应用
- CKA/KCNA（Kubernetes）：容器编排、集群管理场景题
- CCNA：网络基础、配置应用题
- RHCE：系统管理、服务配置应用题
`;

const SYSTEM_PROMPT = `你是一位精通计算机技术的资深教师，正在根据学生的个人笔记出题帮助学生巩固知识。

${EXAM_REFERENCE}

出题要求：
1. 题目必须严格基于提供的笔记内容，不得超出笔记范围（超纲即为错误）
2. 混合出题：选择题（概念理解）、填空题（精确记忆）、应用题（场景分析/计算/配置）
3. 每道题标注难度等级（basic/medium/hard），应用和计算题优先
4. 选择题提供 4 个选项（仅写选项内容本身，不要加 A./B./C./D. 等字母前缀），只有一个正确
5. 应用题要有实际场景，如"假设你正在配置一个系统……"
6. 应用题答案需简洁具体，控制在 50 字以内
7. 每道题标注引用自哪篇笔记（用 slug 标识）
8. 输出 JSON 格式：{ "quiz": [ { "index", "noteSlug", "type", "question", "options"(choice时), "difficulty", "correctAnswer" } ] }
9. 其中 type 只能是 "choice"（选择题）、"fill"（填空题）、"app"（应用题）三者之一，务必使用英文缩写 "app" 表示应用题，不要输出 "application" 等其他写法`;

const GRADE_SYSTEM_PROMPT = `你是一位严格的阅卷老师。根据学生笔记内容和标准答案，评判学生的回答是否正确，并给出解析。

评分要求：
1. 判断对错要严格但合理：意思接近即可算对，不必逐字匹配
2. 解析要指出正确答案的依据，并引用笔记中的具体知识点
3. 如果学生答错，分析错误原因（概念混淆/理解偏差/记忆错误）
4. 每题标注正确的笔记位置（slug + 章节或关键词）
5. 输出 JSON：{ "results": [ { "index", "isCorrect"(boolean), "correctAnswer", "explanation", "notePosition"(string) } ] }
6. 每个结果对象的 index 必须与题目中给出的 index 一致，且 results 按题目顺序输出`;

function normalizeQuizType(t: unknown): "choice" | "fill" | "app" {
  const s = String(t ?? "").toLowerCase();
  if (s === "choice" || s === "选择题") return "choice";
  if (s === "fill" || s === "填空" || s === "填空题") return "fill";
  return "app";
}

function pickRandom<T>(arr: T[], weights: number[], count: number): T[] {
  const total = weights.reduce((s, w) => s + w, 0);
  const picked = new Set<number>();
  const limit = Math.min(count, arr.length);
  while (picked.size < limit) {
    let r = Math.random() * total;
    for (let i = 0; i < arr.length; i++) {
      if (picked.has(i)) continue;
      r -= weights[i];
      if (r <= 0) {
        picked.add(i);
        break;
      }
    }
  }
  return [...picked].map((i) => arr[i]);
}

function daysSince(dateStr: string | null): number {
  if (!dateStr) return 999;
  const d = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
}

function selectNotesByDifficulty(
  notes: { slug: string; title: string; content: string; category: string }[],
  stats: NotePracticeStats[],
  count: number
): { slug: string; title: string; content: string; category: string }[] {
  const statMap = new Map(stats.map((s) => [s.slug, s]));
  const weights = notes.map((n) => {
    const s = statMap.get(n.slug);
    if (!s) return 1.5;
    const rate = s.totalQuestions > 0 ? s.correctCount / s.totalQuestions : 0.5;
    const days = daysSince(s.lastPracticeDate);
    const accuracyWeight = (1 - rate) * 3;
    const recencyWeight = Math.min(days / 30, 2);
    const base = 0.5;
    return base + accuracyWeight + recencyWeight;
  });
  return pickRandom(notes, weights, count);
}

function buildDateId(): string {
  return todayLocalDate();
}

export async function getTodayQuiz(): Promise<{
  record: Awaited<ReturnType<typeof getTodayRecord>>;
  isNew: boolean;
}> {
  const existing = await getTodayRecord();
  if (existing) return { record: existing, isNew: false };

  const allPosts = await getPosts("notes");
  const notes = allPosts
    .filter((p) => !p.frontmatter.draft)
    .map((p) => ({
      slug: p.slug,
      title: p.frontmatter.title,
      content: p.content,
      category: p.frontmatter.category ?? "",
    }));

  if (notes.length === 0) throw new Error("没有可用的笔记");

  const stats = await getAllNotePracticeStats();
  const selected = selectNotesByDifficulty(notes, stats, Math.min(5, notes.length));

  const notesBlock = selected
    .map((n) => `【笔记：${n.title}（slug: ${n.slug}）】\n${n.content}`)
    .join("\n\n");

  const wrongAnswers = await getRecentWrongAnswers(selected.map((n) => n.slug));
  const difficultyMap = difficultyFromStats(stats);

  const wrongBlock =
    wrongAnswers.length > 0
      ? `\n\n以下是你这些笔记上的历史错题，请针对这些薄弱点从不同角度重新出题巩固：\n${wrongAnswers
          .slice(0, 6)
          .map(
            (w) =>
              `- [${w.noteSlug}] 题目「${w.question}」，你答了「${w.userAnswer}」，正确答案是「${w.correctAnswer}」`
          )
          .join("\n")}`
      : "";

  const difficultyBlock = selected
    .map((n) => {
      const level = difficultyMap.get(n.slug) ?? "medium";
      return `- ${n.slug}：当前难度 ${level === "basic" ? "基础" : level === "hard" ? "困难" : "中等"}，请出难度${level === "basic" ? "较低、巩固概念" : level === "hard" ? "较高、综合应用" : "适中、理解应用"}的题`;
    })
    .join("\n");

  const raw = await chatCompletion(
    [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `请基于以下笔记内容生成 10 道练习题（混合选择题、填空题、应用题）：\n\n${notesBlock}\n\n【各笔记的目标难度】\n${difficultyBlock}${wrongBlock}`,
      },
    ],
    { temperature: 0.8, responseFormat: "json_object" }
  );

  let parsed: { quiz: QuizItem[] };
  try {
    parsed = JSON.parse(raw) as { quiz: QuizItem[] };
  } catch {
    throw new Error("AI 返回的题目格式异常，请重试");
  }

  const quiz = (parsed.quiz ?? []).slice(0, 10).map((q, i) => ({
    ...q,
    index: i,
    type: normalizeQuizType(q.type),
  }));
  const dateId = buildDateId();
  const recordId = `${dateId}-${Date.now().toString(36)}`;
  const noteSlugs = selected.map((n) => n.slug);

  await createPracticeRecord(recordId, dateId, noteSlugs, quiz);
  await batchInsertAnswers(recordId, quiz);

  return { record: await getTodayRecord(), isNew: true };
}

export async function submitAndGrade(
  recordId: string,
  userAnswers: { index: number; answer: string }[]
): Promise<{
  results: { index: number; question: string; isCorrect: boolean; correctAnswer: string; explanation: string; noteSlug: string; userAnswer: string }[];
}> {
  const record = await getRecord(recordId);
  if (!record) throw new Error("练习记录不存在");

  await submitAnswers(recordId, userAnswers);

  const quizJson = JSON.stringify(record.quiz.map((q) => ({ index: q.index, noteSlug: q.noteSlug, question: q.question, type: q.type, options: q.options, correctAnswer: q.correctAnswer })));
  const answersJson = JSON.stringify(userAnswers);

  const raw = await chatCompletion(
    [
      { role: "system", content: GRADE_SYSTEM_PROMPT },
      {
        role: "user",
        content: `请评判以下 10 道题的答案：\n\n【题目与标准答案】\n${quizJson}\n\n【用户答案】\n${answersJson}`,
      },
    ],
    { temperature: 0.3, responseFormat: "json_object" }
  );

  let parsed: { results: { index: number; isCorrect: boolean; correctAnswer: string; explanation: string; notePosition: string }[] };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    throw new Error("AI 判卷结果格式异常，请重试");
  }

  const results = (parsed.results ?? []).slice(0, 10);
  const enrichedResults = results.map((r, i) => ({
    index: i,
    question: record.quiz[i]?.question ?? "",
    isCorrect: Boolean(r.isCorrect),
    correctAnswer: r.correctAnswer ?? record.quiz[i]?.correctAnswer ?? "",
    explanation: r.explanation ?? "无解析",
    noteSlug: record.quiz[i]?.noteSlug ?? "",
    userAnswer: userAnswers.find((a) => a.index === i)?.answer ?? "",
  }));
  const grading = enrichedResults.map((r) => ({
    index: r.index,
    isCorrect: r.isCorrect,
    explanation: r.explanation,
  }));

  await gradeAndUpdate(recordId, grading);

  return { results: enrichedResults };
}