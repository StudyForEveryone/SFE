-- CreateEnum
CREATE TYPE "TrendingSource" AS ENUM ('MEME', 'POPULAR');

-- CreateTable
CREATE TABLE "TrendingVideo" (
    "source" "TrendingSource" NOT NULL,
    "youtubeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "channelTitle" TEXT NOT NULL,
    "thumbnailUrl" TEXT NOT NULL,
    "viewCount" BIGINT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "rank" INTEGER NOT NULL,
    "lastSeenAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrendingVideo_pkey" PRIMARY KEY ("source","youtubeId")
);

-- CreateTable
CREATE TABLE "HiddenTrendingVideo" (
    "youtubeId" TEXT NOT NULL,
    "hiddenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HiddenTrendingVideo_pkey" PRIMARY KEY ("youtubeId")
);

-- CreateIndex
CREATE INDEX "TrendingVideo_source_lastSeenAt_idx" ON "TrendingVideo"("source", "lastSeenAt");

