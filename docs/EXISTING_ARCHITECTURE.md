# REAL EDUCATION TIME / REAL STUDY — Existing Architecture & Gap Analysis

**Branch:** `arena/62c75948-real-education-time`  
**Scope:** Strictly read-only architecture documentation (no application code changes).

## 1. Tech Stack & Runtime
- **Framework:** Next.js `16.5.0` (App Router, React 19, TypeScript, Tailwind CSS v4)
- **Database & ORM:** PostgreSQL (Production/CI) & SQLite (local fallback) via Prisma `6.19.3` (`prisma/schema.prisma`, `prisma/schema.sqlite.prisma`)
- **Validation & Security:** `zod@4.6.7`, `dompurify@3.5.1` (override), custom session/OTP/password-reset flows (`src/lib/security.ts`, `src/lib/public-auth.ts`, `src/lib/login-otp.ts`)
- **Testing:** Vitest (`src/lib/**/*.test.ts`) + Playwright (`playwright.config.ts`, `tests/e2e/`)

## 2. Frontend Pages & Components (`src/app/(platform)/*`, `src/components/*`)
- **Auth & Access:** `/login`, `/register`, `/access` (`src/components/access-center.tsx`), `/notifications` (`NotificationBell`, `NotificationsClient`)
- **Student Core:** `/dashboard`, `/tests`, `/results`, `/analytics`, `/learn`, `/study-plan` (`StudyPlanClient`)
- **Practice & Question Bank:** `/question-bank`, `/question-bank/history` (`QuestionPractice`), `/questions` (`QuestionFinderClient`)
- **AI STUDY:** `/doubts` (`DoubtTutor` — supports `ENGLISH | HINDI | HINGLISH` active tutor UI while preserving `StoredLanguage` including `URDU | BENGALI`)
- **Admin:** `/admin/questions` (`AdminQuestionReview`)
- **Branding/PWA:** `REAL EDUCATION TIME` (brand), `Real Study` (PWA `manifest.webmanifest` + `SplashScreen`), `AI STUDY` (AI tutor)

## 3. Backend APIs (`src/app/api/v1/*`)
- **Auth & Students:** `auth/*` (`forgot-password`, `reset-password`, login/register/OTP), `students/*`, `access/*`
- **Tests & Attempts:** `tests/*`, `attempts/*` (attempt policy, unlimited attempts, scoring, negative marking)
- **Question Bank & Intelligence:** `question-bank/[questionId]/answer`, `questions/search`, `admin/questions/*` (`verify`)
- **Study Plan & Notifications:** `study-plan/*` (`generate`, `revisions/[revisionId]`, `tasks/[taskId]`), `notifications/*` (`read`, `read-all`)
- **AI & Payments:** `doubts/*`, `payments/*` (Razorpay, Netbanking, QR)

## 4. Database & Migrations (`prisma/`)
- **Core Models:** `User`, `AcademicClass`, `Subject`, `Chapter`, `Topic`, `Question`, `Test`, `TestAttempt`, `MasteryScore`, `DoubtConversation`, `StudyPlan`, `Notification`
- **Additive Migrations:**
  - `20261201100000_question_practice_history` (`QuestionPracticeAttempt`)
  - `20261201120000_question_intelligence_phase1` (`AcademicSession`, `QuestionMetadata`, `QuestionTranslation`, `QuestionImportBatch`, `Language` enum `URDU`/`BENGALI`)

## 5. Module Status & Gap Analysis
- **Implemented:** Auth/Security, Test Engine, Question Bank & Practice History, Results & Analytics, AI Performance Analysis, AI STUDY Doubt Tutor, Study Planner v0.2, Learning & Mastery, Notifications, Certificates, Admin Question Review.
- **Partially Implemented:** Browser E2E (`tests/e2e/student-journey.spec.ts` has public/auth-redirect/API smoke tests; seeded authenticated student journey & Student A/B isolation browser specs are pending).
- **Deployment & Audit:** `scripts/vercel-build.mjs` is build-only; `.github/workflows/production-migrate.yml` gates Production migrations before `VERCEL_DEPLOY_HOOK_URL` (requires disabling Vercel Git auto-deploy on `main`). `npm audit --omit=dev` has 4 High build-time advisories from `prisma@6.19.3` (`deepmerge-ts`, `effect`), which require a future Prisma 7 migration.
