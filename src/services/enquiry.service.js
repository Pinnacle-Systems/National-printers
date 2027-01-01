import { prisma } from "../lib/prisma.js";

import { NoRecordFound } from "../configs/Responses.js";
import {
  getYearShortCodeForFinYear,
  getYearShortCode,
  getDateFromDateTime,
} from "../utils/helper.js";
import { getFinYearStartTimeEndTime } from "../utils/finYearHelper.js";
import { getTableRecordWithId } from "../utils/helperQueries.js";
import fs from "fs";
import path from "path";
import {
  getModuleApprovalSetup,
  getApprovalStatus,
  getApprovalLog,
  evaluateConfigs,
  buildIncludeForModule,
  createApprovalLog,
} from "../utils/approvalHelper.js";

const REFERENCE_PAGE = "ENQUIRY";

async function getNextDocId(
  branchId,
  shortCode,
  startTime,
  endTime,
  saveType,
  docId,
  isUpdate,
) {
  if (saveType) {
    return "Draft Save";
  } else if (isUpdate === "drift") {
    let lastObject = await prisma.enquiry.findFirst({
      where: {
        branchId: parseInt(branchId),
        AND: [
          { createdAt: { gte: startTime } },
          { createdAt: { lte: endTime } },
        ],
      },
      orderBy: { id: "desc" },
    });
    const branchObj = await getTableRecordWithId(branchId, "branch");
    let newDocId = `${branchObj.branchCode}${getYearShortCode(
      new Date(),
    )}/ENQ/1`;

    if (lastObject) {
      newDocId = `${branchObj.branchCode}${getYearShortCode(new Date())}/ENQ/${
        parseInt(lastObject.docId.split("/").at(-1)) + 1
      }`;
    }

    return newDocId;
  } else {
    let lastObject = await prisma.enquiry.findFirst({
      where: {
        branchId: parseInt(branchId),
        AND: [
          {
            createdAt: {
              gte: startTime,
            },
          },
          {
            createdAt: {
              lte: endTime,
            },
          },
        ],
      },
      orderBy: {
        id: "desc",
      },
    });

    const branchObj = await getTableRecordWithId(branchId, "branch");
    let newDocId = `${branchObj.branchCode}/${shortCode}/ENQ/1`;
    if (lastObject) {
      if (lastObject.docId === "Draft Save") {
        const records = await prisma.enquiry.findMany({
          select: {
            docId: true,
          },
          where: {
            branchId: parseInt(branchId),
            AND: [
              {
                createdAt: {
                  gte: startTime,
                },
              },
              {
                createdAt: {
                  lte: endTime,
                },
              },
            ],
          },
        });
        const maxDocId = records.reduce((max, current) => {
          const currentNo = Number(current.docId.split("/").pop());
          const maxNo = max ? Number(max.split("/").pop()) : 0;

          return currentNo > maxNo ? current.docId : max;
        }, null);
        newDocId = `${branchObj.branchCode}/${shortCode}/ENQ/${
          parseInt(maxDocId.split("/").at(-1)) + 1
        }`;
      } else {
        newDocId = `${branchObj.branchCode}/${shortCode}/ENQ/${
          parseInt(lastObject.docId.split("/").at(-1)) + 1
        }`;
      }
    }
    return newDocId;
  }
}

