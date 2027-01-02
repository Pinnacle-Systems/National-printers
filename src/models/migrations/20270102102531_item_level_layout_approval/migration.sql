-- AlterTable
ALTER TABLE "EnquiryItems" ADD COLUMN     "docId" TEXT,
ADD COLUMN     "sendLayoutApproval" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sendLayoutAt" TIMESTAMP(3),
ADD COLUMN     "sendLayoutById" INTEGER;

-- AddForeignKey
ALTER TABLE "EnquiryItems" ADD CONSTRAINT "EnquiryItems_sendLayoutById_fkey" FOREIGN KEY ("sendLayoutById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
