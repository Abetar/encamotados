-- Additive only: old tasks keep NULL timing; no historical reinterpretation.
ALTER TABLE "Task" ADD COLUMN "timing" JSONB;
CREATE TABLE "CaptureSubmission" (
  "ownerId" TEXT NOT NULL,
  "requestId" VARCHAR(36) NOT NULL,
  "requestHash" VARCHAR(64) NOT NULL,
  "taskIds" TEXT[] NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CaptureSubmission_pkey" PRIMARY KEY ("ownerId", "requestId"),
  CONSTRAINT "CaptureSubmission_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
