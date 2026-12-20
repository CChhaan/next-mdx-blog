"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, message, Popconfirm, Space, Table, Tag, Typography } from "antd";

const { Title, Paragraph } = Typography;

export type AdminRow = {
  slug: string;
  title: string;
  date: string;
  category: string;
  draft: boolean;
  href: string;
};

export function AdminList({ type, posts }: { type: string; posts: AdminRow[] }) {
  const router = useRouter();
  const [messageApi, contextHolder] = message.useMessage();
  const [deleting, setDeleting] = useState<string | null>(null);

  async function doDelete(slug: string) {
    setDeleting(slug);
    try {
      const res = await fetch(
        `/api/admin/content?type=${type}&slug=${encodeURIComponent(slug)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { ok: boolean };
      if (data.ok) {
        messageApi.success("已删除");
        router.refresh();
      } else {
        messageApi.error("删除失败，请刷新重试");
      }
    } catch {
      messageApi.error("请求失败");
    } finally {
      setDeleting(null);
    }
  }

  const columns = [
    {
      title: "标题",
      dataIndex: "title",
      render: (value: string, row: AdminRow) => (
        <Link href={row.href} target="_blank" className="font-medium">
          {value}
        </Link>
      ),
    },
    { title: "slug", dataIndex: "slug", ellipsis: true },
    { title: "日期", dataIndex: "date", width: 120 },
    {
      title: "状态",
      width: 100,
      render: (_: unknown, row: AdminRow) =>
        row.draft ? <Tag>草稿</Tag> : <Tag color="green">已发布</Tag>,
    },
    {
      title: "操作",
      width: 160,
      render: (_: unknown, row: AdminRow) => (
        <Space>
          <Link href={`/admin/edit?type=${type}&slug=${encodeURIComponent(row.slug)}`}>
            <Button size="small">编辑</Button>
          </Link>
          <Popconfirm
            title="确认删除这篇文章？"
            description="删除后无法恢复"
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
            onConfirm={() => doDelete(row.slug)}
          >
            <Button size="small" danger loading={deleting === row.slug}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      {contextHolder}
      <Title level={2} className="!mb-1">{type}</Title>
      <Paragraph type="secondary">共 {posts.length} 篇，可编辑或删除数据库中的内容。</Paragraph>
      <div className="mb-5">
        <Link href={`/admin/edit?type=${type}`}>
          <Button type="primary">+ 新建</Button>
        </Link>
      </div>
      <Table
        dataSource={posts}
        columns={columns}
        rowKey="slug"
        pagination={{ pageSize: 20, showSizeChanger: false }}
        size="middle"
      />
    </>
  );
}
