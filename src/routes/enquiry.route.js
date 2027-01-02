import { Router } from "express";
const router = Router();
import {
  get,
  getOne,
  create,
  update,
  remove,
  getOrderEnquiryList,
  importEnquiries,
  sendLayout,
  getDashboardSummary,
  getDashboardDetails,
} from "../controllers/enquiry.controller.js";
import { multerUploadForGrid } from "../utils/multerUpload.js";

router.post("/", multerUploadForGrid.array("images"), create);
router.post("/import", importEnquiries);

router.get("/", get);
router.get("/getOrderEnquiryList", getOrderEnquiryList);
router.get("/dashboardSummary", getDashboardSummary);
router.get("/dashboardDetails", getDashboardDetails);

router.put("/sendLayout/:id", sendLayout);
router.put("/:id", multerUploadForGrid.array("images"), update);
router.get("/:id", getOne);
router.delete("/:id", remove);

export default router;
