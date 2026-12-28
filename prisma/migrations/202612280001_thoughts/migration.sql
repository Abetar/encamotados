-- CreateEnum
CREATE TYPE "ThoughtStatus" AS ENUM ('ACTIVE', 'ARCHIVED', 'CONVERTED');

-- CreateEnum
CREATE TYPE "ThoughtImportance" AS ENUM ('IMPORTANT', 'CALM');

-- CreateTable
CREATE TABLE "Thought" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "text" VARCHAR(5000) NOT NULL,
    "category" VARCHAR(60) NOT NULL DEFAULT 'Otros',
    "importance" "ThoughtImportance",
    "status" "ThoughtStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "taskId" TEXT,

    CONSTRAINT "Thought_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Thought_taskId_key" ON "Thought"("taskId");

-- CreateIndex
CREATE INDEX "Thought_ownerId_status_createdAt_id_idx" ON "Thought"("ownerId", "status", "createdAt", "id");

-- AddForeignKey
ALTER TABLE "Thought" ADD CONSTRAINT "Thought_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thought" ADD CONSTRAINT "Thought_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

