import { describe, expect, it } from "vitest";
import { parseQuestionBankFilters } from "@/lib/question-bank";

describe("question bank URL filters", () => {
  it("trims the search term and accepts a supported difficulty", () => {
    expect(parseQuestionBankFilters({ q: "  fractions  ", difficulty: "MEDIUM", page: "2" })).toEqual({
      query: "fractions",
      difficulty: "MEDIUM",
      page: 2,
    });
  });

  it("ignores unsupported difficulty values", () => {
    expect(parseQuestionBankFilters({ difficulty: "VERY_HARD" }).difficulty).toBeUndefined();
  });

  it("bounds page numbers and falls back safely for invalid values", () => {
    expect(parseQuestionBankFilters({ page: "-3" }).page).toBe(1);
    expect(parseQuestionBankFilters({ page: "not-a-number" }).page).toBe(1);
    expect(parseQuestionBankFilters({ page: "5000" }).page).toBe(999);
  });

  it("limits long search terms to 80 characters", () => {
    expect(parseQuestionBankFilters({ q: "x".repeat(120) }).query).toHaveLength(80);
  });
});
