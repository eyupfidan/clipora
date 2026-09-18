-- CreateTable
CREATE TABLE "JobSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "cronIntervalHours" INTEGER NOT NULL DEFAULT 6,
    "rateLimitForceWindowSec" INTEGER NOT NULL DEFAULT 60,
    "rateLimitForceMaxReq" INTEGER NOT NULL DEFAULT 3,
    "rateLimitAutoWindowSec" INTEGER NOT NULL DEFAULT 60,
    "rateLimitAutoMaxReq" INTEGER NOT NULL DEFAULT 20,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobSettings_pkey" PRIMARY KEY ("id")
);
