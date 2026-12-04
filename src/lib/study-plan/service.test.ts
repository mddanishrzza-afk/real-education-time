import { describe, expect, it, vi, beforeEach } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  studentProfile: { findUnique: vi.fn() },
  classOffering: { findFirst: vi.fn() },
  masteryScore: { findMany: vi.fn() },
  revisionItem: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
  testAttempt: { findMany: vi.fn() },
  answer: { findMany: vi.fn() },
  studyPlan: { updateMany: vi.fn(), create: vi.fn(), findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
  studyPlanItem: { findUnique: vi.fn(), update: vi.fn() },
  notification: { findFirst: vi.fn(), create: vi.fn() },
  $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma)),
}));

vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  generateStudentStudyPlan,
  getStudyPlanOverview,
  updateRevisionItemStatus,
  updateStudyPlanTask,
} from "@/lib/study-plan/service";

describe("Study Plan Service — Checkpoint 2", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects task updates from another student (403 FORBIDDEN)", async () => {
    mockPrisma.studyPlanItem.findUnique.mockResolvedValue({
      id: "task-1",
      isCompleted: false,
      studyPlan: { studentId: "student-A" },
    });

    await expect(
      updateStudyPlanTask("student-B", "task-1", { isCompleted: true }),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("handles idempotent task completion without redundant DB writes", async () => {
    const existing = {
      id: "task-1",
      isCompleted: true,
      studyPlan: { studentId: "student-A" },
    };
    mockPrisma.studyPlanItem.findUnique.mockResolvedValue(existing);

    const result = await updateStudyPlanTask("student-A", "task-1", { isCompleted: true });
    expect(result).toBe(existing);
    expect(mockPrisma.studyPlanItem.update).not.toHaveBeenCalled();
  });

  it("prevents duplicate next-revision creation on concurrent/repeat completion", async () => {
    mockPrisma.revisionItem.findUnique.mockResolvedValue({
      id: "rev-1",
      studentId: "student-A",
      topicId: "top-1",
      status: "PENDING",
      repetition: 0,
      easeFactor: 2.5,
    });
    mockPrisma.revisionItem.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.revisionItem.findUniqueOrThrow.mockResolvedValue({
      id: "rev-1",
      status: "COMPLETED",
    });

    const res = await updateRevisionItemStatus("student-A", "rev-1", { status: "COMPLETED" });
    expect(res.status).toBe("COMPLETED");
    expect(mockPrisma.revisionItem.create).not.toHaveBeenCalled();
  });

  it("rejects focusSubjectId not in student's active class offering", async () => {
    mockPrisma.studentProfile.findUnique.mockResolvedValue({
      id: "student-A",
      userId: "user-A",
      boardId: "board-1",
      classId: "class-1",
      dailyStudyMinutes: 45,
      user: { name: "Aarav" },
      academicClass: { nameEn: "Class 9" },
    });
    mockPrisma.masteryScore.findMany.mockResolvedValue([]);
    mockPrisma.revisionItem.findMany.mockResolvedValue([]);
    mockPrisma.testAttempt.findMany.mockResolvedValue([]);
    mockPrisma.answer.findMany.mockResolvedValue([]);
    mockPrisma.classOffering.findFirst.mockResolvedValue(null);

    await expect(
      generateStudentStudyPlan("student-A", { focusSubjectId: "invalid-sub", useAi: false }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_FOCUS_SUBJECT" });
  });

  it("ignores null, empty, and whitespace-only textAnswer and keeps accuracy null when no valid evidence", async () => {
    mockPrisma.studentProfile.findUnique.mockResolvedValue({
      id: "student-A",
      userId: "user-A",
      boardId: "board-1",
      classId: "class-1",
      dailyStudyMinutes: 45,
      user: { name: "Aarav" },
      academicClass: { nameEn: "Class 9" },
    });
    mockPrisma.masteryScore.findMany.mockResolvedValue([
      {
        topicId: "top-1",
        score: 50,
        attemptsCount: 1,
        topic: { titleEn: "Algebra", chapter: { titleEn: "Ch 1", offering: { subject: { id: "sub-1", nameEn: "Math" } } } },
      },
    ]);
    mockPrisma.revisionItem.findMany.mockResolvedValue([]);
    mockPrisma.testAttempt.findMany.mockResolvedValue([]);
    mockPrisma.answer.findMany.mockResolvedValue([
      { isCorrect: false, selectedOptionId: null, textAnswer: null, question: { topicId: "top-1" } },
      { isCorrect: false, selectedOptionId: null, textAnswer: "", question: { topicId: "top-1" } },
      { isCorrect: false, selectedOptionId: null, textAnswer: "   ", question: { topicId: "top-1" } },
    ]);

    const overview = await getStudyPlanOverview("student-A");
    expect(overview.weakTopics[0].accuracy).toBeNull();
  });
});
