export type QuestionGrade = {
  isCorrect: boolean;
  score: number;
  maxScore: number;
};

/** Apply the same positive/negative marking rules used by the assessment engine. */
export function gradeQuestionAnswer(input: {
  isCorrect: boolean;
  marks: number;
  negativeMarks: number;
}): QuestionGrade {
  const marks = Number.isFinite(input.marks) ? Math.max(0, input.marks) : 0;
  const negativeMarks = Number.isFinite(input.negativeMarks) ? Math.max(0, input.negativeMarks) : 0;
  return {
    isCorrect: input.isCorrect,
    score: input.isCorrect ? marks : negativeMarks > 0 ? -negativeMarks : 0,
    maxScore: marks,
  };
}
