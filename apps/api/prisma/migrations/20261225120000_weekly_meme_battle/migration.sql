-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'BATTLE_RESULT';

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "battleTopicId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "crownUntil" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "BattleTopic" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),
    "winnerPostId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BattleTopic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BattleTopic_startsAt_key" ON "BattleTopic"("startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "BattleTopic_winnerPostId_key" ON "BattleTopic"("winnerPostId");

-- CreateIndex
CREATE INDEX "BattleTopic_closedAt_endsAt_idx" ON "BattleTopic"("closedAt", "endsAt");

-- CreateIndex
CREATE INDEX "Post_battleTopicId_likeCount_createdAt_idx" ON "Post"("battleTopicId", "likeCount" DESC, "createdAt");

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_battleTopicId_fkey" FOREIGN KEY ("battleTopicId") REFERENCES "BattleTopic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleTopic" ADD CONSTRAINT "BattleTopic_winnerPostId_fkey" FOREIGN KEY ("winnerPostId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

