import { useSelector } from "react-redux";
import { getCommonParams } from "../../../Utils/helper";
import { useGetUserByIdQuery } from "../../../redux/services/UsersMasterService";
import { useDeleteEnquiryMutation } from "../../../redux/uniformService/EnquiryService";
import { useGetPartyQuery } from "../../../redux/services/PartyMasterService.js";
import { useGetStyleItemMasterQuery } from "../../../redux/services/StyleItemMasterService.js";
import { useGetBranchByIdQuery } from "../../../redux/services/BranchMasterService.js";
import { useEffect, useMemo, useState } from "react";
import { FaDownload, FaFileExcel, FaPlus } from "react-icons/fa";
import EnquiryReport from "./EnquiryReport.jsx";
import EnquiryForm from "./EnquiryForm.jsx";
import EnquiryImportModal, {
  downloadEnquiryTemplate,
} from "./EnquiryImportModal.jsx";
import Swal from "sweetalert2";
import { useIsApprover } from "../../../CustomHooks/userIsApprover.js";
import { invalidateItems } from "../../../redux/Dispatch/ItemsInvalidateTags.js";

const index = () => {
  const [showForm, setShowForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [id, setId] = useState("");
  const [readOnly, setReadOnly] = useState(false);

  const openTabs = useSelector((state) => state.openTabs);
  const previewEnquiryId = useMemo(
    () => openTabs.tabs.find((i) => i.name === "ENQUIRY")?.previewId,
    [openTabs],
  );

  const { branchId, companyId, finYearId, userId } = getCommonParams();
  const params = {
    branchId,
    companyId,
    finYearId,
  };

  const { data: userData } = useGetUserByIdQuery(userId);
  const { canApprove } = useIsApprover("ENQUIRY", userData?.data?.id);

  const handleView = (enquiryId) => {
    setId(enquiryId);
    setShowForm(true);
    setReadOnly(true);
  };

  const handleEdit = (enquiryId) => {
    setId(enquiryId);
    setShowForm(true);
    setReadOnly(false);
  };

  const [removeData] = useDeleteEnquiryMutation();
  const handleDelete = async (id) => {
    setId(id);
    if (id) {
      if (!window.confirm("Are you sure to delete...?")) {
        return;
      }

      try {
        let deldata = await removeData(id).unwrap();
        invalidateItems();
        if (deldata?.statusCode == 1) {
          Swal.fire({
            icon: "error",
            title: "Child record Exists",
            text: deldata.data?.message || "Data cannot be deleted!",
          });
          return;
        }
        setId("");
        Swal.fire({
          title: "Deleted Successfully",
          icon: "success",
          timer: 1000,
        });
        setShowForm(false);
      } catch (error) {
        Swal.fire({
          icon: "error",
          title: "Submission error",
          text: error.data?.message || "Something went wrong!",
        });
        setShowForm(false);
      }
    }
  };

  useEffect(() => {
    if (!previewEnquiryId) return;
    setId(previewEnquiryId);
    setShowForm(true);
  }, [previewEnquiryId]);

  const onNew = () => {
    setId("");
    setReadOnly(false);
  };

  const { data: customerList } = useGetPartyQuery({ params: { ...params } });
  const { data: styleItemList } = useGetStyleItemMasterQuery({
    params: { ...params },
  });
  const { data: branchData } = useGetBranchByIdQuery(branchId, {
    skip: !branchId,
  });

  return (
    <>
      <div
        className="p-1 bg-[#F1F1F0] h-[85%]"
        style={{ display: showForm ? "none" : "block" }}
      >
        <div className="flex flex-col sm:flex-row justify-between bg-white py-1 px-1 items-start sm:items-center mb-4 gap-x-4 rounded-tl-lg rounded-tr-lg shadow-sm border border-gray-200">
          <div>
            <h1 className="text-lg font-bold text-gray-800">Enquiry Report</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="hover:bg-blue-700 bg-white border border-blue-700 hover:text-white text-blue-800 py-1 rounded-md flex items-center gap-1.5 text-xs px-2"
              onClick={downloadEnquiryTemplate}
            >
              <FaDownload /> Download Template
            </button>
            <button
              className="hover:bg-emerald-700 bg-white border border-emerald-700 hover:text-white text-emerald-800 py-1 rounded-md flex items-center gap-1.5 text-xs px-2"
              onClick={() => setShowImportModal(true)}
            >
              <FaFileExcel /> Import Excel
            </button>
            <button
              className="hover:bg-green-700 bg-white border border-green-700 hover:text-white text-green-800 py-1 rounded-md flex items-center gap-2 text-xs px-2"
              onClick={() => {
                setShowForm(true);
                onNew();
              }}
            >
              <FaPlus /> Create New
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <EnquiryReport
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
            itemsPerPage={10}
            userData={userData?.data}
            canApprove={canApprove}
          />
        </div>
      </div>

      {showForm && (
        <div className="h-[93vh] overflow-y-hidden">
          <EnquiryForm
            readOnly={readOnly}
            setReadOnly={setReadOnly}
            id={id}
            setId={setId}
            onClose={() => {
              setShowForm(false);
              setReadOnly((prev) => !prev);
            }}
            setShowForm={setShowForm}
            customerList={customerList}
            userData={userData?.data}
            branchData={branchData}
            canApprove={canApprove}
          />
        </div>
      )}
      {showImportModal && (
        <EnquiryImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          customerList={customerList}
          styleItemList={styleItemList}
        />
      )}
    </>
  );
};

export default index;
