"use client";

import React, { useState, useEffect, useRef } from "react";
import { classNames } from "primereact/utils";
import { FilterMatchMode, FilterOperator } from "primereact/api";
import { DataTable, DataTableFilterMeta } from "primereact/datatable";
import { Column, ColumnFilterElementTemplateOptions } from "primereact/column";
import { InputText } from "primereact/inputtext";
import { IconField } from "primereact/iconfield";
import { InputIcon } from "primereact/inputicon";
import { Dropdown, DropdownChangeEvent } from "primereact/dropdown";
import { Button } from "primereact/button";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { assetsApi, Asset, AssetCreate } from "@/lib/api/assets";
import { employeesApi, Employee } from "@/lib/api/employees";
import { useUser } from "@/lib/contexts/UserContext";
import { showToast } from "@/lib/services/toast";
import { formatApiError } from "@/lib/utils";

const getDefaultFilters = (): DataTableFilterMeta => ({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  name: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  asset_type: { value: null, matchMode: FilterMatchMode.EQUALS },
  serial_number: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  status: { value: null, matchMode: FilterMatchMode.EQUALS },
  condition: { value: null, matchMode: FilterMatchMode.EQUALS },
});

export default function AssetsPage() {
  const { user } = useUser();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DataTableFilterMeta>(getDefaultFilters());
  const [globalFilterValue, setGlobalFilterValue] = useState<string>("");

  // Dialog States
  const [dialogVisible, setDialogVisible] = useState(false);
  const [assignDialogVisible, setAssignDialogVisible] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [formData, setFormData] = useState<AssetCreate>({
    name: "",
    asset_type: "laptop",
    serial_number: "",
    condition: "excellent",
    status: "available",
  });

  const isAdminOrHR = user?.role === "admin" || user?.role === "hr";
  const abortControllerRef = useRef<AbortController | null>(null);

  const assetTypeOptions = [
    { label: "Laptop", value: "laptop" },
    { label: "Monitor", value: "monitor" },
    { label: "Mouse", value: "mouse" },
    { label: "Keyboard", value: "keyboard" },
    { label: "Phone", value: "phone" },
    { label: "Tablet", value: "tablet" },
    { label: "Other", value: "other" },
  ];

  const conditionOptions = [
    { label: "Excellent", value: "excellent" },
    { label: "Good", value: "good" },
    { label: "Fair", value: "fair" },
    { label: "Poor", value: "poor" },
  ];

  const statusOptions = [
    { label: "Available", value: "available" },
    { label: "Assigned", value: "assigned" },
    { label: "Maintenance", value: "maintenance" },
    { label: "Retired", value: "retired" },
  ];

  const editorStatusOptions = [
    { label: "Available", value: "available" },
    { label: "Maintenance", value: "maintenance" },
    { label: "Retired", value: "retired" },
  ];

  useEffect(() => {
    fetchAssets();
    initFilters();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const fetchAssets = async () => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setLoading(true);

    try {
      const data = await assetsApi.getAll({}, signal);
      if (signal.aborted) return;
      setAssets(data.assets);
      setLoading(false);
    } catch (error: any) {
      if (signal.aborted) return;
      showToast.error("Error", formatApiError(error));
      console.error("Error fetching assets:", error);
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    if (employees.length > 0) return;
    try {
      const data = await employeesApi.getAll({ is_active: true });
      setEmployees(data.employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const initFilters = () => {
    setFilters(getDefaultFilters());
    setGlobalFilterValue("");
  };

  const clearFilter = () => {
    initFilters();
  };

  const onGlobalFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    let _filters = { ...filters };
    // @ts-ignore
    _filters["global"].value = value;
    setFilters(_filters);
    setGlobalFilterValue(value);
  };

  const getSeverity = (status: string) => {
    switch (status) {
      case "available": return "success";
      case "assigned": return "info";
      case "maintenance": return "warning";
      case "retired": return "danger";
      case "excellent": return "success";
      case "good": return "info";
      case "fair": return "warning";
      case "poor": return "danger";
      default: return null;
    }
  };

  const openDialog = (asset?: Asset) => {
    if (asset) {
      setSelectedAsset(asset);
      setFormData({
        name: asset.name,
        asset_type: asset.asset_type,
        serial_number: asset.serial_number,
        condition: asset.condition,
        status: asset.status,
      });
    } else {
      setSelectedAsset(null);
      setFormData({
        name: "",
        asset_type: "laptop",
        serial_number: "",
        condition: "excellent",
        status: "available",
      });
    }
    setDialogVisible(true);
  };

  const handleSubmit = async () => {
    try {
      if (selectedAsset) {
        await assetsApi.update(selectedAsset.id, formData);
        showToast.success("Success", "Asset updated successfully");
      } else {
        await assetsApi.create(formData);
        showToast.success("Success", "Asset created successfully");
      }
      setDialogVisible(false);
      fetchAssets();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleAssign = async () => {
    if (!selectedAsset || !selectedEmployeeId) {
      showToast.warn("Warning", "Please select an employee");
      return;
    }
    try {
      await assetsApi.assign(selectedAsset.id, selectedEmployeeId);
      showToast.success("Success", "Asset assigned successfully");
      setAssignDialogVisible(false);
      setSelectedAsset(null);
      setSelectedEmployeeId("");
      fetchAssets();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleUnassign = async (asset: Asset) => {
    try {
      await assetsApi.unassign(asset.id);
      showToast.success("Success", "Asset unassigned successfully");
      if (selectedAsset?.id === asset.id) setSelectedAsset(null);
      fetchAssets();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleDelete = async () => {
    if (!selectedAsset) return;
    try {
      await assetsApi.delete(selectedAsset.id);
      showToast.success("Success", "Asset deleted successfully");
      setSelectedAsset(null);
      fetchAssets();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const confirmDelete = (asset: Asset) => {
    if (asset.assigned_to) {
      showToast.warn("Warning", "Cannot delete assigned asset. Unassign it first.");
      return;
    }
    setSelectedAsset(asset);
    confirmDialog({
      message: `Are you sure you want to delete asset "${asset.name}"?`,
      header: "Confirm Delete",
      icon: "pi pi-exclamation-triangle",
      accept: handleDelete,
    });
  };

  const confirmUnassign = (asset: Asset) => {
    setSelectedAsset(asset);
    confirmDialog({
      message: `Are you sure you want to unassign asset "${asset.name}"?`,
      header: "Confirm Unassign",
      icon: "pi pi-exclamation-triangle",
      accept: () => handleUnassign(asset),
    });
  };

  // Templates
  const renderHeader = () => {
    return (
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex gap-2">
          <Button
            type="button"
            icon="pi pi-filter-slash"
            label="Clear"
            outlined
            onClick={clearFilter}
          />
          {isAdminOrHR && (
            <Button
              label="Add Asset"
              icon="pi pi-plus"
              onClick={() => openDialog()}
              severity="success"
              raised
            />
          )}
        </div>

        <IconField iconPosition="left">
          <InputIcon className="pi pi-search" />
          <InputText
            value={globalFilterValue}
            onChange={onGlobalFilterChange}
            placeholder="Search assets"
            className="w-full sm:w-auto"
          />
        </IconField>
      </div>
    );
  };

  const statusBodyTemplate = (rowData: Asset) => {
    return <Tag value={rowData.status.charAt(0).toUpperCase() + rowData.status.slice(1)} severity={getSeverity(rowData.status)} />;
  };

  const statusItemTemplate = (option: any) => {
    return <Tag value={option.label} severity={getSeverity(option.value)} />;
  };

  const statusFilterTemplate = (options: ColumnFilterElementTemplateOptions) => {
    return (
      <Dropdown
        value={options.value}
        options={statusOptions}
        onChange={(e: DropdownChangeEvent) => options.filterCallback(e.value, options.index)}
        itemTemplate={statusItemTemplate}
        placeholder="Select One"
        className="p-column-filter"
        showClear
      />
    );
  };

  const conditionBodyTemplate = (rowData: Asset) => {
    return <Tag value={rowData.condition.charAt(0).toUpperCase() + rowData.condition.slice(1)} severity={getSeverity(rowData.condition)} />;
  };

  const conditionFilterTemplate = (options: ColumnFilterElementTemplateOptions) => {
    return (
      <Dropdown
        value={options.value}
        options={conditionOptions}
        onChange={(e: DropdownChangeEvent) => options.filterCallback(e.value, options.index)}
        placeholder="Select One"
        className="p-column-filter"
        showClear
      />
    );
  };

  const typeFilterTemplate = (options: ColumnFilterElementTemplateOptions) => {
    return (
      <Dropdown
        value={options.value}
        options={assetTypeOptions}
        onChange={(e: DropdownChangeEvent) => options.filterCallback(e.value, options.index)}
        placeholder="Select Type"
        className="p-column-filter"
        showClear
      />
    );
  };

  const assignedToBodyTemplate = (rowData: Asset) => {
    if (!rowData.assigned_to) return <span className="text-gray-400">Unassigned</span>;
    if (rowData.employee_name) {
      return (
        <div>
          <div>{rowData.employee_name}</div>
          {rowData.employee_code && <div className="text-xs text-gray-500">{rowData.employee_code}</div>}
        </div>
      );
    }
    const employee = employees.find((e) => e.id === rowData.assigned_to);
    return employee ? employee.name : "Unknown";
  };

  const actionsBodyTemplate = (rowData: Asset) => {
    if (!isAdminOrHR) return null;
    const isAdmin = user?.role === "admin";
    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-pencil"
          className="p-button-rounded p-button-text p-button-sm"
          onClick={() => openDialog(rowData)}
          tooltip="Edit"
        />
        {rowData.status === "assigned" && rowData.assigned_to ? (
          <Button
            icon="pi pi-user-minus"
            className="p-button-rounded p-button-text p-button-warning p-button-sm"
            onClick={() => confirmUnassign(rowData)}
            tooltip="Unassign"
          />
        ) : (
          <Button
            icon="pi pi-user-plus"
            className="p-button-rounded p-button-text p-button-success p-button-sm"
            onClick={() => {
              setSelectedAsset(rowData);
              setAssignDialogVisible(true);
              if (isAdminOrHR && employees.length === 0) fetchEmployees();
              else if (isAdminOrHR) fetchEmployees(); // Ensure latest list or at least loaded
            }}
            tooltip="Assign"
          />
        )}
        {isAdmin && !rowData.assigned_to && (
          <Button
            icon="pi pi-trash"
            className="p-button-rounded p-button-text p-button-danger p-button-sm"
            onClick={() => confirmDelete(rowData)}
            tooltip="Delete"
          />
        )}
      </div>
    );
  };

  const header = renderHeader();

  return (
    <div className="card p-4">
      <ConfirmDialog />
      <DataTable
        value={assets}
        paginator
        showGridlines
        rows={10}
        loading={loading}
        dataKey="id"
        stateKey="assets"
        filters={filters}
        globalFilterFields={["name", "asset_type", "serial_number", "status", "condition", "employee_name"]}
        header={header}
        emptyMessage="No assets found."
        onFilter={(e) => setFilters(e.filters)}
        rowsPerPageOptions={[10, 25, 50]}
        className="p-datatable-sm"
      >
        <Column key="name" field="name" header="Name" filter filterPlaceholder="Search by name" sortable style={{ minWidth: "12rem" }} />
        <Column
          key="asset_type"
          field="asset_type"
          header="Type"
          filter
          filterElement={typeFilterTemplate}
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column key="serial_number" field="serial_number" header="Serial Number" filter filterPlaceholder="Search serial" sortable style={{ minWidth: "10rem" }} />
        <Column
          key="status"
          field="status"
          header="Status"
          body={statusBodyTemplate}
          filter
          filterElement={statusFilterTemplate}
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="condition"
          field="condition"
          header="Condition"
          body={conditionBodyTemplate}
          filter
          filterElement={conditionFilterTemplate}
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="assigned_to"
          field="assigned_to"
          header="Assigned To"
          body={assignedToBodyTemplate}
          style={{ minWidth: "12rem" }}
        />
        {isAdminOrHR && (
          <Column
            key="actions"
            header="Actions"
            body={actionsBodyTemplate}
            style={{ width: "160px", textAlign: "center" }}
          />
        )}
      </DataTable>

      {/* Create/Edit Dialog */}
      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header={selectedAsset ? "Edit Asset" : "Add Asset"}
        style={{ width: "500px" }}
        modal
        className="p-fluid"
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="field">
            <label htmlFor="name" className="font-bold">Name</label>
            <InputText
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              autoFocus
              className={classNames({ "p-invalid": !formData.name })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="type" className="font-bold">Type</label>
              <Dropdown
                id="type"
                value={formData.asset_type}
                options={assetTypeOptions}
                onChange={(e) => setFormData({ ...formData, asset_type: e.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="condition" className="font-bold">Condition</label>
              <Dropdown
                id="condition"
                value={formData.condition}
                options={conditionOptions}
                onChange={(e) => setFormData({ ...formData, condition: e.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="serial" className="font-bold">Serial Number</label>
            <InputText
              id="serial"
              value={formData.serial_number}
              onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
              required
            />
          </div>

          {selectedAsset && (
            <div className="field">
              <label htmlFor="status" className="font-bold">Status</label>
              <Dropdown
                id="status"
                value={formData.status}
                options={editorStatusOptions}
                onChange={(e) => setFormData({ ...formData, status: e.value })}
                disabled={selectedAsset.status === 'assigned'}
                tooltip={selectedAsset.status === 'assigned' ? "To change status, unassign the asset first" : undefined}
                tooltipOptions={{ showOnDisabled: true }}
              />
              {selectedAsset.status === 'assigned' && <small className="text-gray-500 block mt-1">Unassign to change status.</small>}
            </div>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <Button label="Cancel" icon="pi pi-times" onClick={() => setDialogVisible(false)} className="p-button-text" />
            <Button label="Save" icon="pi pi-check" onClick={handleSubmit} />
          </div>
        </div>
      </Dialog>

      {/* Assign Dialog */}
      <Dialog
        visible={assignDialogVisible}
        onHide={() => {
          setAssignDialogVisible(false);
          setSelectedAsset(null);
          setSelectedEmployeeId("");
        }}
        header="Assign Asset"
        style={{ width: "400px" }}
        modal
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="field">
            <label className="font-bold">Select Employee</label>
            <Dropdown
              value={selectedEmployeeId}
              options={employees.map((e) => ({
                label: `${e.name} (${e.department})`,
                value: e.id,
              }))}
              onChange={(e) => setSelectedEmployeeId(e.value)}
              placeholder="Select employee"
              className="w-full"
              filter
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => {
                setAssignDialogVisible(false);
                setSelectedAsset(null);
                setSelectedEmployeeId("");
              }}
              className="p-button-text"
            />
            <Button label="Assign" icon="pi pi-check" onClick={handleAssign} />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
