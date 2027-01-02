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

  const isPaginated = pagination === true || pagination === "true";
  const page = Math.max(1, parseInt(pageNumber) || 1);
  const limit = Math.max(1, parseInt(dataPerPage) || 15);
  const skip = (page - 1) * limit;

  const whereClause = {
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
          mode: "insensitive",
        }
      : undefined,
    customer: searchCustomer
      ? {
          name: {
            contains: searchCustomer,
            mode: "insensitive",
          },
        }
      : undefined,
    ...(searchOrderNo
      ? {
          orderEntries: {
            some: {
              docId: {
                contains: searchOrderNo,
                mode: "insensitive",
              },
            },
          },
        }
      : {}),
  };

  const enquiryInclude = {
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
  };

  let data = [];
  let totalCount = 0;

  if (searchDocDate || searchOrderDate) {
    const candidates = await prisma.enquiry.findMany({
      where: whereClause,
      select: {
        id: true,
        docDate: true,
        createdAt: true,
        orderEntries: {
          select: { docDate: true },
          orderBy: { id: "desc" },
          take: 1,
        },
      },
      orderBy: { id: "desc" },
    });

    const filteredIds = candidates
      .filter((item) => {
        const docDateStr = String(
          getDateFromDateTime(item.docDate || item.createdAt),
        );
        const orderDateStr = item.orderEntries?.[0]?.docDate
          ? String(getDateFromDateTime(item.orderEntries[0].docDate))
          : "";
        const matchDocDate = searchDocDate
          ? docDateStr.includes(searchDocDate)
          : true;
        const matchOrderDate = searchOrderDate
          ? orderDateStr.includes(searchOrderDate)
          : true;
        return matchDocDate && matchOrderDate;
      })
      .map((item) => item.id);

    totalCount = filteredIds.length;
    const pagedIds = isPaginated
      ? filteredIds.slice(skip, skip + limit)
      : filteredIds;

    data =
      pagedIds.length > 0
        ? await prisma.enquiry.findMany({
            where: { id: { in: pagedIds } },
            include: enquiryInclude,
            orderBy: { id: "desc" },
          })
        : [];
  } else {
    const [countResult, rowsResult] = await Promise.all([
      prisma.enquiry.count({ where: whereClause }),
      prisma.enquiry.findMany({
        where: whereClause,
        include: enquiryInclude,
        orderBy: { id: "desc" },
        ...(isPaginated ? { skip, take: limit } : {}),
      }),
    ]);
    totalCount = countResult;
    data = rowsResult;
  }

  const { module, hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    branchId,
  );
  const enquiryIds = data.map((e) => e.id);
  const approvalLogs =
    enquiryIds.length > 0
      ? await prisma.approvalLog.findMany({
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
        })
      : [];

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
  const parsedBranchId = toId(branchId);
  const parsedFinYearId = toId(finYearId);
  const parsedUserId = toId(userId);

  const finYearDate = await getFinYearStartTimeEndTime(finYearId);
  const shortCode = finYearDate
    ? getYearShortCodeForFinYear(
        finYearDate?.startDateStartTime,
        finYearDate?.endDateEndTime,
      )
    : "";

  // Pre-fetch branch and highest existing docId sequence ONCE
  const branchObj = await getTableRecordWithId(parsedBranchId, "branch");
  const existingDocs = await prisma.enquiry.findMany({
    select: { docId: true },
    where: {
      branchId: parsedBranchId,
      AND:
        finYearDate?.startDateStartTime && finYearDate?.endDateEndTime
          ? [
              { createdAt: { gte: finYearDate.startDateStartTime } },
              { createdAt: { lte: finYearDate.endDateEndTime } },
            ]
          : undefined,
    },
  });

  let maxSeq = 0;
  for (const rec of existingDocs) {
    if (!rec.docId || rec.docId === "Draft Save") continue;
    const seq = Number(rec.docId.split("/").pop());
    if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
  }

  // Pre-fetch ALL referenced StyleItems in a single query
  const allItemIds = new Set();
  for (const entry of enquiries) {
    const rawItems = Array.isArray(entry?.items) ? entry.items : [];
    for (const item of rawItems) {
      const styleItemId = toId(item?.styleItemId);
      if (styleItemId) allItemIds.add(styleItemId);
    }
  }

  const styleItemsFromDb =
    allItemIds.size > 0
      ? await prisma.styleItem.findMany({
          where: { id: { in: Array.from(allItemIds) } },
          select: { id: true, itemGroupId: true, uomId: true, hsnId: true },
        })
      : [];
  const styleItemMap = new Map(
    styleItemsFromDb.map((item) => [item.id, item]),
  );

  // Validate and prepare all records in memory
  const validRecords = [];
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

      maxSeq += 1;
      const newDocId = `${branchObj.branchCode}/${shortCode}/ENQ/${maxSeq}`;

      validRecords.push({
        dummyEnquiryNo,
        enquiryDate: entry?.enquiryDate || "",
        customerName: entry?.customerName || "",
        docId: newDocId,
        docDate: safeDate,
        userDate: safeDate,
        createdById: parsedUserId,
        branchId: parsedBranchId,
        customerId,
        finYearId: parsedFinYearId,
        items: enquiryItemsData,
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

  // Insert in chunks of 250 using createManyAndReturn + createMany
  const CHUNK_SIZE = 250;
  for (let start = 0; start < validRecords.length; start += CHUNK_SIZE) {
    const chunk = validRecords.slice(start, start + CHUNK_SIZE);
    try {
      const createdEnquiries = await prisma.$transaction(
        async (tx) => {
          const inserted = await tx.enquiry.createManyAndReturn({
            data: chunk.map((r) => ({
              docId: r.docId,
              docDate: r.docDate,
              userDate: r.userDate,
              createdById: r.createdById,
              branchId: r.branchId,
              customerId: r.customerId,
              finYearId: r.finYearId,
            })),
            select: { id: true, docId: true },
          });

          const docIdToId = new Map(inserted.map((e) => [e.docId, e.id]));
          const allChunkItems = [];
          for (const rec of chunk) {
            const enquiryId = docIdToId.get(rec.docId);
            if (!enquiryId) continue;
            for (const item of rec.items) {
              allChunkItems.push({
                enquiryId,
                styleItemId: item.styleItemId,
                itemGroupId: item.itemGroupId,
                uomId: item.uomId,
                hsnId: item.hsnId,
                itemOrder: item.itemOrder,
              });
            }
          }

          if (allChunkItems.length > 0) {
            await tx.enquiryItems.createMany({ data: allChunkItems });
          }

          return docIdToId;
        },
        { timeout: 60000 },
      );

      for (const rec of chunk) {
        successCount += 1;
        results.push({
          dummyEnquiryNo: rec.dummyEnquiryNo,
          status: "success",
          enquiryId: createdEnquiries.get(rec.docId),
          docId: rec.docId,
          enquiryDate: rec.enquiryDate,
          customerName: rec.customerName,
          itemCount: rec.items.length,
        });
      }
    } catch (error) {
      for (const rec of chunk) {
        failedCount += 1;
        results.push({
          dummyEnquiryNo: rec.dummyEnquiryNo,
          status: "failed",
          enquiryDate: rec.enquiryDate,
          customerName: rec.customerName,
          itemCount: rec.items.length,
          error: error.message,
        });
      }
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

async function getDashboardSummary(req) {
  const { branchId, finYearId } = req.query;
  const baseWhere = {
    ...(branchId ? { branchId: parseInt(branchId) } : {}),
    ...(finYearId ? { finYearId: parseInt(finYearId) } : {}),
  };

  const [total, sent, converted, sentIdsRows] = await Promise.all([
    prisma.enquiry.count({ where: baseWhere }),
    prisma.enquiry.count({
      where: { ...baseWhere, sendLayoutApproval: true },
    }),
    prisma.enquiry.count({
      where: { ...baseWhere, orderEntries: { some: {} } },
    }),
    prisma.enquiry.findMany({
      where: { ...baseWhere, sendLayoutApproval: true },
      select: { id: true },
    }),
  ]);

  const sentIds = sentIdsRows.map((r) => r.id);
  let pending = 0;
  let approved = 0;
  let rejected = 0;

  if (sentIds.length > 0) {
    const grouped = await prisma.approvalLog.groupBy({
      by: ["status"],
      where: {
        referencePage: REFERENCE_PAGE,
        referenceId: { in: sentIds },
      },
      _count: { _all: true },
    });

    let loggedCount = 0;
    for (const row of grouped) {
      const count = row._count._all;
      loggedCount += count;
      if (row.status === "APPROVED") approved += count;
      else if (row.status === "REJECTED") rejected += count;
      else if (row.status === "PENDING" || row.status === "NOTAPPROVED") {
        pending += count;
      }
    }
    if (sentIds.length > loggedCount) {
      pending += sentIds.length - loggedCount;
    }
  }

  return {
    statusCode: 0,
    data: {
      total,
      sent,
      pending,
      approved,
      rejected,
      converted,
    },
  };
}

async function getDashboardDetails(req) {
  const {
    branchId,
    finYearId,
    type = "total",
    page = 1,
    limit = 20,
    searchDocId = "",
    searchDocDate = "",
    searchCustomer = "",
    searchItem = "",
    searchSentDate = "",
    searchSentBy = "",
    searchApprovedBy = "",
    searchApprovedDate = "",
    searchDays = "",
    searchOrderNo = "",
    searchOrderDate = "",
    searchStatus = "",
  } = req.query;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const baseWhere = {
    ...(branchId ? { branchId: parseInt(branchId) } : {}),
    ...(finYearId ? { finYearId: parseInt(finYearId) } : {}),
  };

  let typeWhere = {};
  if (type === "sent") {
    typeWhere = { sendLayoutApproval: true };
  } else if (type === "converted") {
    typeWhere = { orderEntries: { some: {} } };
  } else if (type === "approved" || type === "rejected" || type === "pending") {
    const sentRows = await prisma.enquiry.findMany({
      where: { ...baseWhere, sendLayoutApproval: true },
      select: { id: true },
    });
    const sentIds = sentRows.map((r) => r.id);

    if (sentIds.length === 0) {
      return { statusCode: 0, data: [], totalCount: 0 };
    }

    if (type === "approved" || type === "rejected") {
      const targetStatus = type === "approved" ? "APPROVED" : "REJECTED";
      const logs = await prisma.approvalLog.findMany({
        where: {
          referencePage: REFERENCE_PAGE,
          referenceId: { in: sentIds },
          status: targetStatus,
        },
        select: { referenceId: true },
      });
      const matchedIds = logs.map((l) => l.referenceId);
      if (matchedIds.length === 0) {
        return { statusCode: 0, data: [], totalCount: 0 };
      }
      typeWhere = { id: { in: matchedIds } };
    } else {
      const logs = await prisma.approvalLog.findMany({
        where: {
          referencePage: REFERENCE_PAGE,
          referenceId: { in: sentIds },
        },
        select: { referenceId: true, status: true },
      });
      const nonPendingSet = new Set(
        logs
          .filter((l) => l.status === "APPROVED" || l.status === "REJECTED")
          .map((l) => l.referenceId),
      );
      const pendingIds = sentIds.filter((id) => !nonPendingSet.has(id));
      if (pendingIds.length === 0) {
        return { statusCode: 0, data: [], totalCount: 0 };
      }
      typeWhere = { id: { in: pendingIds } };
    }
  }

  const whereClause = {
    ...baseWhere,
    ...typeWhere,
    ...(searchDocId
      ? { docId: { contains: searchDocId, mode: "insensitive" } }
      : {}),
    ...(searchCustomer
      ? { customer: { name: { contains: searchCustomer, mode: "insensitive" } } }
      : {}),
    ...(searchSentBy
      ? {
          sendLayoutBy: {
            username: { contains: searchSentBy, mode: "insensitive" },
          },
        }
      : {}),
    ...(searchItem
      ? {
          enquiryItems: {
            some: {
              StyleItem: {
                name: { contains: searchItem, mode: "insensitive" },
              },
            },
          },
        }
      : {}),
    ...(searchOrderNo
      ? {
          orderEntries: {
            some: {
              docId: { contains: searchOrderNo, mode: "insensitive" },
            },
          },
        }
      : {}),
  };

  const detailSelect = {
    id: true,
    docId: true,
    docDate: true,
    createdAt: true,
    sendLayoutApproval: true,
    sendLayoutAt: true,
    sendLayoutBy: { select: { username: true } },
    customer: { select: { name: true } },
    enquiryItems: {
      select: {
        id: true,
        StyleItem: { select: { name: true } },
      },
      orderBy: { itemOrder: "asc" },
    },
    orderEntries: {
      select: {
        docId: true,
        docDate: true,
      },
      orderBy: { id: "desc" },
      take: 1,
    },
  };

  const needsPostFilter = Boolean(
    searchDocDate ||
      searchSentDate ||
      searchApprovedBy ||
      searchApprovedDate ||
      searchDays ||
      searchOrderDate ||
      searchStatus,
  );

  let enquiries = [];
  let totalCount = 0;

  if (!needsPostFilter) {
    const [countRes, rowsRes] = await Promise.all([
      prisma.enquiry.count({ where: whereClause }),
      prisma.enquiry.findMany({
        where: whereClause,
        select: detailSelect,
        orderBy: { id: "desc" },
        skip,
        take: limitNum,
      }),
    ]);
    totalCount = countRes;
    enquiries = rowsRes;
  } else {
    enquiries = await prisma.enquiry.findMany({
      where: whereClause,
      select: detailSelect,
      orderBy: { id: "desc" },
    });
  }

  const enquiryIds = enquiries.map((e) => e.id);
  const approvalLogs =
    enquiryIds.length > 0
      ? await prisma.approvalLog.findMany({
          where: {
            referencePage: REFERENCE_PAGE,
            referenceId: { in: enquiryIds },
          },
          select: {
            referenceId: true,
            status: true,
            approvedAt: true,
            rejectedAt: true,
            ApprovedBy: { select: { username: true } },
            RejectedBy: { select: { username: true } },
          },
        })
      : [];

  const logMap = approvalLogs.reduce((acc, log) => {
    acc[log.referenceId] = log;
    return acc;
  }, {});

  const formatDateStr = (val) => (val ? String(getDateFromDateTime(val)) : "");

  let formattedRows = enquiries.map((e) => {
    const log = logMap[e.id] || null;
    const docDateRaw = e.docDate || e.createdAt;
    const approvalStatus =
      log?.status || (e.sendLayoutApproval ? "PENDING" : "NOT_SENT");
    const isRejected = approvalStatus === "REJECTED";
    const actionAt = isRejected ? log?.rejectedAt || null : log?.approvedAt || null;
    const actionBy = isRejected
      ? log?.RejectedBy?.username || "-"
      : log?.ApprovedBy?.username || "-";
    const sentAt = e.sendLayoutAt || null;
    const approvedDays =
      sentAt && actionAt
        ? Math.max(
            0,
            Math.round(
              (new Date(actionAt) - new Date(sentAt)) / (1000 * 60 * 60 * 24),
            ),
          )
        : null;

    const statusLabel =
      approvalStatus === "APPROVED"
        ? "Approved"
        : approvalStatus === "REJECTED"
          ? "Rejected"
          : approvalStatus === "PENDING" || approvalStatus === "NOTAPPROVED"
            ? "Pending"
            : "Not Sent";

    const itemNames = (e.enquiryItems || [])
      .map((item) => item.StyleItem?.name)
      .filter(Boolean);

    return {
      id: e.id,
      docId: e.docId,
      docDate: formatDateStr(docDateRaw),
      customerName: e.customer?.name || "-",
      items: itemNames.length > 0 ? itemNames : ["-"],
      sendLayoutDate: formatDateStr(sentAt),
      sendLayoutBy: e.sendLayoutBy?.username || "-",
      approvedBy: actionBy,
      approvedDate: formatDateStr(actionAt),
      approvedDays,
      approvalStatus,
      statusLabel,
      orderDocId: e.orderEntries?.[0]?.docId || "-",
      orderDocDate: formatDateStr(e.orderEntries?.[0]?.docDate),
    };
  });

  if (needsPostFilter) {
    const norm = (v) => String(v ?? "").toLowerCase();
    formattedRows = formattedRows.filter((row) => {
      if (searchDocDate && !norm(row.docDate).includes(norm(searchDocDate)))
        return false;
      if (
        searchSentDate &&
        !norm(row.sendLayoutDate).includes(norm(searchSentDate))
      )
        return false;
      if (
        searchStatus &&
        !norm(row.statusLabel).includes(norm(searchStatus))
      )
        return false;
      if (
        searchApprovedBy &&
        !norm(row.approvedBy).includes(norm(searchApprovedBy))
      )
        return false;
      if (
        searchApprovedDate &&
        !norm(row.approvedDate).includes(norm(searchApprovedDate))
      )
        return false;
      if (
        searchDays &&
        !norm(row.approvedDays ?? "").includes(norm(searchDays))
      )
        return false;
      if (
        searchOrderDate &&
        !norm(row.orderDocDate).includes(norm(searchOrderDate))
      )
        return false;
      return true;
    });
    totalCount = formattedRows.length;
    formattedRows = formattedRows.slice(skip, skip + limitNum);
  }

  return {
    statusCode: 0,
    data: formattedRows,
    totalCount,
  };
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
  getDashboardSummary,
  getDashboardDetails,
};
