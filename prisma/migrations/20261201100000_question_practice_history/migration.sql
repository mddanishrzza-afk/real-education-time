-- Persist each submitted Question Bank response for student practice history.
CREATE TABLE "QuestionPracticeAttempt" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "selectedOptionId" TEXT,
    "isCorrect" BOOLEAN NOT NULL,
    "marksAwarded" DOUBLE PRECISION NOT NULL,
    "maxScore" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "QuestionPracticeAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "QuestionPracticeAttempt_studentId_createdAt_idx"
ON "QuestionPracticeAttempt"("studentId", "createdAt");

CREATE INDEX "QuestionPracticeAttempt_questionId_createdAt_idx"
ON "QuestionPracticeAttempt"("questionId", "createdAt");

ALTER TABLE "QuestionPracticeAttempt"
ADD CONSTRAINT "QuestionPracticeAttempt_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "QuestionPracticeAttempt"
ADD CONSTRAINT "QuestionPracticeAttempt_questionId_fkey"
FOREIGN KEY ("questionId") REFERENCES "Question"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "QuestionPracticeAttempt"
ADD CONSTRAINT "QuestionPracticeAttempt_selectedOptionId_fkey"
FOREIGN KEY ("selectedOptionId") REFERENCES "QuestionOption"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
