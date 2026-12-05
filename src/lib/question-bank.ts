export type QuestionDifficulty = "EASY" | "MEDIUM" | "HARD";

export type QuestionBankFilters = {
  query: string;
  difficulty?: QuestionDifficulty;
  page: number;
};

const difficulties: readonly QuestionDifficulty[] = ["EASY", "MEDIUM", "HARD"];

/** Parse untrusted URL parameters into bounded, predictable question-bank filters. */
export function parseQuestionBankFilters(input: {
  q?: string;
  difficulty?: string;
  page?: string;
}): QuestionBankFilters {
  const query = (input.q ?? "").trim().slice(0, 80);
  const difficulty = difficulties.includes(input.difficulty as QuestionDifficulty)
    ? (input.difficulty as QuestionDifficulty)
    : undefined;
  const requestedPage = Number.parseInt(input.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.min(999, Math.max(1, requestedPage)) : 1;

  return { query, difficulty, page };
}
