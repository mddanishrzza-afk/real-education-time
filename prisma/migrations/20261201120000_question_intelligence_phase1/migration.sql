-- AlterEnum
ALTER TYPE "Language" ADD VALUE IF NOT EXISTS 'URDU';
ALTER TYPE "Language" ADD VALUE IF NOT EXISTS 'BENGALI';

-- CreateEnum
CREATE TYPE "QuestionSourceType" AS ENUM ('PYQ', 'ADMIN_CREATED', 'AI_GENERATED', 'IMPORTED_PENDING');

-- CreateEnum
CREATE TYPE "LicenseStatus" AS ENUM ('VERIFIED_OPEN', 'LICENSED', 'FAIR_USE_REVIEW', 'RESTRICTED');

-- CreateTable
CREATE TABLE "AcademicSession" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "startYear" INTEGER NOT NULL,
    "endYear" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AcademicSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionMetadata" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "boardId" TEXT,
    "academicClassId" TEXT,
    "subjectId" TEXT,
    "sessionId" TEXT,
    "examYear" INTEGER,
    "paperCode" TEXT,
    "paperSet" TEXT,
    "questionNumber" TEXT,
    "originalLanguage" "Language" NOT NULL DEFAULT 'ENGLISH',
    "sourceType" "QuestionSourceType" NOT NULL DEFAULT 'ADMIN_CREATED',
    "licenseStatus" "LicenseStatus" NOT NULL DEFAULT 'FAIR_USE_REVIEW',
    "sourceDocumentUrl" TEXT,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuestionMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionTranslation" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "stem" TEXT NOT NULL,
    "explanation" TEXT,
    "markingScheme" TEXT,
    "isRtl" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuestionTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionImportBatch" (
    "id" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "boardId" TEXT,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "totalItems" INTEGER NOT NULL DEFAULT 0,
    "approvedItems" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSession_label_key" ON "AcademicSession"("label");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionMetadata_questionId_key" ON "QuestionMetadata"("questionId");

-- CreateIndex
CREATE INDEX "QuestionMetadata_boardId_academicClassId_subjectId_examYear_idx" ON "QuestionMetadata"("boardId", "academicClassId", "subjectId", "examYear");

-- CreateIndex
CREATE INDEX "QuestionMetadata_sourceType_licenseStatus_idx" ON "QuestionMetadata"("sourceType", "licenseStatus");

-- CreateIndex
CREATE INDEX "QuestionTranslation_language_idx" ON "QuestionTranslation"("language");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionTranslation_questionId_language_key" ON "QuestionTranslation"("questionId", "language");

-- CreateIndex
CREATE INDEX "QuestionImportBatch_uploadedById_status_idx" ON "QuestionImportBatch"("uploadedById", "status");

-- AddForeignKey
ALTER TABLE "QuestionMetadata" ADD CONSTRAINT "QuestionMetadata_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionTranslation" ADD CONSTRAINT "QuestionTranslation_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;
