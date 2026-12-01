import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, CircleX, History, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAccessDecision } from "@/lib/access";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Practice History" };

export default async function QuestionPracticeHistoryPage() {
  const user = await getCurrentUser();
  if (!user?.studentProfile) redirect("/login");
  const access = await getAccessDecision(user.id, "SCHOOL_6_12");
  if (!access.allowed) redirect("/access");

  const attempts = await prisma.questionPracticeAttempt.findMany({
    where: { studentId: user.studentProfile.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      isCorrect: true,
      marksAwarded: true,
      maxScore: true,
      createdAt: true,
      selectedOption: { select: { label: true, textEn: true } },
      question: {
        select: {
          stemEn: true,
          topic: {
            select: {
              titleEn: true,
              chapter: {
                select: {
                  titleEn: true,
                  offering: { select: { subject: { select: { nameEn: true } } } },
                },
              },
            },
          },
        },
      },
    },
  });
  const correct = attempts.filter((attempt) => attempt.isCorrect).length;
  const totalScore = attempts.reduce((sum, attempt) => sum + attempt.marksAwarded, 0);

  return (
    <main className="mx-auto max-w-5xl">
      <Link href="/question-bank" className="focus-ring inline-flex items-center gap-2 rounded-lg text-sm font-bold text-brand-600 hover:underline"><ArrowLeft size={16} /> Back to Question Bank</Link>
      <section className="surface mt-5 rounded-3xl p-6 sm:p-8">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600"><History size={15} /> Your learning record</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight">Practice History</h1>
        <p className="mt-2 text-sm text-muted">Your latest 50 submitted Question Bank answers.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-[var(--surface-soft)] p-4"><span className="text-xs font-bold text-muted">Questions attempted</span><p className="mt-1 text-2xl font-black">{attempts.length}</p></div>
          <div className="rounded-2xl bg-[var(--surface-soft)] p-4"><span className="text-xs font-bold text-muted">Correct answers</span><p className="mt-1 text-2xl font-black">{correct}</p></div>
          <div className="rounded-2xl bg-[var(--surface-soft)] p-4"><span className="text-xs font-bold text-muted">Net marks</span><p className="mt-1 text-2xl font-black">{Number(totalScore.toFixed(2))}</p></div>
        </div>
      </section>

      {attempts.length ? (
        <div className="mt-5 space-y-3">
          {attempts.map((attempt) => (
            <article key={attempt.id} className="surface rounded-2xl p-5">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-wider text-muted">
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">{attempt.question.topic.chapter.offering.subject.nameEn}</span>
                <span>{attempt.question.topic.chapter.titleEn} · {attempt.question.topic.titleEn}</span>
                <time className="ml-auto">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(attempt.createdAt)}</time>
              </div>
              <p className="mt-3 text-sm font-bold leading-6">{attempt.question.stemEn}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ui pt-3">
                <p className={`flex items-center gap-2 text-xs font-black ${attempt.isCorrect ? "text-emerald-600" : "text-rose-600"}`}>
                  {attempt.isCorrect ? <CheckCircle2 size={15} /> : <CircleX size={15} />}
                  {attempt.isCorrect ? "Correct" : "Incorrect"}
                  {attempt.selectedOption && <span className="font-semibold text-muted">· Your answer: {attempt.selectedOption.label}. {attempt.selectedOption.textEn}</span>}
                </p>
                <span className="rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-black">{attempt.marksAwarded > 0 ? "+" : ""}{attempt.marksAwarded} / {attempt.maxScore} marks</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="surface mt-5 rounded-2xl p-8 text-center">
          <Trophy className="mx-auto text-brand-600" size={28} />
          <h2 className="mt-3 text-xl font-black">Your practice journey starts here</h2>
          <p className="mt-2 text-sm text-muted">Submit your first Question Bank answer and your result will appear here.</p>
          <Link href="/question-bank" className="focus-ring mt-5 inline-flex rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-black text-white">Start practising</Link>
        </section>
      )}
    </main>
  );
}
