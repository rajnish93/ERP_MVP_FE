"use client";

import { useEffect, useState, useRef } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { assetsApi, Asset, AssetCreate, AssetUpdate } from "@/lib/api/assets";
import { employeesApi, Employee } from "@/lib/api/employees";
import { useUser } from "@/lib/contexts/UserContext";
import { showToast } from "@/lib/services/toast";
import { formatDate, formatApiError } from "@/lib/utils";

export default function AssetsPage() {
  const { user } = useUser();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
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
  const abortControllerRef = useRef<AbortController | null>(null);

  const isAdminOrHR = user?.role === "admin" || user?.role === "hr";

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
    { label: "All", value: null },
    { label: "Available", value: "available" },
    { label: "Assigned", value: "assigned" },
    { label: "Maintenance", value: "maintenance" },
    { label: "Retired", value: "retired" },
  ];

  useEffect(() => {
    fetchAssets();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [statusFilter]);

  const fetchAssets = async () => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setLoading(true);

    try {
      const params: any = {};
      if (statusFilter) {
        params.status = statusFilter;
      }
      const data = await assetsApi.getAll(params, signal);
      if (signal.aborted) return;
      setAssets(data.assets);
    } catch (error: any) {
      if (signal.aborted) return;
      showToast.error("Error", formatApiError(error));
      console.error("Error fetching assets:", error);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  const fetchEmployees = async () => {
    // Only fetch if not already loaded
    if (employees.length > 0) return;
    try {
      const data = await employeesApi.getAll({ is_active: true });
      setEmployees(data.employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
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
        // Update
        const updateData: AssetUpdate = {
          name: formData.name,
          asset_type: formData.asset_type,
          serial_number: formData.serial_number,
          condition: formData.condition,
          status: formData.status,
        };
        await assetsApi.update(selectedAsset.id, updateData);
        showToast.success("Success", "Asset updated successfully");
      } else {
        // Create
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
    if (!asset) return;
    try {
      await assetsApi.unassign(asset.id);
      showToast.success("Success", "Asset unassigned successfully");
      // If the unassigned asset was selected, clear it
      if (selectedAsset?.id === asset.id) {
        setSelectedAsset(null);
      }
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

  const statusBodyTemplate = (rowData: Asset) => {
    const severityMap: Record<string, "success" | "info" | "warning" | "danger"> = {
      available: "success",
      assigned: "info",
      maintenance: "warning",
      retired: "danger",
    };
    return (
      <Tag
        value={rowData.status.charAt(0).toUpperCase() + rowData.status.slice(1)}
        severity={severityMap[rowData.status]}
      />
    );
  };

  const conditionBodyTemplate = (rowData: Asset) => {
    const severityMap: Record<string, "success" | "info" | "warning" | "danger"> = {
      excellent: "success",
      good: "info",
      fair: "warning",
      poor: "danger",
    };
    return (
      <Tag
        value={rowData.condition.charAt(0).toUpperCase() + rowData.condition.slice(1)}
        severity={severityMap[rowData.condition]}
      />
    );
  };

  const assignedToBodyTemplate = (rowData: Asset) => {
    if (!rowData.assigned_to) return <span className="text-gray-400">Unassigned</span>;
    // Use server-provided name/code if available
    if (rowData.employee_name) {
      return (
        <div>
          <div>{rowData.employee_name}</div>
          {rowData.employee_code && <div className="text-xs text-gray-500">{rowData.employee_code}</div>}
        </div>
      );
    }
    // Fallback logic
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
              if (isAdminOrHR) fetchEmployees();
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

  const header = (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 bg-white/50 backdrop-blur-sm rounded-xl border border-white/60 shadow-sm mb-4">
      <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Assets</h2>
      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
        <Dropdown
          value={statusFilter}
          options={statusOptions}
          onChange={(e) => setStatusFilter(e.value)}
          placeholder="Filter by status"
          className="w-full sm:w-48 [&_.p-dropdown-label]:text-gray-900 rounded-lg border-gray-200 bg-white/80"
        />
        <span className="p-input-icon-left w-full sm:w-auto">
          <i className="pi pi-search text-gray-400" />
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search assets"
            className="text-gray-900 w-full sm:w-64 rounded-lg border-gray-200 focus:border-emerald-500 focus:ring-emerald-500 hover:border-emerald-400 transition-all bg-white/80"
          />
        </span>
        {isAdminOrHR && (
          <Button
            label="Add Asset"
            icon="pi pi-plus"
            onClick={() => openDialog()}
            severity="success"
            className="p-button-sm"
            raised
          />
        )}
      </div>
    </div>
  );

  return (
    <div>
      <ConfirmDialog />
      <DataTable
        value={assets}
        loading={loading}
        header={header}
        globalFilter={globalFilter}
        paginator
        rows={10}
        rowsPerPageOptions={[10, 25, 50]}
        emptyMessage="No assets found"
        className="p-datatable-sm [&_.p-datatable-thead_th]:bg-emerald-50 [&_.p-datatable-thead_th]:text-emerald-700 [&_.p-datatable-tbody_tr]:transition-colors [&_.p-datatable-tbody_tr:hover]:bg-emerald-50/30"
      >
        <Column field="name" header="Name" sortable filter />
        <Column field="asset_type" header="Type" sortable filter />
        <Column field="serial_number" header="Serial Number" sortable filter />
        <Column
          field="status"
          header="Status"
          body={statusBodyTemplate}
          sortable
        />
        <Column
          field="condition"
          header="Condition"
          body={conditionBodyTemplate}
          sortable
        />
        <Column
          field="assigned_to"
          header="Assigned To"
          body={assignedToBodyTemplate}
        />
        {isAdminOrHR && (
          <Column
            header="Actions"
            body={actionsBodyTemplate}
            style={{ width: "200px" }}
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
      >
        <div className="flex flex-col gap-4 mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
            <InputText
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full text-gray-900"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Type *</label>
              <Dropdown
                value={formData.asset_type}
                options={assetTypeOptions}
                onChange={(e) =>
                  setFormData({ ...formData, asset_type: e.value })
                }
                className="w-full [&_.p-dropdown-label]:text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Condition *
              </label>
              <Dropdown
                value={formData.condition}
                options={conditionOptions}
                onChange={(e) =>
                  setFormData({ ...formData, condition: e.value })
                }
                className="w-full [&_.p-dropdown-label]:text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Serial Number *
            </label>
            <InputText
              value={formData.serial_number}
              onChange={(e) =>
                setFormData({ ...formData, serial_number: e.target.value })
              }
              className="w-full text-gray-900"
              required
            />
          </div>

          {selectedAsset && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <Dropdown
                value={formData.status}
                options={statusOptions.filter((s) => s.value !== null)}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.value })
                }
                className="w-full [&_.p-dropdown-label]:text-gray-900"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => setDialogVisible(false)}
              className="p-button-text"
            />
            <Button
              label={selectedAsset ? "Update" : "Create"}
              icon="pi pi-check"
              onClick={handleSubmit}
            />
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
        <div className="mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Employee *
            </label>
            <Dropdown
              value={selectedEmployeeId}
              options={employees.map((e) => ({
                label: `${e.name} (${e.department})`,
                value: e.id,
              }))}
              onChange={(e) => setSelectedEmployeeId(e.value)}
              className="w-full [&_.p-dropdown-label]:text-gray-900"
              placeholder="Select employee"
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
            <Button
              label="Assign"
              icon="pi pi-check"
              onClick={handleAssign}
              className="p-button-success"
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
