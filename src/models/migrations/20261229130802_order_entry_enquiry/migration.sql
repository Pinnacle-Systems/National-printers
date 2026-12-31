-- AlterTable
ALTER TABLE "OrderEntry" ADD COLUMN     "enquiryId" INTEGER;

-- AlterTable
ALTER TABLE "OrderItems" ADD COLUMN     "enquiryItemsId" INTEGER;

-- AddForeignKey
ALTER TABLE "OrderEntry" ADD CONSTRAINT "OrderEntry_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItems" ADD CONSTRAINT "OrderItems_enquiryItemsId_fkey" FOREIGN KEY ("enquiryItemsId") REFERENCES "EnquiryItems"("id") ON DELETE SET NULL ON UPDATE CASCADE;
