"use client";

import { CheckCircle2, CircleX, LoaderCircle, RotateCcw, Send } from "lucide-react";
import { useState } from "react";

type PracticeOption = { id: string; label: string; textEn: string; textHi: string | null };
type PracticeResult = {
  isCorrect: boolean;
  score: number;
  maxScore: number;
  correctOption: PracticeOption;
  explanationEn: string;
  explanationHi: string | null;
};

export function QuestionPractice({
  questionId,
  options,
}: {
  questionId: string;
  options: PracticeOption[];
}) {
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!selectedOptionId || submitting || result) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/question-bank/${encodeURIComponent(questionId)}/answer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ selectedOptionId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message || "Unable to check your answer.");
      setResult(payload.result as PracticeResult);
    } catch (value) {
      setError(value instanceof Error ? value.message : "Unable to check your answer.");
    } finally {
      setSubmitting(false);
    }
  }

  function tryAgain() {
    setSelectedOptionId("");
    setResult(null);
    setError("");
  }

  return (
    <div className="mt-5">
      <div className="space-y-2.5" role="radiogroup" aria-label="Choose your answer">
        {options.map((option) => {
          const selected = selectedOptionId === option.id;
          const isCorrectOption = result?.correctOption.id === option.id;
          const isWrongSelection = result && selected && !result.isCorrect;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={Boolean(result) || submitting}
              onClick={() => setSelectedOptionId(option.id)}
              className={`focus-ring flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm leading-6 transition disabled:cursor-default ${isCorrectOption ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-100" : isWrongSelection ? "border-rose-400 bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-100" : selected ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10" : "border-ui hover:border-brand-300"}`}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[var(--surface-soft)] text-xs font-black">{option.label}</span>
              <span className="flex-1 pt-0.5 font-semibold">{option.textEn}{option.textHi && <span className="mt-1 block text-xs font-medium text-muted">{option.textHi}</span>}</span>
              {result && isCorrectOption && <CheckCircle2 className="mt-1 shrink-0 text-emerald-600" size={17} />}
              {result && isWrongSelection && <CircleX className="mt-1 shrink-0 text-rose-600" size={17} />}
            </button>
          );
        })}
      </div>

      {!result ? (
        <button type="button" onClick={submit} disabled={!selectedOptionId || submitting} className="focus-ring mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50">
          {submitting ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={16} />}
          {submitting ? "Checking answer..." : "Submit answer"}
        </button>
      ) : (
        <section className={`mt-4 rounded-2xl border p-4 ${result.isCorrect ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/10" : "border-rose-200 bg-rose-50 dark:border-rose-500/20 dark:bg-rose-500/10"}`} aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`flex items-center gap-2 text-sm font-black ${result.isCorrect ? "text-emerald-800 dark:text-emerald-200" : "text-rose-800 dark:text-rose-200"}`}>
              {result.isCorrect ? <CheckCircle2 size={18} /> : <CircleX size={18} />}
              {result.isCorrect ? "Correct answer!" : "Not quite. Review the correct answer."}
            </p>
            <span className="rounded-lg bg-white/70 px-3 py-1.5 text-xs font-black text-ink-950 dark:bg-black/20 dark:text-white">{result.score > 0 ? "+" : ""}{result.score} / {result.maxScore} marks for this question</span>
          </div>
          <p className="mt-3 text-sm font-bold text-ink-950 dark:text-white">Correct answer: {result.correctOption.label}. {result.correctOption.textEn}</p>
          {result.explanationEn && <div className="mt-3 border-t border-current/10 pt-3"><p className="text-[10px] font-black uppercase tracking-wider text-muted">Explanation</p><p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink-900 dark:text-slate-100">{result.explanationEn}</p>{result.explanationHi && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">{result.explanationHi}</p>}</div>}
          <button type="button" onClick={tryAgain} className="focus-ring mt-4 inline-flex items-center gap-2 rounded-lg border border-current/20 px-3 py-2 text-xs font-black"><RotateCcw size={14} /> Try again</button>
        </section>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-200">{error}</p>}
    </div>
  );
}
