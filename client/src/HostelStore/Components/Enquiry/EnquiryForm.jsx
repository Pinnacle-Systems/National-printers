import { IoArrowBackCircleSharp } from "react-icons/io5";
import { ReusableInput, TextInput } from "../../../Inputs";
import { FiCheck, FiEdit2, FiSend, FiX } from "react-icons/fi";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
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
import { BuyerMaster } from "../../../Basic/components/index.js";
import { DropdownWithModal } from "../../../Inputs/Reuseable.js";
import Modal from "../../../UiComponents/Modal/index.js";
import { getImageUrlPath } from "../../../Constants/index.js";
import { Plus } from "lucide-react";
import EnquiryApi, {
  useAddEnquiryMutation,
  useGetEnquiryByIdQuery,
  useUpdateEnquiryMutation,
  useSendLayoutApprovalMutation,
} from "../../../redux/uniformService/EnquiryService.js";
import { useAddApprovalStausMutation } from "../../../redux/uniformService/PoServices.js";
import EnquiryItems from "./EnquiryItems.jsx";
import { useGetStyleItemMasterQuery } from "../../../redux/services/StyleItemMasterService.js";
import { useGetUnitOfMeasurementMasterQuery } from "../../../redux/uniformService/UnitOfMeasurementServices.js";
import { useGetBuyerQuery } from "../../../redux/services/BuyerMasterService.js";
import { useGetEmployeeQuery } from "../../../redux/services/EmployeeMasterService.js";
import {
  CommonFormFooter,
  TransactionLayout,
} from "../../../Basic/components/Reuseable/index.js";
import { invalidateItems } from "../../../redux/Dispatch/ItemsInvalidateTags.js";

  const createEmptyEnquiryItems = (count = 8) =>
  Array.from({ length: count }, () => ({
    docId: "New",
    itemGroupId: "",
    styleItemId: "",
    uomId: "",
    hsnId: "",
    followUpId: "",
    remarks: "",
  }));

