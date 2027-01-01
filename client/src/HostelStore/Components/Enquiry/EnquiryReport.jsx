import { useEffect, useState } from "react";
import { Loader } from "../../../Basic/components";
import { getDateFromDateTimeToDisplay } from "../../../Utils/helper";
import secureLocalStorage from "react-secure-storage";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { Tooltip } from "@mui/material";
import { useDispatch } from "react-redux";
import EnquiryApi, {
  useGetEnquiryQuery,
  useSendLayoutApprovalMutation,
} from "../../../redux/uniformService/EnquiryService";
import { useAddApprovalStausMutation } from "../../../redux/uniformService/PoServices";
import { ApprovalBadge } from "../../../Utils/ApprovalHelper";
import Modal from "../../../UiComponents/Modal";
import { FiCheck, FiEye, FiSend, FiX } from "react-icons/fi";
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

  const [dataPerPage] = useState("10");
  const [serachDocNo, setSerachDocNo] = useState("");
  const [searchDocDate, setSearchDocDate] = useState("");
  const [searchCustomer, setSearchCustomer] = useState("");
  const [searchOrderNo, setSearchOrderNo] = useState("");
  const [searchOrderDate, setSearchOrderDate] = useState("");

  const [totalCount, setTotalCount] = useState(0);
  const [currentPageNumber, setCurrentPageNumber] = useState(1);
  const [approvalModal, setApprovalModal] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [actionType, setActionType] = useState("");
  const [remarks, setRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [layoutInfoModal, setLayoutInfoModal] = useState(false);
  const [selectedLayoutInfo, setSelectedLayoutInfo] = useState(null);

  const dispatch = useDispatch();
  const [addApprovalStatus] = useAddApprovalStausMutation();
  const [sendLayoutApproval] = useSendLayoutApprovalMutation();

  const searchFields = {
    serachDocNo,
    searchDocDate,
    searchCustomer,
    searchOrderNo,
    searchOrderDate,
  };

  useEffect(() => {
    setCurrentPageNumber(1);
  }, [
    serachDocNo,
    searchDocDate,
    searchCustomer,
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
    if (allData?.totalCount) {
      setTotalCount(allData?.totalCount);
    }
  }, [allData, isLoading, isFetching]);

  const isLoadingIndicator = isLoading || isFetching;

  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math?.ceil(allData?.data?.length / itemsPerPage);
  const indexOfLastItem = currentPage * parseInt(10);
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const Pagination = () => {
    return (
      <div className="h-10 w-full flex flex-col sm:flex-row justify-between items-center p-2 bg-white border-t border-gray-200 ">
        <div className="text-sm text-gray-600 mb-2 sm:mb-0">
          Showing {indexOfFirstItem + 1} to{" "}
          {Math.min(indexOfLastItem, allData?.data?.length)} of{" "}
          {allData?.length} entries
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`px-3 py-1 rounded-md ${
              currentPage === 1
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
            } else if (currentPage <= 3) {
              pageNum = i + 1;
            } else if (currentPage >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = currentPage - 2 + i;
            }

            return (
              <button
                key={pageNum}
                onClick={() => handlePageChange(pageNum)}
                className={`px-3 py-1 rounded-md ${
                  currentPage === pageNum
                    ? "bg-indigo-800 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          {totalPages > 5 && currentPage < totalPages - 2 && (
            <span className="px-3 py-1">...</span>
          )}

          {totalPages > 5 && currentPage < totalPages - 2 && (
            <button
              onClick={() => handlePageChange(totalPages)}
              className={`px-3 py-1 rounded-md ${
                currentPage === totalPages
                  ? "bg-indigo-800 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {totalPages}
            </button>
          )}

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`px-3 py-1 rounded-md ${
              currentPage === totalPages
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

  const handleApprovalAction = (enquiry, type) => {
    setSelectedEnquiry(enquiry);
    setActionType(type);
    setRemarks("");
    setApprovalModal(true);
  };

  const handleConfirmAction = async () => {
    if (actionType === "REJECT" && !remarks.trim()) {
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
        remarks: remarks || null,
        actionType,
        referenceId: selectedEnquiry.id,
        referencePage: "ENQUIRY",
        recordData: {},
      }).unwrap();

      if (result.statusCode === 0) {
        dispatch(EnquiryApi.util.invalidateTags(["enquiry"]));
        Swal.fire({
          icon: "success",
          title: "Success",
          text: result.message
            ? result.message
            : actionType === "APPROVE"
              ? "Layout Approved!"
              : "Layout Rejected!",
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

  const handleSendLayout = async (enquiry) => {
    const confirm = await Swal.fire({
      icon: "question",
      title: "Send Layout for Approval?",
      text: `Send ${enquiry.docId} for Layout Approval?`,
      showCancelButton: true,
      confirmButtonText: "Yes, Send Layout",
      cancelButtonText: "Cancel",
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await sendLayoutApproval({
        id: enquiry.id,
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
        widthClass="w-[420px]"
      >
        <div className="space-y-4">
          <h2
            className={`text-base font-semibold ${
              actionType === "APPROVE" ? "text-green-700" : "text-red-700"
            }`}
          >
            {actionType === "APPROVE" ? "✅ Approve Layout" : "❌ Reject Layout"}
          </h2>

          <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Enquiry No</span>
              <span className="font-medium text-gray-800">
                {selectedEnquiry?.docId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Customer</span>
              <span className="font-medium text-gray-800">
                {selectedEnquiry?.customer?.name}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Current Approval</span>
              <ApprovalBadge approvalStatus={selectedEnquiry?.approvalStatus} />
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
      <Modal
        isOpen={layoutInfoModal}
        onClose={() => setLayoutInfoModal(false)}
        widthClass="w-[420px]"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-base font-semibold text-slate-800">
              Layout Approval Details
            </h2>
            <ApprovalBadge
              approvalStatus={selectedLayoutInfo?.approvalStatus}
            />
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2.5 text-xs space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Enquiry No</span>
              <span className="font-medium text-gray-800">
                {selectedLayoutInfo?.docId || "-"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Customer</span>
              <span className="font-medium text-gray-800">
                {selectedLayoutInfo?.customer?.name || "-"}
              </span>
            </div>
            <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
              <span className="text-gray-500">Sent By</span>
              <span className="font-medium text-gray-800">
                {selectedLayoutInfo?.sendLayoutBy?.username || "-"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Sent Date</span>
              <span className="font-medium text-gray-800">
                {selectedLayoutInfo?.sendLayoutAt
                  ? getDateFromDateTimeToDisplay(
                      selectedLayoutInfo.sendLayoutAt,
                    )
                  : "-"}
              </span>
            </div>

            {selectedLayoutInfo?.approvalStatus?.status === "APPROVED" && (
              <>
                <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                  <span className="text-gray-500">Approved By</span>
                  <span className="font-medium text-green-700">
                    {selectedLayoutInfo?.approvalStatus?.approvedBy || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Approved Date</span>
                  <span className="font-medium text-green-700">
                    {selectedLayoutInfo?.approvalStatus?.approvedAt
                      ? getDateFromDateTimeToDisplay(
                          selectedLayoutInfo.approvalStatus.approvedAt,
                        )
                      : "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Days Taken</span>
                  <span className="font-medium text-green-700">
                    {getDaysTaken(
                      selectedLayoutInfo?.sendLayoutAt,
                      selectedLayoutInfo?.approvalStatus?.approvedAt,
                    )}
                  </span>
                </div>
              </>
            )}

            {selectedLayoutInfo?.approvalStatus?.status === "REJECTED" && (
              <>
                <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                  <span className="text-gray-500">Rejected By</span>
                  <span className="font-medium text-red-700">
                    {selectedLayoutInfo?.approvalStatus?.rejectedBy || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Rejected Date</span>
                  <span className="font-medium text-red-700">
                    {selectedLayoutInfo?.approvalStatus?.rejectedAt
                      ? getDateFromDateTimeToDisplay(
                          selectedLayoutInfo.approvalStatus.rejectedAt,
                        )
                      : "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Days Taken</span>
                  <span className="font-medium text-red-700">
                    {getDaysTaken(
                      selectedLayoutInfo?.sendLayoutAt,
                      selectedLayoutInfo?.approvalStatus?.rejectedAt,
                    )}
                  </span>
                </div>
              </>
            )}

            {selectedLayoutInfo?.approvalStatus?.remarks && (
              <div className="border-t border-gray-200 pt-2 flex justify-between items-start gap-4">
                <span className="text-gray-500">Remarks</span>
                <span className="font-medium text-orange-700 text-right">
                  {selectedLayoutInfo.approvalStatus.remarks}
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setLayoutInfoModal(false)}
              className="px-4 py-1.5 text-xs rounded bg-slate-700 text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
      <div className="flex flex-col w-full h-[78Vh] overflow-auto">
      <div className="h-[100vh] rounded-lg bg-[#F1F1F0] shadow-sm">
        <div className="h-[68vh]">
          <table className="">
            <thead className="bg-gray-200 text-gray-800 ">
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
                <th className=" px-3 font-medium text-[13px] text-gray-900 text-center w-36">
                  <div>Order No</div>
                </th>
                <th className=" px-3 font-medium text-[13px] text-gray-900 text-center w-32">
                  <div>Order Date</div>
                </th>
                <th
                  className="px-3 w-44 min-w-[176px] font-medium text-[13px] text-gray-900 text-center"
                  rowSpan={2}
                >
                  <div>Layout Status</div>
                </th>
                {canApprove && (
                  <th
                    className="px-3 w-32 min-w-[128px] font-medium text-[13px] text-gray-900 text-center"
                    rowSpan={2}
                  >
                    <div>Approval Actions</div>
                  </th>
                )}
                <th
                  className="px-3 w-36 min-w-[144px] font-medium text-[13px] text-gray-900 text-center"
                  rowSpan={2}
                >
                  <div>Remarks</div>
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
                <th className=" px-1 font-medium text-[13px] text-gray-900 text-center w-36">
                  <input
                    type="text"
                    className="text-black h-5 w-full px-1 focus:outline-none border border-gray-400 rounded-md"
                    placeholder="Search"
                    value={searchOrderNo}
                    onChange={(e) => {
                      setSearchOrderNo(e.target.value);
                    }}
                  />
                </th>
                <th className=" px-1 font-medium text-[13px] text-gray-900 text-center w-32">
                  <input
                    type="text"
                    className="text-black h-5 w-full px-1 focus:outline-none border border-gray-400 rounded-md"
                    placeholder="Search"
                    value={searchOrderDate}
                    onChange={(e) => {
                      setSearchOrderDate(e.target.value);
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
                  return (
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
                      <td className="text-center ">{index + 1}</td>
                      <td className="py-1.5 text-center">{dataObj.docId} </td>
                      <td className="py-1.5 text-left">
                        {getDateFromDateTimeToDisplay(dataObj.docDate)}
                      </td>
                      <td className="py-1.5 text-left">
                        {" "}
                        {dataObj?.customer?.name}
                      </td>
                      <td className="py-1.5 text-center">
                        {dataObj.orderDocId || "-"}
                      </td>
                      <td className="py-1.5 text-left">
                        {dataObj.orderDocDate
                          ? getDateFromDateTimeToDisplay(dataObj.orderDocDate)
                          : "-"}
                      </td>
                      <td className="py-1.5 px-2 w-44 min-w-[176px] text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-[110px] flex items-center justify-center">
                            {(!dataObj.sendLayoutApproval ||
                              dataObj?.approvalStatus?.status ===
                                "REJECTED") && (
                              <Tooltip title="Send Layout" arrow>
                                <button
                                  className="w-full text-indigo-600 flex items-center justify-center px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded text-[11px] font-medium gap-1 whitespace-nowrap"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSendLayout(dataObj);
                                  }}
                                >
                                  <FiSend size={12} />
                                  <span>Send Layout</span>
                                </button>
                              </Tooltip>
                            )}
                            {dataObj.sendLayoutApproval &&
                              dataObj?.approvalStatus?.status !==
                                "REJECTED" && (
                                <ApprovalBadge
                                  approvalStatus={dataObj?.approvalStatus}
                                />
                              )}
                          </div>
                          <div className="w-6 flex items-center justify-center">
                            {dataObj.sendLayoutApproval ? (
                              <Tooltip title="View Layout Details" arrow>
                                <button
                                  className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-indigo-700 rounded bg-slate-100 hover:bg-slate-200 transition"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedLayoutInfo(dataObj);
                                    setLayoutInfoModal(true);
                                  }}
                                >
                                  <FiEye size={13} />
                                </button>
                              </Tooltip>
                            ) : (
                              <span className="w-6 h-6 inline-block" />
                            )}
                          </div>
                        </div>
                      </td>
                      {canApprove && (
                        <td className="px-2 py-1 w-32 min-w-[128px]">
                          <div className="flex items-center justify-center gap-1.5">
                            {dataObj.sendLayoutApproval &&
                              dataObj?.approvalStatus?.status === "PENDING" && (
                                <>
                                  <Tooltip title="Approve" arrow>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleApprovalAction(
                                          dataObj,
                                          "APPROVE",
                                        );
                                      }}
                                      className="p-1.5 rounded-md bg-green-200 text-green-700 hover:bg-green-300 transition"
                                    >
                                      <FiCheck size={16} />
                                    </button>
                                  </Tooltip>
                                  <Tooltip title="Reject" arrow>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleApprovalAction(dataObj, "REJECT");
                                      }}
                                      className="p-1.5 rounded-md bg-red-200 text-red-700 hover:bg-red-300 transition"
                                    >
                                      <FiX size={16} />
                                    </button>
                                  </Tooltip>
                                </>
                              )}
                            {(!dataObj.sendLayoutApproval ||
                              dataObj?.approvalStatus?.status !==
                                "PENDING") && (
                              <span className="text-[10px] text-gray-400 italic">
                                —
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="px-2 py-1 w-36 min-w-[144px]">
                        <div className="flex items-center justify-center gap-1.5 text-orange-700">
                          {dataObj?.approvalStatus?.remarks || "-"}
                        </div>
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
                                    dataObj.childRecord > 0
                                      ? "Cannot Delete. Child Record Exists"
                                      : "Delete"
                                  }
                                  arrow
                                >
                                  <button
                                    className={`flex items-center gap-1 px-1 rounded transition ${
                                      dataObj.childRecord > 0
                                        ? "bg-red-50 text-red-500 opacity-40 cursor-not-allowed"
                                        : "bg-red-50 text-red-800 hover:bg-red-100"
                                    }`}
                                    onClick={() => onDelete(dataObj.id)}
                                    disabled={dataObj.childRecord > 0}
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
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
        <div className="h-[10vh]">
          <Pagination />
        </div>
      </div>
    </div>
    </>
  );
};

export default EnquiryReport;
