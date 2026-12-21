"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Card,
  Collapse,
  Divider,
  Empty,
  Input,
  InputNumber,
  Pagination,
  Progress,
  Radio,
  Select,
  Slider,
  Space,
  Spin,
  Tag,
  Typography,
  message,
} from "antd";
import { encodeSegment } from "@/lib/types";

const { Title, Paragraph, Text } = Typography;

type QuizItem = {
  index: number;
  noteSlug: string;
  type: "choice" | "fill" | "app";
  question: string;
  options?: string[];
  correctAnswer: string;
  difficulty?: string;
  kind?: "comprehensive" | "point";
  knowledgePointIds?: string[];
};

type KnowledgePoint = {
  id: string;
  slug: string;
  content: string;
  type: string;
  section: string;
  askedCount: number;
  wrongCount: number;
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

const TYPE_LABELS: Record<string, string> = {
  choice: "选择题",
  fill: "填空题",
  app: "应用题",
};
const DIFF_LABELS: Record<string, string> = {
  basic: "基础",
  medium: "中等",
  hard: "困难",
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
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedResults, setExpandedResults] = useState<AnswerInfo[]>([]);
  const [expanding, setExpanding] = useState(false);
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState<"comprehensive" | "point" | "mixed">("mixed");
  const [compRatio, setCompRatio] = useState(50);
  const [messageApi, contextHolder] = message.useMessage();
  const [pointMap, setPointMap] = useState<Record<string, KnowledgePoint>>({});

  useEffect(() => {
    const ids = [...new Set(quiz.flatMap((q) => q.knowledgePointIds ?? []))];
    if (ids.length === 0) return;
    fetch(`/api/knowledge/points-by-ids?ids=${encodeURIComponent(ids.join(","))}`)
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: { points: KnowledgePoint[] } }) => {
        if (json.ok && json.data) {
          setPointMap(Object.fromEntries(json.data.points.map((p) => [p.id, p])));
        }
      })
      .catch(() => {});
  }, [quiz]);

  useEffect(() => {
    fetch(`/api/practice/history?page=${historyPage}&pageSize=10`)
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: { records: HistoryRecord[]; total: number } }) => {
        if (json.ok && json.data) {
          setHistory(json.data.records);
          setHistoryTotal(json.data.total);
        }
      })
      .catch(() => {});
  }, [historyPage]);

  const toggleExpand = useCallback(
    async (id: string) => {
      if (expandedId === id) {
        setExpandedId(null);
        return;
      }
      setExpanding(true);
      try {
        const res = await fetch(`/api/practice/${id}`);
        const json = (await res.json()) as {
          ok: boolean;
          data?: { answers: (AnswerInfo & { questionIndex: number })[] };
        };
        if (json.ok && json.data) {
          setExpandedResults(
            json.data.answers.map((a) => ({
              index: a.questionIndex,
              question: a.question,
              userAnswer: a.userAnswer,
              isCorrect: a.isCorrect,
              explanation: a.explanation,
              correctAnswer: a.correctAnswer,
              noteSlug: a.noteSlug,
            }))
          );
          setExpandedId(id);
        }
      } catch {
      } finally {
        setExpanding(false);
      }
    },
    [expandedId]
  );

  const generate = useCallback(async () => {
    setStatus("generating");
    setError("");
    try {
      const res = await fetch("/api/practice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count, mode, compRatio: compRatio / 100 }),
      });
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
  }, [count, mode, compRatio]);

  const submit = useCallback(async () => {
    if (quiz.length === 0) return;
    setStatus("submitting");
    setError("");
    try {
      const userAnswers = quiz.map((q) => ({ index: q.index, answer: answers[q.index] ?? "" }));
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

  const correctCount = results.filter((r) => r.isCorrect).length;
  const rate = results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;

  const renderResult = (r: AnswerInfo) => (
    <Card
      key={r.index}
      size="small"
      styles={{
        body: {
          borderLeft: `3px solid ${r.isCorrect ? "#52c41a" : "#ff4d4f"}`,
        },
      }}
    >
      <Space wrap className="mb-2">
        <Tag color={r.isCorrect ? "green" : "red"}>{r.isCorrect ? "正确" : "错误"}</Tag>
        <Text type="secondary">第 {r.index + 1} 题</Text>
      </Space>
      <Paragraph className="!mb-2">{r.question}</Paragraph>
      <Space direction="vertical" size={2} className="w-full">
        {!r.isCorrect && (
          <Text type="secondary">
            你的答案：<Text type="danger">{r.userAnswer ?? "未作答"}</Text>
          </Text>
        )}
        <Text type="secondary">
          正确答案：<Text>{r.correctAnswer}</Text>
        </Text>
        {r.explanation && <Paragraph type="secondary">{r.explanation}</Paragraph>}
        <Link href={`/notes/${encodeSegment(r.noteSlug)}`} className="text-xs">
          查看笔记 →
        </Link>
      </Space>
    </Card>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {contextHolder}
      <Title level={2}>每日练习</Title>
      <Paragraph type="secondary">AI 依据笔记考点生成题目，帮你巩固知识。</Paragraph>

      {error && (
        <Alert type="error" message={error} closable onClose={() => setError("")} className="mb-4" />
      )}

      {status === "idle" && (
        <Card title="出题设置" className="mb-6">
          <Space direction="vertical" size="middle" className="w-full">
            <Space>
              <Text>题量</Text>
              <InputNumber min={1} max={100} value={count} onChange={(v) => setCount(v ?? 10)} />
            </Space>
            <Space>
              <Text>题目类型</Text>
              <Select
                value={mode}
                onChange={setMode}
                style={{ width: 180 }}
                options={[
                  { value: "mixed", label: "混合" },
                  { value: "comprehensive", label: "只出综合题" },
                  { value: "point", label: "只出知识点题" },
                ]}
              />
            </Space>
            {mode === "mixed" && (
              <div>
                <Text>综合题占比：{compRatio}%</Text>
                <Slider min={0} max={100} value={compRatio} onChange={setCompRatio} />
              </div>
            )}
            <Button type="primary" onClick={generate}>
              开始今日练习
            </Button>
          </Space>
        </Card>
      )}

      {status === "generating" && (
        <Card className="mb-6"><div className="py-12 text-center"><Spin tip="AI 正在根据考点出题，请稍候……" /></div></Card>
      )}

      {status === "answering" && quiz.length > 0 && (
        <div>
          <Space direction="vertical" size="large" className="w-full">
            {quiz.map((q) => (
              <Card key={q.index} size="small">
                <Space wrap className="mb-3">
                  <Tag>{q.index + 1}/{quiz.length}</Tag>
                  <Tag color="blue">{TYPE_LABELS[q.type] ?? q.type}</Tag>
                  {q.kind && <Tag>{q.kind === "comprehensive" ? "综合题" : "知识点题"}</Tag>}
                  {q.difficulty && <Tag color={q.difficulty === "hard" ? "red" : q.difficulty === "medium" ? "orange" : "green"}>{DIFF_LABELS[q.difficulty] ?? q.difficulty}</Tag>}
                </Space>
                <Paragraph className="!mb-3">{q.question}</Paragraph>
                {q.knowledgePointIds && q.knowledgePointIds.length > 0 && (() => {
                  const pts = q.knowledgePointIds
                    .map((id) => pointMap[id])
                    .filter(Boolean) as KnowledgePoint[];
                  const crossCount = new Set(pts.map((p) => p.slug)).size;
                  return (
                    <Collapse
                      defaultActiveKey={[]}
                      size="small"
                      className="mb-3"
                      items={[{
                        key: "source",
                        label: (
                          <Space size={4} wrap>
                            <Text type="secondary" className="text-xs">
                              ▸ 来源知识点 {q.knowledgePointIds.length} 个
                              {crossCount > 1 ? ` · 跨 ${crossCount} 篇笔记` : ""}
                            </Text>
                            <Text type="secondary" className="text-xs opacity-60">（点击展开）</Text>
                          </Space>
                        ),
                        children: (
                          <Space direction="vertical" size={4} className="w-full">
                            {pts.map((p) => (
                              <div key={p.id} className="rounded border border-border px-2 py-1.5 text-xs">
                                <Space wrap>
                                  <Text strong>{p.content.slice(0, 46)}</Text>
                                  {pts.length > 1 && crossCount > 1 && (
                                    <Tag color="green">跨笔记</Tag>
                                  )}
                                </Space>
                                <div className="text-muted-foreground">
                                  <Link
                                    href={`/notes/${encodeSegment(p.slug)}`}
                                    target="_blank"
                                    className="text-primary hover:underline"
                                  >
                                    {p.slug}
                                  </Link>
                                  {p.section ? ` / ${p.section}` : ""}
                                </div>
                                <div className="text-muted-foreground">
                                  考过 {p.askedCount} 次 · 错 {p.wrongCount} 次
                                </div>
                              </div>
                            ))}
                          </Space>
                        ),
                      }]}
                    />
                  );
                })()}
                {q.type === "choice" && q.options && (
                  <Radio.Group
                    value={answers[q.index]}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.index]: e.target.value }))}
                    className="flex flex-col !gap-3"
                  >
                    {q.options.map((opt, oi) => {
                      const key = String.fromCharCode(65 + oi);
                      return (
                        <Radio key={oi} value={key}>
                          <Text strong>{key}.</Text> {opt}
                        </Radio>
                      );
                    })}
                  </Radio.Group>
                )}
                {q.type === "fill" && (
                  <Input
                    placeholder="输入答案……"
                    value={answers[q.index] ?? ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.index]: e.target.value }))}
                  />
                )}
                {q.type === "app" && (
                  <Input.TextArea
                    rows={3}
                    placeholder="输入你的解答……"
                    value={answers[q.index] ?? ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.index]: e.target.value }))}
                  />
                )}
              </Card>
            ))}
          </Space>
          <Button type="primary" block onClick={submit} className="mt-6">
            提交答案
          </Button>
        </div>
      )}

      {status === "submitting" && (
        <Card><div className="py-12 text-center"><Spin tip="AI 正在判卷，请稍候……" /></div></Card>
      )}

      {status === "result" && results.length > 0 && (
        <div>
          <Card className="mb-6">
            <Space className="w-full justify-between">
              <Space direction="vertical">
                <Text strong>正确率：{rate}%</Text>
                <Text type="secondary">{correctCount} / {results.length}</Text>
              </Space>
              <Progress type="circle" percent={rate} size={72} />
              <Button onClick={handleRetry}>重新答题</Button>
            </Space>
          </Card>
          <Space direction="vertical" size="middle" className="w-full">
            {results.map(renderResult)}
          </Space>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-10">
          <Divider />
          <Space className="mb-4 w-full justify-between">
            <Title level={4} className="!mb-0">历史记录</Title>
            <Text type="secondary">共 {historyTotal} 次</Text>
          </Space>
          <Collapse
            items={history.map((h) => ({
              key: h.id,
              label: (
                <Space className="w-full justify-between">
                  <Text>{`${h.date.slice(0, 4)}年${Number(h.date.slice(5, 7))}月${Number(h.date.slice(8, 10))}日`}</Text>
                  <Text type="secondary">
                    {h.status === "submitted" ? `${h.correctCount} / ${h.questionCount}` : "未完成"}
                  </Text>
                </Space>
              ),
              children: expanding && expandedId === h.id ? (
                <div className="py-4 text-center"><Spin /></div>
              ) : expandedResults.length ? (
                <Space direction="vertical" size="middle" className="w-full">
                  {expandedResults.map(renderResult)}
                </Space>
              ) : (
                <Empty description="暂无记录" />
              ),
            }))}
            onChange={(key) => {
              if (key) toggleExpand(String(key));
              else setExpandedId(null);
            }}
          />
          {historyTotal > 10 && (
            <div className="mt-4 flex justify-center">
              <Pagination
                current={historyPage}
                pageSize={10}
                total={historyTotal}
                onChange={setHistoryPage}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
