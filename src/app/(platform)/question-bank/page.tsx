import type { Metadata } from "next";
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, Filter, LibraryBig, LockKeyhole, Search, Sparkles } from "lucide-react";
import { redirect } from "next/navigation";
import { getAccessDecision } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseQuestionBankFilters } from "@/lib/question-bank";
import { QuestionPractice } from "@/components/question-practice";

export const metadata: Metadata = { title: "Question Bank" };
const PAGE_SIZE = 20;

export default async function QuestionBankPage({ searchParams }: { searchParams: Promise<{ q?: string; difficulty?: string; subject?: string; page?: string }> }) {
  const user = await getCurrentUser();
  if (!user?.studentProfile) redirect("/login");
  const params = await searchParams;
  const filters = parseQuestionBankFilters(params);
  const profile = user.studentProfile;
  const classId = profile.classId;
  const boardId = profile.boardId;
  const access = await getAccessDecision(user.id, "SCHOOL_6_12");

  const offerings = classId ? await prisma.classOffering.findMany({
    where: { classId, ...(boardId ? { boardId } : {}), isActive: true, subject: { isActive: true } },
    select: { subject: { select: { id: true, nameEn: true } } },
    orderBy: { subject: { nameEn: "asc" } },
  }) : [];
  const subjects = offerings.map((item) => item.subject);
  const validSubjectIds = new Set(subjects.map((item) => item.id));
  const subjectId = params.subject && validSubjectIds.has(params.subject) ? params.subject : undefined;
  const baseWhere: Prisma.QuestionWhereInput = {
    status: "PUBLISHED" as const,
    type: { in: ["MCQ", "TRUE_FALSE", "ASSERTION_REASON"] },
    topic: {
      isActive: true,
      chapter: {
        isActive: true,
        offering: {
          isActive: true,
          classId: classId ?? "__no_matching_class__",
          ...(boardId ? { boardId } : {}),
          ...(subjectId ? { subjectId } : {}),
        },
      },
    },
    ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
    ...(filters.query ? {
      OR: [
        { stemEn: { contains: filters.query, mode: "insensitive" as const } },
        { stemHi: { contains: filters.query, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const total = access.allowed ? await prisma.question.count({ where: baseWhere }) : 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(filters.page, pageCount);
  const questions = access.allowed ? await prisma.question.findMany({
    where: baseWhere,
    select: {
      id: true,
      publicId: true,
      stemEn: true,
      stemHi: true,
      type: true,
      difficulty: true,
      marks: true,
      estimatedSeconds: true,
      options: { orderBy: { sequence: "asc" as const }, select: { id: true, label: true, textEn: true, textHi: true } },
      topic: {
        select: {
          titleEn: true,
          titleHi: true,
          chapter: {
            select: {
              id: true,
              titleEn: true,
              offering: { select: { subject: { select: { nameEn: true } } } },
            },
          },
        },
      },
    },
    orderBy: [{ topic: { chapter: { sequence: "asc" } } }, { createdAt: "desc" }],
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  }) : [];
  const buildHref = (page: number) => {
    const next = new URLSearchParams();
    if (filters.query) next.set("q", filters.query);
    if (filters.difficulty) next.set("difficulty", filters.difficulty);
    if (subjectId) next.set("subject", subjectId);
    if (page > 1) next.set("page", String(page));
    const queryString = next.toString();
    return queryString ? `/question-bank?${queryString}` : "/question-bank";
  };

  return (
    <div>
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-ink-950 via-brand-900 to-violet-800 p-6 text-white sm:p-9">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[.18em] text-brand-200"><LibraryBig size={16} /> Practice library</p>
        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div><h1 className="text-3xl font-black tracking-tight sm:text-5xl">Question Bank</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">Explore reviewed questions for your class. Find a topic, revise the chapter and strengthen your preparation.</p></div>
          <div className="rounded-2xl bg-white/10 px-5 py-3"><span className="block text-2xl font-black">{access.allowed ? total : "—"}</span><span className="text-[10px] font-bold uppercase tracking-wider text-white/60">Published questions</span></div>
        </div>
      </section>

      {!access.allowed ? (
        <section className="surface mt-6 rounded-3xl p-7 text-center sm:p-10">
          <LockKeyhole className="mx-auto text-brand-600" size={30} />
          <h2 className="mt-4 text-2xl font-black">Activate access to view questions</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">Your one-hour demo or Class 6–12 access unlocks the published question bank for your class.</p>
          <Link href="/access" className="focus-ring mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-3 text-sm font-black text-white">View demo & access</Link>
        </section>
      ) : (
        <>
          <form action="/question-bank" className="surface mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-[1fr_180px_190px_auto] sm:items-end">
            <label className="block"><span className="mb-2 block text-xs font-black text-muted">Search questions</span><span className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input name="q" defaultValue={filters.query} maxLength={80} placeholder="Search in English or Hindi" className="focus-ring h-11 w-full rounded-xl border border-ui bg-[var(--page)] pl-9 pr-3 text-sm outline-none" /></span></label>
            <label className="block"><span className="mb-2 block text-xs font-black text-muted">Difficulty</span><select name="difficulty" defaultValue={filters.difficulty ?? ""} className="focus-ring h-11 w-full rounded-xl border border-ui bg-[var(--page)] px-3 text-sm outline-none"><option value="">All levels</option><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option></select></label>
            <label className="block"><span className="mb-2 block text-xs font-black text-muted">Subject</span><select name="subject" defaultValue={subjectId ?? ""} className="focus-ring h-11 w-full rounded-xl border border-ui bg-[var(--page)] px-3 text-sm outline-none"><option value="">All subjects</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.nameEn}</option>)}</select></label>
            <button className="focus-ring flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-black text-white"><Filter size={16} /> Apply</button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-muted"><span>Class: {profile.academicClass?.nameEn ?? "Your selected class"} • {total} matching questions</span><div className="flex flex-wrap items-center gap-4"><Link href="/question-bank/history" className="focus-ring rounded-lg text-brand-600 hover:underline">Practice history →</Link><Link href="/tests" className="focus-ring rounded-lg text-brand-600 hover:underline">Go to scored tests →</Link></div></div>

          {questions.length ? <div className="mt-4 space-y-4">{questions.map((question, index) => <article key={question.id} className="surface rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-wider"><span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">{question.topic.chapter.offering.subject.nameEn}</span><span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-1 text-muted">{question.difficulty}</span><span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-1 text-muted">{question.type.replaceAll("_", " ")}</span><span className="ml-auto text-muted">{question.marks} {question.marks === 1 ? "mark" : "marks"}</span></div>
            <p className="mt-4 text-sm font-bold leading-7">{(currentPage - 1) * PAGE_SIZE + index + 1}. {question.stemEn}</p>
            {question.stemHi && <p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted">{question.stemHi}</p>}
            <QuestionPractice questionId={question.id} options={question.options} />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ui pt-3 text-xs text-muted"><span className="flex items-center gap-1.5"><BookOpen size={14} /> {question.topic.chapter.titleEn} · {question.topic.titleEn}</span><Link href={`/learn/${question.topic.chapter.id}`} className="focus-ring inline-flex items-center gap-1 rounded-lg font-black text-brand-600 hover:underline">Review chapter <ChevronRight size={14} /></Link></div>
          </article>)}</div> : <section className="surface mt-4 rounded-3xl p-8 text-center"><Sparkles className="mx-auto text-brand-600" size={28} /><h2 className="mt-3 text-xl font-black">No published questions found</h2><p className="mt-2 text-sm leading-6 text-muted">Try another keyword or filter. New questions appear here only after editorial approval.</p><Link href="/question-bank" className="focus-ring mt-5 inline-flex rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-black text-white">Clear filters</Link></section>}

          {total > PAGE_SIZE && <nav className="mt-6 flex items-center justify-between" aria-label="Question bank pagination"><Link aria-disabled={filters.page <= 1} tabIndex={filters.page <= 1 ? -1 : 0} className={`focus-ring inline-flex items-center gap-2 rounded-xl border border-ui px-4 py-2.5 text-sm font-bold ${filters.page <= 1 ? "pointer-events-none opacity-40" : "hover:border-brand-400"}`} href={buildHref(Math.max(1, filters.page - 1))}><ChevronLeft size={16} /> Previous</Link><span className="text-xs font-bold text-muted">Page {currentPage} of {pageCount}</span><Link aria-disabled={filters.page >= pageCount} tabIndex={filters.page >= pageCount ? -1 : 0} className={`focus-ring inline-flex items-center gap-2 rounded-xl border border-ui px-4 py-2.5 text-sm font-bold ${filters.page >= pageCount ? "pointer-events-none opacity-40" : "hover:border-brand-400"}`} href={buildHref(Math.min(pageCount, filters.page + 1))}>Next <ChevronRight size={16} /></Link></nav>}
        </>
      )}
    </div>
  );
}
