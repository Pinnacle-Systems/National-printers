import { IoArrowBackCircleSharp } from "react-icons/io5";

import {
  DateInputNew,
  DropdownInput,
  ReusableInput,
  TextInput,
} from "../../../Inputs";
import { orderEntryTypes, productionTypes } from "../../../Utils/DropdownData";
import { FiCheck, FiEdit2, FiPrinter, FiSave, FiSend } from "react-icons/fi";
import { useCallback, useEffect, useRef, useState } from "react";
import moment from "moment";
import {
  findFromList,
  getCommonParams,
  ModeChip,
  renameFile,
} from "../../../Utils/helper";
import { HiOutlineRefresh, HiX } from "react-icons/hi";
import Swal from "sweetalert2";
import { dropDownListObject } from "../../../Utils/contructObject";
import useInvalidateTags from "../../../CustomHooks/useInvalidateTags.js";
import { PartyMaster } from "../index.js";
import { DropdownWithModal } from "../../../Inputs/Reuseable.js";
import Modal from "../../../UiComponents/Modal/index.js";
import { getImageUrlPath } from "../../../Constants/index.js";
import { Plus } from "lucide-react";
import {
  useAddOrderEntryMutation,
  useGetOrderEntryByIdQuery,
  useUpdateOrderEntryMutation,
} from "../../../redux/uniformService/OrderEntryService.js";
import {
  useGetOrderEnquiryListQuery,
  useLazyGetEnquiryByIdQuery,
} from "../../../redux/uniformService/EnquiryService.js";
import { QRCodeCanvas } from "qrcode.react";
import { PDFViewer } from "@react-pdf/renderer";
import OrderEntryPrintFormat from "./OrderEntryPrintFormat.jsx";
import { FiFileText } from "react-icons/fi";
import OrderItems from "./OrderItems.jsx";
import { useGetStyleItemMasterQuery } from "../../../redux/services/StyleItemMasterService.js";
import { useGetStyleMasterQuery } from "../../../redux/services/StyleMasterService.js";
import { useGetSizeMasterQuery } from "../../../redux/services/SizemasterService.js";
import { useGetUnitOfMeasurementMasterQuery } from "../../../redux/uniformService/UnitOfMeasurementServices.js";
import ReusableFormFooter from "../../../Basic/components/Reuseable/ReuseableFormFooter.jsx";
import { useGetGsmMasterQuery } from "../../../redux/services/GsmMasterService.js";
import { useGetHsnMasterQuery } from "../../../redux/services/HsnMasterServices.js";
// ── Approval imports (from File 2) ──────────────────────────────────────────
import { MdKeyboardDoubleArrowLeft } from "react-icons/md";
import { useAddApprovalStausMutation } from "../../../redux/uniformService/PoServices.js";
import { useGetItemGroupMasterQuery } from "../../../redux/services/ItemGroupMasterService.js";
import {
  CommonFormFooter,
  TransactionActions,
  TransactionLayout,
} from "../../../Basic/components/Reuseable/index.js";
import { invalidateItems } from "../../../redux/Dispatch/ItemsInvalidateTags.js";

const createEmptyOrderItems = (count = 8) =>
  Array.from({ length: count }, () => ({
    itemGroupId: "",
    styleItemId: "",
    uomId: "",
    gsmId: "",
    hsnId: "",
    orderQty: "",
    price: "",
    remarks: "",
    description: "",
    orderStyleItems: [],
  }));

