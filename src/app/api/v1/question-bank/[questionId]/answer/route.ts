import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ApiError, errorResponse } from "@/lib/api";
import { getAccessDecision } from "@/lib/access";
import { assertTrustedMutation, enforceRateLimit } from "@/lib/security";
import { prisma } from "@/lib/db";
import { gradeQuestionAnswer } from "@/lib/question-practice";

export async function POST(request: Request, { params }: { params: Promise<{ questionId: string }> }) {
  try {
    assertTrustedMutation(request);
    await enforceRateLimit(request, "question-practice-submit", 30, 60_000);
    const user = await requireApiUser();
    if (user.role !== "STUDENT" || !user.studentProfile) {
      throw new ApiError(403, "STUDENT_ONLY", "A student account is required.");
    }

    const access = await getAccessDecision(user.id, "SCHOOL_6_12");
    if (!access.allowed) throw new ApiError(402, "ACCESS_REQUIRED", "Activate your demo or unlock access to practise questions.");

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || !("selectedOptionId" in body) || typeof body.selectedOptionId !== "string" || body.selectedOptionId.length > 128) {
      throw new ApiError(422, "INVALID_ANSWER", "Choose one answer before submitting.");
    }
    const { questionId } = await params;
    const profile = user.studentProfile;
    if (!profile.classId) throw new ApiError(403, "CLASS_REQUIRED", "Complete your class selection before practising.");

    const question = await prisma.question.findFirst({
      where: {
        id: questionId,
        status: "PUBLISHED",
        type: { in: ["MCQ", "TRUE_FALSE", "ASSERTION_REASON"] },
        topic: {
          isActive: true,
          chapter: {
            isActive: true,
            offering: {
              isActive: true,
              classId: profile.classId,
              ...(profile.boardId ? { boardId: profile.boardId } : {}),
            },
          },
        },
      },
      select: {
        id: true,
        marks: true,
        negativeMarks: true,
        explanationEn: true,
        explanationHi: true,
        options: {
          orderBy: { sequence: "asc" },
          select: { id: true, label: true, textEn: true, textHi: true, isCorrect: true },
        },
      },
    });
    if (!question) throw new ApiError(404, "QUESTION_NOT_FOUND", "This question is not available for your class.");
    const selected = question.options.find((option) => option.id === body.selectedOptionId);
    if (!selected) throw new ApiError(422, "INVALID_OPTION", "Choose a valid option for this question.");
    const correct = question.options.find((option) => option.isCorrect);
    if (!correct) throw new ApiError(409, "ANSWER_KEY_UNAVAILABLE", "The answer key for this question is not ready.");

    const grade = gradeQuestionAnswer({ isCorrect: selected.isCorrect, marks: question.marks, negativeMarks: question.negativeMarks });
    const attempt = await prisma.questionPracticeAttempt.create({
      data: {
        studentId: profile.id,
        questionId: question.id,
        selectedOptionId: selected.id,
        isCorrect: grade.isCorrect,
        marksAwarded: grade.score,
        maxScore: grade.maxScore,
      },
      select: { id: true, createdAt: true },
    });
    return NextResponse.json({
      result: {
        ...grade,
        attemptId: attempt.id,
        attemptedAt: attempt.createdAt.toISOString(),
        selectedOptionId: selected.id,
        correctOption: { id: correct.id, label: correct.label, textEn: correct.textEn, textHi: correct.textHi },
        explanationEn: question.explanationEn,
        explanationHi: question.explanationHi,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
