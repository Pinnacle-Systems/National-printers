import React, { useCallback, useEffect, useRef, useState } from "react";
import secureLocalStorage from "react-secure-storage";
import { toast } from "react-toastify";
import { Check, Power } from "lucide-react";
import Swal from "sweetalert2";

import {
  ToggleButton,
  ReusableTable,
  TextInputNew,
  TextInputNew1,
} from "../../../Inputs";
import { statusDropdown } from "../../../Utils/DropdownData";
import Modal from "../../../UiComponents/Modal";
import { useFormKeyboardNavigation } from "../../../CustomHooks/useFormKeyboardNavigation";
import { UserPermissions } from "../../../Utils/UserPermissions";
import {
  useAddCurrencyMutation,
  useDeleteCurrencyMutation,
  useGetCurrencyByIdQuery,
  useGetCurrencyQuery,
  useUpdateCurrencyMutation,
} from "../../../redux/services/CurrencyMasterService";

export default function Form({
  onSuccess,
  onClose,
  editId,
  deleteId,
  deleteLabel,
} = {}) {
  const [form, setForm] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [id, setId] = useState(editId || deleteId || "");

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [symbol, setSymbol] = useState("");
  const [exchangeRate, setExchangeRate] = useState("");
  const [active, setActive] = useState(true);
  const [searchValue, setSearchValue] = useState("");

  const { refs, handlers } = useFormKeyboardNavigation();
  const formRef = useRef(null);
  const childRecord = useRef(0);
  const { hasPermission } = UserPermissions();

  const params = {
    companyId: secureLocalStorage.getItem(
      sessionStorage.getItem("sessionId") + "userCompanyId",
    ),
  };

  const { data: allData } = useGetCurrencyQuery({
    params,
    searchParams: searchValue,
  });
  const {
    data: singleData,
    isFetching: isSingleFetching,
    isLoading: isSingleLoading,
  } = useGetCurrencyByIdQuery(id, { skip: !id });

  const [addData] = useAddCurrencyMutation();
  const [updateData] = useUpdateCurrencyMutation();
  const [removeData] = useDeleteCurrencyMutation();

  const syncFormWithDb = useCallback((data) => {
    setName(data?.name || "");
    setCode(data?.code || "");
    setSymbol(data?.symbol || "");
    setExchangeRate(
      data?.exchangeRate !== undefined && data?.exchangeRate !== null
        ? String(data.exchangeRate)
        : "",
    );
    setActive(data?.active ?? true);
    childRecord.current = data?.childRecord ? data.childRecord : 0;
  }, []);

  useEffect(() => {
    if (singleData?.data) {
      syncFormWithDb(singleData.data);
    }
  }, [isSingleFetching, isSingleLoading, id, syncFormWithDb, singleData]);

  const {
    firstInputRef: currencyNameRef,
    toggleButtonRef,
    saveCloseButtonRef,
    saveNewButtonRef,
  } = refs;

  useEffect(() => {
    if ((form || onSuccess) && currencyNameRef.current) {
      currencyNameRef.current.focus();
    }
  }, [form, onSuccess]);

  const handleSubmitCustom = async (callback, payload, text, nextProcess) => {
    try {
      const returnData = await callback(payload).unwrap();
      if (returnData.statusCode === 0) {
        if (onSuccess) {
          onSuccess(returnData?.data);
          return;
        }
        setId("");
        syncFormWithDb(undefined);
        if (nextProcess === "new") {
          syncFormWithDb(undefined);
        } else {
          setForm(false);
        }
        await Swal.fire({
          title: `${text} Successfully`,
          icon: "success",
        });
      } else {
        await Swal.fire({
          icon: "error",
          title: "Submission error",
          text: returnData?.message || "Something went wrong!",
        });
      }
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Submission error",
        text: error?.data?.message || "Something went wrong!",
      });
    }
  };

  const saveData = (nextProcess) => {
    if (!name.trim()) {
      Swal.fire({ text: "Currency Name is required", icon: "warning" });
      return;
    }

    const foundItem = allData?.data?.find(
      (item) =>
        item.id != id &&
        item.name?.toLowerCase() === name.trim().toLowerCase(),
    );
    if (foundItem) {
      Swal.fire({ text: "Currency Name already exists.", icon: "warning" });
      return;
    }

    const finalData = {
      name: name.trim(),
      code: code.trim() || null,
      symbol: symbol.trim() || null,
      exchangeRate: exchangeRate !== "" ? parseFloat(exchangeRate) : null,
      active,
      companyId: params.companyId,
      ...(id ? { id } : {}),
    };

    if (id && !window.confirm("Are you sure update the details ...?")) {
      return;
    }

    if (id) {
      handleSubmitCustom(updateData, finalData, "Updated", nextProcess);
    } else {
      handleSubmitCustom(addData, finalData, "Added", nextProcess);
    }
  };

  const deleteData = async (targetId) => {
    if (!targetId) return;
    if (!window.confirm("Are you sure to delete...?")) return;
    try {
      const deldata = await removeData(targetId).unwrap();
      if (deldata?.statusCode == 1) {
        await Swal.fire({
          icon: "error",
          title: "Submission error",
          text: deldata?.message || "Something went wrong!",
        });
        return;
      }
      setId("");
      await Swal.fire({ title: "Deleted Successfully", icon: "success" });
      setForm(false);
      syncFormWithDb(undefined);
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Submission error",
        text: error?.data?.message || "Something went wrong!",
      });
      setForm(false);
    }
  };

  const handleKeyDown = (event) => {
    const charCode = String.fromCharCode(event.which).toLowerCase();
    if ((event.ctrlKey || event.metaKey) && charCode === "s") {
      event.preventDefault();
      saveData("close");
    }
  };

  const onNew = () => {
    setId("");
    setReadOnly(false);
    setForm(true);
    setSearchValue("");
    syncFormWithDb(undefined);
  };

  const handleCreate = () => {
    hasPermission(() => {
      onNew();
    }, "create");
  };

  const handleView = (targetId) => {
    setId(targetId);
    setForm(true);
    setReadOnly(true);
  };

  const handleEdit = (targetId) => {
    setId(targetId);
    setForm(true);
    setReadOnly(false);
  };

  const ACTIVE = (
    <div className="bg-gradient-to-r from-green-200 to-green-500 inline-flex items-center justify-center rounded-full border-2 w-6 border-green-500 shadow-lg text-white hover:scale-110 transition-transform duration-300">
      <Power size={10} />
    </div>
  );
  const INACTIVE = (
    <div className="bg-gradient-to-r from-red-200 to-red-500 inline-flex items-center justify-center rounded-full border-2 w-6 border-red-500 shadow-lg text-white hover:scale-110 transition-transform duration-300">
      <Power size={10} />
    </div>
  );

  const columns = [
    {
      header: "S.No",
      accessor: (item, index) => index + 1,
      className: "font-medium text-gray-900 w-12 text-center",
    },
    {
      header: "Currency Name",
      accessor: (item) => item?.name || "-",
      className: "font-medium text-gray-900 text-left uppercase w-56",
    },
    {
      header: "Code",
      accessor: (item) => item?.code || "-",
      className: "font-medium text-gray-700 text-left uppercase w-28",
    },
    {
      header: "Symbol",
      accessor: (item) => item?.symbol || "-",
      className: "font-medium text-gray-700 text-center w-24",
    },
    {
      header: "Status",
      accessor: (item) => (item.active ? ACTIVE : INACTIVE),
      className: "font-medium text-gray-900 text-center uppercase w-16",
    },
  ];

  const formBody = (
    <div className="flex-1 p-3">
      <div
        className="bg-white p-3 rounded-md border border-gray-200 h-full space-y-3"
        ref={formRef}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <TextInputNew1
              name="Currency Name"
              type="text"
              value={name}
              setValue={setName}
              required={true}
              readOnly={readOnly}
              ref={currencyNameRef}
            />
          </div>
          <div>
            <TextInputNew1
              name="Code"
              type="text"
              value={code}
              setValue={setCode}
              readOnly={readOnly}
            />
          </div>
          <div>
            <TextInputNew
              name="Symbol"
              type="text"
              value={symbol}
              setValue={setSymbol}
              readOnly={readOnly}
            />
          </div>
          <div>
            <TextInputNew
              name="Exchange Rate"
              type="number"
              value={exchangeRate}
              setValue={setExchangeRate}
              readOnly={readOnly}
            />
          </div>
        </div>
        <ToggleButton
          name="Status"
          options={statusDropdown}
          value={active}
          setActive={setActive}
          required={true}
          readOnly={readOnly}
          ref={toggleButtonRef}
          onKeyDown={handlers.handleToggleKeyDown}
        />
      </div>
    </div>
  );

  if (deleteId) {
    const handleConfirmDelete = async () => {
      try {
        const res = await removeData(deleteId).unwrap();
        if (res?.statusCode === 1) {
          toast.error(res?.message || "Cannot delete Currency");
          return;
        }
        toast.success("Currency deleted successfully");
        onSuccess?.();
      } catch (err) {
        toast.error(err?.data?.message || "Failed to delete Currency");
      }
    };

    return (
      <div className="flex flex-col bg-gray-200 min-h-[220px]">
        <div className="border-b py-2 px-4 mx-3 flex mt-4 justify-between items-center sticky top-0 z-10 bg-white">
          <h2 className="text-lg px-2 py-0.5 font-semibold text-gray-800">
            Delete Currency
          </h2>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6 bg-white mx-3 mt-3 mb-3 rounded">
          <p className="text-sm text-gray-700 text-center">
            Are you sure you want to delete{" "}
            <span className="font-semibold">"{deleteLabel}"</span>?
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs border border-gray-400 text-gray-600 hover:bg-gray-100 rounded"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-4 py-1.5 text-xs bg-red-600 text-white hover:bg-red-700 rounded"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (onSuccess) {
    return (
      <div
        onKeyDown={handleKeyDown}
        className="h-full flex flex-col bg-gray-200"
      >
        <div className="border-b py-2 px-4 mx-3 flex mt-4 justify-between items-center sticky top-0 z-10 bg-white">
          <h2 className="text-lg px-2 py-0.5 font-semibold text-gray-800">
            {editId ? "Edit Currency" : "Add New Currency"}
          </h2>
          <button
            type="button"
            onClick={() => saveData("close")}
            ref={saveCloseButtonRef}
            onKeyDown={handlers.handleSaveCloseKeyDown(saveData)}
            className="px-3 py-1 hover:bg-blue-600 hover:text-white rounded text-blue-600 border border-blue-600 flex items-center gap-1 text-xs"
          >
            <Check size={14} />
            {editId ? "Update" : "Save"}
          </button>
        </div>
        {formBody}
      </div>
    );
  }

  return (
    <div onKeyDown={handleKeyDown} className="p-1">
      <div className="w-full flex bg-white p-1 justify-between items-center">
        <h5 className="text-lg font-bold text-gray-800">Currency Master</h5>
        <div className="flex items-center">
          <button
            onClick={handleCreate}
            className="bg-white border h-6 border-indigo-600 text-indigo-600 hover:bg-indigo-700 hover:text-white text-xs px-2 py-1 rounded-md shadow transition-colors duration-200 flex items-center gap-2"
          >
            + Add New Currency
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden mt-3">
        <ReusableTable
          columns={columns}
          data={allData?.data}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={deleteData}
          itemsPerPage={10}
        />
      </div>

      {form === true && (
        <Modal
          isOpen={form}
          form={form}
          widthClass={"w-[38%] h-[360px]"}
          onClose={() => {
            setForm(false);
            syncFormWithDb(undefined);
            setId("");
          }}
        >
          <div className="h-full flex flex-col bg-gray-200">
            <div className="border-b py-2 px-4 mx-3 flex mt-4 justify-between items-center sticky top-0 z-10 bg-white">
              <div className="flex items-center gap-2">
                <h2 className="text-lg px-2 py-0.5 font-semibold text-gray-800">
                  {id
                    ? !readOnly
                      ? "Edit Currency Master"
                      : "Currency Master"
                    : "Add New Currency"}
                </h2>
              </div>
              <div className="flex gap-2">
                {readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm(false);
                      setSearchValue("");
                      setId("");
                    }}
                    className="px-3 py-1 text-red-600 hover:bg-red-600 hover:text-white border border-red-600 text-xs rounded"
                  >
                    Cancel
                  </button>
                )}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => saveData("close")}
                    className="px-3 py-1 hover:bg-blue-600 hover:text-white rounded text-blue-600 border border-blue-600 flex items-center gap-1 text-xs"
                    ref={saveCloseButtonRef}
                    tabIndex={0}
                    onKeyDown={handlers.handleSaveCloseKeyDown(saveData)}
                  >
                    <Check size={14} />
                    {id ? "Update" : "Save & close"}
                  </button>
                )}
                {!readOnly && !id && (
                  <button
                    type="button"
                    onClick={() => saveData("new")}
                    onKeyDown={handlers.handleSaveNewKeyDown(saveData)}
                    className="px-3 py-1 hover:bg-green-600 hover:text-white rounded text-green-600 border border-green-600 flex items-center gap-1 text-xs"
                    ref={saveNewButtonRef}
                    tabIndex={0}
                  >
                    <Check size={14} />
                    Save & New
                  </button>
                )}
              </div>
            </div>

            {formBody}
          </div>
        </Modal>
      )}
    </div>
  );
}
