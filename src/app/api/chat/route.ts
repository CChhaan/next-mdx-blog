import { chatWithNotes } from "@/lib/ai";

export async function GET() {
  return Response.json({
    message: "AI 问答接口（POST /api/chat，body: { question }）",
    status: "disabled",
  });
}

export async function POST(req: Request) {
  let question = "";
  try {
    const body = (await req.json()) as { question?: unknown };
    question = typeof body?.question === "string" ? body.question : "";
  } catch {
    question = "";
  }

  const result = await chatWithNotes(question);
  return Response.json(result);
}