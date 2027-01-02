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
const ITEM_REFERENCE_PAGE = "ENQUIRY_ITEM";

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
    searchBuyer,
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
    buyer: searchBuyer
      ? {
          name: {
            contains: searchBuyer,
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
    buyer: {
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
    enquiryItems: {
      select: {
        id: true,
        docId: true,
        itemOrder: true,
        remarks: true,
        sendLayoutApproval: true,
        sendLayoutAt: true,
        sendLayoutBy: {
          select: {
            id: true,
            username: true,
          },
        },
        StyleItem: {
          select: {
            id: true,
            name: true,
          },
        },
        ItemGroup: {
          select: {
            id: true,
            name: true,
          },
        },
        Uom: {
          select: {
            id: true,
            name: true,
          },
        },
        Hsn: {
          select: {
            id: true,
            name: true,
          },
        },
        followUp: {
          select: {
            id: true,
            name: true,
            employeeId: true,
          },
        },
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
      orderBy: {
        itemOrder: "asc",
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

  const { hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    branchId,
  );
  const allItemIds = data.flatMap((e) => (e.enquiryItems || []).map((i) => i.id));
  const approvalLogs =
    allItemIds.length > 0
      ? await prisma.approvalLog.findMany({
          where: {
            referencePage: ITEM_REFERENCE_PAGE,
            referenceId: { in: allItemIds },
          },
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

  let resolvedData = data.map((enquiry) => {
    const resolvedItems = (enquiry.enquiryItems || []).map((item) => {
      const log = approvalLogMap[item.id] ?? null;
      let approvalStatus;
      if (!item.sendLayoutApproval) {
        if (log?.status === "SEND_BACK") {
          approvalStatus = {
            status: "SEND_BACK",
            label: "Sent Back",
            color: "yellow",
            remarks: log.remarks || null,
            currentLevel: null,
            levelLogs: log.LevelLogs ?? [],
          };
        } else {
          approvalStatus = {
            status: "NOT_SENT",
            label: "Layout Not Sent",
            color: "gray",
            currentLevel: null,
            levelLogs: [],
          };
        }
      } else {
        approvalStatus = {
          ...getApprovalStatus(log, !!log || hasApproval),
          approvedBy: log?.ApprovedBy?.username || null,
          approvedAt: log?.approvedAt || null,
          rejectedBy: log?.RejectedBy?.username || null,
          rejectedAt: log?.rejectedAt || null,
        };
      }

      return {
        ...item,
        isConverted: (item._count?.orderItems ?? 0) > 0,
        approvalStatus,
      };
    });

    const hasApprovedOrRejectedItem = resolvedItems.some((item) =>
      ["APPROVED", "REJECTED"].includes(item.approvalStatus?.status),
    );
    const hasConvertedItem = resolvedItems.some((item) => item.isConverted);

    return {
      ...enquiry,
      enquiryItems: resolvedItems,
      hasApprovedOrRejectedItem,
      hasConvertedItem,
      orderDocId: enquiry.orderEntries?.[0]?.docId || null,
      orderDocDate: enquiry.orderEntries?.[0]?.docDate || null,
      childRecord: enquiry._count.orderEntries,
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
          sendLayoutBy: {
            select: {
              id: true,
              username: true,
            },
          },
          followUp: {
            select: {
              id: true,
              name: true,
              employeeId: true,
              regNo: true,
            },
          },
          _count: {
            select: {
              orderItems: true,
            },
          },
        },
        orderBy: { itemOrder: "asc" },
      },
      buyer: {
        select: {
          id: true,
          name: true,
        },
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
  const { hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    data.branchId,
  );
  const itemIds = (data.enquiryItems || []).map((i) => i.id);
  const itemLogs =
    itemIds.length > 0
      ? await prisma.approvalLog.findMany({
          where: {
            referencePage: ITEM_REFERENCE_PAGE,
            referenceId: { in: itemIds },
          },
          include: {
            ApprovedBy: { select: { id: true, username: true } },
            RejectedBy: { select: { id: true, username: true } },
            LevelLogs: {
              include: { User: { select: { id: true, username: true } } },
              orderBy: { createdAt: "asc" },
            },
          },
        })
      : [];
  const itemLogMap = itemLogs.reduce((acc, l) => {
    acc[l.referenceId] = l;
    return acc;
  }, {});

  const resolvedItems = (data.enquiryItems || []).map((item) => {
    const log = itemLogMap[item.id] ?? null;
    const approvalStatus = !item.sendLayoutApproval
      ? log?.status === "SEND_BACK"
        ? {
            status: "SEND_BACK",
            label: "Sent Back",
            color: "yellow",
            remarks: log.remarks || null,
            currentLevel: null,
            levelLogs: log.LevelLogs ?? [],
          }
        : {
            status: "NOT_SENT",
            label: "Layout Not Sent",
            color: "gray",
            currentLevel: null,
            levelLogs: [],
          }
      : {
          ...getApprovalStatus(log, !!log || hasApproval),
          approvedBy: log?.ApprovedBy?.username || null,
          approvedAt: log?.approvedAt || null,
          rejectedBy: log?.RejectedBy?.username || null,
          rejectedAt: log?.rejectedAt || null,
        };
    return {
      ...item,
      isConverted: (item._count?.orderItems ?? 0) > 0,
      approvalStatus,
    };
  });

  return {
    statusCode: 0,
    data: {
      ...data,
      enquiryItems: resolvedItems,
      hasApprovalConfigured: hasApproval,
      hasApprovedOrRejectedItem: resolvedItems.some((item) =>
        ["APPROVED", "REJECTED"].includes(item.approvalStatus?.status),
      ),
      childRecord: data._count.orderEntries,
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
    buyerId,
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
    docId: `${newDocId}/${index + 1}`,
    styleItemId: toId(item?.styleItemId),
    itemGroupId: toId(item?.itemGroupId),
    uomId: toId(item?.uomId),
    hsnId: toId(item?.hsnId),
    followUpId: toId(item?.followUpId),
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
        buyerId: toId(buyerId),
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
    buyerId,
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
  const maxExistingSerial = (dataFound.enquiryItems || []).reduce((max, item) => {
    const num = item.docId ? parseInt(String(item.docId).split("/").pop()) : 0;
    return !isNaN(num) && num > max ? num : max;
  }, 0);
  let nextSerial = maxExistingSerial;

  const mapEnquiryItemData = (item, assignedDocId) => ({
    ...(assignedDocId ? { docId: assignedDocId } : {}),
    styleItemId: toId(item?.styleItemId),
    itemGroupId: toId(item?.itemGroupId),
    uomId: toId(item?.uomId),
    hsnId: toId(item?.hsnId),
    followUpId: toId(item?.followUpId),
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
        buyerId: toId(buyerId),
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
            .map((item) => {
              nextSerial += 1;
              return mapEnquiryItemData(
                item,
                `${dataFound.docId}/${nextSerial}`,
              );
            }),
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
  const dataFound = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: {
      attachments: { select: { filePath: true } },
      enquiryItems: {
        select: {
          id: true,
          _count: { select: { orderItems: true } },
        },
      },
      _count: { select: { orderEntries: true } },
    },
  });
  if (!dataFound) return NoRecordFound("Enquiry");

  const itemIds = (dataFound.enquiryItems || []).map((i) => i.id);
  const hasConverted =
    (dataFound._count?.orderEntries ?? 0) > 0 ||
    (dataFound.enquiryItems || []).some((i) => (i._count?.orderItems ?? 0) > 0);
  if (hasConverted) {
    return {
      statusCode: 1,
      message: "Cannot delete Enquiry: already converted to Order",
    };
  }

  if (itemIds.length > 0) {
    const lockedLog = await prisma.approvalLog.findFirst({
      where: {
        referencePage: ITEM_REFERENCE_PAGE,
        referenceId: { in: itemIds },
        status: { in: ["APPROVED", "REJECTED"] },
      },
      select: { id: true, status: true },
    });
    if (lockedLog) {
      return {
        statusCode: 1,
        message: "Cannot delete Enquiry: approved or rejected items exist",
      };
    }

    await prisma.approvalLog.deleteMany({
      where: {
        referencePage: ITEM_REFERENCE_PAGE,
        referenceId: { in: itemIds },
      },
    });
  }

  await prisma.approvalLog.deleteMany({
    where: { referencePage: REFERENCE_PAGE, referenceId: enquiryId },
  });

  dataFound?.attachments?.forEach((att) => {
    if (!att.filePath) return;
    const fullPath = path.join("./uploads", att.filePath);
    fs.unlink(fullPath, (err) => {
      if (err) console.warn(`Could not delete: ${fullPath}`, err.message);
    });
  });

  const data = await prisma.enquiry.delete({
    where: {
      id: enquiryId,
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

  let approvedItemIdSet = null;
  if (hasApproval) {
    const approvedLogs = await prisma.approvalLog.findMany({
      where: {
        referencePage: ITEM_REFERENCE_PAGE,
        status: "APPROVED",
      },
      select: { referenceId: true },
    });
    approvedItemIdSet = new Set(approvedLogs.map((log) => log.referenceId));
  }

  const candidates = await prisma.enquiry.findMany({
    where: {
      branchId: parsedBranchId,
      customerId: parsedCustomerId,
      finYearId: parsedFinYearId,
      enquiryItems: {
        some: {
          orderItems: {
            none: {},
          },
        },
      },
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
      enquiryItems: {
        select: {
          id: true,
          _count: {
            select: {
              orderItems: true,
            },
          },
        },
      },
    },
    orderBy: { id: "desc" },
  });

  const data = candidates
    .filter((enq) =>
      (enq.enquiryItems || []).some((item) => {
        const unconverted = (item._count?.orderItems ?? 0) === 0;
        if (!unconverted) return false;
        return hasApproval ? approvedItemIdSet.has(item.id) : true;
      }),
    )
    .map(({ enquiryItems, ...rest }) => rest);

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
        buyerId: toId(entry?.buyerId),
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
              buyerId: r.buyerId || null,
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
                docId: `${rec.docId}/${item.itemOrder + 1}`,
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
  const itemId = parseInt(id);

  const existing = await prisma.enquiryItems.findUnique({
    where: { id: itemId },
    include: {
      Enquiry: true,
      StyleItem: { select: { name: true } },
    },
  });
  if (!existing || !existing.Enquiry) return NoRecordFound("Enquiry Item");

  const { module, hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    existing.Enquiry.branchId,
  );

  let data;
  await prisma.$transaction(async (tx) => {
    data = await tx.enquiryItems.update({
      where: { id: itemId },
      data: {
        sendLayoutApproval: true,
        sendLayoutById: userId ? parseInt(userId) : null,
        sendLayoutAt: new Date(),
      },
    });

    await tx.approvalLog.deleteMany({
      where: { referencePage: ITEM_REFERENCE_PAGE, referenceId: itemId },
    });

    if (hasApproval && module) {
      const includeClause = await buildIncludeForModule(module.id);
      const fullRecord = await tx.enquiry.findUnique({
        where: { id: existing.Enquiry.id },
        include: includeClause,
      });

      const refDocId =
        existing.docId ||
        `${existing.Enquiry.docId}/${(existing.itemOrder ?? 0) + 1}`;

      await createApprovalLog(
        tx,
        existing.Enquiry.branchId,
        module.id,
        itemId,
        ITEM_REFERENCE_PAGE,
        fullRecord,
        refDocId,
        userId,
      );
    }
  });

  return { statusCode: 0, data };
}

async function isApproverForItemLog(log, userId) {
  if (!log?.approvalConfigId || !userId) return false;
  const parsedUserId = parseInt(userId);
  const config = await prisma.approvalConfig.findUnique({
    where: { id: log.approvalConfigId },
    include: {
      approvalLevels: {
        include: { LevelUsers: true },
      },
    },
  });
  if (!config) return false;
  return (config.approvalLevels || []).some((lvl) =>
    (lvl.LevelUsers || []).some((lu) => lu.userId === parsedUserId),
  );
}

async function sendBackItem(id, body) {
  const { userId, remarks } = body || {};
  const itemId = parseInt(id);

  if (!remarks || !String(remarks).trim()) {
    return { statusCode: 1, message: "Remarks required for send back!" };
  }

  const existing = await prisma.enquiryItems.findUnique({
    where: { id: itemId },
    include: { _count: { select: { orderItems: true } } },
  });
  if (!existing) return NoRecordFound("Enquiry Item");

  if ((existing._count?.orderItems ?? 0) > 0) {
    return {
      statusCode: 1,
      message: "Cannot send back: item already converted to Order",
    };
  }

  const log = await prisma.approvalLog.findFirst({
    where: { referencePage: ITEM_REFERENCE_PAGE, referenceId: itemId },
    orderBy: { createdAt: "desc" },
  });

  if (log) {
    const authorised = await isApproverForItemLog(log, userId);
    if (!authorised) {
      return {
        statusCode: 1,
        message: "Not authorised to send back this item",
      };
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.enquiryItems.update({
      where: { id: itemId },
      data: {
        sendLayoutApproval: false,
        sendLayoutById: null,
        sendLayoutAt: null,
      },
    });

    if (log) {
      await tx.approvalLog.update({
        where: { id: log.id },
        data: {
          status: "SEND_BACK",
          remarks: String(remarks).trim(),
        },
      });
    }
  });

  return { statusCode: 0, message: "Item sent back for review" };
}

async function revertApprovedItem(id, body) {
  const { userId, remarks } = body || {};
  const itemId = parseInt(id);

  if (!remarks || !String(remarks).trim()) {
    return { statusCode: 1, message: "Remarks required for revert!" };
  }

  const existing = await prisma.enquiryItems.findUnique({
    where: { id: itemId },
    include: { _count: { select: { orderItems: true } } },
  });
  if (!existing) return NoRecordFound("Enquiry Item");

  if ((existing._count?.orderItems ?? 0) > 0) {
    return {
      statusCode: 1,
      message: "Cannot revert: item already converted to Order",
    };
  }

  const log = await prisma.approvalLog.findFirst({
    where: { referencePage: ITEM_REFERENCE_PAGE, referenceId: itemId },
    orderBy: { createdAt: "desc" },
  });
  if (!log || log.status !== "APPROVED") {
    return {
      statusCode: 1,
      message: "Only approved items can be reverted to pending",
    };
  }

  const authorised = await isApproverForItemLog(log, userId);
  if (!authorised) {
    return {
      statusCode: 1,
      message: "Not authorised to revert this item",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.approvalLevelLog.deleteMany({
      where: { approvalLogId: log.id },
    });

    await tx.approvalLog.update({
      where: { id: log.id },
      data: {
        status: "PENDING",
        currentLevel: 1,
        approvedById: null,
        approvedAt: null,
        ...(remarks ? { remarks: String(remarks).trim() } : {}),
      },
    });
  });

  return { statusCode: 0, message: "Item reverted to pending approval" };
}

async function getDashboardSummary(req) {
  const { branchId, finYearId } = req.query;
  const baseWhere = {
    ...(branchId ? { branchId: parseInt(branchId) } : {}),
    ...(finYearId ? { finYearId: parseInt(finYearId) } : {}),
  };

  const total = await prisma.enquiry.count({ where: baseWhere });

  return {
    statusCode: 0,
    data: {
      total,
    },
  };
}

async function getDashboardDetails(req) {
  const {
    branchId,
    finYearId,
    page = 1,
    limit = 20,
    searchDocId = "",
    searchDocDate = "",
    searchCustomer = "",
    searchBuyer = "",
    searchStatus = "",
  } = req.query;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const whereClause = {
    ...(branchId ? { branchId: parseInt(branchId) } : {}),
    ...(finYearId ? { finYearId: parseInt(finYearId) } : {}),
    ...(searchDocId
      ? { docId: { contains: searchDocId, mode: "insensitive" } }
      : {}),
    ...(searchCustomer
      ? { customer: { name: { contains: searchCustomer, mode: "insensitive" } } }
      : {}),
    ...(searchBuyer
      ? { buyer: { name: { contains: searchBuyer, mode: "insensitive" } } }
      : {}),
  };

  const detailSelect = {
    id: true,
    docId: true,
    docDate: true,
    createdAt: true,
    customer: { select: { name: true } },
    buyer: { select: { name: true } },
    enquiryItems: {
      select: {
        id: true,
        sendLayoutApproval: true,
      },
    },
  };

  const needsPostFilter = Boolean(searchDocDate || searchStatus);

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

  const allItemIds = enquiries.flatMap((e) =>
    (e.enquiryItems || []).map((i) => i.id),
  );
  const approvalLogs =
    allItemIds.length > 0
      ? await prisma.approvalLog.findMany({
          where: {
            referencePage: ITEM_REFERENCE_PAGE,
            referenceId: { in: allItemIds },
          },
          select: {
            referenceId: true,
            status: true,
          },
        })
      : [];

  const logStatusMap = approvalLogs.reduce((acc, log) => {
    acc[log.referenceId] = log.status;
    return acc;
  }, {});

  const formatDateStr = (val) => (val ? String(getDateFromDateTime(val)) : "");

  const resolveEnquiryStatus = (items) => {
    if (!items || items.length === 0) return "NOT SUBMITTED FOR APPROVAL";
    let approved = 0;
    let rejected = 0;
    let notSent = 0;

    for (const item of items) {
      if (!item.sendLayoutApproval) {
        notSent += 1;
        continue;
      }
      const st = logStatusMap[item.id] || "PENDING";
      if (st === "APPROVED") approved += 1;
      else if (st === "REJECTED") rejected += 1;
    }

    const total = items.length;
    if (notSent === total) return "NOT SUBMITTED FOR APPROVAL";
    if (approved === total) return "APPROVED";
    if (rejected === total) return "REJECTED";
    if (approved > 0) return "PARTIALLY APPROVED";
    return "PENDING";
  };

  let formattedRows = enquiries.map((e) => {
    const docDateRaw = e.docDate || e.createdAt;
    const statusLabel = resolveEnquiryStatus(e.enquiryItems);

    return {
      id: e.id,
      docId: e.docId,
      docDate: formatDateStr(docDateRaw),
      customerName: e.customer?.name || "-",
      buyerName: e.buyer?.name || "-",
      statusLabel,
    };
  });

  if (needsPostFilter) {
    const norm = (v) => String(v ?? "").toLowerCase();
    formattedRows = formattedRows.filter((row) => {
      if (searchDocDate && !norm(row.docDate).includes(norm(searchDocDate)))
        return false;
      if (searchStatus && row.statusLabel !== searchStatus) return false;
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
  sendBackItem,
  revertApprovedItem,
  getDashboardSummary,
  getDashboardDetails,
};
