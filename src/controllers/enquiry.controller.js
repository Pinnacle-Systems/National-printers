import { Prisma } from "../lib/prisma.js";
import {
  get as _get,
  getOne as _getOne,
  create as _create,
  update as _update,
  remove as _remove,
  getOrderEnquiryList as _getOrderEnquiryList,
  importEnquiries as _importEnquiries,
  sendLayout as _sendLayout,
  sendBackItem as _sendBackItem,
  revertApprovedItem as _revertApprovedItem,
  getDashboardSummary as _getDashboardSummary,
  getDashboardDetails as _getDashboardDetails,
} from "../services/enquiry.service.js";

async function get(req, res, next) {
  try {
    res.json(await _get(req));
  } catch (err) {
    console.error(`Error `, err.message);
  }
}

async function getOne(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return next();
    }
    res.json(await _getOne(id));
  } catch (err) {
    console.error(`Error`, err.message);
    next(err);
  }
}

async function create(req, res, next) {
  try {
    res.json(await _create(req.body));
  } catch (error) {
    console.error(`Error`, error.message);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        res.statusCode = 200;
        res.json({
          statusCode: 1,
          message: `${error.meta.target
            .split("_")[1]
            .toUpperCase()} Already exists`,
        });
        console.log(res.statusCode);
      }
    } else {
      res.json({ statusCode: 1, message: error.message });
    }
  }
}

async function update(req, res, next) {
  try {
    res.json(await _update(req.params.id, req.body, req.files));
  } catch (error) {
    console.error(`Error`, error.message);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        res.statusCode = 200;
        res.json({
          statusCode: 1,
          message: `${error.meta.target
            .split("_")[1]
            .toUpperCase()} Already exists`,
        });
        console.log(res.statusCode);
      }
    } else {
      res.json({ statusCode: 1, message: error.message });
    }
  }
}

async function remove(req, res, next) {
  try {
    res.json(await _remove(req.params.id));
  } catch (error) {
    if (error.code === "P2025") {
      res.statusCode = 200;
      res.json({ statusCode: 1, message: `Record Not Found` });
      console.log(res.statusCode);
    } else if (error.code === "P2003") {
      res.statusCode = 200;
      res.json({ statusCode: 1, message: "Child record Exists" });
    }
    console.log(`Error`, error.message);
  }
}

async function getOrderEnquiryList(req, res, next) {
  try {
    res.json(await _getOrderEnquiryList(req));
  } catch (err) {
    console.error(`Error `, err.message);
    next(err);
  }
}

async function importEnquiries(req, res) {
  try {
    res.json(await _importEnquiries(req.body));
  } catch (error) {
    console.error("Import Enquiries Error:", error.message);
    res.status(500).json({ statusCode: 1, message: error.message });
  }
}

async function sendLayout(req, res, next) {
  try {
    res.json(await _sendLayout(req.params.id, req.body));
  } catch (err) {
    console.error(`Error `, err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function sendBackItem(req, res, next) {
  try {
    res.json(await _sendBackItem(req.params.id, req.body));
  } catch (err) {
    console.error(`Error `, err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function revertApprovedItem(req, res, next) {
  try {
    res.json(await _revertApprovedItem(req.params.id, req.body));
  } catch (err) {
    console.error(`Error `, err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function getDashboardSummary(req, res, next) {
  try {
    res.json(await _getDashboardSummary(req));
  } catch (err) {
    console.error(`Error `, err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function getDashboardDetails(req, res, next) {
  try {
    res.json(await _getDashboardDetails(req));
  } catch (err) {
    console.error(`Error `, err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

export {
  get,
  getOne,
  create,
  update,
  remove,
  getOrderEnquiryList,
  importEnquiries,
  sendLayout,
  sendBackItem,
  revertApprovedItem,
  getDashboardSummary,
  getDashboardDetails,
};
