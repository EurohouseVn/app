ALTER TABLE "User" ADD COLUMN "approvalStatus" TEXT;
ALTER TABLE "User" ADD COLUMN "approvalReason" TEXT;
ALTER TABLE "User" ADD COLUMN "approvalReviewedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "approvalReviewedById" TEXT;
CREATE INDEX "User_role_approvalStatus_idx" ON "User"("role", "approvalStatus");
