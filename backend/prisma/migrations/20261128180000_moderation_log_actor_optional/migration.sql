-- Moderation logs of the automatic moderation (and "reported" entries) have no
-- moderator, and a log must survive the deletion of the moderator who wrote it.
-- Safe to run when the column is already optional: every step can be repeated.

ALTER TABLE "ModerationLog" ALTER COLUMN "moderatorId" DROP NOT NULL;

ALTER TABLE "ModerationLog" DROP CONSTRAINT IF EXISTS "ModerationLog_moderatorId_fkey";

ALTER TABLE "ModerationLog"
  ADD CONSTRAINT "ModerationLog_moderatorId_fkey"
  FOREIGN KEY ("moderatorId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;