CREATE TABLE "ThoughtUpdate" (
    "id" TEXT NOT NULL,
    "thoughtId" TEXT NOT NULL,
    "text" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ThoughtUpdate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ThoughtUpdate_thoughtId_createdAt_id_idx" ON "ThoughtUpdate"("thoughtId", "createdAt", "id");
ALTER TABLE "ThoughtUpdate" ADD CONSTRAINT "ThoughtUpdate_thoughtId_fkey" FOREIGN KEY ("thoughtId") REFERENCES "Thought"("id") ON DELETE CASCADE ON UPDATE CASCADE;
