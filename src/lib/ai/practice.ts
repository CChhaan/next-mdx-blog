import "server-only";
import { chatCompletion } from "@/lib/ai/client";
import { hasEmbedding, hasRerank, cosine, rerank } from "@/lib/ai/embedding";
import { getAllPoints, updatePointStats, type KnowledgePoint } from "@/lib/points-db";
import {
  getTodayRecord,
  createPracticeRecord,
  batchInsertAnswers,
  submitAnswers,
  gradeAndUpdate,
  getAllNotePracticeStats,
  getRecentPracticedSlugs,
  getRecord,
  deletePracticeRecord,
  todayLocalDate,
  type QuizItem,
  type PracticeOptions,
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

const BASE_SYSTEM_PROMPT = `你是一位精通计算机技术的资深教师，正在根据学生的个人笔记考点出题帮助学生巩固知识。

${EXAM_REFERENCE}

出题要求：
1. 题目必须严格基于提供的考点，不得超出考点范围（超纲即为错误）
2. 混合题型：选择题（概念理解）、填空题（精确记忆）、应用题（场景分析/计算/配置）
3. 每道题标注难度（basic/medium/hard），应用和计算题优先
4. 选择题提供 4 个选项（只写选项内容本身，不要加 A./B./C./D. 前缀），只有一个正确
5. 应用题要有实际场景，如"假设你正在配置一个系统……"；材料里只有考点没有场景，场景需要你自己构造
6. 应用题答案简洁具体，控制在 50 字以内
7. 每道题必须标注它使用了哪些知识点 ID（从素材中给出的 [id] 原样抄写，不要编造）
8. 严格输出 JSON：{ "quiz": [ { "index", "noteSlug", "kind", "knowledgePointIds", "type", "question", "options"(choice时), "difficulty", "correctAnswer" } ] }
9. kind 只能是 "comprehensive"（综合题）或 "point"（知识点题）；type 只能是 "choice"/"fill"/"app"
10. 不要输出 markdown 代码块，只输出 JSON 本身`;

const GRADE_SYSTEM_PROMPT = `你是一位严格的阅卷老师。根据学生笔记内容和标准答案，评判学生的回答是否正确，并给出解析。

评分要求：
1. 判断对错要严格但合理：意思接近即可算对，不必逐字匹配
2. 解析要指出正确答案的依据，并引用笔记中的具体知识点
3. 如果学生答错，分析错误原因（概念混淆/理解偏差/记忆错误）
4. 每题标注正确的笔记位置（slug + 章节或关键词）
5. 输出 JSON：{ "results": [ { "index", "isCorrect"(boolean), "correctAnswer", "explanation", "notePosition"(string) } ] }
6. 每个结果对象的 index 必须与题目中给出的 index 一致，且 results 按题目顺序输出`;

export type GenerateOptions = PracticeOptions & { force?: boolean };

const DEFAULT_OPTIONS: GenerateOptions = {
  count: 10,
  mode: "mixed",
  compRatio: 0.5,
  force: false,
};

function normalizeQuizType(t: unknown): "choice" | "fill" | "app" {
  const s = String(t ?? "").toLowerCase();
  if (s === "choice" || s === "选择题") return "choice";
  if (s === "fill" || s === "填空" || s === "填空题") return "fill";
  return "app";
}

function parseJson(text: string): unknown {
  let t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

function pickWeighted<T>(items: T[], weights: number[], count: number): T[] {
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return items.slice(0, count);
  const picked = new Set<number>();
  const limit = Math.min(count, items.length);
  while (picked.size < limit) {
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      if (picked.has(i)) continue;
      r -= weights[i];
      if (r <= 0) {
        picked.add(i);
        break;
      }
    }
  }
  return [...picked].map((i) => items[i]);
}

function pointWeight(p: KnowledgePoint): number {
  const wrongRate = p.askedCount > 0 ? p.wrongCount / p.askedCount : 0.5;
  // 错得多、没考过的优先；基础分保证每个点都有机会
  return 1 + wrongRate * 4 + (p.askedCount === 0 ? 1 : 0);
}

async function generateBatch(params: {
  size: number;
  compGroups: KnowledgePoint[][];
  pointItems: KnowledgePoint[];
  compCount: number;
  startIndex: number;
  fallbackSlug: string;
  knownIds: string[];
}): Promise<QuizItem[]> {
  const { size, compGroups, pointItems, compCount, startIndex, fallbackSlug, knownIds } = params;
  const fmt = (group: KnowledgePoint[]) =>
    group.map((p) => `- [${p.id}] ${p.content}（slug: ${p.slug}${p.section ? " / " + p.section : ""}）`).join("\n");
  const compBlock = compGroups.map((g, i) => `【综合组${i + 1}】\n${fmt(g)}`).join("\n\n");
  const pointBlock = pointItems.map((p, i) => `【知识点${i + 1}｜slug: ${p.slug}】\n- [${p.id}] ${p.content}`).join("\n\n");

  const choiceMin = Math.ceil(size * 0.3);
  const fillMin = Math.ceil(size * 0.3);
  const requirement = `本次共 ${size} 道题：前 ${compCount} 道为综合题（必须综合多组考点、自己构造场景），后 ${size - compCount} 道为知识点题（只考单条考点）。题型硬性要求：选择题至少 ${choiceMin} 道、填空题至少 ${fillMin} 道，其余为应用题。务必满足，否则视为失败。`;
  const system = `${BASE_SYSTEM_PROMPT}\n\n【本次附加要求】\n${requirement}`;
  const user = `【综合题素材（跨篇考点组）】\n${compBlock || "（无）"}\n\n【知识点题素材】\n${pointBlock || "（无）"}`;

  const normalize = (raw: string): QuizItem[] => {
    const parsed = parseJson(raw) as { quiz?: unknown };
    const arr = Array.isArray(parsed.quiz) ? parsed.quiz : [];
    return arr.slice(0, size).map((q, i) => {
      const item = (q ?? {}) as Record<string, unknown>;
      const inferredKind = startIndex + i < compCount ? "comprehensive" : "point";
      const kind = item.kind === "comprehensive" || item.kind === "point" ? item.kind : inferredKind;
      const rawSlug = String(item.noteSlug ?? fallbackSlug)
        .replace(/^slug:\s*/i, "")
        .split(/\s*\/\s*/)[0]
        .trim();
      const ids = Array.isArray(item.knowledgePointIds)
        ? item.knowledgePointIds.map(String).filter((id) => knownIds.includes(id))
        : [];
      return {
        index: startIndex + i,
        noteSlug: rawSlug && knownIds.some((k) => k.startsWith(rawSlug + "#")) ? rawSlug : fallbackSlug,
        kind,
        knowledgePointIds: [...new Set(ids)],
        type: normalizeQuizType(item.type),
        question: String(item.question ?? ""),
        options: Array.isArray(item.options) ? item.options.map(String) : undefined,
        correctAnswer: String(item.correctAnswer ?? ""),
      };
    });
  };

  let raw = await chatCompletion(
    [{ role: "system", content: system }, { role: "user", content: user }],
    { temperature: 0.7, maxTokens: Math.max(4096, size * 500), responseFormat: "json_object" }
  );
  let quiz = normalize(raw);

  const choice = quiz.filter((q) => q.type === "choice").length;
  const fill = quiz.filter((q) => q.type === "fill").length;
  if (choice < choiceMin || fill < fillMin) {
    const feedback = `上次输出题型分布不达标：选择题 ${choice} 道、填空题 ${fill} 道。请严格按要求重新输出：选择题至少 ${choiceMin} 道、填空题至少 ${fill} 道，并保留每题的 knowledgePointIds。`;
    raw = await chatCompletion(
      [{ role: "system", content: system }, { role: "user", content: `${user}\n\n【纠正要求】\n${feedback}` }],
      { temperature: 0.5, maxTokens: Math.max(4096, size * 500), responseFormat: "json_object" }
    );
    quiz = normalize(raw);
  }
  return quiz;
}

function buildDateId(): string {
  return todayLocalDate();
}

export async function getTodayQuiz(options: GenerateOptions = DEFAULT_OPTIONS): Promise<{
  record: Awaited<ReturnType<typeof getTodayRecord>>;
  isNew: boolean;
}> {
  const existing = await getTodayRecord();
  if (existing && !options.force) return { record: existing, isNew: false };
  if (existing && options.force) await deletePracticeRecord(existing.id);

  const allPoints = await getAllPoints();
  if (allPoints.length === 0) throw new Error("还没有考点，请先在「知识点」页面拆分笔记");

  const recent = await getRecentPracticedSlugs(3);
  const usable = allPoints.filter((p) => !recent.includes(p.slug));
  const pool = usable.length >= 10 ? usable : allPoints;
  const weights = pool.map(pointWeight);

  const bySlug = new Map<string, KnowledgePoint[]>();
  for (const p of pool) {
    if (!bySlug.has(p.slug)) bySlug.set(p.slug, []);
    bySlug.get(p.slug)!.push(p);
  }
  const slugs = [...bySlug.keys()];
  const slugWeights = slugs.map((s) => {
    const pts = bySlug.get(s)!;
    return pts.reduce((sum, p) => sum + weights[pool.indexOf(p)], 0) / pts.length;
  });
  const pickedSlugs = pickWeighted(slugs, slugWeights, Math.min(slugs.length, 8));

  const count = Math.max(1, Math.min(100, Number(options.count) || 10));
  const mode = options.mode ?? "mixed";
  const compRatio = Math.max(0, Math.min(1, Number(options.compRatio) || 0));
  const compCount = mode === "comprehensive" ? count : mode === "point" ? 0 : Math.round(count * compRatio);
  const pointCount = count - compCount;

  // 直接读拆分时缓存的向量，不再每次全量向量化
  const vectors = hasEmbedding() ? pool.map((p) => p.embedding) : null;
  const hasVectors = Boolean(vectors && vectors.every((v) => Array.isArray(v) && v.length > 0));

  // 先准备综合题组与 rerank 任务，再并行精排
  const compGroups: KnowledgePoint[][] = [];
  const rerankTasks: { seed: KnowledgePoint; candidates: KnowledgePoint[] }[] = [];
  for (let i = 0; i < compCount; i++) {
    const seedSlug = pickedSlugs[i % pickedSlugs.length];
    const seedPts = bySlug.get(seedSlug) ?? [];
    const seed = pickWeighted(seedPts, seedPts.map(pointWeight), 1)[0];
    if (!seed) continue;
    const group: KnowledgePoint[] = [seed];

    if (hasVectors && vectors) {
      const seedIdx = pool.findIndex((p) => p.id === seed.id);
      const coarse = pool
        .map((p, j) => ({ p, score: cosine(vectors[seedIdx]!, vectors[j]!) }))
        .filter((x) => x.p.slug !== seed.slug)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((x) => x.p);
      rerankTasks.push({ seed, candidates: coarse });
    } else {
      for (let j = 1; j < 3; j++) {
        const s = pickedSlugs[(i * 2 + j) % pickedSlugs.length];
        const pts = bySlug.get(s) ?? [];
        const p = pickWeighted(pts, pts.map(pointWeight), 1)[0];
        if (p && p.slug !== seed.slug) group.push(p);
      }
      compGroups.push(group.slice(0, 3));
    }
  }

  if (rerankTasks.length > 0) {
    const refined = await Promise.all(
      rerankTasks.map(async (t) => {
        if (hasRerank() && t.candidates.length > 0) {
          try {
            const indices = await rerank(t.seed.content, t.candidates.map((p) => p.content), 2);
            const picked = indices.map((i) => t.candidates[i]).filter(Boolean);
            if (picked.length) return picked;
          } catch {
            // rerank 失败则用粗排结果
          }
        }
        return t.candidates.slice(0, 2);
      })
    );
    for (let i = 0; i < rerankTasks.length; i++) {
      compGroups.push([rerankTasks[i].seed, ...refined[i]].slice(0, 3));
    }
  }

  const pointItems: KnowledgePoint[] = [];
  for (let i = 0; i < pointCount; i++) {
    const slug = pickedSlugs[i % pickedSlugs.length];
    const pts = bySlug.get(slug) ?? [];
    const picked = pickWeighted(pts, pts.map(pointWeight), 1)[0];
    if (picked) pointItems.push(picked);
  }

  const knownIds = [...new Set([...compGroups.flat(), ...pointItems].map((p) => p.id))];
  const batchTasks: Promise<QuizItem[]>[] = [];
  for (let start = 0; start < count; start += 10) {
    const size = Math.min(10, count - start);
    batchTasks.push(
      generateBatch({
        size,
        compGroups: compGroups.slice(start, start + size),
        pointItems: pointItems.slice(start, start + size),
        compCount: Math.max(0, Math.min(size, compCount - start)),
        startIndex: start,
        fallbackSlug: pickedSlugs[0] ?? "unknown",
        knownIds,
      })
    );
  }
  const batches = await Promise.all(batchTasks);
  const quiz = batches.flat();

  const dateId = buildDateId();
  const recordId = `${dateId}-${Date.now().toString(36)}`;
  const noteSlugs = [...new Set(quiz.map((q) => q.noteSlug))];
  await createPracticeRecord(recordId, dateId, noteSlugs, quiz, { count, mode, compRatio });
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

  const quizJson = JSON.stringify(
    record.quiz.map((q) => ({
      index: q.index,
      noteSlug: q.noteSlug,
      knowledgePointIds: q.knowledgePointIds,
      question: q.question,
      type: q.type,
      options: q.options,
      correctAnswer: q.correctAnswer,
    }))
  );
  const answersJson = JSON.stringify(userAnswers);

  const raw = await chatCompletion(
    [
      { role: "system", content: GRADE_SYSTEM_PROMPT },
      {
        role: "user",
        content: `请评判以下 ${record.quiz.length} 道题的答案：\n\n【题目与标准答案】\n${quizJson}\n\n【用户答案】\n${answersJson}`,
      },
    ],
    { temperature: 0.3, responseFormat: "json_object" }
  );

  let parsed: {
    results: { index: number; isCorrect: boolean; correctAnswer: string; explanation: string; notePosition: string }[];
  };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    throw new Error("AI 判卷结果格式异常，请重试");
  }

  const results = (parsed.results ?? []).slice(0, record.quiz.length);
  const enrichedResults = results.map((r, i) => ({
    index: i,
    question: record.quiz[i]?.question ?? "",
    isCorrect: Boolean(r.isCorrect),
    correctAnswer: r.correctAnswer ?? record.quiz[i]?.correctAnswer ?? "",
    explanation: r.explanation ?? "无解析",
    noteSlug: record.quiz[i]?.noteSlug ?? "",
    userAnswer: userAnswers.find((a) => a.index === i)?.answer ?? "",
  }));

  await gradeAndUpdate(
    recordId,
    enrichedResults.map((r) => ({ index: r.index, isCorrect: r.isCorrect, explanation: r.explanation }))
  );

  // 回填知识点的被考/错误统计
  for (const r of enrichedResults) {
    const ids = record.quiz[r.index]?.knowledgePointIds;
    if (ids && ids.length > 0) {
      try {
        await updatePointStats(ids, !r.isCorrect);
      } catch {
        // 统计失败不影响判卷结果
      }
    }
  }

  return { results: enrichedResults };
}
