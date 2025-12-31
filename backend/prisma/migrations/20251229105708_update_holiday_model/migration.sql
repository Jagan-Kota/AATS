/*
  Warnings:

  - You are about to drop the column `date` on the `holidays` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `holidays` table. All the data in the column will be lost.
  - Added the required column `endDate` to the `holidays` table without a default value. This is not possible if the table is not empty.
  - Added the required column `startDate` to the `holidays` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "holidays" DROP COLUMN "date",
DROP COLUMN "description",
ADD COLUMN     "endDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "startDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'FESTIVAL';
