import { describe, expect, it } from "vitest";
import { gradeQuestionAnswer } from "@/lib/question-practice";

describe("question practice grading", () => {
  it("awards full marks for a correct answer", () => {
    expect(gradeQuestionAnswer({ isCorrect: true, marks: 2, negativeMarks: 0.5 })).toEqual({
      isCorrect: true, score: 2, maxScore: 2,
    });
  });

  it("applies configured negative marking for an incorrect answer", () => {
    expect(gradeQuestionAnswer({ isCorrect: false, marks: 2, negativeMarks: 0.5 })).toEqual({
      isCorrect: false, score: -0.5, maxScore: 2,
    });
  });

  it("does not return negative marks when no penalty is configured", () => {
    expect(gradeQuestionAnswer({ isCorrect: false, marks: 1, negativeMarks: 0 }).score).toBe(0);
  });

  it("normalizes invalid or negative mark values safely", () => {
    expect(gradeQuestionAnswer({ isCorrect: true, marks: -1, negativeMarks: Number.NaN })).toEqual({
      isCorrect: true, score: 0, maxScore: 0,
    });
  });
});
