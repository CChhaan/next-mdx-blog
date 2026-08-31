export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getTodayRecord, getAnswers } from "@/lib/practice-db";
import { PracticeClient } from "@/components/practice/practice-client";

export const metadata: Metadata = { title: "每日练习" };

export default async function PracticePage() {
  if (!(await isAdmin())) {
    redirect("/");
  }

  const record = await getTodayRecord();
  if (!record) {
    return <PracticeClient record={null} initialAnswers={[]} />;
  }

  const answers = await getAnswers(record.id);
  return (
    <PracticeClient
      record={{
        id: record.id,
        status: record.status,
        quiz: record.quiz,
      }}
      initialAnswers={answers.map((a) => ({
        index: a.questionIndex,
        question: a.question,
        userAnswer: a.userAnswer,
        isCorrect: a.isCorrect,
        explanation: a.explanation,
        correctAnswer: a.correctAnswer,
        noteSlug: a.noteSlug,
      }))}
    />
  );
}
