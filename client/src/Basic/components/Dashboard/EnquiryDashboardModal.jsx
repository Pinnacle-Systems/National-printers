import React, { useEffect, useState } from "react";
import {
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaStepBackward,
  FaStepForward,
  FaSearch,
} from "react-icons/fa";
import { RotateCcw } from "lucide-react";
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
  searchBuyer: "",
  searchStatus: "",
};

const STATUS_OPTIONS = [
  "APPROVED",
  "PARTIALLY APPROVED",
  "PENDING",
  "REJECTED",
  "NOT SUBMITTED FOR APPROVAL",
];

const PAGE_SIZE = 20;

const Pagination = ({ page, total, setPage }) => (
  <div className="flex justify-end items-center mt-2 space-x-2 text-[11px] shrink-0">
    <button
      onClick={() => setPage(1)}
      disabled={page === 1}
      className={`p-1.5 rounded-md ${
        page === 1
          ? "text-gray-400 cursor-not-allowed"
          : "text-blue-600 hover:bg-gray-200"
      }`}
    >
      <FaStepBackward size={14} />
    </button>
    <button
      onClick={() => setPage((p) => Math.max(p - 1, 1))}
      disabled={page === 1}
      className={`p-1.5 rounded-md ${
        page === 1
          ? "text-gray-400 cursor-not-allowed"
          : "text-blue-600 hover:bg-gray-200"
      }`}
    >
      <FaChevronLeft size={14} />
    </button>
    <span className="text-xs font-semibold px-3">
      Page {page} of {total || 1}
    </span>
    <button
      onClick={() => setPage((p) => Math.min(p + 1, total))}
      disabled={page === total || !total}
      className={`p-1.5 rounded-md ${
        page === total || !total
          ? "text-gray-400 cursor-not-allowed"
          : "text-blue-600 hover:bg-gray-200"
      }`}
    >
      <FaChevronRight size={14} />
    </button>
    <button
      onClick={() => setPage(total)}
      disabled={page === total || !total}
      className={`p-1.5 rounded-md ${
        page === total || !total
          ? "text-gray-400 cursor-not-allowed"
          : "text-blue-600 hover:bg-gray-200"
      }`}
    >
      <FaStepForward size={14} />
    </button>
  </div>
);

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
  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1;
  const hasActiveFilters = Object.values(filters).some((v) => v.trim() !== "");

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const getRowBg = (statusLabel) => {
    if (statusLabel === "APPROVED") return "bg-green-50";
    if (statusLabel === "REJECTED") return "bg-red-50";
    if (statusLabel === "PENDING") return "bg-yellow-50";
    if (statusLabel === "PARTIALLY APPROVED") return "bg-blue-50";
    return "bg-white even:bg-gray-100";
  };

  const getBadgeClass = (statusLabel) => {
    if (statusLabel === "APPROVED") {
      return "bg-green-100 text-green-800 border border-green-300";
    }
    if (statusLabel === "REJECTED") {
      return "bg-red-100 text-red-800 border border-red-300";
    }
    if (statusLabel === "PENDING") {
      return "bg-yellow-100 text-yellow-800 border border-yellow-300";
    }
    if (statusLabel === "PARTIALLY APPROVED") {
      return "bg-blue-100 text-blue-800 border border-blue-300";
    }
    return "bg-gray-100 text-gray-700 border border-gray-300";
  };

  const searchInputs = [
    { key: "searchDocId", placeholder: "Search enquiryNo..." },
    { key: "searchDocDate", placeholder: "Search enquiryDate..." },
    { key: "searchCustomer", placeholder: "Search customer..." },
    { key: "searchBuyer", placeholder: "Search buyerName..." },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[9999] flex justify-center items-center p-3">
      <div className="bg-white w-[1280px] max-w-[95vw] h-[630px] max-h-[90vh] p-4 rounded-xl relative flex flex-col">
        {/* HEADER */}
        <div className="flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-bold uppercase text-sm">
              {cardTitle} – <span className="text-blue-600">{totalCount}</span>
            </h2>
            <span
              className={`text-[11px] text-gray-400 ${
                isFetching && !isLoading ? "visible" : "invisible"
              }`}
            >
              Updating...
            </span>
          </div>

          <div className="flex gap-2 items-center">
            <div className="bg-gray-300 rounded-lg shadow-2xl flex gap-x-2 gap-1 p-1.5 flex-wrap items-center">
              <select
                value={filters.searchStatus}
                onChange={(e) =>
                  handleFilterChange("searchStatus", e.target.value)
                }
                className="px-2 py-1 text-xs border-2 rounded-md border-blue-600 bg-white w-60"
              >
                <option value="">ALL STATUSES</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                disabled={!hasActiveFilters}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white border border-gray-400 text-gray-700 hover:bg-gray-100 ${
                  hasActiveFilters ? "visible" : "invisible pointer-events-none"
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                Clear
              </button>
            </div>
            <button
              type="button"
              className="text-red-600 hover:text-red-800 p-1"
              onClick={onClose}
              aria-label="Close modal"
            >
              <FaTimes size={18} />
            </button>
          </div>
        </div>

        {/* RECORD COUNT */}
        <div className="flex gap-6 mt-0.5 flex-wrap items-center shrink-0">
          <p className="text-xs font-semibold text-gray-600">
            Total Records: <span className="text-blue-600">{totalCount}</span>
          </p>
        </div>

        {/* SEARCH BAR */}
        <div className="flex justify-between items-start mt-2 shrink-0">
          <div className="flex gap-x-4 mb-3 flex-wrap gap-y-2">
            {searchInputs.map((item) => (
              <div key={item.key} className="relative w-44">
                <input
                  type="text"
                  placeholder={item.placeholder}
                  value={filters[item.key]}
                  onChange={(e) => handleFilterChange(item.key, e.target.value)}
                  className="w-full h-6 p-1 pl-8 text-gray-900 text-[11px] border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-sm"
                />
                <FaSearch className="absolute left-2 top-1.5 text-gray-500 text-xs" />
              </div>
            ))}
          </div>
        </div>

        {/* TABLE */}
        <div
          className="flex-1 min-h-0 overflow-x-auto overflow-y-auto border border-gray-300"
          style={{
            border: "1px solid gray",
            borderRadius: "16px",
          }}
        >
          <table className="w-full min-w-[1100px] border-collapse text-[11px] table-fixed">
            <thead className="bg-gray-100 text-gray-800 sticky top-0 tracking-wider z-10">
              <tr>
                <th className="border p-1 text-center w-12">S.No</th>
                <th className="border p-1 text-center w-28">Enquiry No</th>
                <th className="border p-1 text-center w-20">Enquiry Date</th>
                <th className="border p-1 text-center w-80">Customer</th>
                <th className="border p-1 text-center w-80">Buyer</th>
                <th className="border p-1 text-center w-52">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-10 text-gray-400 text-xs"
                  >
                    Loading...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-10 text-gray-500 text-xs"
                  >
                    No data found
                  </td>
                </tr>
              ) : (
                rows.map((enq, i) => (
                  <tr
                    key={enq.id}
                    className={`text-gray-800 ${getRowBg(
                      enq.statusLabel,
                    )} hover:bg-blue-50 transition-colors`}
                  >
                    <td className="border p-1 text-center text-gray-500 overflow-hidden">
                      <CellText
                        value={String((page - 1) * PAGE_SIZE + i + 1)}
                      />
                    </td>
                    <td className="border p-1 pl-2 font-medium overflow-hidden">
                      <CellText value={enq.docId} />
                    </td>
                    <td className="border p-1 text-center overflow-hidden">
                      <CellText value={enq.docDate} />
                    </td>
                    <td className="border p-1 pl-2 overflow-hidden">
                      <CellText value={enq.customerName} />
                    </td>
                    <td className="border p-1 pl-2 overflow-hidden">
                      <CellText value={enq.buyerName} />
                    </td>
                    <td className="border p-1 text-center overflow-hidden">
                      <Tooltip title={enq.statusLabel} arrow placement="top">
                        <span
                          className={`inline-block max-w-full truncate px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${getBadgeClass(
                            enq.statusLabel,
                          )}`}
                        >
                          {enq.statusLabel}
                        </span>
                      </Tooltip>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} total={totalPages} setPage={setPage} />
      </div>
    </div>
  );
}
