import { getFile } from "@/lib/db";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ key: string }> };

/** 提供 DB 中存储的文件（Banner 图等） */
export async function GET(_req: Request, { params }: Props) {
  const { key } = await params;
  const file = await getFile(key);
  if (!file) return new Response("Not Found", { status: 404 });

  return new Response(file.data, {
    status: 200,
    headers: {
      "Content-Type": file.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
