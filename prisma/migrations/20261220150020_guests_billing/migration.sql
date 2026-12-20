-- CreateTable
CREATE TABLE "Response" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "ceremony" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Response_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "provider" TEXT,
    "state" TEXT NOT NULL DEFAULT 'pending',
    "amount" INTEGER NOT NULL,
    "product" TEXT NOT NULL,
    "payment" TEXT,

    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Response_projectId_createdAt_idx" ON "Response"("projectId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_projectId_key" ON "Purchase"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_provider_key" ON "Purchase"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_payment_key" ON "Purchase"("payment");
