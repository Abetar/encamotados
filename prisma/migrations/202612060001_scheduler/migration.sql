-- External scheduler metadata.
-- Existing reminders remain compatible.

ALTER TABLE "Reminder"
ADD COLUMN "externalMessageId" TEXT,
ADD COLUMN "externalVersion" INTEGER,
ADD COLUMN "externalScheduledAt" TIMESTAMP(3),
ADD COLUMN "externalRetryAt" TIMESTAMP(3),
ADD COLUMN "externalLeaseUntil" TIMESTAMP(3);

CREATE INDEX "Reminder_state_externalRetryAt_idx"
ON "Reminder"("state", "externalRetryAt");
