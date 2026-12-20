"use client";

import { useState, useCallback } from "react";
import {
  Alert,
  Button,
  Card,
  Collapse,
  Empty,
  List,
  message,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import type { SplitStatus, KnowledgePoint } from "@/lib/points-db";

const { Title, Paragraph, Text } = Typography;

type Props = { initialStatuses: SplitStatus[] };

const TYPE_LABELS: Record<string, string> = {
  definition: "定义",
  mechanism: "机制",
  contrast: "对比",
  application: "应用",
};

export function KnowledgeClient({ initialStatuses }: Props) {
  const [items, setItems] = useState<SplitStatus[]>(initialStatuses);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [pointsMap, setPointsMap] = useState<Record<string, KnowledgePoint[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [loadingPoints, setLoadingPoints] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [messageApi, contextHolder] = message.useMessage();

  const refresh = useCallback(async () => {
    const res = await fetch("/api/knowledge/status");
    const json = (await res.json()) as { ok: boolean; data?: { items: SplitStatus[] } };
    if (json.ok && json.data) setItems(json.data.items);
  }, []);

  const loadPoints = useCallback(async (slug: string) => {
    setLoadingPoints(slug);
    try {
      const res = await fetch(`/api/knowledge/points?slug=${encodeURIComponent(slug)}`);
      const json = (await res.json()) as { ok: boolean; data?: { points: KnowledgePoint[] } };
      setPointsMap((prev) => ({
        ...prev,
        [slug]: json.ok && json.data ? json.data.points : [],
      }));
    } finally {
      setLoadingPoints(null);
    }
  }, []);

  const doSplit = useCallback(
    async (slug: string, force: boolean) => {
      setBusy(slug);
      setError("");
      try {
        const res = await fetch("/api/knowledge/split", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, force }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          data?: { count: number; skipped: boolean };
        };
        if (json.ok && json.data) {
          messageApi.success(
            `${slug}：${json.data.count} 条考点${json.data.skipped ? "（内容未变，已跳过）" : ""}`
          );
          await refresh();
          if (expanded.includes(slug)) await loadPoints(slug);
        } else {
          setError("拆分失败：" + (json.error ?? "未知错误"));
        }
      } catch {
        setError("请求失败，请重试");
      } finally {
        setBusy(null);
      }
    },
    [refresh, loadPoints, expanded, messageApi]
  );

  const doSplitAll = useCallback(async () => {
    setBusy("__all__");
    setError("");
    try {
      const res = await fetch("/api/knowledge/split-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { processed: number; succeeded: number; totalPoints: number };
      };
      if (json.ok && json.data) {
        messageApi.success(
          `处理 ${json.data.processed} 篇，成功 ${json.data.succeeded} 篇，共 ${json.data.totalPoints} 条考点`
        );
        await refresh();
      } else {
        setError("批量拆分失败：" + (json.error ?? "未知错误"));
      }
    } catch {
      setError("请求失败，请重试");
    } finally {
      setBusy(null);
    }
  }, [refresh, messageApi]);

  const done = items.filter((i) => !i.needsResplit).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {contextHolder}
      <Title level={2}>知识点拆分</Title>
      <Paragraph type="secondary">
        已拆分 {done}/{items.length} 篇。点击标题查看一条条考点；可反复拆分覆盖旧数据，内容未变会自动跳过。
      </Paragraph>

      {error && (
        <Alert type="error" message={error} closable onClose={() => setError("")} className="mb-4" />
      )}

      <Space className="mb-6">
        <Button type="primary" loading={busy === "__all__"} onClick={doSplitAll}>
          批量拆分（仅处理未拆分 / 已变更）
        </Button>
      </Space>

      <Card styles={{ body: { padding: 12 } }}>
        <Collapse
          activeKey={expanded}
          onChange={(keys) => {
            const next = keys as string[];
            const opened = next.find((k) => !expanded.includes(k));
            setExpanded(next);
            if (opened) loadPoints(opened);
          }}
          items={items.map((it) => ({
            key: it.slug,
            label: (
              <Space wrap>
                <Text strong>{it.title}</Text>
                <Tag>{it.category ?? "未分类"}</Tag>
                {it.needsResplit ? (
                  <Tag color="orange">{it.pointCount > 0 ? "需重拆" : "未拆分"}</Tag>
                ) : (
                  <Tag color="green">{it.pointCount} 条考点</Tag>
                )}
              </Space>
            ),
            extra: (
              <Button
                size="small"
                loading={busy === it.slug}
                onClick={(e) => {
                  e.stopPropagation();
                  doSplit(it.slug, it.pointCount > 0);
                }}
              >
                {it.pointCount > 0 ? "重新拆分" : "拆分"}
              </Button>
            ),
            children:
              loadingPoints === it.slug ? (
                <div className="py-6 text-center"><Spin /></div>
              ) : pointsMap[it.slug]?.length ? (
                <List
                  size="small"
                  dataSource={pointsMap[it.slug]}
                  renderItem={(p) => (
                    <List.Item>
                      <List.Item.Meta
                        title={
                          <Space wrap>
                            <Tag color="blue">{TYPE_LABELS[p.type] ?? p.type}</Tag>
                            {p.section && <Text type="secondary">{p.section}</Text>}
                          </Space>
                        }
                        description={p.content}
                      />
                    </List.Item>
                  )}
                />
              ) : (
                <Empty description="暂无考点，点「拆分」生成" />
              ),
          }))}
        />
      </Card>
    </div>
  );
}
