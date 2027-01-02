import React, { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import XLSXStyle from "xlsx-js-style";
import moment from "moment";
import Swal from "sweetalert2";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  AlertCircle,
  X,
  ArrowRight,
  Loader2,
} from "lucide-react";
import Modal from "../../../UiComponents/Modal";
import { PartyMaster, StyleItemMaster } from "..";
import { BuyerMaster } from "../../../Basic/components";
import { useImportEnquiriesMutation } from "../../../redux/uniformService/EnquiryService";
import { useGetBuyerQuery } from "../../../redux/services/BuyerMasterService";
import { invalidateItems } from "../../../redux/Dispatch/ItemsInvalidateTags";
import useInvalidateTags from "../../../CustomHooks/useInvalidateTags";
import { getCommonParams } from "../../../Utils/helper";

const TEMPLATE_HEADERS = [
  "Enquiry No",
  "Enquiry Date",
  "Customer Name",
  "Buyer Name",
  "Item Name",
];

export function downloadEnquiryTemplate() {
  const sampleRows = [
    ["ENQ-001", "2026-12-31", "Sample Customer", "Sample Buyer", "Sample Item 1"],
    ["ENQ-001", "2026-12-31", "Sample Customer", "Sample Buyer", "Sample Item 2"],
    ["ENQ-002", "2026-12-30", "Another Customer", "", "Sample Item 3"],
  ];

  const thinBorder = {
    top: { style: "thin", color: { rgb: "CBD5E1" } },
    bottom: { style: "thin", color: { rgb: "CBD5E1" } },
    left: { style: "thin", color: { rgb: "CBD5E1" } },
    right: { style: "thin", color: { rgb: "CBD5E1" } },
  };

  const headerStyle = {
    font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11 },
    fill: { fgColor: { rgb: "1D4ED8" } },
    alignment: { horizontal: "center", vertical: "center" },
    border: thinBorder,
  };

  const applySheetStyles = (sheet, rowCount, colCount, { wrapAll = false } = {}) => {
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < colCount; c++) {
        const addr = XLSXStyle.utils.encode_cell({ r, c });
        if (!sheet[addr]) continue;
        if (r === 0) {
          sheet[addr].s = headerStyle;
        } else {
          sheet[addr].s = {
            font: { color: { rgb: "1E293B" }, sz: 10 },
            fill: { fgColor: { rgb: r % 2 === 1 ? "FFFFFF" : "EFF6FF" } },
            alignment: {
              horizontal: c === 1 && wrapAll ? "center" : "left",
              vertical: "center",
              wrapText: wrapAll,
            },
            border: thinBorder,
          };
        }
      }
    }
  };

  const dataRows = [TEMPLATE_HEADERS, ...sampleRows];
  const dataSheet = XLSXStyle.utils.aoa_to_sheet(dataRows);
  applySheetStyles(dataSheet, dataRows.length, TEMPLATE_HEADERS.length);
  dataSheet["!cols"] = [
    { wch: 16 },
    { wch: 16 },
    { wch: 30 },
    { wch: 28 },
    { wch: 32 },
  ];
  dataSheet["!rows"] = [
    { hpt: 24 },
    ...sampleRows.map(() => ({ hpt: 20 })),
  ];
  dataSheet["!freeze"] = {
    xSplit: 0,
    ySplit: 1,
    topLeftCell: "A2",
    activePane: "bottomLeft",
  };

  const instructionsRows = [
    ["Column", "Required", "Instructions"],
    [
      "Enquiry No",
      "Yes",
      "Dummy number used ONLY to group rows into a single Enquiry. The system generates a new official Enquiry No on import.",
    ],
    [
      "Enquiry Date",
      "Optional",
      "Format YYYY-MM-DD (e.g. 2026-12-31). If rows with the same Enquiry No have different dates, the FIRST date is used.",
    ],
    [
      "Customer Name",
      "Yes",
      "Matched against Party Master (case-insensitive). If missing, you will be prompted to create the Party before importing.",
    ],
    [
      "Buyer Name",
      "Optional",
      "Matched against Buyer Master (case-insensitive). If missing, you will be prompted to create the Buyer before importing.",
    ],
    [
      "Item Name",
      "Yes",
      "Matched against Item Master (case-insensitive). If missing, you will be prompted to create the Item before importing.",
    ],
    [
      "Note",
      "-",
      "Every import creates new Enquiry records (no duplicate enquiry check).",
    ],
  ];
  const instructionsSheet = XLSXStyle.utils.aoa_to_sheet(instructionsRows);
  applySheetStyles(instructionsSheet, instructionsRows.length, 3, {
    wrapAll: true,
  });
  instructionsSheet["!cols"] = [{ wch: 18 }, { wch: 12 }, { wch: 80 }];
  instructionsSheet["!rows"] = [
    { hpt: 24 },
    ...instructionsRows.slice(1).map(() => ({ hpt: 28 })),
  ];

  const wb = XLSXStyle.utils.book_new();
  XLSXStyle.utils.book_append_sheet(wb, dataSheet, "Enquiry Import");
  XLSXStyle.utils.book_append_sheet(wb, instructionsSheet, "Instructions");
  XLSXStyle.writeFile(wb, "Enquiry_Import_Template.xlsx");
}

