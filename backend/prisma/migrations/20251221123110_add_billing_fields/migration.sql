-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "billingAmount" DOUBLE PRECISION DEFAULT 0.00,
ADD COLUMN     "nextBillingDate" TIMESTAMP(3);