const EnquiryForm = ({
  onClose,
  id,
  setId,
  readOnly: parentReadOnly,
  setReadOnly,
  customerList,
  userData,
  canApprove,
}) => {
  const today = new Date();

  const dispatch = useDispatch();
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
  } = useGetEnquiryByIdQuery(id, { skip: !id });

  const childRecord = useRef(0);
  const isReadOnly = parentReadOnly;
  const status = singleData?.data?.approvalStatus?.status;
  const isDisabled =
    (status === "APPROVED" || status === "PENDING") && !canApprove;

  const [approvalModal, setApprovalModal] = useState(false);
  const [actionType, setActionType] = useState("");
  const [approvalRemarks, setApprovalRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [docDate, setDocDate] = useState(
    moment.utc(today).format("YYYY-MM-DD"),
  );
  const [userDate, setUserDate] = useState(
    moment.utc(today).format("YYYY-MM-DD"),
  );
  const [customerId, setCustomerId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [docId, setDocId] = useState("");
  const [attachmentModal, setAttachmentModal] = useState(false);
  const [selectedAttachmentIndex, setSelectedAttachmentIndex] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [enquiryItems, setEnquiryItems] = useState(() =>
    createEmptyEnquiryItems(8),
  );

  const handleCustomerChange = (val) => {
    if (val != customerId) {
      setCustomerId(val);
      setEnquiryItems(createEmptyEnquiryItems(8));
    }
  };

  const customerRef = useRef(null);

  const { data: styleItemList } = useGetStyleItemMasterQuery({
    params: { ...params },
  });
  const { data: uomList } = useGetUnitOfMeasurementMasterQuery({ params });
  const { data: buyerList } = useGetBuyerQuery({ params: { companyId } });
  const { data: employeeList } = useGetEmployeeQuery({ params: { companyId } });

  const [addData] = useAddEnquiryMutation();
  const [updateData] = useUpdateEnquiryMutation();
  const [sendLayoutApproval] = useSendLayoutApprovalMutation();
  const [addApprovalStatus] = useAddApprovalStausMutation();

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
        referencePage: "ENQUIRY",
        recordData: {},
      }).unwrap();

      if (result.statusCode === 0) {
        dispatch(EnquiryApi.util.invalidateTags(["enquiry"]));
        Swal.fire({
          icon: "success",
          title: "Success",
          text:
            result.message ||
            (actionType === "APPROVE" ? "Layout Approved!" : "Rejected!"),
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

  const handleSendLayout = async () => {
    const confirm = await Swal.fire({
      icon: "question",
      title: "Send Layout for Approval?",
      text: `Send ${docId} for Layout Approval?`,
      showCancelButton: true,
      confirmButtonText: "Yes, Send Layout",
      cancelButtonText: "Cancel",
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await sendLayoutApproval({
        id,
        userId: userData?.id,
      }).unwrap();
      if (res?.statusCode === 0) {
        Swal.fire({
          icon: "success",
          title: "Layout Sent for Approval",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Failed",
          text: res?.message || "Could not send layout for approval",
        });
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.data?.message || "Something went wrong!",
      });
    }
  };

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
      setCustomerId(data?.customerId || "");
      setBuyerId(data?.buyerId || "");
      setRemarks(data?.remarks || "");
      setAttachments(data?.attachments ? data?.attachments : []);
      childRecord.current = data?.childRecord ? data?.childRecord : 0;

      const initialItems = (data?.enquiryItems || []).map((item) => ({
        id: item.id,
        docId: item.docId || "New",
        itemGroupId: item.itemGroupId || "",
        styleItemId: item.styleItemId || "",
        uomId: item.uomId || "",
        hsnId: item.hsnId || "",
        followUpId: item.followUpId || "",
        remarks: item.remarks || "",
        approvalStatus: item.approvalStatus,
        isConverted: item.isConverted,
      }));

      const emptyRowsCount = Math.max(0, 8 - initialItems.length);
      const emptyRows = createEmptyEnquiryItems(emptyRowsCount);

      setEnquiryItems([...initialItems, ...emptyRows]);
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

  let data = {
    id,
    docDate,
    userDate,
    branchId,
    userId,
    customerId,
    buyerId,
    remarks,
    finYearId,
    attachments: attachments?.filter((i) => i.filePath),
    docId,
    enquiryItems: enquiryItems
      ?.map((item, idx) => ({
        ...item,
        uiIndex: idx + 1,
      }))
      ?.filter((i) => i.styleItemId)
      .map((item, idx) => ({
        ...item,
        uiIndex: item.uiIndex || idx + 1,
        itemOrder: idx,
      })),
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
          },
        });
      }
    } catch (error) {
      console.log("handle", error);
    }
  };

  const validateRows = (items) => {
    const errors = [];
    const seenItems = new Map();

    items.forEach((item, index) => {
      const rowIndex =
        item.uiIndex !== undefined && item.uiIndex !== null
          ? item.uiIndex
          : item.itemOrder !== undefined
            ? item.itemOrder + 1
            : index + 1;

      if (!item.styleItemId) {
        errors.push(`Row ${rowIndex}: Item is required`);
      } else {
        const key = String(item.styleItemId);
        if (seenItems.has(key)) {
          const itemName =
            findFromList(item.styleItemId, styleItemList?.data, "name") ||
            `Item #${item.styleItemId}`;
          errors.push(
            `Row ${rowIndex}: Duplicate Item "${itemName}" (already selected in Row ${seenItems.get(key)})`,
          );
        } else {
          seenItems.set(key, rowIndex);
        }
      }
    });

    return errors;
  };

  const validateData = (data) => {
    const items = data?.enquiryItems || [];
    const checks = [
      { condition: !data.docDate, title: "Date is required!" },
      { condition: !data.customerId, title: "Customer is required!" },
      { condition: items.length === 0, title: "Enquiry Items are required!" },
    ];

    const failed = checks.find((c) => c.condition);
    if (failed) {
      Swal.fire({
        icon: "warning",
        title: failed.title,
        timer: 1500,
        showConfirmButton: false,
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

    return true;
  };

  const saveData = (nextProcess) => {
    if (!validateData(data)) {
      return;
    }
    if (id) {
      if (!window.confirm("Are you sure update the details ...?")) {
        return;
      }
    }
    if (id) {
      handleSubmitCustom(updateData, data, "Updated", nextProcess);
    } else {
      handleSubmitCustom(addData, data, "Added", nextProcess);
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

  let gridDisable = !customerId;

  const headerContent = (
    <div className="flex flex-col md:flex-row gap-2">
      <div className="flex-none border border-slate-200 p-2 bg-white rounded-md shadow-sm">
        <h2 className="text-[10px] font-bold text-gray-500 mb-1 uppercase border-b pb-0.5">
          Basic Details
        </h2>
        <div className="flex gap-2">
          <div className="w-32">
            <ReusableInput label="Enquiry No" readOnly value={docId} />
          </div>
          <div className="w-28">
            <ReusableInput
              label="Enquiry Date"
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
          Customer Details
        </h2>
        <div className="flex gap-2">
          <div className="w-[30vw]">
            <DropdownWithModal
              name="Customer"
              options={(id
                ? customerList?.data?.filter((item) => item?.isCustomer)
                : customerList?.data?.filter(
                    (item) => item?.active && item?.isCustomer,
                  )
              )?.map((item) => {
                const branchName =
                  item?.PartyBranch?.map((b) => b?.name)
                    .filter(Boolean)
                    .join(", ") || "-";
                const cityName = item?.City?.name || "-";
                return {
                  show: `${item?.name || ""} / ${branchName} / ${cityName}`,
                  value: item?.id,
                };
              })}
              value={customerId}
              setValue={handleCustomerChange}
              required={true}
              readOnly={isReadOnly}
              addNewLabel="+ Add New Customer"
              childComponent={PartyMaster}
              addNewModalWidth="w-[90%] h-[95%]"
              disabled={id}
              ref={customerRef}
            />
          </div>
          <div className="w-36">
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
          <div className="w-28">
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
        </div>
      </div>

      <div className="flex-1 border border-slate-200 p-2 bg-white rounded-md shadow-sm">
        <h2 className="text-[10px] font-bold text-gray-500 mb-1 uppercase border-b pb-0.5">
          Buyer Details
        </h2>
        <div>
          <DropdownWithModal
            name="Buyer Name"
            options={(id
              ? buyerList?.data
              : buyerList?.data?.filter((item) => item?.active)
            )?.map((item) => ({
              show: `${item?.name || ""} / ${item?.city?.name || "-"}`,
              value: item?.id,
            }))}
            value={buyerId}
            setValue={setBuyerId}
            readOnly={isReadOnly}
            addNewLabel="+ Add New Buyer"
            childComponent={BuyerMaster}
            addNewModalWidth="w-[62%] h-[70%]"
            disabled={id}
          />
        </div>
      </div>
    </div>
  );

  const footerContent = (
    <>
      <CommonFormFooter
        remarks={remarks}
        setRemarks={setRemarks}
        readOnly={isReadOnly}
        hideTerms={true}
        hasSummaryTitle="Enquiry Summary"
        totalsRows={[
          {
            key: "",
            label: " ",
            value: null,
            summaryColumn: "right",
          },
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
      <Modal
        isOpen={approvalModal}
        onClose={() => setApprovalModal(false)}
        widthClass="w-[420px]"
      >
        <div className="space-y-4">
          <h2
            className={`text-base font-semibold ${
              actionType === "APPROVE" ? "text-green-700" : "text-red-700"
            }`}
          >
            {actionType === "APPROVE"
              ? "✅ Approve Layout"
              : "❌ Reject Layout"}
          </h2>

          <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Enquiry No</span>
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
                {status === "PENDING" ? "Waiting For Approval" : status}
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
              className="px-4 py-1.5 text-xs rounded text-white hover:bg-red-600 bg-red-500"
            >
              Cancel
            </button>
            <button
              disabled={actionLoading}
              onClick={handleConfirmAction}
              className={`px-4 py-1.5 text-xs rounded text-white font-semibold transition ${
                actionType === "APPROVE"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-red-600 hover:bg-red-700"
              } disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1`}
            >
              {actionLoading
                ? "Processing..."
                : actionType === "APPROVE"
                  ? "Confirm Approve"
                  : "Confirm Reject"}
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

      <TransactionLayout
        title="Enquiry"
        badge={<ModeChip id={id} readOnly={isReadOnly} />}
        closeIcon={<IoArrowBackCircleSharp className="w-7 h-7" />}
        onClose={onClose}
        onKeyDown={handleKeyDown}
        header={headerContent}
        detailsLayout="default"
        detailsLayouts={["default"]}
        gridItems={
          <EnquiryItems
            enquiryItems={enquiryItems}
            setEnquiryItems={setEnquiryItems}
            readOnly={isReadOnly || childRecord.current > 0 || gridDisable}
            styleItemList={styleItemList}
            uomList={uomList}
            employeeList={employeeList}
            id={id}
          />
        }
        footer={footerContent}
      />
    </>
  );
};

export default EnquiryForm;
