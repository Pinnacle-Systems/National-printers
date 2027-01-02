import { useEffect, useState } from "react";
import { Loader } from "../../../Basic/components";
import { getDateFromDateTimeToDisplay } from "../../../Utils/helper";
import secureLocalStorage from "react-secure-storage";
import {
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaChevronUp,
} from "react-icons/fa";
import { Tooltip } from "@mui/material";
import { useDispatch } from "react-redux";
import EnquiryApi, {
  useGetEnquiryQuery,
  useSendLayoutApprovalMutation,
  useSendBackEnquiryItemMutation,
  useRevertEnquiryItemToPendingMutation,
} from "../../../redux/uniformService/EnquiryService";
import { useAddApprovalStausMutation } from "../../../redux/uniformService/PoServices";
import { ApprovalBadge } from "../../../Utils/ApprovalHelper";
import Modal from "../../../UiComponents/Modal";
import {
  FiCheck,
  FiCornerUpLeft,
  FiRotateCcw,
  FiSend,
  FiX,
} from "react-icons/fi";
import Swal from "sweetalert2";
import moment from "moment";

const getDaysTaken = (startDate, endDate) => {
  if (!startDate || !endDate) return "-";
  const start = moment(startDate).startOf("day");
  const end = moment(endDate).startOf("day");
  const diffDays = Math.max(0, end.diff(start, "days"));
  return diffDays === 1 ? "1 Day" : `${diffDays} Days`;
};

