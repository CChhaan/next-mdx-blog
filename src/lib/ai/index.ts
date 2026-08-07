export const AI_FEATURE_ENABLED = false;

export type ChatResponse = {
  answer: string;
  sources?: { slug: string; type: string; title: string }[];
  status: "disabled" | "ready";
};

export async function chatWithNotes(_question: string): Promise<ChatResponse> {
  return {
    answer: "AI 问答功能还在预留中。配置好模型 key 与向量检索后即可启用。",
    sources: [],
    status: "disabled",
  };
}