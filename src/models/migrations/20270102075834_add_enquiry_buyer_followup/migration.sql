-- AlterTable
ALTER TABLE "Enquiry" ADD COLUMN     "buyerId" INTEGER;

-- AlterTable
ALTER TABLE "EnquiryItems" ADD COLUMN     "followUpId" INTEGER;

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "Buyer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryItems" ADD CONSTRAINT "EnquiryItems_followUpId_fkey" FOREIGN KEY ("followUpId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
