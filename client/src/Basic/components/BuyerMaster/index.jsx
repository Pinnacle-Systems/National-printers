import React, { useCallback, useEffect, useRef, useState } from "react";
import secureLocalStorage from "react-secure-storage";
import { DropdownWithModal } from "../../../Inputs/Reuseable";
import { CountryMaster, StateMaster, CityMaster, CurrencyMaster } from "..";
import { toast } from "react-toastify";
import { Check, Power } from "lucide-react";
import Swal from "sweetalert2";

import {
  ToggleButton,
  ReusableTable,
  TextInputNew,
  TextInputNew1,
  DropdownInputNew,
} from "../../../Inputs";
import { statusDropdown } from "../../../Utils/DropdownData";
import Modal from "../../../UiComponents/Modal";
import { useFormKeyboardNavigation } from "../../../CustomHooks/useFormKeyboardNavigation";
import { UserPermissions } from "../../../Utils/UserPermissions";
import {
  dropDownListMergedObject,
  dropDownListObject,
  dropDownListObjectMultiple,
} from "../../../Utils/contructObject";
import {
  useAddBuyerMutation,
  useDeleteBuyerMutation,
  useGetBuyerByIdQuery,
  useGetBuyerQuery,
  useUpdateBuyerMutation,
} from "../../../redux/services/BuyerMasterService";
import { useGetCountriesQuery } from "../../../redux/services/CountryMasterService";
import { useGetStateQuery } from "../../../redux/services/StateMasterService";
import { useGetCityQuery } from "../../../redux/services/CityMasterService";
import { useGetCurrencyQuery } from "../../../redux/services/CurrencyMasterService";

