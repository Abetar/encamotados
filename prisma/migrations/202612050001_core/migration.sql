-- AlterTable
ALTER TABLE "User" ADD COLUMN     "reminderPreferences" JSONB;

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "manualReminderAt" TIMESTAMP(3),
ADD COLUMN     "occurrenceOn" VARCHAR(10),
ADD COLUMN     "recurrenceId" TEXT,
ADD COLUMN     "reminderMode" VARCHAR(12) NOT NULL DEFAULT 'INHERIT';

-- CreateTable
CREATE TABLE "Recurrence" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "rule" JSONB NOT NULL,
    "template" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reminder" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "state" VARCHAR(12) NOT NULL DEFAULT 'PENDING',
    "dueAt" TIMESTAMP(3),
    "scheduleKey" VARCHAR(64) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "leaseToken" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "reason" VARCHAR(40),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "endpoint" VARCHAR(2048) NOT NULL,
    "p256dh" VARCHAR(200) NOT NULL,
    "auth" VARCHAR(100) NOT NULL,
    "label" VARCHAR(60) NOT NULL DEFAULT 'Navegador',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushDelivery" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "reminderId" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "token" TEXT NOT NULL,
    "state" VARCHAR(12) NOT NULL DEFAULT 'PENDING',
    "acceptedAt" TIMESTAMP(3),
    "shownAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleRefresh" (
    "ownerId" TEXT NOT NULL,
    "cursor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduleRefresh_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "SchedulerState" (
    "id" TEXT NOT NULL,
    "nextCleanupAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchedulerState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Recurrence_ownerId_active_idx" ON "Recurrence"("ownerId", "active");

-- CreateIndex
CREATE INDEX "Reminder_state_dueAt_idx" ON "Reminder"("state", "dueAt");

-- CreateIndex
CREATE INDEX "Reminder_state_lockedUntil_idx" ON "Reminder"("state", "lockedUntil");

-- CreateIndex
CREATE INDEX "Reminder_ownerId_taskId_idx" ON "Reminder"("ownerId", "taskId");

-- CreateIndex
CREATE INDEX "Reminder_state_updatedAt_idx" ON "Reminder"("state", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Reminder_taskId_kind_key" ON "Reminder"("taskId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "Reminder_id_ownerId_key" ON "Reminder"("id", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_ownerId_idx" ON "PushSubscription"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_id_ownerId_key" ON "PushSubscription"("id", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "PushDelivery_token_key" ON "PushDelivery"("token");

-- CreateIndex
CREATE INDEX "PushDelivery_createdAt_idx" ON "PushDelivery"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PushDelivery_reminderId_subscriptionId_version_key" ON "PushDelivery"("reminderId", "subscriptionId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "Task_id_ownerId_key" ON "Task"("id", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Task_recurrenceId_occurrenceOn_key" ON "Task"("recurrenceId", "occurrenceOn");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_recurrenceId_fkey" FOREIGN KEY ("recurrenceId") REFERENCES "Recurrence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recurrence" ADD CONSTRAINT "Recurrence_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_taskId_ownerId_fkey" FOREIGN KEY ("taskId", "ownerId") REFERENCES "Task"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushDelivery" ADD CONSTRAINT "PushDelivery_reminderId_ownerId_fkey" FOREIGN KEY ("reminderId", "ownerId") REFERENCES "Reminder"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushDelivery" ADD CONSTRAINT "PushDelivery_subscriptionId_ownerId_fkey" FOREIGN KEY ("subscriptionId", "ownerId") REFERENCES "PushSubscription"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleRefresh" ADD CONSTRAINT "ScheduleRefresh_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "Task_ownerId_status_id_idx" ON "Task"("ownerId", "status", "id");
CREATE INDEX "CaptureSubmission_createdAt_idx" ON "CaptureSubmission"("createdAt");