async function get(req) {
  const {
    branchId,
    pagination,
    pageNumber,
    dataPerPage,
    serachDocNo,
    searchDocDate,
    finYearId,
    searchCustomer,
    searchOrderNo,
    searchOrderDate,
  } = req.query;

  let finYearDate = await getFinYearStartTimeEndTime(finYearId);
  const shortCode = finYearDate
    ? getYearShortCodeForFinYear(
        finYearDate?.startDateStartTime,
        finYearDate?.endDateEndTime,
      )
    : "";
  let newDocId = await getNextDocId(
    branchId,
    shortCode,
    finYearDate?.startDateStartTime,
    finYearDate?.endDateEndTime,
  );

  let data = await prisma.enquiry.findMany({
    where: {
      branchId: branchId ? parseInt(branchId) : undefined,
      AND: finYearDate
        ? [
            {
              createdAt: {
                gte: finYearDate.startDateStartTime,
              },
            },
            {
              createdAt: {
                lte: finYearDate.endDateEndTime,
              },
            },
          ]
        : undefined,
      docId: Boolean(serachDocNo)
        ? {
            contains: serachDocNo,
          }
        : undefined,
      customer: {
        name: searchCustomer ? { contains: searchCustomer } : undefined,
      },
      ...(searchOrderNo
        ? {
            orderEntries: {
              some: {
                docId: { contains: searchOrderNo },
              },
            },
          }
        : {}),
    },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
        },
      },
      sendLayoutBy: {
        select: {
          id: true,
          username: true,
        },
      },
      orderEntries: {
        select: {
          id: true,
          docId: true,
          docDate: true,
        },
        orderBy: {
          id: "desc",
        },
        take: 1,
      },
      _count: {
        select: {
          orderEntries: true,
        },
      },
    },
    orderBy: {
      id: "desc",
    },
  });

  if (searchDocDate) {
    data = data?.filter((item) =>
      String(getDateFromDateTime(item.createdAt)).includes(searchDocDate),
    );
  }
  if (searchOrderDate) {
    data = data?.filter((item) =>
      item.orderEntries?.[0]?.docDate
        ? String(getDateFromDateTime(item.orderEntries[0].docDate)).includes(
            searchOrderDate,
          )
        : false,
    );
  }

  const totalCount = data.length;

  const { module, hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    branchId,
  );
  const enquiryIds = data.map((e) => e.id);
  const approvalLogs = await prisma.approvalLog.findMany({
    where: { referencePage: REFERENCE_PAGE, referenceId: { in: enquiryIds } },
    select: {
      id: true,
      referenceId: true,
      status: true,
      remarks: true,
      currentLevel: true,
      createdAt: true,
      approvedAt: true,
      rejectedAt: true,
      ApprovedBy: { select: { id: true, username: true } },
      RejectedBy: { select: { id: true, username: true } },
      LevelLogs: {
        select: {
          action: true,
          levelNo: true,
          userId: true,
          createdAt: true,
          User: { select: { id: true, username: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const approvalLogMap = approvalLogs.reduce((acc, log) => {
    acc[log.referenceId] = log;
    return acc;
  }, {});

  const activeConfigs =
    hasApproval && module
      ? await prisma.approvalConfig.findMany({
          where: {
            moduleId: module.id,
            branchId: branchId ? parseInt(branchId) : undefined,
            active: true,
          },
          include: {
            ConfigConditions: {
              include: { Field: true, Operator: true, CompareField: true },
            },
            approvalLevels: {
              include: { LevelUsers: true },
              orderBy: { levelNo: "asc" },
            },
          },
        })
      : [];

  let resolvedData = data.map((enquiry) => {
    const log = approvalLogMap[enquiry.id] ?? null;

    let shouldTrigger = false;
    if (
      !log &&
      enquiry.sendLayoutApproval &&
      hasApproval &&
      activeConfigs.length > 0
    ) {
      shouldTrigger = evaluateConfigs(activeConfigs, enquiry);
    }

    const approvalStatus = !enquiry.sendLayoutApproval
      ? {
          status: "NOT_SENT",
          label: "Layout Not Sent",
          color: "gray",
          currentLevel: null,
          levelLogs: [],
        }
      : {
          ...getApprovalStatus(log, !!log || shouldTrigger),
          approvedBy: log?.ApprovedBy?.username || null,
          approvedAt: log?.approvedAt || null,
          rejectedBy: log?.RejectedBy?.username || null,
          rejectedAt: log?.rejectedAt || null,
        };

    return {
      ...enquiry,
      orderDocId: enquiry.orderEntries?.[0]?.docId || null,
      orderDocDate: enquiry.orderEntries?.[0]?.docDate || null,
      childRecord: enquiry._count.orderEntries,
      approvalStatus,
    };
  });

  if (pagination) {
    resolvedData = resolvedData.slice(
      (pageNumber - 1) * parseInt(dataPerPage),
      pageNumber * parseInt(dataPerPage),
    );
  }

  return {
    statusCode: 0,
    data: resolvedData,
    nextDocId: newDocId,
    totalCount,
  };
}

async function getOne(id) {
  const data = await prisma.enquiry.findUnique({
    where: {
      id: parseInt(id),
    },
    include: {
      attachments: true,
      enquiryItems: {
        include: {
          StyleItem: true,
          Uom: true,
          Hsn: true,
          ItemGroup: true,
        },
        orderBy: { itemOrder: "asc" },
      },
      Branch: {
        select: {
          branchName: true,
        },
      },
      customer: {
        select: {
          name: true,
          contactPersonName: true,
          contactNumber: true,
        },
      },
      sendLayoutBy: {
        select: {
          id: true,
          username: true,
        },
      },
      _count: {
        select: {
          orderEntries: true,
        },
      },
    },
  });
  if (!data) return NoRecordFound("Enquiry");
  const log = await getApprovalLog(id, REFERENCE_PAGE);
  const approvalStatus = !data.sendLayoutApproval
    ? {
        status: "NOT_SENT",
        label: "Layout Not Sent",
        color: "gray",
        currentLevel: null,
        levelLogs: [],
      }
    : getApprovalStatus(log, !!log);
  return {
    statusCode: 0,
    data: {
      ...data,
      childRecord: data._count.orderEntries,
      approvalStatus,
    },
  };
}

async function create(body) {
  const {
    userId,
    branchId,
    docDate,
    userDate,
    deliveryDate,
    customerId,
    remarks,
    finYearId,
    attachments,
    draftSave,
    enquiryItems,
  } = await body;

  let finYearDate = await getFinYearStartTimeEndTime(finYearId);
  const shortCode = finYearDate
    ? getYearShortCodeForFinYear(
        finYearDate?.startDateStartTime,
        finYearDate?.endDateEndTime,
      )
    : "";
  let newDocId = await getNextDocId(
    branchId,
    shortCode,
    finYearDate?.startDateStartTime,
    finYearDate?.endDateEndTime,
    draftSave,
  );

  const toId = (val) => (val ? parseInt(val) : null);
  const mapEnquiryItemData = (item, index) => ({
    styleItemId: toId(item?.styleItemId),
    itemGroupId: toId(item?.itemGroupId),
    uomId: toId(item?.uomId),
    hsnId: toId(item?.hsnId),
    itemOrder: index !== undefined ? index : item?.itemOrder,
    remarks: item?.remarks,
  });

  const parsedEnquiryItems =
    typeof enquiryItems === "string" ? JSON.parse(enquiryItems) : enquiryItems;
  const safeEnquiryItems =
    parsedEnquiryItems?.length > 0
      ? parsedEnquiryItems.map((item, index) =>
          mapEnquiryItemData(item, index),
        )
      : [];

  const parsedAttachments =
    typeof attachments === "string"
      ? JSON.parse(attachments || "[]")
      : attachments || [];

  let data;
  await prisma.$transaction(async (tx) => {
    data = await tx.enquiry.create({
      data: {
        docId: newDocId,
        docDate: docDate ? new Date(docDate) : null,
        userDate: userDate ? new Date(userDate) : null,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        createdById: toId(userId),
        branchId: toId(branchId),
        customerId: toId(customerId),
        finYearId: toId(finYearId),
        remarks,
        enquiryItems:
          safeEnquiryItems.length > 0
            ? {
                create: safeEnquiryItems,
              }
            : undefined,
        attachments:
          parsedAttachments?.length > 0
            ? {
                createMany: {
                  data: parsedAttachments.map((sub) => ({
                    date: sub?.date ? new Date(sub?.date) : undefined,
                    filePath: sub?.filePath ? sub?.filePath : undefined,
                    name: sub?.name ? sub?.name : undefined,
                  })),
                },
              }
            : undefined,
      },
    });
  });

  return { statusCode: 0, data };
}

async function update(id, body, files) {
  const {
    userId,
    branchId,
    docDate,
    userDate,
    deliveryDate,
    customerId,
    remarks,
    attachments,
    enquiryItems,
  } = await body;

  const parseAttachments = JSON.parse(attachments || "[]");
  const incomingIds = parseAttachments
    ?.filter((i) => i.id)
    .map((i) => parseInt(i.id));

  const parsedItems = JSON.parse(enquiryItems || "[]");
  const incomingItemIds = parsedItems
    ?.filter((i) => i.id)
    .map((i) => parseInt(i.id));

  const dataFound = await prisma.enquiry.findUnique({
    where: {
      id: parseInt(id),
    },
    include: {
      attachments: { select: { id: true, filePath: true } },
      enquiryItems: true,
    },
  });
  if (!dataFound) return NoRecordFound("Enquiry");

  const removedAttachments = dataFound.attachments.filter(
    (existing) => !incomingIds.includes(existing.id),
  );
  const updatedAttachmentsWithNewFile = dataFound.attachments.filter(
    (existing) => {
      const incoming = parseAttachments.find(
        (i) => parseInt(i.id) === existing.id,
      );
      return (
        incoming &&
        existing.filePath &&
        (!incoming.filePath || incoming.filePath !== existing.filePath)
      );
    },
  );

  const unlinkFile = (filePath) => {
    if (!filePath) return;
    const fullPath = path.join("./uploads", filePath);
    fs.unlink(fullPath, (err) => {
      if (err) console.warn(`Could not delete file: ${fullPath}`, err.message);
      else console.log(`Deleted file: ${fullPath}`);
    });
  };

  removedAttachments.forEach((att) => unlinkFile(att.filePath));
  updatedAttachmentsWithNewFile.forEach((att) => unlinkFile(att.filePath));

  const toId = (val) => (val ? parseInt(val) : null);
  const mapEnquiryItemData = (item) => ({
    styleItemId: toId(item?.styleItemId),
    itemGroupId: toId(item?.itemGroupId),
    uomId: toId(item?.uomId),
    hsnId: toId(item?.hsnId),
    itemOrder: item?.itemOrder,
    remarks: item?.remarks,
  });

  let data;
  await prisma.$transaction(async (tx) => {
    data = await tx.enquiry.update({
      where: {
        id: parseInt(id),
      },
      data: {
        docDate: docDate ? new Date(docDate) : null,
        userDate: userDate ? new Date(userDate) : null,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        updatedById: toId(userId),
        branchId: toId(branchId),
        customerId: toId(customerId),
        remarks,
        enquiryItems: {
          deleteMany: incomingItemIds.length
            ? { id: { notIn: incomingItemIds } }
            : {},
          update: parsedItems
            .filter((item) => item.id)
            .map((item) => ({
              where: { id: parseInt(item.id) },
              data: mapEnquiryItemData(item),
            })),
          create: parsedItems
            .filter((item) => !item.id)
            .map((item) => mapEnquiryItemData(item)),
        },
        attachments: {
          deleteMany: {
            ...(incomingIds.length > 0 && {
              id: { notIn: incomingIds },
            }),
          },
          update: parseAttachments
            .filter((item) => item.id)
            .map((sub) => ({
              where: { id: parseInt(sub.id) },
              data: {
                date: sub?.date ? new Date(sub?.date) : undefined,
                filePath: (() => {
                  const matchedFile = files?.find(
                    (f) => f.originalname === sub.filePath,
                  );
                  return matchedFile
                    ? matchedFile.filename
                    : sub.filePath || undefined;
                })(),
                name: sub?.name ? sub?.name : undefined,
              },
            })),
          create: parseAttachments
            .filter((item) => !item.id)
            .map((sub) => ({
              date: sub?.date ? new Date(sub?.date) : undefined,
              filePath: (() => {
                const matchedFile = files?.find(
                  (f) => f.originalname === sub.filePath,
                );
                return matchedFile ? matchedFile.filename : sub.filePath;
              })(),
              name: sub?.name ? sub?.name : undefined,
            })),
        },
      },
    });
  });

  return { statusCode: 0, data };
}

async function remove(id) {
  const enquiryId = parseInt(id);
  await prisma.approvalLog.deleteMany({
    where: { referencePage: REFERENCE_PAGE, referenceId: enquiryId },
  });
  const dataFound = await prisma.enquiry.findUnique({
    where: { id: parseInt(id) },
    include: {
      attachments: { select: { filePath: true } },
    },
  });
  if (!dataFound) return NoRecordFound("Enquiry");

  dataFound?.attachments?.forEach((att) => {
    if (!att.filePath) return;
    const fullPath = path.join("./uploads", att.filePath);
    fs.unlink(fullPath, (err) => {
      if (err) console.warn(`Could not delete: ${fullPath}`, err.message);
    });
  });

  const data = await prisma.enquiry.delete({
    where: {
      id: parseInt(id),
    },
  });

  return { statusCode: 0, data };
}

async function getOrderEnquiryList(req) {
  const { branchId, customerId, finYearId } = req.query;

  const parsedBranchId =
    branchId && !isNaN(parseInt(branchId)) ? parseInt(branchId) : undefined;
  const parsedCustomerId =
    customerId && !isNaN(parseInt(customerId))
      ? parseInt(customerId)
      : undefined;
  const parsedFinYearId =
    finYearId && !isNaN(parseInt(finYearId)) ? parseInt(finYearId) : undefined;

  const { hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    parsedBranchId,
  );

  let approvedEnquiryIds = null;
  if (hasApproval) {
    const approvedLogs = await prisma.approvalLog.findMany({
      where: {
        referencePage: REFERENCE_PAGE,
        status: "APPROVED",
      },
      select: { referenceId: true },
    });
    approvedEnquiryIds = approvedLogs.map((log) => log.referenceId);
  }

  const data = await prisma.enquiry.findMany({
    where: {
      branchId: parsedBranchId,
      customerId: parsedCustomerId,
      finYearId: parsedFinYearId,
      orderEntries: {
        none: {},
      },
      ...(hasApproval ? { id: { in: approvedEnquiryIds } } : {}),
    },
    select: {
      id: true,
      customerId: true,
      docId: true,
      docDate: true,
      customer: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: { id: "desc" },
  });

  return {
    statusCode: 0,
    data,
  };
}

async function importEnquiries(body) {
  const { branchId, finYearId, userId, enquiries = [] } = body || {};

  if (!branchId || !Array.isArray(enquiries) || enquiries.length === 0) {
    return {
      statusCode: 1,
      message: "branchId and at least one enquiry are required for import.",
    };
  }

  const toId = (val) => (val ? parseInt(val) : null);
  const finYearDate = await getFinYearStartTimeEndTime(finYearId);
  const shortCode = finYearDate
    ? getYearShortCodeForFinYear(
        finYearDate?.startDateStartTime,
        finYearDate?.endDateEndTime,
      )
    : "";

  const results = [];
  let successCount = 0;
  let failedCount = 0;

  for (let i = 0; i < enquiries.length; i++) {
    const entry = enquiries[i];
    const dummyEnquiryNo = entry?.dummyEnquiryNo || `Row-${i + 1}`;
    try {
      const customerId = toId(entry?.customerId);
      if (!customerId) {
        throw new Error("Customer is missing or not resolved.");
      }

      const rawItems = Array.isArray(entry?.items) ? entry.items : [];
      const seenItemIds = new Set();
      const uniqueItemIds = [];
      for (const item of rawItems) {
        const styleItemId = toId(item?.styleItemId);
        if (styleItemId && !seenItemIds.has(styleItemId)) {
          seenItemIds.add(styleItemId);
          uniqueItemIds.push(styleItemId);
        }
      }

      if (uniqueItemIds.length === 0) {
        throw new Error("At least one valid item is required.");
      }

      const styleItemsFromDb = await prisma.styleItem.findMany({
        where: { id: { in: uniqueItemIds } },
        select: { id: true, itemGroupId: true, uomId: true, hsnId: true },
      });
      const styleItemMap = new Map(
        styleItemsFromDb.map((item) => [item.id, item]),
      );

      const enquiryItemsData = uniqueItemIds.map((styleItemId, idx) => {
        const dbItem = styleItemMap.get(styleItemId);
        if (!dbItem) {
          throw new Error(`Item ID ${styleItemId} not found in Item Master.`);
        }
        return {
          styleItemId: dbItem.id,
          itemGroupId: dbItem.itemGroupId || null,
          uomId: dbItem.uomId || null,
          hsnId: dbItem.hsnId || null,
          itemOrder: idx,
        };
      });

      const parsedDate = entry?.enquiryDate
        ? new Date(entry.enquiryDate)
        : new Date();
      const safeDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

      let createdEnquiry;
      await prisma.$transaction(async (tx) => {
        const newDocId = await getNextDocId(
          branchId,
          shortCode,
          finYearDate?.startDateStartTime,
          finYearDate?.endDateEndTime,
        );
        createdEnquiry = await tx.enquiry.create({
          data: {
            docId: newDocId,
            docDate: safeDate,
            userDate: safeDate,
            createdById: toId(userId),
            branchId: toId(branchId),
            customerId,
            finYearId: toId(finYearId),
            enquiryItems: {
              create: enquiryItemsData,
            },
          },
          select: { id: true, docId: true },
        });
      });

      successCount += 1;
      results.push({
        dummyEnquiryNo,
        status: "success",
        enquiryId: createdEnquiry.id,
        docId: createdEnquiry.docId,
        enquiryDate: entry?.enquiryDate || "",
        customerName: entry?.customerName || "",
        itemCount: enquiryItemsData.length,
      });
    } catch (error) {
      failedCount += 1;
      results.push({
        dummyEnquiryNo,
        status: "failed",
        enquiryDate: entry?.enquiryDate || "",
        customerName: entry?.customerName || "",
        itemCount: Array.isArray(entry?.items) ? entry.items.length : 0,
        error: error.message,
      });
    }
  }

  return {
    statusCode: 0,
    data: {
      totalEnquiries: enquiries.length,
      successCount,
      failedCount,
      results,
    },
  };
}

async function sendLayout(id, body) {
  const { userId } = body || {};
  const enquiryId = parseInt(id);

  const existing = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
  });
  if (!existing) return NoRecordFound("Enquiry");

  const { module, hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    existing.branchId,
  );

  let data;
  await prisma.$transaction(async (tx) => {
    data = await tx.enquiry.update({
      where: { id: enquiryId },
      data: {
        sendLayoutApproval: true,
        sendLayoutById: userId ? parseInt(userId) : null,
        sendLayoutAt: new Date(),
      },
    });

    await tx.approvalLog.deleteMany({
      where: { referencePage: REFERENCE_PAGE, referenceId: enquiryId },
    });

    if (hasApproval && module) {
      const includeClause = await buildIncludeForModule(module.id);
      const fullRecord = await tx.enquiry.findUnique({
        where: { id: data.id },
        include: includeClause,
      });

      await createApprovalLog(
        tx,
        existing.branchId,
        module.id,
        data.id,
        REFERENCE_PAGE,
        fullRecord,
        data.docId,
        userId,
      );
    }
  });

  return { statusCode: 0, data };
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
};