const OrderEntryForm = ({
  onClose,
  id,
  setId,
  readOnly: parentReadOnly,
  setReadOnly,
  customerList,
  termsData,
  branchList,
  canApprove,
  userData,
  branchData,
}) => {
  const today = new Date();

  const [dispatchInvalidate] = useInvalidateTags();
  const { userId, finYearId, branchId, companyId } = getCommonParams();
  const params = {
    branchId,
    companyId,
    finYearId,
  };

  const {
    data: singleData,
    isFetching: isSingleFetching,
    isLoading: isSingleLoading,
  } = useGetOrderEntryByIdQuery(id, { skip: !id });

  // ── Smart readOnly: combines parent prop + childRecord ref (File 2 pattern) ──
  const childRecord = useRef(0);
  const isReadOnly = parentReadOnly;

  // Approval status helpers
  const status = singleData?.data?.approvalStatus?.status;
  const isDisabled =
    (status === "APPROVED" || status === "PENDING") && !canApprove;

  const [docDate, setDocDate] = useState(
    moment.utc(today).format("YYYY-MM-DD"),
  );
  const [userDate, setUserDate] = useState(
    moment.utc(today).format("YYYY-MM-DD"),
  );
  const [customerId, setCustomerId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [requirements, setRequirements] = useState("");
  const [orderType, setOrderType] = useState("ORDER");
  const [enquiryId, setEnquiryId] = useState("");
  const [enquiryDocId, setEnquiryDocId] = useState("");
  const [productionType, setProductionType] = useState("SAMPLE");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [docId, setDocId] = useState("");
  const [orderBranchId, setOrderBranchId] = useState("");
  const [attachmentModal, setAttachmentModal] = useState(false);
  const [selectedAttachmentIndex, setSelectedAttachmentIndex] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [orderQty, setOrderQty] = useState("");
  const [termsId, setTermsId] = useState("");
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [orderItems, setOrderItems] = useState(() => createEmptyOrderItems(8));
  const [enquiryDocNo, setEnquiryDocNo] = useState("");

  const handleOrderTypeChange = (val) => {
    if (val != orderType) {
      setOrderType(val);
      setEnquiryId("");
      setEnquiryDocId("");
      setCustomerId("");
      setOrderBranchId("");
      setOrderItems(createEmptyOrderItems(8));
    }
  };

  const handleCustomerChange = (val) => {
    if (val != customerId) {
      setCustomerId(val);
      setOrderItems(createEmptyOrderItems(8));
    }
  };

  const handleOrderBranchChange = (val) => {
    if (val != orderBranchId) {
      setOrderBranchId(val);
      setOrderItems(createEmptyOrderItems(8));
    }
  };

  // ── Approval state (File 2) ──────────────────────────────────────────────
  const [approvalModal, setApprovalModal] = useState(false);
  const [actionType, setActionType] = useState("");
  const [approvalRemarks, setApprovalRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const customerRef = useRef(null);

  const { data: styleItemList } = useGetStyleItemMasterQuery({
    params: { ...params },
  });
  const { data: styleMasterList } = useGetStyleMasterQuery({
    params: { ...params },
  });
  const { data: uomList } = useGetUnitOfMeasurementMasterQuery({ params });
  const { data: sizeList } = useGetSizeMasterQuery({ params });
  const { data: gsmList } = useGetGsmMasterQuery({ params: { companyId } });
  const { data: hsnList } = useGetHsnMasterQuery({ params: { companyId } });
  const { data: itemGroupList } = useGetItemGroupMasterQuery({
    params: { companyId },
  });
  const { data: enquiryList } = useGetOrderEnquiryListQuery(
    { params: { branchId, finYearId } },
    { skip: orderType !== "AGAINST ENQUIRY" },
  );
  const [triggerGetEnquiryById] = useLazyGetEnquiryByIdQuery();

  const [addData] = useAddOrderEntryMutation();
  const [updateData] = useUpdateOrderEntryMutation();
  // ── Approval mutation (File 2) ───────────────────────────────────────────
  const [addApprovalStatus] = useAddApprovalStausMutation();

  const syncFormWithDb = useCallback(
    (data) => {
      setDocId(data?.docId ? data?.docId : "New");
      setDocDate(
        data?.docDate
          ? moment.utc(data.docDate).format("YYYY-MM-DD")
          : moment.utc(new Date()).format("YYYY-MM-DD"),
      );
      setUserDate(
        data?.userDate
          ? moment.utc(data.userDate).format("YYYY-MM-DD")
          : moment.utc(new Date()).format("YYYY-MM-DD"),
      );
      setOrderType(data?.orderType || "ORDER");
      setEnquiryId(data?.enquiryId || "");
      setEnquiryDocId(data?.Enquiry?.docId || "");
      setProductionType(data?.productionType || "SAMPLE");
      setCustomerId(data?.customerId || "");
      setOrderBranchId(data?.orderBranchId || "");
      setRemarks(data?.remarks || "");
      setAttachments(data?.attachments ? data?.attachments : []);
      setOrderQty(data?.orderQty || "");
      setRequirements(data?.requirements || "");
      setDeliveryDate(
        data?.deliveryDate
          ? moment.utc(data.deliveryDate).format("YYYY-MM-DD")
          : "",
      );
      setEnquiryDocNo(data?.Enquiry?.docId || "");
      setTermsId(data?.termsId || "");
      // ── Smart childRecord tracking (File 2) ─────────────────────────────
      childRecord.current = data?.childRecord ? data?.childRecord : 0;
      const initialItems = (data?.orderItems || []).map((item) => {
        let styles = (item.orderStyleItems || []).map((st) => ({
          ...st,
          orderQty:
            st.orderQty !== undefined &&
            st.orderQty !== null &&
            st.orderQty !== ""
              ? Number(st.orderQty)
              : (st.sizeBreakup || []).reduce(
                  (sum, b) => sum + (Number(b.qty) || 0),
                  0,
                ),
        }));
        if (
          styles.length === 0 &&
          (item.sizeBreakup?.length > 0 || item.styleId)
        ) {
          styles = [
            {
              styleId: item.styleId || "",
              trackingType: item.trackingType || "Size",
              orderQty: Number(item.orderQty) || 0,
              description: item.description || "",
              sizeBreakup: item.sizeBreakup || [],
            },
          ];
        }
        return {
          id: item.id,
          enquiryItemsId: item.enquiryItemsId || "",
          itemGroupId: item.itemGroupId || "",
          styleItemId: item.styleItemId || "",
          uomId: item.uomId || "",

          hsnId: item.hsnId || "",
          orderQty: item.orderQty || "",
          price:
            item?.price !== undefined && item?.price !== null
              ? Number(item.price).toFixed(2)
              : "",
          remarks: item.remarks || "",
          description: item.description || "",
          orderStyleItems: styles,
        };
      });

      const emptyRowsCount = Math.max(0, 8 - initialItems.length);
      const emptyRows = createEmptyOrderItems(emptyRowsCount);

      setOrderItems([...initialItems, ...emptyRows]);
    },
    [id],
  );

  useEffect(() => {
    if (id && singleData?.data) {
      syncFormWithDb(singleData.data);
    } else {
      syncFormWithDb(undefined);
    }
  }, [isSingleFetching, isSingleLoading, id, syncFormWithDb, singleData]);

  useEffect(() => {
    if (orderType === "AGAINST ENQUIRY" && enquiryId && !id) {
      const fetchEnquiryDetails = async () => {
        try {
          const res = await triggerGetEnquiryById(enquiryId).unwrap();
          if (res?.data) {
            const enquiry = res.data;
            setEnquiryDocId(enquiry.docId || "");
            setCustomerId(enquiry.customerId || "");
            if (enquiry.enquiryItems && enquiry.enquiryItems.length > 0) {
              const eligibleItems = enquiry.enquiryItems.filter((ei) => {
                if (ei.isConverted) return false;
                if (enquiry.hasApprovalConfigured) {
                  return ei.approvalStatus?.status === "APPROVED";
                }
                return true;
              });
              const mappedItems = eligibleItems.map((ei) => ({
                enquiryItemsId: ei.id,
                itemGroupId: ei.itemGroupId || "",
                styleItemId: ei.styleItemId || "",
                uomId: ei.uomId || "",
                gsmId: "",
                hsnId: ei.hsnId || "",
                orderQty: "",
                price:
                  ei.StyleItem?.price !== undefined &&
                  ei.StyleItem?.price !== null
                    ? Number(ei.StyleItem.price).toFixed(2)
                    : "",
                remarks: ei.remarks || "",
                description: "",
                orderStyleItems: [],
              }));
              const emptyRowsCount = Math.max(0, 8 - mappedItems.length);
              setOrderItems([
                ...mappedItems,
                ...createEmptyOrderItems(emptyRowsCount),
              ]);
            } else {
              setOrderItems(createEmptyOrderItems(8));
            }
          }
        } catch (error) {
          console.error("Failed to fetch enquiry details", error);
        }
      };
      fetchEnquiryDetails();
    }
  }, [orderType, enquiryId, triggerGetEnquiryById, id]);

  let data = {
    id,
    docDate,
    branchId,
    userId,
    orderType,
    enquiryId,
    enquiryDocId:
      enquiryDocId || findFromList(enquiryId, enquiryList?.data, "docId"),
    productionType,
    customerId,
    orderBranchId,
    remarks,
    finYearId,
    attachments: attachments?.filter((i) => i.filePath),
    orderQty,
    requirements,
    deliveryDate,
    termsId,
    docId,
    orderItems: orderItems
      ?.map((item, idx) => ({
        ...item,
        uiIndex: idx + 1,
      }))
      ?.filter((i) => i.styleItemId)
      .map((item, idx) => {
        const {
          StyleItem,
          sizeBreakup,
          rawSizeBreakup,
          barcodeFrom,
          barcodeTo,
          sizeId,
          sizeTemplateId,
          trackingType,
          ...rest
        } = item;
        return {
          ...rest,
          uiIndex: item.uiIndex || idx + 1,
          itemOrder: idx,
          orderStyleItems: (item.orderStyleItems || item.styleItems || []).map(
            (st) => {
              const calcQty =
                st.orderQty !== undefined &&
                st.orderQty !== null &&
                st.orderQty !== ""
                  ? Number(st.orderQty)
                  : (st.sizeBreakup || []).reduce(
                      (sum, b) => sum + (Number(b.qty) || 0),
                      0,
                    );
              return {
                ...st,
                orderQty: calcQty,
                sizeBreakup: (st.sizeBreakup || []).filter(
                  (size) =>
                    Number(size.qty) > 0 || size.barcodeFrom || size.barcodeTo,
                ),
              };
            },
          ),
        };
      }),
  };
  const handleSubmitCustom = async (callback, data, text, nextProcess) => {
    try {
      const formData = new FormData();
      for (let key in data) {
        if (key == "attachments") {
          formData.append(
            key,
            JSON.stringify(
              data[key].map((i) => ({
                ...i,
                filePath:
                  i.filePath instanceof File ? i.filePath.name : i.filePath,
              })),
            ),
          );
          data[key].forEach((option) => {
            if (option?.filePath instanceof File) {
              formData.append("images", option.filePath);
            }
          });
        } else if (
          Array.isArray(data[key]) ||
          (typeof data[key] === "object" && data[key] !== null)
        ) {
          formData.append(key, JSON.stringify(data[key]));
        } else {
          formData.append(key, data[key]);
        }
      }
      let returnData;
      if (text === "Updated") {
        returnData = await callback({ id, body: formData }).unwrap();
      } else {
        returnData = await callback(formData).unwrap();
      }
      if (returnData.statusCode === 1) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: returnData.message,
        });
      } else {
        Swal.fire({
          icon: "success",
          title: `${text || "Saved"} Successfully`,
          showConfirmButton: false,
          timer: 2000,
          didClose: () => {
            invalidateItems();
            dispatchInvalidate();

            if (returnData.statusCode === 0) {
              Swal.fire({
                icon: "question",
                title: "Do You Want to Print?",
                showCancelButton: true,
                confirmButtonText: "Yes, Print",
                cancelButtonText: "No, Thanks [Esc]",
                confirmButtonColor: "#3085d6",
                cancelButtonColor: "#6b7280",
                focusConfirm: true,
                allowEnterKey: true,
                allowEscapeKey: true,
                didOpen: () => {
                  const confirmButton = Swal.getConfirmButton();
                  const cancelButton = Swal.getCancelButton();

                  if (confirmButton) {
                    confirmButton.focus();

                    confirmButton.addEventListener("keydown", (e) => {
                      if (e.key === "Tab" && !e.shiftKey) {
                        e.preventDefault();
                        cancelButton?.focus();
                      }
                    });
                  }

                  if (cancelButton) {
                    cancelButton.addEventListener("keydown", (e) => {
                      if (e.key === "Tab" && e.shiftKey) {
                        e.preventDefault();
                        confirmButton?.focus();
                      }
                    });
                  }
                },
              }).then((result) => {
                if (result.isConfirmed) {
                  // User clicked "Yes, Print"
                  setPrintModalOpen(true);
                  if (returnData?.data?.id) {
                    setId(returnData.data.id);
                  }
                  if (returnData?.data?.docId) {
                    setDocId(returnData.data.docId);
                  }
                  setPendingAction(nextProcess);
                } else {
                  // User clicked "No, Thanks" - proceed with normal flow
                  if (nextProcess == "new") {
                    setId(0);
                    setDocId("New");
                    syncFormWithDb(undefined);

                    setTimeout(() => {
                      customerRef.current?.focus();
                    }, 300);
                  }
                  if (nextProcess == "close") {
                    onClose();
                  }
                }
              });
            } else {
              Swal.fire({
                icon: "error",
                title: "Error",
                text: returnData?.message,
              });
            }
          },
        });
      }
    } catch (error) {
      console.log("handle", error);
    }
  };

  // ── Full duplicate detection (Cross-row Style & Size validation) ──────────
  const findDuplicates = (items) => {
    const duplicates = [];

    for (let i = 0; i < items.length; i++) {
      const itemA = items[i];
      const rowA = itemA.uiIndex;
      const stylesA = itemA.orderStyleItems || itemA.styleItems || [];

      for (let j = i + 1; j < items.length; j++) {
        const itemB = items[j];
        const rowB = itemB.uiIndex;
        const stylesB = itemB.orderStyleItems || itemB.styleItems || [];

        // Only compare rows that share the SAME Description of Goods (styleItemId)
        if (String(itemA.styleItemId) === String(itemB.styleItemId)) {
          const itemName =
            findFromList(itemA.styleItemId, styleItemList?.data, "name") ||
            `Item #${itemA.styleItemId}`;

          stylesA.forEach((stA) => {
            if (!stA.styleId) return;
            const styleName =
              findFromList(stA.styleId, styleMasterList?.data, "name") ||
              `Style #${stA.styleId}`;
            const typeA = stA.trackingType || "Size";

            stylesB.forEach((stB) => {
              if (!stB.styleId) return;
              if (String(stA.styleId) === String(stB.styleId)) {
                const typeB = stB.trackingType || "Size";

                // Check 1: Barcode or None cannot repeat the same style across rows if both use that type
                if (
                  typeA === typeB &&
                  (typeA === "Barcode" || typeA === "None")
                ) {
                  duplicates.push(
                    `Row ${rowB} has duplicate Style "${styleName}" (Type: ${typeA}) under "${itemName}". Style is already used in Row ${rowA}. When Type is ${typeA}, each row must have a different Style.`,
                  );
                  return;
                }

                // Check 2: Size and Size + Barcode: Sizes must be unique across rows for the same style
                if (
                  (typeA === "Size" || typeA === "Size + Barcode") &&
                  (typeB === "Size" || typeB === "Size + Barcode")
                ) {
                  const sizesA = new Set(
                    (stA.sizeBreakup || [])
                      .map((b) => String(b.sizeId))
                      .filter((s) => s && s !== "null" && s !== "undefined"),
                  );

                  (stB.sizeBreakup || []).forEach((bB) => {
                    if (bB.sizeId && sizesA.has(String(bB.sizeId))) {
                      const sizeName =
                        findFromList(bB.sizeId, sizeList?.data, "name") ||
                        `Size #${bB.sizeId}`;
                      duplicates.push(
                        `Row ${rowB} has duplicate Size "${sizeName}" for Style "${styleName}" under "${itemName}". This Size is already used in Row ${rowA}. Under the same Style, sizes must be unique across rows.`,
                      );
                    }
                  });
                }
              }
            });
          });
        }
      }
    }

    return duplicates;
  };

  // ── Row-level validation (File 2) ─────────────────────────────────────────
  const validateRows = (items) => {
    const errors = [];

    items.forEach((item, index) => {
      const rowIndex =
        item.uiIndex !== undefined && item.uiIndex !== null
          ? item.uiIndex
          : item.itemOrder !== undefined
            ? item.itemOrder + 1
            : index + 1;
      const rawBreakup = item.rawSizeBreakup || item.sizeBreakup || [];

      if (!item.orderQty || Number(item.orderQty) <= 0) {
        errors.push(`Row ${rowIndex}: Order Qty must be greater than 0`);
      }
      if (!item.styleItemId) {
        errors.push(`Row ${rowIndex}: Description of Goods is required`);
      }

      if (!item.uomId) {
        errors.push(`Row ${rowIndex}: UOM is required`);
      }

      // If orderStyleItems are present, validate styles
      const styleItemsList = item.orderStyleItems || item.styleItems || [];
      if (!styleItemsList || styleItemsList.length === 0) {
        errors.push(`Row ${rowIndex}: At least one Style is required.`);
      } else {
        const seenStyleCombos = new Set();
        styleItemsList.forEach((st, sIdx) => {
          if (!st.styleId) {
            errors.push(
              `Row ${rowIndex}, Style #${sIdx + 1}: Style selection is required.`,
            );
          } else {
            const comboKey = `${st.styleId}-${st.trackingType || "Size"}`;
            if (seenStyleCombos.has(comboKey)) {
              errors.push(
                `Row ${rowIndex}: Duplicate Style and Type (Style #${sIdx + 1} with tracking type '${st.trackingType || "Size"}'). Same style cannot have the same tracking type more than once.`,
              );
            }
            seenStyleCombos.add(comboKey);
          }

          const styleQty =
            st.orderQty !== undefined &&
            st.orderQty !== null &&
            st.orderQty !== ""
              ? Number(st.orderQty)
              : (st.sizeBreakup || []).reduce(
                  (sum, b) => sum + (Number(b.qty) || 0),
                  0,
                );

          if (st.styleId && (!styleQty || styleQty <= 0)) {
            const styleName =
              findFromList(st.styleId, styleMasterList?.data, "name") ||
              `Style #${sIdx + 1}`;
            errors.push(
              `Row ${rowIndex}, ${styleName}: Style Quantity must be greater than 0.`,
            );
          }
          const sBreakup = st.sizeBreakup || [];
          sBreakup.forEach((b, bIdx) => {
            const hasSize =
              b.sizeId !== null && b.sizeId !== undefined && b.sizeId !== "";
            const hasBarcode = Boolean(b.barcodeFrom || b.barcodeTo);
            if (hasSize || hasBarcode) {
              if (!b.qty || Number(b.qty) <= 0) {
                const styleName =
                  findFromList(st.styleId, styleMasterList?.data, "name") ||
                  `Style #${sIdx + 1}`;
                errors.push(
                  `Row ${rowIndex}, ${styleName}: Breakup row ${bIdx + 1} has quantity 0. Quantity must be greater than 0.`,
                );
              }
            }
          });

          if (
            st.trackingType === "Size" ||
            st.trackingType === "Size + Barcode" ||
            st.trackingType === "None"
          ) {
            const selectedSizes = sBreakup
              ?.map((s) => s.sizeId)
              ?.filter(
                (sizeId) =>
                  sizeId !== undefined && sizeId !== null && sizeId !== "",
              );
            if (selectedSizes && selectedSizes.length > 0) {
              const uniqueSizes = new Set(selectedSizes);
              if (selectedSizes.length !== uniqueSizes.size) {
                const styleName =
                  findFromList(st.styleId, styleMasterList?.data, "name") ||
                  `Style #${sIdx + 1}`;
                errors.push(
                  `Row ${rowIndex}, ${styleName}: Duplicate sizes selected.`,
                );
              }
            }
            const filled = sBreakup.filter(
              (b) => b.sizeId && Number(b.qty) > 0,
            );
            if (st.styleId && filled.length === 0) {
              errors.push(
                `Row ${rowIndex}, Style ${sIdx + 1}: At least one size with Qty > 0 is required.`,
              );
            }
          } else if (st.trackingType === "Barcode") {
            const filled = sBreakup.filter(
              (b) => b.barcodeFrom && b.barcodeTo && Number(b.qty) > 0,
            );
            if (st.styleId && filled.length === 0) {
              errors.push(
                `Row ${rowIndex}, Style ${sIdx + 1}: At least one valid Barcode range with Qty > 0 is required.`,
              );
            }
          } else if (st.trackingType === "Size + Barcode") {
            const filled = sBreakup.filter(
              (b) =>
                b.sizeId && b.barcodeFrom && b.barcodeTo && Number(b.qty) > 0,
            );
            if (st.styleId && filled.length === 0) {
              errors.push(
                `Row ${rowIndex}, Style ${sIdx + 1}: At least one row with Size, Barcode From, Barcode To, and Qty > 0 is required.`,
              );
            }
          }
        });
      }
    });

    return errors;
  };

  // ── Stricter validateData (File 2 logic, keeps File 1 field names) ────────
  const validateData = (data) => {
    const items = data?.orderItems || [];
    const checks = [
      { condition: !data.orderType, title: "Order Type is required!" },
      {
        condition: !data.productionType,
        title: "Production Type is required!",
      },
      {
        condition:
          (data.orderType === "ORDER" ||
            data.orderType === "AGAINST ENQUIRY") &&
          !data.deliveryDate,
        title: "Delivery Date is required!",
      },
      {
        condition: data.orderType === "AGAINST ENQUIRY" && !data.enquiryId,
        title: "Enquiry No is required!",
      },
      {
        condition:
          (data.orderType === "ORDER" ||
            data.orderType === "AGAINST ENQUIRY") &&
          !data.customerId,
        title: "Customer is required!",
      },
      {
        condition: data.orderType === "GENERAL" && !data.orderBranchId,
        title: "Branch Name is required!",
      },
      { condition: items.length === 0, title: "Order Items are required!" },
    ];

    const failed = checks.find((c) => c.condition);
    if (failed) {
      Swal.fire({
        icon: "warning",
        title: failed.title,
        html: failed.html,
        timer: failed.html ? undefined : 1500,
        showConfirmButton: !!failed.html,
        confirmButtonText: "OK",
      });
      return false;
    }

    const rowErrors = validateRows(items);
    if (rowErrors.length > 0) {
      Swal.fire({
        icon: "warning",
        title: "Row Validation Error",
        html: `<div style="text-align:left">${rowErrors.join("<br/>")}</div>`,
      });
      return false;
    }

    const duplicates = findDuplicates(items);
    if (duplicates.length > 0) {
      Swal.fire({
        icon: "warning",
        title: "Duplicate Items Found",
        html: `<div style="text-align:left">${duplicates.join("<br/>")}</div>`,
      });
      return false;
    }

    return true;
  };

  // ── saveData with submitApproval option (File 2) ──────────────────────────
  const saveData = (nextProcess, options = {}) => {
    const submitApprovalFlag = !!options.submitApproval;
    if (!validateData(data)) {
      return;
    }
    if (id) {
      if (!window.confirm("Are you sure update the details ...?")) {
        return;
      }
    }
    if (nextProcess == "draft" && !id) {
      handleSubmitCustom(
        addData,
        (data = { ...data, draftSave: true }),
        "Added",
        nextProcess,
      );
    } else if (id && nextProcess == "draft") {
      handleSubmitCustom(
        updateData,
        { ...data, draftSave: true },
        "Updated",
        nextProcess,
      );
    } else if (id) {
      handleSubmitCustom(
        updateData,
        { ...data, ...(submitApprovalFlag ? { submitApproval: true } : {}) },
        "Updated",
        nextProcess,
      );
    } else {
      handleSubmitCustom(
        addData,
        { ...data, ...(submitApprovalFlag ? { submitApproval: true } : {}) },
        "Added",
        nextProcess,
      );
    }
  };

  const handleKeyDown = (event) => {
    let charCode = String.fromCharCode(event.which).toLowerCase();
    if ((event.ctrlKey || event.metaKey) && charCode === "s") {
      event.preventDefault();
      saveData("close");
    }
  };

  useEffect(() => {
    customerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (attachments?.length >= 5) return;
    setAttachments((prev) => {
      let newArray = Array.from({ length: 5 - prev?.length }, () => {
        return { date: today, filePath: "", log: "", name: "" };
      });
      return [...prev, ...newArray];
    });
  }, [setAttachments, attachments]);

  function handleInputChange(value, index, field) {
    const newBlend = structuredClone(attachments);
    newBlend[index][field] = value;
    setAttachments(newBlend);
  }

  function openPreview(filePath) {
    window.open(
      filePath instanceof File
        ? URL.createObjectURL(filePath)
        : getImageUrlPath(filePath),
    );
  }

  function addNewComments() {
    setAttachments((prev) => [...prev, { log: "", date: today, filePath: "" }]);
  }

  function deleteRow(index) {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }

  // ── Approval action handlers (File 2) ────────────────────────────────────
  const handleApprovalAction = (type) => {
    setActionType(type);
    setApprovalRemarks("");
    setApprovalModal(true);
  };

  const handleConfirmAction = async () => {
    if (actionType === "REJECT" && !approvalRemarks.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Validation Error",
        text: "Remarks required for rejection!",
      });
      return;
    }
    setActionLoading(true);
    try {
      const result = await addApprovalStatus({
        userId: userData?.id,
        remarks: approvalRemarks || null,
        actionType,
        referenceId: id,
        referencePage: "ORDER ENTRY",
        recordData: {},
      }).unwrap();

      if (result.statusCode === 0) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text:
            result.message ||
            (actionType === "APPROVE"
              ? "Order Entry Approved!"
              : "Rejected!"),
          timer: 2000,
          showConfirmButton: false,
        });
        setApprovalModal(false);
        onClose();
      } else {
        Swal.fire({
          icon: "error",
          title: "Action Failed",
          text: result.message || "Action failed",
        });
        setApprovalModal(false);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.data?.message || "Something went wrong!",
      });
      setApprovalModal(false);
    } finally {
      setActionLoading(false);
    }
  };

  let gridDisable = !customerId && !orderBranchId;

  const headerContent = (
    <div className="flex flex-col md:flex-row gap-2">
      <div className="flex-none border border-slate-200 p-2 bg-white rounded-md shadow-sm">
        <h2 className="text-[10px] font-bold text-gray-500 mb-1 uppercase border-b pb-0.5">
          Basic Details
        </h2>
        <div className="flex gap-2">
          <div className="w-32">
            <ReusableInput label="Order Entry No" readOnly value={docId} />
          </div>
          <div className="w-28">
            <ReusableInput
              label="Order Entry Date"
              value={docDate}
              type={"date"}
              required={true}
              readOnly={true}
              disabled
            />
          </div>
          <div className="w-28">
            <ReusableInput
              label="User Date"
              value={userDate}
              setValue={setUserDate}
              type={"date"}
              required={true}
              disabled={childRecord.current > 0 || isReadOnly}
            />
          </div>
        </div>
      </div>

      <div className="flex-none border border-slate-200 p-2 bg-white rounded-md shadow-sm">
        <h2 className="text-[10px] font-bold text-gray-500 mb-1 uppercase border-b pb-0.5">
          Order Details
        </h2>
        <div className="flex gap-2">
          <div className="w-36">
            <DropdownInput
              name="Order Type"
              options={orderEntryTypes}
              value={orderType}
              setValue={handleOrderTypeChange}
              required={true}
              readOnly={isReadOnly}
              disabled={id}
              ref={customerRef}
            />
          </div>
          {orderType === "AGAINST ENQUIRY" && (
            <div className="w-36">
              {id ? (
                <>
                  <TextInput
                    name="Enquiry No"
                    value={enquiryDocNo}
                    disabled={true}
                  />
                </>
              ) : (
                <>
                  {" "}
                  <DropdownInput
                    name="Enquiry No"
                    options={dropDownListObject(
                      enquiryList?.data || [],
                      "docId",
                      "id",
                    )}
                    value={enquiryId}
                    setValue={setEnquiryId}
                    required={true}
                    readOnly={isReadOnly || !!id}
                    disabled={childRecord.current > 0 || isReadOnly || !!id}
                  />
                </>
              )}
            </div>
          )}
          <div className="w-32">
            <DropdownInput
              name="Production Type"
              options={productionTypes}
              value={productionType}
              setValue={setProductionType}
              required={true}
              readOnly={isReadOnly}
              disabled={childRecord.current > 0 || isReadOnly}
            />
          </div>
          <div className="w-28">
            <DateInputNew
              name="Delivery Date"
              value={deliveryDate}
              setValue={setDeliveryDate}
              required={
                orderType === "ORDER" || orderType === "AGAINST ENQUIRY"
              }
              disabled={childRecord.current > 0 || isReadOnly}
              type={"date"}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 border border-slate-200 p-2 bg-white rounded-md shadow-sm">
        <h2 className="text-[10px] font-bold text-gray-500 mb-1 uppercase border-b pb-0.5">
          {orderType == "ORDER" || orderType == "AGAINST ENQUIRY"
            ? "Customer Details"
            : "Branch Details"}
        </h2>
        <div className="grid grid-cols-12 gap-2">
          {orderType == "ORDER" || orderType == "AGAINST ENQUIRY" ? (
            <>
              <div className="col-span-6">
                <DropdownWithModal
                  name="Customer"
                  options={dropDownListObject(
                    id
                      ? customerList?.data?.filter((item) => item?.isCustomer)
                      : customerList?.data?.filter(
                          (item) => item?.active && item?.isCustomer,
                        ),
                    "name",
                    "id",
                  )}
                  value={customerId}
                  setValue={handleCustomerChange}
                  required={true}
                  readOnly={isReadOnly || orderType === "AGAINST ENQUIRY"}
                  addNewLabel="+ Add New Customer"
                  childComponent={PartyMaster}
                  addNewModalWidth="w-[90%] h-[95%]"
                  disabled={
                    childRecord.current > 0 ||
                    isReadOnly ||
                    orderType === "AGAINST ENQUIRY"
                  }
                />
              </div>
              <div className="col-span-4">
                <TextInput
                  name="Contact Person"
                  value={findFromList(
                    customerId,
                    customerList?.data,
                    "contactPersonName",
                  )}
                  disabled={true}
                />
              </div>
              <div className="col-span-2">
                <TextInput
                  name="Phone"
                  value={findFromList(
                    customerId,
                    customerList?.data,
                    "contactNumber",
                  )}
                  disabled={true}
                />
              </div>
            </>
          ) : (
            <>
              <div className="col-span-6">
                <DropdownInput
                  name="Branch Name"
                  options={dropDownListObject(
                    branchList ? branchList.data : [],
                    "branchName",
                    "id",
                  )}
                  value={orderBranchId}
                  setValue={handleOrderBranchChange}
                  required={true}
                  readOnly={isReadOnly}
                  disabled={childRecord.current > 0 || isReadOnly}
                />
              </div>
              <div className="col-span-4">
                <TextInput
                  name="Contact Person"
                  value={findFromList(
                    orderBranchId,
                    branchList?.data,
                    "contactName",
                  )}
                  disabled={true}
                />
              </div>
              <div className="col-span-2">
                <TextInput
                  name="Phone"
                  value={findFromList(
                    orderBranchId,
                    branchList?.data,
                    "contactMobile",
                  )}
                  disabled={true}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const actionButtonClass =
    "px-3 py-1.5 rounded-md flex items-center justify-center text-sm text-white transition";

  const footerContent = (
    <>
      <CommonFormFooter
        remarks={remarks}
        setRemarks={setRemarks}
        readOnly={isReadOnly}
        hideTerms={true}
        hasSummaryTitle="Order Summary"
        totalsRows={[
          {
            key: "",
            label: " ",
            value: null,
            summaryColumn: "right",
          },
          // {
          //   key: "totalItems",
          //   label: "Total Items",
          //   value: orderItems?.filter((item) => item.styleItemId)?.length || 0,
          //   summaryColumn: "right",
          // },
          // {
          //   key: "totalQty",
          //   label: "Total Qty",
          //   value: orderItems?.reduce((acc, item) => {
          //     const qty = parseFloat(item.orderQty) || 0;
          //     return acc + qty;
          //   }, 0),
          //   summaryColumn: "right",
          //   emphasized: true,
          // },
        ]}
      />
      <div className="flex flex-col md:flex-row gap-2 justify-between mt-4 pb-4 px-2">
        {/* Left Buttons */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => saveData("close")}
            disabled={isReadOnly || isDisabled || childRecord?.current > 0}
            className={`bg-indigo-500 text-white px-2 py-1 rounded hover:bg-indigo-600 flex items-center text-xs font-medium ${isReadOnly || isDisabled || childRecord?.current > 0 ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <HiX className="w-3.5 h-3.5 mr-2" />
            {id ? "Update & Close " : "Save & Close"}
          </button>

          <button
            onClick={() => saveData("new")}
            disabled={isReadOnly || isDisabled || childRecord?.current > 0}
            className={`bg-indigo-500 text-white px-2 py-1 rounded hover:bg-indigo-600 flex items-center text-xs font-medium ${isReadOnly || isDisabled || childRecord?.current > 0 ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <HiOutlineRefresh className="w-3.5 h-3.5 mr-2" />
            {id ? "Update & New " : "Save & New"}
          </button>

          {status === "REJECTED" && (
            <button
              onClick={() => saveData("close", { submitApproval: true })}
              disabled={isReadOnly}
              className={`bg-green-700 text-white px-2 py-1 rounded hover:bg-green-800 flex items-center text-xs font-medium ${isReadOnly ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <FiSend className="w-3.5 h-3.5 mr-2" />
              Submit Approval
            </button>
          )}

          {id && status === "PENDING" && canApprove && (
            <>
              <button
                onClick={() => handleApprovalAction("REJECT")}
                disabled={isReadOnly}
                className={`bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 flex items-center text-xs font-medium ${isReadOnly ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <MdKeyboardDoubleArrowLeft className="w-3.5 h-3.5 mr-2" />
                Reject
              </button>
              <button
                onClick={() => handleApprovalAction("APPROVE")}
                disabled={isReadOnly}
                className={`bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 flex items-center text-xs font-medium ${isReadOnly ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <FiCheck className="w-3.5 h-3.5 mr-2" />
                Approve
              </button>
            </>
          )}
        </div>

        {/* Right Buttons */}
        <div className="flex gap-2 flex-wrap">
          {!(
            !id ||
            (parentReadOnly && !(singleData?.data?.childRecord > 0)) ===
              false ||
            isDisabled
          ) && (
            <button
              onClick={() => setReadOnly(false)}
              className="bg-yellow-600 text-white px-2 py-1 rounded hover:bg-yellow-700 flex items-center text-xs font-medium"
            >
              <FiEdit2 className="w-3.5 h-3.5 mr-2" />
              Edit
            </button>
          )}

          {id && (
            <button
              onClick={() => setPrintModalOpen(true)}
              className="bg-slate-600 text-white px-2 py-1 rounded hover:bg-slate-700 flex items-center text-xs font-medium"
            >
              <FiPrinter className="w-3.5 h-3.5 mr-2" />
              Print
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSelectedAttachmentIndex(null);
              setAttachmentModal(true);
            }}
            className="flex items-center font-medium gap-1 px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
          >
            📎 Upload
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* ── Approval Modal (File 2) ─────────────────────────────────────── */}
      <Modal
        isOpen={approvalModal}
        onClose={() => setApprovalModal(false)}
        widthClass="w-[420px]"
      >
        <div className="space-y-4">
          <h2
            className={`text-base font-semibold ${
              actionType === "APPROVE" ? "text-green-700" : "text-blue-700"
            }`}
          >
            {actionType === "APPROVE"
              ? "✅ Approve Order Entry"
              : "✕ Reject"}
          </h2>

          <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Order Entry No</span>
              <span className="font-medium text-gray-800">{docId}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Customer</span>
              <span className="font-medium text-gray-800">
                {findFromList(customerId, customerList?.data, "name")}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Current Approval</span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  status === "APPROVED"
                    ? "bg-green-100 text-green-700"
                    : status === "REJECTED"
                      ? "bg-red-100 text-red-700"
                      : "bg-orange-100 text-orange-700"
                }`}
              >
                {status === "PENDING"
                  ? "Waiting For Approval"
                  : status === "SUPERSEDED"
                    ? "Re-approval Required"
                    : status}
              </span>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">
              Remarks{" "}
              {actionType === "REJECT" && (
                <span className="text-red-500">* required</span>
              )}
            </label>
            <textarea
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-300 resize-none"
              placeholder={
                actionType === "APPROVE"
                  ? "Optional remarks..."
                  : "Reason for rejection (required)..."
              }
              value={approvalRemarks}
              onChange={(e) => setApprovalRemarks(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setApprovalModal(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setApprovalModal(false);
                }
              }}
              className="px-4 py-1.5 text-xs rounded text-white hover:bg-red-600 bg-red-500"
            >
              Cancel
            </button>
            <button
              disabled={actionLoading}
              onClick={handleConfirmAction}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleConfirmAction();
                }
              }}
              className={`px-4 py-1.5 text-xs rounded text-white font-semibold transition ${
                actionType === "APPROVE"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-blue-600 hover:bg-blue-700"
              } disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1`}
            >
              {actionLoading ? (
                <>
                  <svg
                    className="animate-spin h-3 w-3"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z"
                    />
                  </svg>
                  Processing...
                </>
              ) : actionType === "APPROVE" ? (
                "Confirm Approve"
              ) : (
                "Confirm Reject"
              )}
            </button>
          </div>
        </div>
      </Modal>

      {attachmentModal && (
        <Modal
          isOpen={attachmentModal}
          onClose={() => {
            setAttachmentModal(false);
            setSelectedAttachmentIndex(null);
          }}
          widthClass="p-4 w-[600px] h-[420px]"
        >
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-700">
              Attachments
            </h2>

            {/* Drag & Drop Zone */}
            <div
              className="border-2 border-dashed border-indigo-300 rounded-lg p-4 text-center cursor-pointer hover:bg-indigo-50 transition"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file && selectedAttachmentIndex !== null) {
                  handleInputChange(
                    renameFile(file),
                    selectedAttachmentIndex,
                    "filePath",
                  );
                }
              }}
              onClick={() =>
                document.getElementById("modal-file-upload")?.click()
              }
            >
              <p className="text-sm text-slate-500">
                Drag & drop here, or{" "}
                <span className="text-indigo-600 font-medium underline">
                  click to browse
                </span>
              </p>
              {selectedAttachmentIndex !== null ? (
                <p className="text-xs text-indigo-500 mt-1">
                  Uploading to row:{" "}
                  <strong>{selectedAttachmentIndex + 1}</strong>
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-1">
                  Select a row below first
                </p>
              )}
            </div>

            {/* Hidden file input for drag & drop zone */}
            <input
              type="file"
              id="modal-file-upload"
              className="hidden"
              onChange={(e) => {
                if (e.target.files[0] && selectedAttachmentIndex !== null) {
                  handleInputChange(
                    renameFile(e.target.files[0]),
                    selectedAttachmentIndex,
                    "filePath",
                  );
                  e.target.value = "";
                }
              }}
              disabled={isReadOnly}
            />

            {/* Attachments Table */}
            <div className="max-h-[200px] overflow-auto">
              <div className="border-collapse bg-[#F1F1F0] shadow-sm overflow-auto">
                <table className="bg-gray-200 text-gray-800 text-sm table-auto w-full">
                  <thead className="py-2 font-medium sticky top-0">
                    <tr>
                      <th className="py-2 text-xs w-10 text-center border-r border-white/50">
                        S.No
                      </th>
                      <th className="py-2 text-xs w-60 text-center border-r border-white/50">
                        Name
                      </th>
                      <th className="py-2 text-xs w-60 text-center border-r border-white/50">
                        File
                      </th>
                      <th className="py-2 text-xs w-10 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attachments?.map((item, index) => (
                      <tr
                        key={index}
                        onClick={() => setSelectedAttachmentIndex(index)}
                        className={`transition-colors border-b border-gray-200 text-[12px] cursor-pointer ${
                          index === selectedAttachmentIndex
                            ? "bg-indigo-100 border-l-2 border-l-indigo-500"
                            : index % 2 === 0
                              ? "bg-white hover:bg-gray-50"
                              : "bg-gray-100 hover:bg-gray-50"
                        }`}
                      >
                        <td className="border-r border-white/50 h-8 text-center">
                          {index + 1}
                        </td>
                        <td className="border-r border-white/50 h-8">
                          <input
                            type="text"
                            className="text-left rounded py-1 px-2 w-full focus:outline-none focus:ring focus:border-blue-300 bg-transparent"
                            value={item?.name}
                            onChange={(e) =>
                              handleInputChange(e.target.value, index, "name")
                            }
                            onClick={(e) => e.stopPropagation()}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className="border-r border-white/50 h-8 px-2">
                          <div className="flex items-center gap-2">
                            {!isReadOnly && (
                              <label
                                htmlFor={`modal-row-upload-${index}`}
                                className="cursor-pointer flex items-center justify-center p-1 bg-gray-100 rounded hover:bg-gray-200"
                                title="Attach file"
                                onClick={(e) => e.stopPropagation()}
                              >
                                📎
                                <input
                                  type="file"
                                  id={`modal-row-upload-${index}`}
                                  className="hidden"
                                  onChange={(e) => {
                                    if (e.target.files[0]) {
                                      handleInputChange(
                                        renameFile(e.target.files[0]),
                                        index,
                                        "filePath",
                                      );
                                      e.target.value = "";
                                    }
                                  }}
                                  disabled={isReadOnly}
                                />
                              </label>
                            )}

                            {item.filePath ? (
                              <>
                                <span className="truncate max-w-[120px] text-green-700 font-medium">
                                  ✅ {item.filePath?.name ?? item.filePath}
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openPreview(item.filePath);
                                  }}
                                  className="text-blue-600 text-xs hover:underline"
                                >
                                  View
                                </button>
                                {!isReadOnly && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleInputChange("", index, "filePath");
                                    }}
                                    className="text-red-600 text-xs"
                                    title="Remove file"
                                    disabled={isReadOnly}
                                  >
                                    ✕
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-gray-400 italic text-xs">
                                No file
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="w-[30px] border-gray-200 h-8">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                addNewComments();
                              }}
                              disabled={isReadOnly}
                              className="flex items-center px-1 bg-blue-50 rounded"
                            >
                              <Plus size={18} className="text-blue-800" />
                            </button>
                            <button
                              className="flex items-center px-1 bg-red-50 rounded"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteRow(index);
                                if (selectedAttachmentIndex === index) {
                                  setSelectedAttachmentIndex(null);
                                }
                              }}
                              disabled={isReadOnly}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4 text-red-800"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-1">
              <button
                onClick={() => {
                  setAttachmentModal(false);
                  setSelectedAttachmentIndex(null);
                }}
                className="px-2 py-1 text-sm rounded bg-green-700 text-white hover:bg-green-800 border border-green-800"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}

      {printModalOpen && (
        <Modal
          isOpen={printModalOpen}
          onClose={() => {
            setPrintModalOpen(false);
            if (pendingAction === "new") {
              setId(0);
              setDocId("New");
              syncFormWithDb(undefined);
              setTimeout(() => {
                customerRef.current?.focus();
              }, 100);
            }
            if (pendingAction === "close") {
              onClose();
            }
            setPendingAction(null);
          }}
          widthClass="w-[90%] h-[90%]"
        >
          <PDFViewer className="w-full h-full border-none">
            <OrderEntryPrintFormat
              data={data}
              customerDetails={customerList?.data?.find(
                (c) => c.id === customerId,
              )}
              branchData={branchList?.data?.find((b) => b.id === orderBranchId)}
              styleItemList={styleItemList?.data}
              styleMasterList={styleMasterList?.data}
              sizeList={sizeList?.data}
              uomList={uomList?.data}
              gsmList={gsmList?.data}
              hsnList={hsnList?.data}
              itemGroupList={itemGroupList?.data}
            />
          </PDFViewer>
        </Modal>
      )}

      <TransactionLayout
        title="Order Entry"
        badge={<ModeChip id={id} readOnly={isReadOnly} />}
        closeIcon={<IoArrowBackCircleSharp className="w-7 h-7" />}
        onClose={onClose}
        onKeyDown={handleKeyDown}
        header={headerContent}
        detailsLayout="default"
        detailsLayouts={["default"]}
        gridItems={
          <OrderItems
            orderItems={orderItems}
            setOrderItems={setOrderItems}
            readOnly={isReadOnly || childRecord.current > 0 || gridDisable}
            isAgainstEnquiry={orderType === "AGAINST ENQUIRY"}
            styleItemList={styleItemList}
            sizeList={sizeList}
            uomList={uomList}
            id={id}
          />
        }
        footer={footerContent}
      />
    </>
  );
};

export default OrderEntryForm;