const EnquiryReport = ({
  onClick,
  onView,
  itemsPerPage = 10,
  onEdit,
  onDelete,
  rowActions = true,
  userData,
  canApprove,
}) => {
  const branchId = secureLocalStorage.getItem(
    sessionStorage.getItem("sessionId") + "currentBranchId",
  );

  const dataPerPage = Number(itemsPerPage) || 15;
  const [serachDocNo, setSerachDocNo] = useState("");
  const [searchDocDate, setSearchDocDate] = useState("");
  const [searchCustomer, setSearchCustomer] = useState("");
  const [searchBuyer, setSearchBuyer] = useState("");
  const [searchOrderNo, setSearchOrderNo] = useState("");
  const [searchOrderDate, setSearchOrderDate] = useState("");

  const [totalCount, setTotalCount] = useState(0);
  const [currentPageNumber, setCurrentPageNumber] = useState(1);
  const [approvalModal, setApprovalModal] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [actionType, setActionType] = useState("");
  const [remarks, setRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});

  const toggleExpand = (enquiryId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [enquiryId]: !prev[enquiryId],
    }));
  };

  const dispatch = useDispatch();
  const [addApprovalStatus] = useAddApprovalStausMutation();
  const [sendLayoutApproval] = useSendLayoutApprovalMutation();
  const [sendBackItem] = useSendBackEnquiryItemMutation();
  const [revertToPending] = useRevertEnquiryItemToPendingMutation();

  const searchFields = {
    serachDocNo,
    searchDocDate,
    searchCustomer,
    searchBuyer,
    searchOrderNo,
    searchOrderDate,
  };

  useEffect(() => {
    setCurrentPageNumber(1);
  }, [
    serachDocNo,
    searchDocDate,
    searchCustomer,
    searchBuyer,
    searchOrderNo,
    searchOrderDate,
  ]);

  const {
    data: allData,
    isFetching,
    isLoading,
  } = useGetEnquiryQuery({
    params: {
      branchId,
      ...searchFields,
      pagination: true,
      dataPerPage,
      pageNumber: currentPageNumber,
    },
  });

  useEffect(() => {
    setTotalCount(allData?.totalCount ?? 0);
  }, [allData]);

  const isLoadingIndicator = isLoading || isFetching;

  const totalPages = Math.max(1, Math.ceil(totalCount / dataPerPage));
  const indexOfFirstItem =
    totalCount === 0 ? 0 : (currentPageNumber - 1) * dataPerPage + 1;
  const indexOfLastItem = Math.min(currentPageNumber * dataPerPage, totalCount);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPageNumber(newPage);
    }
  };

  const Pagination = () => {
    return (
      <div className="h-10 w-full flex flex-col sm:flex-row justify-between items-center p-2 bg-white border-t border-gray-200 ">
        <div className="text-sm text-gray-600 mb-2 sm:mb-0">
          Showing {indexOfFirstItem} to {indexOfLastItem} of {totalCount}{" "}
          entries
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => handlePageChange(currentPageNumber - 1)}
            disabled={currentPageNumber === 1}
            className={`px-3 py-1 rounded-md ${
              currentPageNumber === 1
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <FaChevronLeft className="inline" />
          </button>

          {Array?.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pageNum;
            if (totalPages <= 5) {
              pageNum = i + 1;
            } else if (currentPageNumber <= 3) {
              pageNum = i + 1;
            } else if (currentPageNumber >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = currentPageNumber - 2 + i;
            }

            return (
              <button
                key={pageNum}
                onClick={() => handlePageChange(pageNum)}
                className={`px-3 py-1 rounded-md ${
                  currentPageNumber === pageNum
                    ? "bg-indigo-800 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          {totalPages > 5 && currentPageNumber < totalPages - 2 && (
            <span className="px-3 py-1">...</span>
          )}

          {totalPages > 5 && currentPageNumber < totalPages - 2 && (
            <button
              onClick={() => handlePageChange(totalPages)}
              className={`px-3 py-1 rounded-md ${
                currentPageNumber === totalPages
                  ? "bg-indigo-800 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {totalPages}
            </button>
          )}

          <button
            onClick={() => handlePageChange(currentPageNumber + 1)}
            disabled={currentPageNumber === totalPages}
            className={`px-3 py-1 rounded-md ${
              currentPageNumber === totalPages
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <FaChevronRight className="inline" />
          </button>
        </div>
      </div>
    );
  };

  const handleApprovalAction = (enquiry, item, type) => {
    setSelectedEnquiry({ enquiry, item });
    setActionType(type);
    setRemarks("");
    setApprovalModal(true);
  };

  const handleConfirmAction = async () => {
    if (
      (actionType === "REJECT" ||
        actionType === "SEND_BACK" ||
        actionType === "REVERT_TO_PENDING") &&
      !remarks.trim()
    ) {
      Swal.fire({
        icon: "warning",
        title: "Validation Error",
        text:
          actionType === "REJECT"
            ? "Remarks required for rejection!"
            : actionType === "SEND_BACK"
              ? "Remarks required for send back!"
              : "Remarks required for revert!",
      });
      return;
    }

    const targetItem = selectedEnquiry?.item;
    if (!targetItem?.id) return;

    setActionLoading(true);
    try {
      let result;
      if (actionType === "SEND_BACK") {
        result = await sendBackItem({
          id: targetItem.id,
          userId: userData?.id,
          remarks: remarks.trim(),
        }).unwrap();
      } else if (actionType === "REVERT_TO_PENDING") {
        result = await revertToPending({
          id: targetItem.id,
          userId: userData?.id,
          remarks: remarks.trim() || null,
        }).unwrap();
      } else {
        result = await addApprovalStatus({
          userId: userData?.id,
          remarks: remarks || null,
          actionType,
          referenceId: targetItem.id,
          referencePage: "ENQUIRY_ITEM",
          recordData: {},
        }).unwrap();
      }

      if (result.statusCode === 0) {
        dispatch(EnquiryApi.util.invalidateTags(["enquiry"]));
        Swal.fire({
          icon: "success",
          title: "Success",
          text:
            result.message ||
            (actionType === "APPROVE"
              ? "Item Layout Approved!"
              : actionType === "REJECT"
                ? "Item Layout Rejected!"
                : actionType === "SEND_BACK"
                  ? "Item Sent Back for Review!"
                  : "Item Reverted to Pending!"),
          timer: 2000,
          showConfirmButton: false,
        });
        setApprovalModal(false);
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

  const handleSendLayout = async (enquiry, item) => {
    const confirm = await Swal.fire({
      icon: "question",
      title: "Send Layout for Approval?",
      text: `Send ${item?.docId || enquiry.docId} (${item?.StyleItem?.name || "Item"}) for Layout Approval?`,
      showCancelButton: true,
      confirmButtonText: "Yes, Send Layout",
      cancelButtonText: "Cancel",
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await sendLayoutApproval({
        id: item.id,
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

  return (
    <>
      <Modal
        isOpen={approvalModal}
        onClose={() => setApprovalModal(false)}
        widthClass="w-[440px]"
      >
        <div className="space-y-4">
          <h2
            className={`text-base font-semibold ${
              actionType === "APPROVE"
                ? "text-green-700"
                : actionType === "REJECT"
                  ? "text-red-700"
                  : "text-amber-700"
            }`}
          >
            {actionType === "APPROVE"
              ? "✅ Approve Item Layout"
              : actionType === "REJECT"
                ? "❌ Reject Item Layout"
                : actionType === "SEND_BACK"
                  ? "↩ Send Back for Review"
                  : "🔄 Revert to Pending"}
          </h2>

          <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Enquiry / Item No</span>
              <span className="font-medium text-gray-800">
                {selectedEnquiry?.item?.docId ||
                  selectedEnquiry?.enquiry?.docId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Item Name</span>
              <span className="font-medium text-gray-800">
                {selectedEnquiry?.item?.StyleItem?.name || "-"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Customer</span>
              <span className="font-medium text-gray-800">
                {selectedEnquiry?.enquiry?.customer?.name}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Current Approval</span>
              <ApprovalBadge
                approvalStatus={selectedEnquiry?.item?.approvalStatus}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">
              Remarks{" "}
              {(actionType === "REJECT" ||
                actionType === "SEND_BACK" ||
                actionType === "REVERT_TO_PENDING") && (
                <span className="text-red-500">* required</span>
              )}
            </label>
            <textarea
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-300 resize-none"
              placeholder={
                actionType === "REJECT"
                  ? "Reason for rejection (required)..."
                  : actionType === "SEND_BACK"
                    ? "Reason for sending back for review (required)..."
                    : actionType === "REVERT_TO_PENDING"
                      ? "Reason for reverting to pending (required)..."
                      : "Optional remarks..."
              }
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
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
                  : actionType === "REJECT"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-amber-600 hover:bg-amber-700"
              } disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1`}
            >
              {actionLoading
                ? "Processing..."
                : actionType === "APPROVE"
                  ? "Confirm Approve"
                  : actionType === "REJECT"
                    ? "Confirm Reject"
                    : actionType === "SEND_BACK"
                      ? "Confirm Send Back"
                      : "Confirm Revert"}
            </button>
          </div>
        </div>
      </Modal>
      <div className="flex flex-col w-full h-[78vh] bg-[#F1F1F0] rounded-lg shadow-sm overflow-hidden">
        <div className="flex-1 min-h-0 overflow-auto bg-white">
          <table className="w-full">
            <thead className="bg-gray-200 text-gray-800 sticky top-0 z-10">
              <tr className="">
                <th className=" px-1 py-1.5 font-medium text-[13px] text-gray-900 text-center w-12">
                  <div className="">S No</div>
                </th>
                <th className=" px-3 font-medium text-[13px] text-gray-900 text-center w-32">
                  <div>Enquiry No</div>
                </th>
                <th className=" px-3 font-medium text-[13px] text-gray-900 text-center w-32">
                  <div>Enquiry Date</div>
                </th>
                <th className="w-80 px-3 font-medium text-[13px] text-gray-900 text-center ">
                  <div>Customer Name</div>
                </th>
                <th className="w-60 px-3 font-medium text-[13px] text-gray-900 text-center ">
                  <div>Buyer Name</div>
                </th>

                <th
                  className="px-3 w-48 min-w-[180px] font-medium text-[13px] text-gray-900 text-left"
                  rowSpan={2}
                >
                  <div>Layout Status</div>
                </th>
                <th
                  className="w-24 min-w-[96px] px-3 font-medium text-[13px] text-gray-900 text-center "
                  rowSpan={2}
                >
                  <div>Actions</div>
                </th>
              </tr>
              <tr className="">
                <th className=" px-1 font-medium text-[13px] justify-end text-gray-900 text-center w-12">
                  <div className="h-3"></div>
                </th>
                <th className=" px-1 font-medium text-[13px] border text-gray-900 text-center w-32">
                  <input
                    type="text"
                    className="text-black h-5 w-full px-1 focus:outline-none border border-gray-400 rounded-md"
                    placeholder="Search"
                    value={serachDocNo}
                    onChange={(e) => {
                      setSerachDocNo(e.target.value);
                    }}
                  />
                </th>
                <th className=" px-1 font-medium text-[13px] text-gray-900 text-center w-32">
                  <input
                    type="text"
                    className="text-black h-5 w-full px-1 focus:outline-none border border-gray-400 rounded-md"
                    placeholder="Search"
                    value={searchDocDate}
                    onChange={(e) => {
                      setSearchDocDate(e.target.value);
                    }}
                  />
                </th>
                <th className="w-80 px-1 font-medium text-[13px] text-gray-900 text-center ">
                  <input
                    type="text"
                    className="text-black h-5 w-full px-1 focus:outline-none border border-gray-400 rounded-md"
                    placeholder="Search"
                    value={searchCustomer}
                    onChange={(e) => {
                      setSearchCustomer(e.target.value);
                    }}
                  />
                </th>
                <th className="w-60 px-1 font-medium text-[13px] text-gray-900 text-center ">
                  <input
                    type="text"
                    className="text-black h-5 w-full px-1 focus:outline-none border border-gray-400 rounded-md"
                    placeholder="Search"
                    value={searchBuyer}
                    onChange={(e) => {
                      setSearchBuyer(e.target.value);
                    }}
                  />
                </th>
              </tr>
            </thead>
            {isLoadingIndicator ? (
              <tbody>
                <tr>
                  <td>
                    <Loader />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="border-2">
                {(allData?.data ? allData?.data : []).map((dataObj, index) => {
                  const items = dataObj.enquiryItems || [];
                  const isExpanded = Boolean(expandedRows[dataObj.id]);
                  const approvedCount = items.filter(
                    (i) => i.approvalStatus?.status === "APPROVED",
                  ).length;
                  const pendingCount = items.filter(
                    (i) => i.approvalStatus?.status === "PENDING",
                  ).length;
                  const rejectedCount = items.filter(
                    (i) => i.approvalStatus?.status === "REJECTED",
                  ).length;
                  const deleteLocked =
                    dataObj.childRecord > 0 ||
                    dataObj.hasApprovedOrRejectedItem ||
                    dataObj.hasConvertedItem;

                  const orderNos =
                    dataObj.orderEntries?.length > 0
                      ? dataObj.orderEntries.map((o) => o.docId).join(", ")
                      : dataObj.orderDocId || "-";

                  return (
                    <>
                      <tr
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            onClick?.(dataObj.id);
                          }
                        }}
                        tabIndex={0}
                        key={dataObj.id}
                        className={`hover:bg-gray-50 transition-colors border-b border-gray-200 text-[12px] ${
                          index % 2 === 0 ? "bg-white" : "bg-gray-100"
                        }`}
                        onClick={() => {
                          onClick?.(dataObj.id);
                        }}
                      >
                        <td className="text-center px-1">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpand(dataObj.id);
                              }}
                              className="p-1 rounded hover:bg-indigo-100 text-indigo-700"
                              title={
                                isExpanded ? "Collapse Items" : "Expand Items"
                              }
                            >
                              {isExpanded ? (
                                <FaChevronUp size={11} />
                              ) : (
                                <FaChevronDown size={11} />
                              )}
                            </button>
                            <span>
                              {(currentPageNumber - 1) * dataPerPage +
                                index +
                                1}
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 text-center">{dataObj.docId} </td>
                        <td className="py-1.5 text-left">
                          {getDateFromDateTimeToDisplay(dataObj.docDate)}
                        </td>
                        <td className="py-1.5 text-left">
                          {" "}
                          {dataObj?.customer?.name}
                        </td>
                        <td className="py-1.5 text-left px-2">
                          {dataObj?.buyer?.name || "-"}
                        </td>

                        <td className="py-1.5 px-3 text-left">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(dataObj.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 hover:bg-indigo-50 text-slate-700 border border-slate-200"
                          >
                            <span>{items.length} Items</span>
                            {approvedCount > 0 && (
                              <span className="text-green-700 font-semibold">
                                • {approvedCount} Appr
                              </span>
                            )}
                            {pendingCount > 0 && (
                              <span className="text-amber-700 font-semibold">
                                • {pendingCount} Pend
                              </span>
                            )}
                            {rejectedCount > 0 && (
                              <span className="text-red-700 font-semibold">
                                • {rejectedCount} Rej
                              </span>
                            )}
                          </button>
                        </td>
                        {rowActions && (
                          <td className="px-2 py-1 w-24 min-w-[96px]">
                            <div className="flex items-center justify-center">
                              <div className="flex items-center gap-1 pl-2">
                                {onView && (
                                  <Tooltip title="View" arrow>
                                    <button
                                      className="text-blue-600 flex items-center px-1 bg-blue-50 rounded"
                                      onClick={() => onView(dataObj.id)}
                                    >
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-4 w-4"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                      >
                                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                        <path
                                          fillRule="evenodd"
                                          d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                                          clipRule="evenodd"
                                        />
                                      </svg>
                                    </button>
                                  </Tooltip>
                                )}
                                {onEdit && (
                                  <Tooltip title="Edit" arrow>
                                    <button
                                      className="text-green-600 gap-1 px-1 bg-green-50 rounded"
                                      onClick={() => onEdit(dataObj.id)}
                                    >
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-4 w-4"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                      >
                                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                                      </svg>
                                    </button>
                                  </Tooltip>
                                )}
                                {onDelete && (
                                  <Tooltip
                                    title={
                                      deleteLocked
                                        ? "Cannot Delete: Approved, Rejected, or Converted items exist"
                                        : "Delete"
                                    }
                                    arrow
                                  >
                                    <button
                                      className={`flex items-center gap-1 px-1 rounded transition ${
                                        deleteLocked
                                          ? "bg-red-50 text-red-500 opacity-40 cursor-not-allowed"
                                          : "bg-red-50 text-red-800 hover:bg-red-100"
                                      }`}
                                      onClick={() => onDelete(dataObj.id)}
                                      disabled={deleteLocked}
                                    >
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-4 w-4"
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
                                  </Tooltip>
                                )}
                              </div>
                            </div>
                          </td>
                        )}
                      </tr>

                      {isExpanded && (
                        <tr
                          key={`${dataObj.id}-accordion`}
                          className="bg-slate-50 border-b border-gray-300"
                        >
                          <td colSpan={8} className="p-2 pl-10">
                            <div className="bg-white border border-slate-200 rounded-md overflow-hidden shadow-2xs">
                              <table className="w-full text-[11px] border-collapse">
                                <thead className="bg-slate-100 text-slate-700">
                                  <tr>
                                    <th className="py-1.5 px-2 text-center border-b w-12">
                                      S.No
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-36">
                                      Item No
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b">
                                      Item Name
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-36">
                                      Layout Approval Status
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-24">
                                      Approval Submitted By
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-24">
                                      Approval Submitted Date
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-32">
                                      Approved / Rejected By
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-32">
                                      Approved / Rejected Date
                                    </th>
                                    <th className="py-1.5 px-2 text-center border-b w-20">
                                      Days Taken
                                    </th>
                                    {canApprove && (
                                      <th className="py-1.5 px-2 text-center border-b w-36">
                                        Approval Actions
                                      </th>
                                    )}
                                    <th className="py-1.5 px-2 text-center border-b w-44">
                                      Remarks
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {items.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={canApprove ? 11 : 10}
                                        className="py-3 text-center text-gray-400"
                                      >
                                        No items found
                                      </td>
                                    </tr>
                                  ) : (
                                    items.map((item, itemIdx) => {
                                      const itemStatus =
                                        item?.approvalStatus?.status;
                                      const actionBy =
                                        itemStatus === "REJECTED"
                                          ? item?.approvalStatus?.rejectedBy
                                          : itemStatus === "APPROVED"
                                            ? item?.approvalStatus?.approvedBy
                                            : null;
                                      const actionAt =
                                        itemStatus === "REJECTED"
                                          ? item?.approvalStatus?.rejectedAt
                                          : itemStatus === "APPROVED"
                                            ? item?.approvalStatus?.approvedAt
                                            : null;
                                      return (
                                        <tr
                                          key={item.id}
                                          className="border-b last:border-b-0 hover:bg-slate-50"
                                        >
                                          <td className="py-1.5 px-2 text-center text-gray-600">
                                            {itemIdx + 1}
                                          </td>
                                          <td className="py-1.5 px-2 text-center font-medium text-gray-700 whitespace-nowrap">
                                            {item.docId || "-"}
                                          </td>
                                          <td className="py-1.5 px-2 text-left font-medium text-gray-800">
                                            {item?.StyleItem?.name || "-"}
                                            {item.isConverted && (
                                              <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-purple-100 text-purple-700 font-semibold">
                                                Ordered
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-1.5 px-2 text-center">
                                            <div className="flex items-center justify-center">
                                              {!item.sendLayoutApproval ? (
                                                <Tooltip
                                                  title="Send Layout Approval"
                                                  arrow
                                                >
                                                  <button
                                                    type="button"
                                                    className="text-indigo-600 flex items-center justify-center px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded text-[11px] font-medium gap-1 whitespace-nowrap"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleSendLayout(
                                                        dataObj,
                                                        item,
                                                      );
                                                    }}
                                                  >
                                                    <FiSend size={11} />
                                                    <span>Send Layout</span>
                                                  </button>
                                                </Tooltip>
                                              ) : (
                                                <ApprovalBadge
                                                  approvalStatus={
                                                    item?.approvalStatus
                                                  }
                                                />
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-1.5 px-2 text-center text-gray-700 whitespace-nowrap">
                                            {item?.sendLayoutBy?.username ||
                                              "-"}
                                          </td>
                                          <td className="py-1.5 px-2 text-center text-gray-700 whitespace-nowrap">
                                            {item?.sendLayoutAt
                                              ? getDateFromDateTimeToDisplay(
                                                  item.sendLayoutAt,
                                                )
                                              : "-"}
                                          </td>
                                          <td
                                            className={`py-1.5 px-2 text-center whitespace-nowrap font-medium ${
                                              itemStatus === "APPROVED"
                                                ? "text-green-700"
                                                : itemStatus === "REJECTED"
                                                  ? "text-red-700"
                                                  : "text-gray-600"
                                            }`}
                                          >
                                            {actionBy || "-"}
                                          </td>
                                          <td
                                            className={`py-1.5 px-2 text-center whitespace-nowrap ${
                                              itemStatus === "APPROVED"
                                                ? "text-green-700"
                                                : itemStatus === "REJECTED"
                                                  ? "text-red-700"
                                                  : "text-gray-600"
                                            }`}
                                          >
                                            {actionAt
                                              ? getDateFromDateTimeToDisplay(
                                                  actionAt,
                                                )
                                              : "-"}
                                          </td>
                                          <td
                                            className={`py-1.5 px-2 text-center whitespace-nowrap font-medium ${
                                              itemStatus === "APPROVED"
                                                ? "text-green-700"
                                                : itemStatus === "REJECTED"
                                                  ? "text-red-700"
                                                  : "text-gray-600"
                                            }`}
                                          >
                                            {actionAt
                                              ? getDaysTaken(
                                                  item?.sendLayoutAt,
                                                  actionAt,
                                                )
                                              : "-"}
                                          </td>
                                          {canApprove && (
                                            <td className="py-1.5 px-2 text-center">
                                              <div className="flex items-center justify-center gap-1">
                                                {item.sendLayoutApproval &&
                                                  itemStatus === "PENDING" && (
                                                    <>
                                                      <Tooltip
                                                        title="Approve"
                                                        arrow
                                                      >
                                                        <button
                                                          type="button"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleApprovalAction(
                                                              dataObj,
                                                              item,
                                                              "APPROVE",
                                                            );
                                                          }}
                                                          className="p-1 rounded bg-green-100 text-green-700 hover:bg-green-200 transition"
                                                        >
                                                          <FiCheck size={14} />
                                                        </button>
                                                      </Tooltip>
                                                      <Tooltip
                                                        title="Reject"
                                                        arrow
                                                      >
                                                        <button
                                                          type="button"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleApprovalAction(
                                                              dataObj,
                                                              item,
                                                              "REJECT",
                                                            );
                                                          }}
                                                          className="p-1 rounded bg-red-100 text-red-700 hover:bg-red-200 transition"
                                                        >
                                                          <FiX size={14} />
                                                        </button>
                                                      </Tooltip>
                                                      <Tooltip
                                                        title="Send Back for Review"
                                                        arrow
                                                      >
                                                        <button
                                                          type="button"
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleApprovalAction(
                                                              dataObj,
                                                              item,
                                                              "SEND_BACK",
                                                            );
                                                          }}
                                                          className="p-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200 transition"
                                                        >
                                                          <FiCornerUpLeft
                                                            size={14}
                                                          />
                                                        </button>
                                                      </Tooltip>
                                                    </>
                                                  )}
                                                {itemStatus === "APPROVED" &&
                                                  !item.isConverted && (
                                                    <Tooltip
                                                      title="Revert to Pending"
                                                      arrow
                                                    >
                                                      <button
                                                        type="button"
                                                        onClick={(e) => {
                                                          e.stopPropagation();
                                                          handleApprovalAction(
                                                            dataObj,
                                                            item,
                                                            "REVERT_TO_PENDING",
                                                          );
                                                        }}
                                                        className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-700 hover:bg-amber-100 flex items-center gap-1 text-[10px] font-medium"
                                                      >
                                                        <FiRotateCcw
                                                          size={11}
                                                        />
                                                        <span>Revert</span>
                                                      </button>
                                                    </Tooltip>
                                                  )}
                                                {!(
                                                  (item.sendLayoutApproval &&
                                                    itemStatus === "PENDING") ||
                                                  (itemStatus === "APPROVED" &&
                                                    !item.isConverted)
                                                ) && (
                                                  <span className="text-[10px] text-gray-400 italic">
                                                    —
                                                  </span>
                                                )}
                                              </div>
                                            </td>
                                          )}
                                          <td className="py-1.5 px-2 text-left text-orange-700">
                                            {item?.approvalStatus?.remarks ||
                                              "-"}
                                          </td>
                                        </tr>
                                      );
                                    })
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
        <div className="shrink-0 mt-1 bg-white border-t border-gray-200">
          <Pagination />
        </div>
      </div>
    </>
  );
};

export default EnquiryReport;
