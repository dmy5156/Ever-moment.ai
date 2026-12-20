-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "restricted" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Grant" (
    "id" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Grant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Grant_digest_key" ON "Grant"("digest");

-- CreateIndex
CREATE INDEX "Grant_projectId_idx" ON "Grant"("projectId");