function normalizeKey(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function parseExcelDate(raw) {
  if (!raw && raw !== 0) return "";
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    return moment(raw).format("YYYY-MM-DD");
  }
  if (typeof raw === "number") {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) {
      return moment({
        year: parsed.y,
        month: parsed.m - 1,
        day: parsed.d,
      }).format("YYYY-MM-DD");
    }
  }
  const str = String(raw).trim();
  if (!str) return "";
  const m = moment(
    str,
    [
      "YYYY-MM-DD",
      "DD-MM-YYYY",
      "DD/MM/YYYY",
      "D/M/YYYY",
      "MM/DD/YYYY",
      "DD.MM.YYYY",
      moment.ISO_8601,
    ],
    false,
  );
  return m.isValid() ? m.format("YYYY-MM-DD") : "";
}

function getCellValue(row, expectedHeaders) {
  const targets = (
    Array.isArray(expectedHeaders) ? expectedHeaders : [expectedHeaders]
  ).map(normalizeKey);
  for (const target of targets) {
    for (const key of Object.keys(row || {})) {
      if (normalizeKey(key) === target) {
        return row[key];
      }
    }
  }
  return "";
}

const EnquiryImportModal = ({
  isOpen,
  onClose,
  customerList,
  styleItemList,
}) => {
  const { branchId, finYearId, userId, companyId } = getCommonParams();
  const { data: buyerList } = useGetBuyerQuery(
    { params: { companyId } },
    { skip: !isOpen },
  );
  const [importEnquiries] = useImportEnquiriesMutation();
  const [dispatchInvalidate] = useInvalidateTags();
  const fileInputRef = useRef(null);

  // step: "upload" | "preview" | "createParty" | "createBuyer" | "createItem" | "importing" | "result"
  const [step, setStep] = useState("upload");
  const [fileName, setFileName] = useState("");
  const [groups, setGroups] = useState([]);
  const [rowErrors, setRowErrors] = useState([]);

  const [resolvedPartyIds, setResolvedPartyIds] = useState({});
  const [resolvedBuyerIds, setResolvedBuyerIds] = useState({});
  const [resolvedItemIds, setResolvedItemIds] = useState({});
  const [missingParties, setMissingParties] = useState([]);
  const [missingBuyers, setMissingBuyers] = useState([]);
  const [missingItems, setMissingItems] = useState([]);
  const [partyQueueIndex, setPartyQueueIndex] = useState(0);
  const [buyerQueueIndex, setBuyerQueueIndex] = useState(0);
  const [itemQueueIndex, setItemQueueIndex] = useState(0);
  const [importResult, setImportResult] = useState(null);
  const [importProgress, setImportProgress] = useState({
    completed: 0,
    total: 0,
  });
  const [previewPage, setPreviewPage] = useState(1);
  const [resultPage, setResultPage] = useState(1);
  const PAGE_SIZE = 50;

  const existingPartyMap = useMemo(() => {
    const map = {};
    for (const party of customerList?.data || []) {
      const key = normalizeKey(party?.name);
      if (key && !map[key]) {
        map[key] = party.id;
      }
    }
    return map;
  }, [customerList]);

  const existingBuyerMap = useMemo(() => {
    const map = {};
    for (const buyer of buyerList?.data || []) {
      const key = normalizeKey(buyer?.name);
      if (key && !map[key]) {
        map[key] = buyer.id;
      }
    }
    return map;
  }, [buyerList]);

  const existingItemMap = useMemo(() => {
    const map = {};
    for (const item of styleItemList?.data || []) {
      const key = normalizeKey(item?.name);
      if (key && !map[key]) {
        map[key] = item.id;
      }
    }
    return map;
  }, [styleItemList]);

  const resetModal = () => {
    setStep("upload");
    setFileName("");
    setGroups([]);
    setRowErrors([]);
    setResolvedPartyIds({});
    setResolvedBuyerIds({});
    setResolvedItemIds({});
    setMissingParties([]);
    setMissingBuyers([]);
    setMissingItems([]);
    setPartyQueueIndex(0);
    setBuyerQueueIndex(0);
    setItemQueueIndex(0);
    setImportResult(null);
    setImportProgress({ completed: 0, total: 0 });
    setPreviewPage(1);
    setResultPage(1);
  };

  const handleClose = () => {
    resetModal();
    onClose?.();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        Swal.fire({
          icon: "warning",
          title: "Empty Excel file",
          text: "No sheets found in the uploaded file.",
        });
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      if (!rawRows.length) {
        Swal.fire({
          icon: "warning",
          title: "No Data Found",
          text: "The uploaded sheet does not contain any rows to import.",
        });
        return;
      }

      const errors = [];
      const groupMap = new Map();
      const todayStr = moment().format("YYYY-MM-DD");

      rawRows.forEach((row, index) => {
        const excelRowNo = index + 2;
        const dummyEnquiryNo = String(
          getCellValue(row, ["Enquiry No", "Order ID"]) ?? "",
        ).trim();
        const rawDate = getCellValue(row, [
          "Enquiry Date",
          "Order Date",
          "Date",
        ]);
        const parsedDate = parseExcelDate(rawDate);
        const customerName = String(
          getCellValue(row, ["Customer Name"]) ?? "",
        ).trim();
        const buyerName = String(
          getCellValue(row, ["Buyer Name", "Buyer", "Buyer_Name"]) ?? "",
        ).trim();
        const itemName = String(
          getCellValue(row, ["Item Name", "Product Name"]) ?? "",
        ).trim();

        if (!dummyEnquiryNo && !customerName && !itemName) {
          return;
        }

        if (!dummyEnquiryNo) {
          errors.push(`Row ${excelRowNo}: Enquiry No is required.`);
          return;
        }
        if (!customerName) {
          errors.push(`Row ${excelRowNo}: Customer Name is required.`);
          return;
        }
        if (!itemName) {
          errors.push(`Row ${excelRowNo}: Item Name is required.`);
          return;
        }

        const groupKey = normalizeKey(dummyEnquiryNo);
        if (!groupMap.has(groupKey)) {
          groupMap.set(groupKey, {
            groupKey,
            dummyEnquiryNo,
            enquiryDate: parsedDate || "",
            hasDateConflict: false,
            customerName,
            customerKey: normalizeKey(customerName),
            buyerName,
            buyerKey: buyerName ? normalizeKey(buyerName) : "",
            items: [],
            seenItemKeys: new Set(),
          });
        } else {
          const existing = groupMap.get(groupKey);
          if (!existing.buyerName && buyerName) {
            existing.buyerName = buyerName;
            existing.buyerKey = normalizeKey(buyerName);
          }
          if (!existing.enquiryDate && parsedDate) {
            existing.enquiryDate = parsedDate;
          } else if (
            existing.enquiryDate &&
            parsedDate &&
            parsedDate !== existing.enquiryDate
          ) {
            existing.hasDateConflict = true;
          }
        }

        const group = groupMap.get(groupKey);
        const itemKey = normalizeKey(itemName);
        if (!group.seenItemKeys.has(itemKey)) {
          group.seenItemKeys.add(itemKey);
          group.items.push({ itemName, itemKey });
        }
      });

      const groupedList = Array.from(groupMap.values()).map((g) => ({
        groupKey: g.groupKey,
        dummyEnquiryNo: g.dummyEnquiryNo,
        enquiryDate: g.enquiryDate || todayStr,
        hasDateConflict: g.hasDateConflict,
        customerName: g.customerName,
        customerKey: g.customerKey,
        buyerName: g.buyerName,
        buyerKey: g.buyerKey,
        items: g.items,
      }));

      if (!groupedList.length) {
        Swal.fire({
          icon: "error",
          title: "No Valid Enquiries",
          html: errors.length
            ? `<div style="text-align:left;font-size:12px">${errors.slice(0, 10).join("<br/>")}</div>`
            : "Please ensure the Excel uses the template headers: Enquiry No, Enquiry Date, Customer Name, Buyer Name, Item Name.",
        });
        return;
      }

      const initialPartyMap = { ...existingPartyMap };
      const initialBuyerMap = { ...existingBuyerMap };
      const initialItemMap = { ...existingItemMap };
      const uniqueMissingParties = [];
      const seenMissingParties = new Set();
      const uniqueMissingBuyers = [];
      const seenMissingBuyers = new Set();
      const uniqueMissingItems = [];
      const seenMissingItems = new Set();

      groupedList.forEach((group) => {
        if (
          !initialPartyMap[group.customerKey] &&
          !seenMissingParties.has(group.customerKey)
        ) {
          seenMissingParties.add(group.customerKey);
          uniqueMissingParties.push({
            key: group.customerKey,
            name: group.customerName,
          });
        }
        if (
          group.buyerKey &&
          !initialBuyerMap[group.buyerKey] &&
          !seenMissingBuyers.has(group.buyerKey)
        ) {
          seenMissingBuyers.add(group.buyerKey);
          uniqueMissingBuyers.push({
            key: group.buyerKey,
            name: group.buyerName,
          });
        }
        group.items.forEach((item) => {
          if (
            !initialItemMap[item.itemKey] &&
            !seenMissingItems.has(item.itemKey)
          ) {
            seenMissingItems.add(item.itemKey);
            uniqueMissingItems.push({
              key: item.itemKey,
              name: item.itemName,
            });
          }
        });
      });

      setFileName(file.name);
      setGroups(groupedList);
      setRowErrors(errors);
      setResolvedPartyIds(initialPartyMap);
      setResolvedBuyerIds(initialBuyerMap);
      setResolvedItemIds(initialItemMap);
      setMissingParties(uniqueMissingParties);
      setMissingBuyers(uniqueMissingBuyers);
      setMissingItems(uniqueMissingItems);
      setPartyQueueIndex(0);
      setBuyerQueueIndex(0);
      setItemQueueIndex(0);
      setPreviewPage(1);
      setResultPage(1);
      setStep("preview");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed to read Excel",
        text: err.message || "Please upload a valid .xlsx or .xls file.",
      });
    }
  };

  const executeImport = async (
    finalPartyMap,
    finalBuyerMap,
    finalItemMap,
  ) => {
    setStep("importing");
    const enquiriesPayload = groups.map((group) => ({
      dummyEnquiryNo: group.dummyEnquiryNo,
      enquiryDate: group.enquiryDate,
      customerName: group.customerName,
      customerId: finalPartyMap[group.customerKey],
      buyerName: group.buyerName || "",
      buyerId: group.buyerKey ? finalBuyerMap[group.buyerKey] || null : null,
      items: group.items.map((item) => ({
        itemName: item.itemName,
        styleItemId: finalItemMap[item.itemKey],
      })),
    }));

    const BATCH_SIZE = 500;
    const total = enquiriesPayload.length;
    setImportProgress({ completed: 0, total });

    let totalSuccess = 0;
    let totalFailed = 0;
    const allResults = [];

    try {
      for (let i = 0; i < total; i += BATCH_SIZE) {
        const batch = enquiriesPayload.slice(i, i + BATCH_SIZE);
        const res = await importEnquiries({
          branchId,
          finYearId,
          userId,
          enquiries: batch,
        }).unwrap();

        if (res?.statusCode === 1) {
          Swal.fire({
            icon: "error",
            title: "Import Failed",
            text: res?.message || "Could not import enquiries.",
          });
          setStep("preview");
          return;
        }

        const data = res?.data || {};
        totalSuccess += data.successCount || 0;
        totalFailed += data.failedCount || 0;
        if (Array.isArray(data.results)) {
          allResults.push(...data.results);
        }

        setImportProgress({
          completed: Math.min(i + batch.length, total),
          total,
        });
      }

      invalidateItems();
      dispatchInvalidate();

      setImportResult({
        totalEnquiries: total,
        successCount: totalSuccess,
        failedCount: totalFailed,
        results: allResults,
      });
      setResultPage(1);
      setStep("result");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Import Error",
        text: err?.data?.message || err?.message || "Something went wrong.",
      });
      setStep("preview");
    }
  };

  const handleStartProcess = () => {
    if (missingParties.length > 0) {
      setPartyQueueIndex(0);
      setStep("createParty");
      return;
    }
    if (missingBuyers.length > 0) {
      setBuyerQueueIndex(0);
      setStep("createBuyer");
      return;
    }
    if (missingItems.length > 0) {
      setItemQueueIndex(0);
      setStep("createItem");
      return;
    }
    executeImport(resolvedPartyIds, resolvedBuyerIds, resolvedItemIds);
  };

  const handlePartyCreated = (newPartyId) => {
    const currentParty = missingParties[partyQueueIndex];
    const updatedPartyMap = {
      ...resolvedPartyIds,
      [currentParty.key]: newPartyId,
    };
    setResolvedPartyIds(updatedPartyMap);

    if (partyQueueIndex + 1 < missingParties.length) {
      setPartyQueueIndex((prev) => prev + 1);
      return;
    }

    if (missingBuyers.length > 0) {
      setBuyerQueueIndex(0);
      setStep("createBuyer");
      return;
    }

    if (missingItems.length > 0) {
      setItemQueueIndex(0);
      setStep("createItem");
      return;
    }

    executeImport(updatedPartyMap, resolvedBuyerIds, resolvedItemIds);
  };

  const handleBuyerCreated = (createdBuyer) => {
    const newBuyerId = createdBuyer?.id ?? createdBuyer;
    const currentBuyer = missingBuyers[buyerQueueIndex];
    const updatedBuyerMap = {
      ...resolvedBuyerIds,
      [currentBuyer.key]: newBuyerId,
    };
    setResolvedBuyerIds(updatedBuyerMap);

    if (buyerQueueIndex + 1 < missingBuyers.length) {
      setBuyerQueueIndex((prev) => prev + 1);
      return;
    }

    if (missingItems.length > 0) {
      setItemQueueIndex(0);
      setStep("createItem");
      return;
    }

    executeImport(resolvedPartyIds, updatedBuyerMap, resolvedItemIds);
  };

  const handleItemCreated = (newItemId) => {
    const currentItem = missingItems[itemQueueIndex];
    const updatedItemMap = {
      ...resolvedItemIds,
      [currentItem.key]: newItemId,
    };
    setResolvedItemIds(updatedItemMap);

    if (itemQueueIndex + 1 < missingItems.length) {
      setItemQueueIndex((prev) => prev + 1);
      return;
    }

    executeImport(resolvedPartyIds, resolvedBuyerIds, updatedItemMap);
  };

  const totalMissingCount =
    missingParties.length + missingBuyers.length + missingItems.length;
  const currentParty = missingParties[partyQueueIndex];
  const currentBuyer = missingBuyers[buyerQueueIndex];
  const currentItem = missingItems[itemQueueIndex];

  if (!isOpen) return null;

  if (step === "createParty" && currentParty) {
    return (
      <Modal
        isOpen={true}
        onClose={() => setStep("preview")}
        widthClass="w-[92vw] h-[94vh]"
      >
        <div className="h-full flex flex-col">
          <div className="bg-indigo-700 text-white px-4 py-2 flex items-center justify-between text-xs">
            <div className="font-semibold">
              Create Missing Customer ({partyQueueIndex + 1} of{" "}
              {missingParties.length}):{" "}
              <span className="underline">{currentParty.name}</span>
              {missingItems.length > 0 && (
                <span className="ml-2 text-indigo-200">
                  (Next: {missingItems.length} missing item
                  {missingItems.length > 1 ? "s" : ""})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setStep("preview")}
              className="px-2 py-0.5 rounded border border-white/40 hover:bg-white/10"
            >
              Back to Preview
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <PartyMaster
              key={currentParty.key}
              defaultName={currentParty.name}
              onSuccess={handlePartyCreated}
              onClose={() => setStep("preview")}
            />
          </div>
        </div>
      </Modal>
    );
  }

  if (step === "createBuyer" && currentBuyer) {
    return (
      <Modal
        isOpen={true}
        onClose={() => setStep("preview")}
        widthClass="w-[64vw] h-[74vh]"
      >
        <div className="h-full flex flex-col">
          <div className="bg-indigo-700 text-white px-4 py-2 flex items-center justify-between text-xs">
            <div className="font-semibold">
              Create Missing Buyer ({buyerQueueIndex + 1} of{" "}
              {missingBuyers.length}):{" "}
              <span className="underline">{currentBuyer.name}</span>
              {missingItems.length > 0 && (
                <span className="ml-2 text-indigo-200">
                  (Next: {missingItems.length} missing item
                  {missingItems.length > 1 ? "s" : ""})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setStep("preview")}
              className="px-2 py-0.5 rounded border border-white/40 hover:bg-white/10"
            >
              Back to Preview
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <BuyerMaster
              key={currentBuyer.key}
              defaultName={currentBuyer.name}
              onSuccess={handleBuyerCreated}
              onClose={() => setStep("preview")}
            />
          </div>
        </div>
      </Modal>
    );
  }

  if (step === "createItem" && currentItem) {
    return (
      <Modal
        isOpen={true}
        onClose={() => setStep("preview")}
        widthClass="w-[1050px] max-w-[95vw]"
      >
        <div className="flex flex-col">
          <div className="bg-indigo-700 text-white px-4 py-2 flex items-center justify-between text-xs">
            <div className="font-semibold">
              Create Missing Item ({itemQueueIndex + 1} of {missingItems.length}
              ): <span className="underline">{currentItem.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setStep("preview")}
              className="px-2 py-0.5 rounded border border-white/40 hover:bg-white/10"
            >
              Back to Preview
            </button>
          </div>
          <StyleItemMaster
            key={currentItem.key}
            defaultName={currentItem.name}
            onSuccess={handleItemCreated}
          />
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      widthClass="w-[950px] max-w-[95vw]"
    >
      <div className="bg-white rounded-lg overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-green-700" />
            <h2 className="text-sm font-bold text-gray-800">
              Import Enquiries from Excel
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-gray-500 hover:text-gray-800 rounded hover:bg-gray-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1">
          {step === "upload" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-md p-3">
                <div className="text-xs text-blue-900">
                  <p className="font-semibold">
                    Step 1: Download the 5-column Excel template
                  </p>
                  <p className="text-blue-700 mt-0.5">
                    Columns: <strong>Enquiry No</strong> (for grouping),{" "}
                    <strong>Enquiry Date</strong>,{" "}
                    <strong>Customer Name</strong>, <strong>Buyer Name</strong>{" "}
                    (optional), <strong>Item Name</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadEnquiryTemplate}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-blue-700 border border-blue-600 rounded hover:bg-blue-600 hover:text-white transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Template
                </button>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center cursor-pointer hover:border-green-600 hover:bg-green-50/40 transition"
              >
                <Upload className="w-10 h-10 text-green-700 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-700">
                  Click to choose your Excel file (.xlsx / .xls)
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Rows with the same Enquiry No are grouped into one Enquiry
                  (first date is used).
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {step === "preview" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-gray-600">
                  File: <strong className="text-gray-800">{fileName}</strong>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                    {groups.length} Enquir{groups.length === 1 ? "y" : "ies"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      missingParties.length > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {missingParties.length} Missing Customer
                    {missingParties.length === 1 ? "" : "s"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      missingBuyers.length > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {missingBuyers.length} Missing Buyer
                    {missingBuyers.length === 1 ? "" : "s"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      missingItems.length > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {missingItems.length} Missing Item
                    {missingItems.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              {rowErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded p-2 text-xs text-red-700">
                  <div className="font-semibold flex items-center gap-1 mb-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {rowErrors.length} skipped row
                    {rowErrors.length > 1 ? "s" : ""} due to missing required
                    values:
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5 max-h-20 overflow-y-auto">
                    {rowErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border rounded overflow-auto max-h-[45vh]">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-gray-100 sticky top-0 text-gray-700">
                    <tr>
                      <th className="p-2 border text-center w-10">#</th>
                      <th className="p-2 border text-left w-28">Enquiry No</th>
                      <th className="p-2 border text-left w-28">Date Used</th>
                      <th className="p-2 border text-left">Customer</th>
                      <th className="p-2 border text-left">Buyer</th>
                      <th className="p-2 border text-left">Items</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups
                      .slice(
                        (previewPage - 1) * PAGE_SIZE,
                        previewPage * PAGE_SIZE,
                      )
                      .map((group, idx) => {
                        const rowNumber =
                          (previewPage - 1) * PAGE_SIZE + idx + 1;
                        const partyExists = Boolean(
                          resolvedPartyIds[group.customerKey],
                        );
                        const buyerExists = group.buyerKey
                          ? Boolean(resolvedBuyerIds[group.buyerKey])
                          : true;
                        return (
                          <tr
                            key={group.groupKey}
                            className={
                              idx % 2 === 0 ? "bg-white" : "bg-slate-50/70"
                            }
                          >
                            <td className="p-2 border text-center">
                              {rowNumber}
                            </td>
                          <td className="p-2 border font-medium">
                            {group.dummyEnquiryNo}
                          </td>
                          <td className="p-2 border">
                            <span>{group.enquiryDate}</span>
                            {group.hasDateConflict && (
                              <span
                                className="block text-[10px] text-amber-700"
                                title="Multiple dates found for this Enquiry No; first date selected"
                              >
                                (first date used)
                              </span>
                            )}
                          </td>
                          <td className="p-2 border">
                            <div className="flex items-center justify-between gap-2">
                              <span>{group.customerName}</span>
                              <span
                                className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                  partyExists
                                    ? "bg-green-100 text-green-700"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {partyExists ? "Existing" : "New Party"}
                              </span>
                            </div>
                          </td>
                          <td className="p-2 border">
                            {group.buyerName ? (
                              <div className="flex items-center justify-between gap-2">
                                <span>{group.buyerName}</span>
                                <span
                                  className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                    buyerExists
                                      ? "bg-green-100 text-green-700"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {buyerExists ? "Existing" : "New Buyer"}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="p-2 border">
                            <div className="flex flex-wrap gap-1">
                              {group.items.map((item) => {
                                const itemExists = Boolean(
                                  resolvedItemIds[item.itemKey],
                                );
                                return (
                                  <span
                                    key={item.itemKey}
                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] border ${
                                      itemExists
                                        ? "bg-green-50 border-green-200 text-green-800"
                                        : "bg-amber-50 border-amber-200 text-amber-900"
                                    }`}
                                  >
                                    {item.itemName}
                                    <span className="text-[9px] font-semibold">
                                      ({itemExists ? "OK" : "New"})
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {groups.length > PAGE_SIZE && (
                <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
                  <span>
                    Showing {(previewPage - 1) * PAGE_SIZE + 1}–
                    {Math.min(previewPage * PAGE_SIZE, groups.length)} of{" "}
                    {groups.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={previewPage === 1}
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      className="px-2 py-0.5 border rounded bg-white disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <span>
                      Page {previewPage} /{" "}
                      {Math.ceil(groups.length / PAGE_SIZE)}
                    </span>
                    <button
                      type="button"
                      disabled={
                        previewPage >= Math.ceil(groups.length / PAGE_SIZE)
                      }
                      onClick={() => setPreviewPage((p) => p + 1)}
                      className="px-2 py-0.5 border rounded bg-white disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === "importing" && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-gray-700">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <p className="text-sm font-semibold">
                Importing enquiries in batches... ({importProgress.completed} /{" "}
                {importProgress.total})
              </p>
              <div className="w-72 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300"
                  style={{
                    width: `${
                      importProgress.total > 0
                        ? Math.round(
                            (importProgress.completed / importProgress.total) *
                              100,
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="text-xs text-gray-500">
                Please keep this window open until import completes.
              </p>
            </div>
          )}

          {step === "result" && importResult && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded p-3 text-xs text-green-900">
                <CheckCircle2 className="w-5 h-5 text-green-700 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Import Complete: {importResult.successCount} of{" "}
                    {importResult.totalEnquiries} enquiries created
                    {importResult.failedCount > 0
                      ? `, ${importResult.failedCount} failed`
                      : ""}
                    .
                  </p>
                </div>
              </div>

              <div className="border rounded overflow-auto max-h-[45vh]">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="p-2 border text-left">Excel Enq No</th>
                      <th className="p-2 border text-left">New Enquiry No</th>
                      <th className="p-2 border text-left">Date</th>
                      <th className="p-2 border text-left">Customer</th>
                      <th className="p-2 border text-center">Items</th>
                      <th className="p-2 border text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(importResult.results || [])
                      .slice(
                        (resultPage - 1) * PAGE_SIZE,
                        resultPage * PAGE_SIZE,
                      )
                      .map((res, idx) => (
                      <tr
                        key={idx}
                        className={
                          res.status === "failed" ? "bg-red-50" : "bg-white"
                        }
                      >
                        <td className="p-2 border">{res.dummyEnquiryNo}</td>
                        <td className="p-2 border font-semibold text-indigo-700">
                          {res.docId || "-"}
                        </td>
                        <td className="p-2 border">{res.enquiryDate}</td>
                        <td className="p-2 border">{res.customerName}</td>
                        <td className="p-2 border text-center">
                          {res.itemCount}
                        </td>
                        <td className="p-2 border">
                          {res.status === "success" ? (
                            <span className="text-green-700 font-semibold">
                              Created
                            </span>
                          ) : (
                            <span className="text-red-700">
                              Failed: {res.error}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(importResult.results || []).length > PAGE_SIZE && (
                <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
                  <span>
                    Showing {(resultPage - 1) * PAGE_SIZE + 1}–
                    {Math.min(
                      resultPage * PAGE_SIZE,
                      importResult.results.length,
                    )}{" "}
                    of {importResult.results.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={resultPage === 1}
                      onClick={() => setResultPage((p) => Math.max(1, p - 1))}
                      className="px-2 py-0.5 border rounded bg-white disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <span>
                      Page {resultPage} /{" "}
                      {Math.ceil(importResult.results.length / PAGE_SIZE)}
                    </span>
                    <button
                      type="button"
                      disabled={
                        resultPage >=
                        Math.ceil(importResult.results.length / PAGE_SIZE)
                      }
                      onClick={() => setResultPage((p) => p + 1)}
                      className="px-2 py-0.5 border rounded bg-white disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t bg-slate-50 flex items-center justify-between">
          <div>
            {step === "preview" && (
              <button
                type="button"
                onClick={resetModal}
                className="px-3 py-1.5 text-xs border border-gray-300 bg-white rounded hover:bg-gray-100"
              >
                Choose Another File
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {step === "preview" && (
              <button
                type="button"
                onClick={handleStartProcess}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                {totalMissingCount > 0 ? (
                  <>
                    Create Missing Masters &amp; Import
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Import {groups.length} Enquir
                    {groups.length === 1 ? "y" : "ies"}
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 text-gray-700 rounded hover:bg-gray-100"
            >
              {step === "result" ? "Done" : "Close"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default EnquiryImportModal;
