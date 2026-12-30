import { prisma } from "../lib/prisma.js";

import { NoRecordFound } from "../configs/Responses.js";
import {
  getYearShortCodeForFinYear,
  getYearShortCode,
  getDateFromDateTime,
  buildDateRange,
} from "../utils/helper.js";
import { getFinYearStartTimeEndTime } from "../utils/finYearHelper.js";
import { getTableRecordWithId } from "../utils/helperQueries.js";
import fs from "fs";
import path from "path";
import {
  getModuleApprovalSetup,
  getApprovalStatus,
  evaluateConfigs,
  buildIncludeForModule,
  createApprovalLog,
} from "../utils/approvalHelper.js";
const REFERENCE_PAGE = "ORDER ENTRY";

async function getNextDocId(
  branchId,
  shortCode,
  startTime,
  endTime,
  saveType,
  docId,
  isUpdate,
) {
  // Case 1: Draft save
  if (saveType) {
    return "Draft Save";
  } else if (isUpdate === "drift") {
    lastObject = await prisma.orderEntry.findFirst({
      where: {
        branchId: parseInt(branchId),
        draftSave: false,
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
    )}/ORD/1`;

    if (lastObject) {
      newDocId = `${branchObj.branchCode}${getYearShortCode(new Date())}/ORD/${
        parseInt(lastObject.docId.split("/").at(-1)) + 1
      }`;
    }

    return newDocId;
  } else {
    let lastObject = await prisma.orderEntry.findFirst({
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
    let newDocId = `${branchObj.branchCode}/${shortCode}/ORD/1`;
    if (lastObject) {
      if (lastObject.docId === "Draft Save") {
        const records = await prisma.orderEntry.findMany({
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
        newDocId = `${branchObj.branchCode}/${shortCode}/ORD/${
          parseInt(maxDocId.split("/").at(-1)) + 1
        }`;
      } else {
        newDocId = `${branchObj.branchCode}/${shortCode}/ORD/${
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
    searchOrderType,
    finYearId,
    searchCustomer,
    searchBranch,
    searchProformaNo,
    searchProformaDate,
    isTakeOnlyFinshedJobCards,
    isProforma,
  } = req.query;

  const isTakeOnlyFinished =
    isTakeOnlyFinshedJobCards === true || isTakeOnlyFinshedJobCards === "true";

  const isProformaInvoice = isProforma === true || isProforma === "true";

  let finYearDate = await getFinYearStartTimeEndTime(finYearId);
  const shortCode = finYearDate
    ? getYearShortCodeForFinYear(finYearDate?.startTime, finYearDate?.endTime)
    : "";
  let newDocId = await getNextDocId(
    branchId,
    shortCode,
    finYearDate?.startDateStartTime,
    finYearDate?.endDateEndTime,
  );
  let data;
  let totalCount;
  data = await prisma.orderEntry.findMany({
    where: {
      branchId: branchId ? parseInt(branchId) : undefined,
      JobCard: isTakeOnlyFinished ? { some: {} } : undefined,
      ProformaInvoices: searchProformaNo
        ? { some: { docId: { contains: searchProformaNo } } }
        : isProformaInvoice
          ? { some: {} }
          : undefined,
      AND: finYearDate
        ? [
            {
              createdAt: {
                gte: finYearDate.startTime,
              },
            },
            {
              createdAt: {
                lte: finYearDate.endTime,
              },
            },
          ]
        : undefined,
      docId: Boolean(serachDocNo)
        ? {
            contains: serachDocNo,
          }
        : undefined,
      orderType: Boolean(searchOrderType)
        ? { contains: searchOrderType }
        : undefined,
      customer: {
        name: searchCustomer ? { contains: searchCustomer } : undefined,
      },
      orderBranch: {
        branchName: searchBranch ? { contains: searchBranch } : undefined,
      },
    },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
        },
      },
      orderBranch: {
        select: { id: true, branchName: true },
      },
      ProformaInvoices: {
        select: { id: true, docId: true, docDate: true },
        orderBy: { id: "desc" },
        take: 1,
      },
      _count: {
        select: {
          JobCard: true,
          ProformaInvoices: true,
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
  if (searchProformaDate) {
    data = data?.filter((item) =>
      item.ProformaInvoices?.[0]?.docDate
        ? String(
            getDateFromDateTime(item.ProformaInvoices[0].docDate),
          ).includes(searchProformaDate)
        : false,
    );
  }
  totalCount = data.length;

  // ── approval setup check for Order Entry ──────────────────────────────────
  const { module, hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    branchId,
  );

  // ── fetch all relevant approval logs in one query ─────────────────────────
  const orderIds = data.map((o) => o.id);

  const approvalLogs = await prisma.approvalLog.findMany({
    where: { referencePage: REFERENCE_PAGE, referenceId: { in: orderIds } },
    select: {
      id: true,
      referenceId: true,
      status: true,
      remarks: true,
      currentLevel: true,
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

  // ── fetch active configs only if approval is set up ───────────────────────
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

  // ── resolve approval status per record ───────────────────────────────────
  let resolvedData = data.map((order) => {
    const log = approvalLogMap[order.id] ?? null;

    let shouldTrigger = false;
    if (!log && hasApproval && activeConfigs.length > 0) {
      shouldTrigger = evaluateConfigs(activeConfigs, order);
    }

    return {
      ...order,
      proformaDocId: order.ProformaInvoices?.[0]?.docId || null,
      proformaDocDate: order.ProformaInvoices?.[0]?.docDate || null,
      childRecord: order._count.JobCard + order._count.ProformaInvoices,
      approvalStatus: getApprovalStatus(log, !!log || shouldTrigger),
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

async function getRefList(req) {
  const {
    branchId,
    companyId,
    isRefDistinct,
    jobCardType,
    customerId,
    orderBranchId,
  } = req.query;

  let whereClause = {
    branchId: branchId ? parseInt(branchId) : undefined,
    orderType: jobCardType || undefined,
  };

  if (jobCardType === "GENERAL") {
    if (orderBranchId) {
      whereClause.branchId = parseInt(orderBranchId);
    }
  } else if (jobCardType === "ORDER") {
    if (customerId) {
      whereClause.customerId = parseInt(customerId);
    }
    whereClause.ProformaInvoices = {
      some: {},
    };
  }

  let data = await prisma.orderEntry.findMany({
    where: whereClause,
    select: {
      id: true,
      docId: true,
      customerId: true,
      ProformaInvoices: {
        select: {
          id: true,
        },
      },
      orderItems: {
        select: {
          id: true,
          styleItemId: true,
          JobCard: {
            select: {
              id: true,
            },
          },
          _count: {
            select: {
              JobCard: true,
            },
          },
        },
      },
    },
    distinct: ["docId"],
    orderBy: {
      docId: "asc",
    },
  });

  // ── only for non-distinct ref mode ─────────────────────────
  if (isRefDistinct !== "true") {
    const { module, hasApproval } = await getModuleApprovalSetup(
      REFERENCE_PAGE,
      branchId,
    );

    const orderIds = data.map((o) => o.id);

    const approvalLogs = await prisma.approvalLog.findMany({
      where: {
        referencePage: REFERENCE_PAGE,
        referenceId: { in: orderIds },
      },
      select: {
        id: true,
        referenceId: true,
        status: true,
        remarks: true,
        currentLevel: true,
        LevelLogs: {
          select: {
            action: true,
            levelNo: true,
            userId: true,
            createdAt: true,
            User: {
              select: {
                id: true,
                username: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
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
              branchId: parseInt(branchId),
              active: true,
            },
            include: {
              ConfigConditions: {
                include: {
                  Field: true,
                  Operator: true,
                  CompareField: true,
                },
              },
              approvalLevels: {
                include: {
                  LevelUsers: true,
                },
                orderBy: {
                  levelNo: "asc",
                },
              },
            },
          })
        : [];

    data = data.map((order) => {
      const totalItems = order.orderItems.length;

      const createdItems = order.orderItems.filter(
        (item) => item._count.JobCard > 0,
      ).length;

      let creationStatus = "NOT_CREATED";

      if (totalItems > 0 && createdItems === totalItems) {
        creationStatus = "FULLY_CREATED";
      } else if (createdItems > 0) {
        creationStatus = "PARTIALLY_CREATED";
      }
      const log = approvalLogMap[order.id] ?? null;

      let shouldTrigger = false;

      if (!log && hasApproval && activeConfigs.length > 0) {
        shouldTrigger = evaluateConfigs(activeConfigs, order);
      }

      return {
        ...order,
        creationStatus,
        approvalStatus: getApprovalStatus(log, !!log || shouldTrigger),
        orderItems: order.orderItems.map((item) => ({
          ...item,
          childRecordCount: item._count.JobCard,
        })),
      };
    });
  }

  return { statusCode: 0, data };
}

async function geOrderItemsList(req) {
  const { orderEntryId } = req.query;

  let data = await prisma.orderItems.findMany({
    where: {
      orderEntryId: parseInt(orderEntryId),
    },
    select: {
      id: true,
      styleItemId: true,
      itemGroupId: true,
      orderQty: true,
      ItemGroup: {
        select: {
          name: true,
        },
      },
      StyleItem: {
        select: {
          name: true,
          styleImage: true,
        },
      },
      _count: {
        select: {
          JobCard: true,
        },
      },
    },
  });

  const result = data.map((item) => ({
    id: item.styleItemId,
    childRecord: item._count.JobCard,
    name: item.StyleItem?.name || "",
    styleImage: item.StyleItem?.styleImage || null,
    itemGroupId: item.itemGroupId,
    itemGroupName: item.ItemGroup?.name,
    orderQty: item.orderQty,
  }));

  return { statusCode: 0, data: result };
}

async function getOne(id) {
  const data = await prisma.orderEntry.findUnique({
    where: {
      id: parseInt(id),
    },
    include: {
      attachments: true,
      orderItems: {
        include: {
          StyleItem: true,
          Uom: true,
          Hsn: true,
          ItemGroup: true,
          orderStyleItems: {
            include: {
              Style: true,
              sizeBreakup: {
                include: {
                  Size: true,
                  packingSizeBreakups: true,
                },
                orderBy: { id: "asc" },
              },
            },
            orderBy: { id: "asc" },
          },
        },
        orderBy: { itemOrder: "asc" },
      },
      Branch: {
        select: {
          branchName: true,
        },
      },
      Enquiry: {
        select: {
          id: true,
          docId: true,
        },
      },
      orderBranch: true,
      customer: {
        select: {
          name: true,
          contactPersonName: true,
          contactNumber: true,
        },
      },
      JobCard: {
        select: {
          id: true,
          docId: true,
        },
      },
      _count: {
        select: {
          JobCard: true,
          ProformaInvoices: true,
        },
      },
    },
  });
  if (!data) return NoRecordFound("Purchase Inward");
  return {
    statusCode: 0,
    data: {
      ...data,
      childRecord: data._count.JobCard + data._count.ProformaInvoices,
    },
  };
}

async function create(body) {
  const {
    userId,
    branchId,
    docDate,
    customerId,
    orderType,
    productionType,
    deliveryDate,
    remarks,
    requirements,
    finYearId,
    attachments,
    draftSave,
    termsAndCondition,
    termsId,
    orderItems,
    orderBranchId,
    enquiryId,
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
  // ✅ Single universal check OUTSIDE transaction — covers all 3 scenarios
  const { module, hasApproval } = await getModuleApprovalSetup(
    REFERENCE_PAGE,
    branchId,
  );
  let data;
  // const safeorderQty =
  //   orderQty && !isNaN(Number(orderQty)) ? parseFloat(orderQty) : null;
  const parsedOrderItems =
    typeof orderItems === "string" ? JSON.parse(orderItems) : orderItems;
  const safeOrderItems =
    parsedOrderItems?.length > 0
      ? parsedOrderItems.map((item, index) => {
          const styleItemsList = item?.orderStyleItems || [];
          return {
            EnquiryItems: item?.enquiryItemsId
              ? { connect: { id: parseInt(item.enquiryItemsId) } }
              : undefined,
            StyleItem: item?.styleItemId
              ? { connect: { id: parseInt(item.styleItemId) } }
              : undefined,
            ItemGroup: item?.itemGroupId
              ? { connect: { id: parseInt(item.itemGroupId) } }
              : undefined,
            itemOrder: index,
            remarks: item?.remarks,
            description: item.description,
            orderQty:
              item?.orderQty && !isNaN(Number(item.orderQty))
                ? parseInt(item.orderQty)
                : null,
            price:
              item?.price && !isNaN(Number(item.price))
                ? parseFloat(item.price)
                : null,

            Uom: item?.uomId
              ? { connect: { id: parseInt(item.uomId) } }
              : undefined,

            Hsn: item?.hsnId
              ? { connect: { id: parseInt(item.hsnId) } }
              : undefined,
            orderStyleItems:
              styleItemsList.length > 0
                ? {
                    create: [...styleItemsList].reverse().map((style) => ({
                      Style: style?.styleId
                        ? { connect: { id: parseInt(style.styleId) } }
                        : undefined,
                      trackingType: style?.trackingType,
                      description: style?.description || "",
                      sizeBreakup:
                        style?.sizeBreakup?.length > 0
                          ? {
                              create: style.sizeBreakup.map((s) => ({
                                sizeId:
                                  style.trackingType === "Barcode"
                                    ? null
                                    : s.sizeId
                                      ? parseInt(s.sizeId)
                                      : null,
                                qty: s.qty ? parseInt(s.qty) : 0,
                                barcodeFrom: s.barcodeFrom,
                                barcodeTo: s.barcodeTo,
                                description: s.description || "",
                              })),
                            }
                          : undefined,
                    })),
                  }
                : undefined,
          };
        })
      : [];
  await prisma.$transaction(async (tx) => {
    data = await tx.orderEntry.create({
      data: {
        docId: newDocId,
        docDate: docDate ? new Date(docDate) : null,
        createdBy: userId ? { connect: { id: parseInt(userId) } } : undefined,
        Branch: branchId ? { connect: { id: parseInt(branchId) } } : undefined,
        customer: customerId
          ? { connect: { id: parseInt(customerId) } }
          : undefined,
        FinYear: finYearId
          ? { connect: { id: parseInt(finYearId) } }
          : undefined,
        Enquiry: enquiryId
          ? { connect: { id: parseInt(enquiryId) } }
          : undefined,
        orderType,
        productionType,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        remarks,
        requirements,
        // orderQty: safeorderQty,
        Terms: termsId ? { connect: { id: parseInt(termsId) } } : undefined,
        termsAndCondition,
        orderBranch: orderBranchId
          ? { connect: { id: parseInt(orderBranchId) } }
          : undefined,
        orderItems:
          safeOrderItems.length > 0
            ? {
                create: safeOrderItems,
              }
            : undefined,
        attachments:
          JSON.parse(attachments)?.length > 0
            ? {
                createMany: {
                  data: JSON.parse(attachments).map((sub) => ({
                    date: sub?.date ? new Date(sub?.date) : undefined,
                    filePath: sub?.filePath ? sub?.filePath : undefined,
                    name: sub?.name ? sub?.name : undefined,
                  })),
                },
              }
            : undefined,
      },
    });
    // ✅ Only runs if: module exists AND active config exists for this branch
    // If PO has no rules configured → hasApproval=false → skipped, form saves normally
    if (hasApproval && module) {
      // ✅ Dynamic include — pulls every relation any Field master references
      const includeClause = await buildIncludeForModule(module.id);

      const fullRecord = await tx.orderEntry.findUnique({
        where: { id: data.id },
        include: includeClause,
      });

      await createApprovalLog(
        tx,
        branchId,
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

async function update(id, body, files) {
  const {
    userId,
    branchId,
    customerId,
    orderType,
    productionType,
    deliveryDate,
    remarks,
    requirements,
    orderQty,
    attachments,
    termsId,
    termsAndCondition,
    orderBranchId,
    orderItems,
    enquiryId,
  } = await body;

  const safeorderQty =
    orderQty && !isNaN(Number(orderQty)) ? parseFloat(orderQty) : null;

  const parseAttachments = JSON.parse(attachments || "[]");
  const incomingIds = parseAttachments
    ?.filter((i) => i.id)
    .map((i) => parseInt(i.id));

  const parsedItems = JSON.parse(orderItems || "[]");
  const incomingItemIds = parsedItems
    ?.filter((i) => i.id)
    .map((i) => parseInt(i.id));
  let data;
  const dataFound = await prisma.orderEntry.findUnique({
    where: {
      id: parseInt(id),
    },
    include: {
      attachments: { select: { id: true, filePath: true } },
      orderItems: true,
      _count: { select: { ProformaInvoices: true } },
    },
  });
  if (!dataFound) return NoRecordFound("Order Entry");
  if (dataFound._count.ProformaInvoices > 0) {
    return {
      statusCode: 1,
      message:
        "Child Record Found: Cannot update Order Entry because a Proforma Invoice is already generated for it.",
    };
  }
  const removedAttachments = dataFound.attachments.filter(
    (existing) => !incomingIds.includes(existing.id),
  );
  const updatedAttachmentsWithNewFile = dataFound.attachments.filter(
    (existing) => {
      const incoming = parseAttachments.find(
        (i) => parseInt(i.id) === existing.id,
      );
      // If incoming filePath is empty/changed and old had a file
      return (
        incoming &&
        existing.filePath &&
        (!incoming.filePath || incoming.filePath !== existing.filePath)
      );
    },
  );

  // ✅ Unlink removed attachment files
  const unlinkFile = (filePath) => {
    if (!filePath) return;
    const fullPath = path.join("./uploads", filePath);
    fs.unlink(fullPath, (err) => {
      if (err) console.warn(`Could not delete file: ${fullPath}`, err.message);
      else console.log(`Deleted file: ${fullPath}`);
    });
  };

  // Delete files for removed attachments
  removedAttachments.forEach((att) => unlinkFile(att.filePath));

  // Delete old files for attachments where file was replaced
  updatedAttachmentsWithNewFile.forEach((att) => unlinkFile(att.filePath));

  await prisma.$transaction(async (tx) => {
    data = await tx.orderEntry.update({
      where: {
        id: parseInt(id),
      },
      data: {
        updatedBy: userId ? { connect: { id: parseInt(userId) } } : undefined,
        Branch: branchId ? { connect: { id: parseInt(branchId) } } : undefined,
        customer: customerId
          ? { connect: { id: parseInt(customerId) } }
          : undefined,

        Enquiry: enquiryId
          ? { connect: { id: parseInt(enquiryId) } }
          : { disconnect: true },
        orderType,
        productionType,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        remarks,
        requirements,
        orderQty: safeorderQty,
        termsAndCondition,
        Terms: termsId ? { connect: { id: parseInt(termsId) } } : undefined,
        orderBranch: orderBranchId
          ? { connect: { id: parseInt(orderBranchId) } }
          : undefined,
        orderItems: {
          deleteMany: incomingItemIds.length
            ? { id: { notIn: incomingItemIds } }
            : {}, // delete all if no items sent
          update: parsedItems
            .filter((item) => item.id)
            .map((item) => {
              const styleItemsList = item?.orderStyleItems || [];
              return {
                where: { id: parseInt(item.id) },
                data: {
                  EnquiryItems: item.enquiryItemsId
                    ? { connect: { id: parseInt(item.enquiryItemsId) } }
                    : undefined,
                  StyleItem: item.styleItemId
                    ? { connect: { id: parseInt(item.styleItemId) } }
                    : undefined,
                  ItemGroup: item.itemGroupId
                    ? { connect: { id: parseInt(item.itemGroupId) } }
                    : undefined,
                  itemOrder: item.itemOrder,
                  remarks: item.remarks,
                  description: item.description,
                  orderQty: item.orderQty ? parseInt(item.orderQty) : null,
                  price:
                    item?.price && !isNaN(Number(item.price))
                      ? parseFloat(item.price)
                      : null,

                  Uom: item.uomId
                    ? { connect: { id: parseInt(item.uomId) } }
                    : undefined,

                  Hsn: item.hsnId
                    ? { connect: { id: parseInt(item.hsnId) } }
                    : undefined,
                  orderStyleItems: {
                    deleteMany: {},
                    create: [...styleItemsList].reverse().map((style) => ({
                      Style: style?.styleId
                        ? { connect: { id: parseInt(style.styleId) } }
                        : undefined,
                      trackingType: style?.trackingType,
                      description: style?.description || "",
                      sizeBreakup:
                        style?.sizeBreakup?.length > 0
                          ? {
                              create: style.sizeBreakup.map((s) => ({
                                sizeId:
                                  style.trackingType === "Barcode"
                                    ? null
                                    : s.sizeId
                                      ? parseInt(s.sizeId)
                                      : null,
                                qty: s.qty ? parseInt(s.qty) : 0,
                                barcodeFrom: s.barcodeFrom,
                                barcodeTo: s.barcodeTo,
                                description: s.description || "",
                              })),
                            }
                          : undefined,
                    })),
                  },
                },
              };
            }),

          create: parsedItems
            .filter((item) => !item.id)
            .map((item) => {
              const styleItemsList = item?.orderStyleItems || [];
              return {
                EnquiryItems: item.enquiryItemsId
                  ? { connect: { id: parseInt(item.enquiryItemsId) } }
                  : undefined,
                StyleItem: item.styleItemId
                  ? { connect: { id: parseInt(item.styleItemId) } }
                  : undefined,
                ItemGroup: item.itemGroupId
                  ? { connect: { id: parseInt(item.itemGroupId) } }
                  : undefined,
                itemOrder: item.itemOrder,
                remarks: item.remarks,
                description: item.description,
                orderQty: item.orderQty ? parseInt(item.orderQty) : null,
                price:
                  item?.price && !isNaN(Number(item.price))
                    ? parseFloat(item.price)
                    : null,

                Uom: item.uomId
                  ? { connect: { id: parseInt(item.uomId) } }
                  : undefined,

                Hsn: item.hsnId
                  ? { connect: { id: parseInt(item.hsnId) } }
                  : undefined,
                orderStyleItems:
                  styleItemsList.length > 0
                    ? {
                        create: [...styleItemsList].reverse().map((style) => ({
                          Style: style?.styleId
                            ? { connect: { id: parseInt(style.styleId) } }
                            : undefined,
                          trackingType: style?.trackingType,
                          description: style?.description || "",
                          sizeBreakup:
                            style?.sizeBreakup?.length > 0
                              ? {
                                  create: style.sizeBreakup.map((s) => ({
                                    sizeId:
                                      style.trackingType === "Barcode"
                                        ? null
                                        : s.sizeId
                                          ? parseInt(s.sizeId)
                                          : null,
                                    qty: s.qty ? parseInt(s.qty) : 0,
                                    barcodeFrom: s.barcodeFrom,
                                    barcodeTo: s.barcodeTo,
                                    description: s.description || "",
                                  })),
                                }
                              : undefined,
                        })),
                      }
                    : undefined,
              };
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
  const orderEntryId = parseInt(id);
  await prisma.approvalLog.deleteMany({
    where: { referencePage: REFERENCE_PAGE, referenceId: orderEntryId },
  });
  const dataFound = await prisma.orderEntry.findUnique({
    where: { id: parseInt(id) },
    include: {
      attachments: { select: { filePath: true } },
      _count: { select: { ProformaInvoices: true } },
    },
  });
  if (!dataFound) return NoRecordFound("Order Entry");
  if (dataFound._count.ProformaInvoices > 0) {
    return {
      statusCode: 1,
      message:
        "Child Record Found: Cannot delete Order Entry because a Proforma Invoice is already generated for it.",
    };
  }

  dataFound?.attachments?.forEach((att) => {
    if (!att.filePath) return;
    const fullPath = path.join("./uploads", att.filePath);
    fs.unlink(fullPath, (err) => {
      if (err) console.warn(`Could not delete: ${fullPath}`, err.message);
    });
  });
  const data = await prisma.orderEntry.delete({
    where: {
      id: parseInt(id),
    },
  });

  return { statusCode: 0, data };
}

async function getPIList(req) {
  const { branchId, customerId, finYearId } = req.query;

  const parsedBranchId =
    branchId && !isNaN(parseInt(branchId)) ? parseInt(branchId) : undefined;
  const parsedCustomerId =
    customerId && !isNaN(parseInt(customerId))
      ? parseInt(customerId)
      : undefined;
  const parsedFinYearId =
    finYearId && !isNaN(parseInt(finYearId)) ? parseInt(finYearId) : undefined;

  const data = await prisma.orderEntry.findMany({
    where: {
      branchId: parsedBranchId,
      customerId: parsedCustomerId,
      finYearId: parsedFinYearId,
      ProformaInvoices: {
        none: {},
      },
      orderType: {
        in: ["ORDER", "AGAINST ENQUIRY"],
      },
    },
    select: {
      id: true,
      customerId: true,
      docId: true,
      docDate: true,
      orderType: true,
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

export {
  get,
  getOne,
  create,
  update,
  remove,
  getRefList,
  geOrderItemsList,
  getPIList,
};
