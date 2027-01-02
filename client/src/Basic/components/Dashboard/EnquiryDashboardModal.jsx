import React, { useEffect, useState } from "react";
import { X, Search, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { Tooltip } from "@mui/material";
import { useGetEnquiryDashboardDetailsQuery } from "../../../redux/uniformService/EnquiryService";

const CellText = ({ value, className = "" }) => {
  const display = value || "-";
  if (display === "-") {
    return <span className={`block truncate ${className}`}>-</span>;
  }
  return (
    <Tooltip title={display} arrow placement="top">
      <span className={`block truncate ${className}`}>{display}</span>
    </Tooltip>
  );
};

const INITIAL_FILTERS = {
  searchDocId: "",
  searchDocDate: "",
  searchCustomer: "",
  searchItem: "",
  searchSentDate: "",
  searchSentBy: "",
  searchStatus: "",
  searchApprovedBy: "",
  searchApprovedDate: "",
  searchDays: "",
  searchOrderNo: "",
  searchOrderDate: "",
};

const PAGE_SIZE = 20;

export default function EnquiryDashboardModal({
  isOpen,
  onClose,
  cardType,
  cardTitle,
  branchId,
}) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setFilters(INITIAL_FILTERS);
    setDebouncedFilters(INITIAL_FILTERS);
    setPage(1);
  }, [cardType, isOpen]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const { data, isLoading, isFetching } = useGetEnquiryDashboardDetailsQuery(
    {
      params: {
        branchId,
        type: cardType,
        page,
        limit: PAGE_SIZE,
        ...debouncedFilters,
      },
    },
    { skip: !isOpen || !cardType },
  );

  if (!isOpen) return null;

  const rows = data?.data || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasActiveFilters = Object.values(filters).some((v) => v.trim() !== "");

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const columns = [
    { key: "searchDocId", label: "Enquiry No", width: 110 },
    { key: "searchDocDate", label: "Enquiry Date", width: 88 },
    { key: "searchCustomer", label: "Customer", width: 135 },
    { key: "searchItem", label: "Items", width: 155 },
    { key: "searchSentDate", label: "Sent Date", width: 88 },
    { key: "searchSentBy", label: "Sent User", width: 95 },
    { key: "searchStatus", label: "Status", width: 86 },
    { key: "searchApprovedBy", label: "Approved / Rejected By", width: 128 },
    {
      key: "searchApprovedDate",
      label: "Approved / Rejected Date",
      width: 132,
    },
    { key: "searchDays", label: "Days", width: 60 },
    { key: "searchOrderNo", label: "Order No", width: 110 },
    { key: "searchOrderDate", label: "Order Date", width: 88 },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-[85vw] h-[78vh] flex flex-col overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-gray-200 flex items-center justify-between bg-gray-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-gray-800">{cardTitle}</h3>
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-100 text-indigo-700">
              {totalCount} {totalCount === 1 ? "Enquiry" : "Enquiries"}
            </span>
            {isFetching && !isLoading && (
              <span className="text-[11px] text-gray-500">Updating...</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-100"
              >
                <RotateCcw className="w-3 h-3" />
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-200"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Table Container */}
        <div className="flex-1 min-h-0 overflow-auto overscroll-contain bg-white [scrollbar-gutter:stable]">
          <table className="w-max min-w-full table-fixed border-separate border-spacing-0 text-[11px]">
            <colgroup>
              <col style={{ width: "42px" }} />
              {columns.map((col) => (
                <col key={col.key} style={{ width: `${col.width}px` }} />
              ))}
            </colgroup>
            <thead className="bg-gray-100 text-gray-800 sticky top-0 z-10">
              <tr>
                <th className="border-t border-b border-r border-l border-gray-200 bg-gray-100 px-1.5 py-1.5 text-center font-semibold">
                  S.No
                </th>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className="border-t border-b border-r border-gray-200 bg-gray-100 px-1.5 py-1.5 text-center font-semibold truncate"
                    title={col.label}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
              <tr className="bg-gray-50">
                <th className="border-b border-r border-l border-gray-200 bg-gray-50 px-1 py-1 text-center text-gray-400">
                  #
                </th>
                {columns.map((col) => (
                  <th
                    key={`${col.key}-search`}
                    className="border-b border-r border-gray-200 bg-gray-50 px-1 py-1 font-normal"
                  >
                    <div className="relative flex items-center">
                      <Search className="w-2.5 h-2.5 text-gray-400 absolute left-1.5 pointer-events-none" />
                      <input
                        type="text"
                        value={filters[col.key]}
                        onChange={(e) =>
                          handleFilterChange(col.key, e.target.value)
                        }
                        placeholder="Search"
                        className="w-full pl-5 pr-1 py-0.5 text-[10px] bg-white border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="border-b border-r border-l border-gray-200 text-center py-10 text-gray-500 text-xs"
                  >
                    Loading enquiry details...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="border-b border-r border-l border-gray-200 text-center py-10 text-gray-500 text-xs"
                  >
                    No matching enquiries found.
                  </td>
                </tr>
              ) : (
                rows.map((enq, idx) => {
                  const items = enq.items?.length ? enq.items : ["-"];
                  const span = items.length;
                  const serialNo = (page - 1) * PAGE_SIZE + idx + 1;
                  const rowBg =
                    enq.approvalStatus === "APPROVED"
                      ? "bg-green-50"
                      : enq.approvalStatus === "REJECTED"
                        ? "bg-red-50"
                        : enq.approvalStatus === "PENDING" ||
                            enq.approvalStatus === "NOTAPPROVED"
                          ? "bg-yellow-50"
                          : idx % 2 === 0
                            ? "bg-white"
                            : "bg-slate-50/70";

                  return items.map((itemName, itemIdx) => (
                    <tr
                      key={`${enq.id}-${itemIdx}`}
                      className={rowBg}
                    >
                      {itemIdx === 0 && (
                        <>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-l border-gray-200 px-1.5 py-1 text-center align-middle font-medium text-gray-600 overflow-hidden"
                          >
                            <CellText value={String(serialNo)} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle font-semibold text-gray-800 overflow-hidden"
                          >
                            <CellText value={enq.docId} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-700 overflow-hidden"
                          >
                            <CellText value={enq.docDate} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-800 overflow-hidden"
                          >
                            <CellText value={enq.customerName} />
                          </td>
                        </>
                      )}

                      <td className="border-b border-r border-gray-200 px-1.5 py-1 text-gray-700 overflow-hidden">
                        <CellText value={itemName} />
                      </td>

                      {itemIdx === 0 && (
                        <>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-700 overflow-hidden"
                          >
                            <CellText value={enq.sendLayoutDate} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-700 overflow-hidden"
                          >
                            <CellText value={enq.sendLayoutBy} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-center overflow-hidden"
                          >
                            <Tooltip
                              title={enq.statusLabel || "Not Sent"}
                              arrow
                              placement="top"
                            >
                              <span
                                className={`inline-block max-w-full truncate px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${
                                  enq.approvalStatus === "APPROVED"
                                    ? "bg-green-100 text-green-800 border border-green-300"
                                    : enq.approvalStatus === "REJECTED"
                                      ? "bg-red-100 text-red-800 border border-red-300"
                                      : enq.approvalStatus === "PENDING" ||
                                          enq.approvalStatus === "NOTAPPROVED"
                                        ? "bg-yellow-100 text-yellow-800 border border-yellow-300"
                                        : "bg-gray-100 text-gray-700 border border-gray-300"
                                }`}
                              >
                                {enq.statusLabel || "Not Sent"}
                              </span>
                            </Tooltip>
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-700 overflow-hidden"
                          >
                            <CellText value={enq.approvedBy} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-700 overflow-hidden"
                          >
                            <CellText value={enq.approvedDate} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-center font-medium text-gray-800 overflow-hidden"
                          >
                            <CellText
                              value={
                                enq.approvedDays !== null &&
                                enq.approvedDays !== undefined
                                  ? `${enq.approvedDays}d`
                                  : "-"
                              }
                            />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle font-medium text-gray-800 overflow-hidden"
                          >
                            <CellText value={enq.orderDocId} />
                          </td>
                          <td
                            rowSpan={span}
                            className="border-b border-r border-gray-200 px-1.5 py-1 align-middle text-gray-700 overflow-hidden"
                          >
                            <CellText value={enq.orderDocDate} />
                          </td>
                        </>
                      )}
                    </tr>
                  ));
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-2 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-[11px] text-gray-600 shrink-0">
          <div>
            Showing{" "}
            <span className="font-semibold text-gray-800">
              {totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-gray-800">
              {Math.min(page * PAGE_SIZE, totalCount)}
            </span>{" "}
            of <span className="font-semibold text-gray-800">{totalCount}</span>{" "}
            entries
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="px-2 font-medium text-gray-700">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
