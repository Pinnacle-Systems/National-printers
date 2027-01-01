-- AlterTable
ALTER TABLE "Enquiry" DROP COLUMN "layoutApproval",
ADD COLUMN     "sendLayoutAt" TIMESTAMP(3),
ADD COLUMN     "sendLayoutById" INTEGER;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_sendLayoutById_fkey" FOREIGN KEY ("sendLayoutById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