export default function Form({
  onSuccess,
  onClose,
  editId,
  deleteId,
  deleteLabel,
  defaultName,
} = {}) {
  const [form, setForm] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [id, setId] = useState(editId || deleteId || "");

  const [name, setName] = useState(defaultName || "");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [countryId, setCountryId] = useState("");
  const [stateId, setStateId] = useState("");
  const [cityId, setCityId] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [currencyId, setCurrencyId] = useState("");
  const [phone, setPhone] = useState("");
  const [fax, setFax] = useState("");
  const [email, setEmail] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactAddress, setContactAddress] = useState("");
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

  const { data: allData } = useGetBuyerQuery({
    params,
    searchParams: searchValue,
  });
  const {
    data: singleData,
    isFetching: isSingleFetching,
    isLoading: isSingleLoading,
  } = useGetBuyerByIdQuery(id, { skip: !id });

  const { data: countriesList } = useGetCountriesQuery({ params });
  const { data: stateList } = useGetStateQuery({ params });
  const { data: cityList } = useGetCityQuery({ params });
  const { data: currencyList } = useGetCurrencyQuery({ params });

  const [addData] = useAddBuyerMutation();
  const [updateData] = useUpdateBuyerMutation();
  const [removeData] = useDeleteBuyerMutation();

  const syncFormWithDb = useCallback(
    (data) => {
      setName(data?.name || defaultName || "");
    setCode(data?.code || "");
    setAddress(data?.address || "");
    setCountryId(data?.countryId ? String(data.countryId) : "");
    setStateId(data?.stateId ? String(data.stateId) : "");
    setCityId(data?.cityId ? String(data.cityId) : "");
    setZipCode(data?.zipCode || "");
    setCurrencyId(data?.currencyId ? String(data.currencyId) : "");
    setPhone(data?.phone || "");
    setFax(data?.fax || "");
    setEmail(data?.email || "");
    setContactPerson(data?.contactPerson || "");
    setContactPhone(data?.contactPhone || "");
    setContactEmail(data?.contactEmail || "");
    setContactAddress(data?.contactAddress || "");
    setActive(data?.active ?? true);
    childRecord.current = data?.childRecord ? data.childRecord : 0;
  }, [defaultName]);

  useEffect(() => {
    if (singleData?.data) {
      syncFormWithDb(singleData.data);
    }
  }, [isSingleFetching, isSingleLoading, id, syncFormWithDb, singleData]);

  const {
    firstInputRef: buyerNameRef,
    toggleButtonRef,
    saveCloseButtonRef,
    saveNewButtonRef,
  } = refs;

  useEffect(() => {
    if ((form || onSuccess) && buyerNameRef.current) {
      buyerNameRef.current.focus();
    }
  }, [form, onSuccess]);

  const filteredStates = (stateList?.data || []).filter((s) => {
    const activeMatch = id ? true : s?.active;
    const countryMatch = countryId
      ? parseInt(s?.countryId) === parseInt(countryId)
      : false;
    return activeMatch && countryMatch;
  });

  const filteredCities = (cityList?.data || []).filter((c) => {
    const activeMatch = id ? true : c?.active;
    const stateMatch = stateId
      ? parseInt(c?.stateId) === parseInt(stateId)
      : false;
    return activeMatch && stateMatch;
  });

  const activeCountries = (countriesList?.data || []).filter((c) =>
    id ? true : c?.active,
  );

  const activeCurrencies = (currencyList?.data || []).filter((c) =>
    id ? true : c?.active,
  );

  const validateData = () => {
    if (!name.trim()) {
      Swal.fire({ text: "Buyer Name is required", icon: "warning" });
      return false;
    }
    return true;
  };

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
    if (!validateData()) return;

    const trimmedCode = code.trim();
    if (trimmedCode) {
      const duplicateCode = allData?.data?.find(
        (item) =>
          item.id != id &&
          item.code &&
          item.code.toLowerCase() === trimmedCode.toLowerCase(),
      );
      if (duplicateCode) {
        Swal.fire({
          text: "Buyer Code already exists. Please use a unique Buyer Code.",
          icon: "warning",
        });
        return;
      }
    }

    const finalData = {
      name: name.trim(),
      code: trimmedCode || null,
      address: address.trim() || null,
      countryId: countryId ? parseInt(countryId) : null,
      stateId: stateId ? parseInt(stateId) : null,
      cityId: cityId ? parseInt(cityId) : null,
      zipCode: zipCode.trim() || null,
      currencyId: currencyId ? parseInt(currencyId) : null,
      phone: phone.trim() || null,
      fax: fax.trim() || null,
      email: email.trim() || null,
      contactPerson: contactPerson.trim() || null,
      contactPhone: contactPhone.trim() || null,
      contactEmail: contactEmail.trim() || null,
      contactAddress: contactAddress.trim() || null,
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
      await Swal.fire({
        title: "Deleted Successfully",
        icon: "success",
      });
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
      header: "Buyer Name",
      accessor: (item) => item?.name || "-",
      className: "font-medium text-gray-900 text-left uppercase w-52",
    },
    {
      header: "Buyer Code",
      accessor: (item) => item?.code || "-",
      className: "font-medium text-gray-700 text-left uppercase w-36",
    },
    {
      header: "Country",
      accessor: (item) => item?.country?.name || "-",
      className: "font-medium text-gray-700 text-left w-32",
    },
    {
      header: "State",
      accessor: (item) => item?.state?.name || "-",
      className: "font-medium text-gray-700 text-left w-32",
    },
    {
      header: "City",
      accessor: (item) => item?.city?.name || "-",
      className: "font-medium text-gray-700 text-left w-32",
    },
    {
      header: "Currency",
      accessor: (item) => item?.currency?.name || "-",
      className: "font-medium text-gray-700 text-left w-28",
    },
    {
      header: "Phone",
      accessor: (item) => item?.phone || "-",
      className: "font-medium text-gray-700 text-left w-32",
    },
    {
      header: "Status",
      accessor: (item) => (item.active ? ACTIVE : INACTIVE),
      className: "font-medium text-gray-900 text-center uppercase w-16",
    },
  ];

  const formBody = (
    <div className="flex-1 p-2 overflow-y-auto">
      <div
        className="bg-white p-3 rounded-md border border-gray-200 space-y-2.5"
        ref={formRef}
      >
        {/* Buyer Section */}
        <div>
          <h3 className="text-[11px] font-bold text-gray-700 uppercase tracking-wide border-b pb-0.5 mb-1.5">
            Buyer
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <div className="md:col-span-3">
              <TextInputNew1
                name="Buyer Name"
                type="text"
                value={name}
                setValue={setName}
                required={true}
                readOnly={readOnly}
                ref={buyerNameRef}
                disabled={childRecord.current > 0}
              />
            </div>
            <div>
              <TextInputNew1
                name="Buyer Code"
                type="text"
                value={code}
                setValue={setCode}
                readOnly={readOnly}
                disabled={childRecord.current > 0}
              />
            </div>
          </div>
        </div>

        {/* Address Section */}
        <div>
          <h3 className="text-[11px] font-bold text-gray-700 uppercase tracking-wide border-b pb-0.5 mb-1.5">
            Address
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <div className="md:col-span-2">
              <TextInputNew
                name="Address"
                type="text"
                value={address}
                setValue={setAddress}
                readOnly={readOnly}
              />
            </div>
            <div>
              <DropdownWithModal
                name="Country"
                options={dropDownListObject(activeCountries, "name", "id")}
                masterName="COUNTRY MASTER"
                value={countryId}
                setValue={(val) => {
                  setCountryId(val);
                  setStateId("");
                  setCityId("");
                }}
                readOnly={readOnly}
                addNewLabel="+ Add New Country"
                childComponent={CountryMaster}
                addNewModalWidth="w-[45%] h-[50%]"
              />
            </div>
            <div>
              <DropdownWithModal
                name="State"
                options={dropDownListObjectMultiple(
                  filteredStates,
                  ["name", "country.name"],
                  "id",
                )}
                masterName="STATE MASTER"
                value={stateId}
                setValue={(val) => {
                  setStateId(val);
                  setCityId("");
                }}
                readOnly={readOnly || !countryId}
                disabled={!countryId}
                addNewLabel="+ Add New State"
                childComponent={StateMaster}
                addNewModalWidth="w-[45%] h-[55%]"
              />
            </div>
            <div>
              <DropdownWithModal
                name="City"
                options={dropDownListMergedObject(filteredCities)}
                masterName="CITY MASTER"
                value={cityId}
                setValue={setCityId}
                readOnly={readOnly || !stateId}
                disabled={!stateId}
                addNewLabel="+ Add New City"
                childComponent={CityMaster}
                addNewModalWidth="w-[50%] h-[55%]"
              />
            </div>
            <div>
              <TextInputNew
                name="Zip Code"
                type="text"
                value={zipCode}
                setValue={setZipCode}
                readOnly={readOnly}
              />
            </div>
            <div>
              <DropdownWithModal
                name="Currency"
                options={dropDownListObject(activeCurrencies, "name", "id")}
                masterName="CURRENCY MASTER"
                value={currencyId}
                setValue={setCurrencyId}
                readOnly={readOnly}
                addNewLabel="+ Add New Currency"
                childComponent={CurrencyMaster}
                addNewModalWidth="w-[40%] h-[50%]"
              />
            </div>
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            Countries, States and Cities are added under Masters &gt; Location.
          </p>
        </div>

        {/* Contact Section */}
        <div>
          <h3 className="text-[11px] font-bold text-gray-700 uppercase tracking-wide border-b pb-0.5 mb-1.5">
            Contact
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <div>
              <TextInputNew
                name="Phone"
                type="text"
                value={phone}
                setValue={setPhone}
                readOnly={readOnly}
              />
            </div>
            <div>
              <TextInputNew
                name="Fax"
                type="text"
                value={fax}
                setValue={setFax}
                readOnly={readOnly}
              />
            </div>
            <div className="md:col-span-2">
              <TextInputNew
                name="Email"
                type="email"
                value={email}
                setValue={setEmail}
                readOnly={readOnly}
              />
            </div>
            <div>
              <TextInputNew
                name="Contact Person"
                type="text"
                value={contactPerson}
                setValue={setContactPerson}
                readOnly={readOnly}
              />
            </div>
            <div>
              <TextInputNew
                name="Contact Phone"
                type="text"
                value={contactPhone}
                setValue={setContactPhone}
                readOnly={readOnly}
              />
            </div>
            <div className="md:col-span-2">
              <TextInputNew
                name="Contact Email"
                type="email"
                value={contactEmail}
                setValue={setContactEmail}
                readOnly={readOnly}
              />
            </div>
            <div className="md:col-span-3">
              <TextInputNew
                name="Contact Address"
                type="text"
                value={contactAddress}
                setValue={setContactAddress}
                readOnly={readOnly}
              />
            </div>
            <div className="flex items-end pb-0.5">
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
        </div>
      </div>
    </div>
  );

  if (deleteId) {
    const handleConfirmDelete = async () => {
      try {
        const res = await removeData(deleteId).unwrap();
        if (res?.statusCode === 1) {
          toast.error(res?.message || "Cannot delete Buyer");
          return;
        }
        toast.success("Buyer deleted successfully");
        onSuccess?.();
      } catch (err) {
        toast.error(err?.data?.message || "Failed to delete Buyer");
      }
    };

    return (
      <div className="flex flex-col bg-gray-200 min-h-[220px]">
        <div className="border-b py-2 px-4 mx-3 flex mt-4 justify-between items-center sticky top-0 z-10 bg-white">
          <h2 className="text-lg px-2 py-0.5 font-semibold text-gray-800">
            Delete Buyer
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
            {editId ? "Edit Buyer" : "Add New Buyer"}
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
        <h5 className="text-lg font-bold text-gray-800">Buyer Master</h5>
        <div className="flex items-center">
          <button
            onClick={handleCreate}
            className="bg-white border h-6 border-indigo-600 text-indigo-600 hover:bg-indigo-700 hover:text-white text-xs px-2 py-1 rounded-md shadow transition-colors duration-200 flex items-center gap-2"
          >
            + Add New Buyer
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
          widthClass={"w-[62%] h-[70%]"}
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
                      ? "Edit Buyer Master"
                      : "Buyer Master"
                    : "Add New Buyer"}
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
