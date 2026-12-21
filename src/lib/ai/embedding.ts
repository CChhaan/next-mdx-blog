import "server-only";

/**
 * 向量化（可选增强）
 * =====================================================
 * DeepSeek 官方没有 embedding 接口，这里默认指向硅基流动（兼容 OpenAI 格式）。
 * 未配置 EMBEDDING_API_KEY 时 hasEmbedding() 返回 false，出题流程自动降级为
 * "从不同笔记各取一条考点"的跨篇组合，不依赖任何新服务。
 *
 * 需要的环境变量（.env.local）：
 *   EMBEDDING_API_KEY  必填，有它就启用
 *   EMBEDDING_BASE_URL 可选，默认 https://api.siliconflow.cn/v1
 *   EMBEDDING_MODEL    可选，默认 BAAI/bge-m3
 */
const BASE = process.env.EMBEDDING_BASE_URL ?? "https://api.siliconflow.cn/v1";
const KEY = process.env.EMBEDDING_API_KEY ?? "";
const MODEL = process.env.EMBEDDING_MODEL ?? "BAAI/bge-m3";
const RERANK_MODEL = process.env.RERANK_MODEL ?? "BAAI/bge-reranker-v2-m3";

export function hasEmbedding(): boolean {
  return KEY.length > 0;
}

export function hasRerank(): boolean {
  return KEY.length > 0 && RERANK_MODEL.length > 0;
}

/** 对候选文本按与 query 的相关度精排，返回按相关度排序的原始下标 */
export async function rerank(
  query: string,
  documents: string[],
  topN: number
): Promise<number[]> {
  if (!KEY || documents.length === 0) return [];
  const res = await fetch(`${BASE}/rerank`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: RERANK_MODEL,
      query,
      documents,
      return_documents: false,
      top_n: topN,
    }),
  });
  if (!res.ok) throw new Error(`Rerank API ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { results: { index: number }[] };
  return json.results.map((r) => Number(r.index));
}

export async function embed(texts: string[]): Promise<number[][]> {
  if (!KEY) throw new Error("未配置 EMBEDDING_API_KEY");
  if (texts.length === 0) return [];
  const res = await fetch(`${BASE}/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: MODEL, input: texts }),
  });
  if (!res.ok) throw new Error(`Embedding API ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data.map((d) => d.embedding);
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
