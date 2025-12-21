"use client";

import { useEffect, useState, useRef } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { InputTextarea } from "primereact/inputtextarea";
import { Calendar } from "primereact/calendar";
import { Dropdown } from "primereact/dropdown";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { employeesApi, Employee, EmployeeCreate, EmployeeUpdate } from "@/lib/api/employees";
import { useUser } from "@/lib/contexts/UserContext";
import { showToast } from "@/lib/services/toast";
import { formatDate, formatApiError } from "@/lib/utils";

export default function EmployeesPage() {
  const { user } = useUser();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [dialogVisible, setDialogVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState<EmployeeCreate>({
    name: "",
    department: "",
    role: "",
    joining_date: new Date().toISOString(),
    employee_id: "",
    phone: "",
  });
  const abortControllerRef = useRef<AbortController | null>(null);

  const isAdminOrHR = user?.role === "admin" || user?.role === "hr";

  useEffect(() => {
    fetchEmployees();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const fetchEmployees = async () => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setLoading(true);

    try {
      const data = await employeesApi.getAll(undefined, signal);
      if (signal.aborted) return;
      setEmployees(data.employees);
    } catch (error: any) {
      if (signal.aborted) return;
      showToast.error("Error", formatApiError(error));
      console.error("Error fetching employees:", error);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  const openDialog = (employee?: Employee) => {
    if (employee) {
      setSelectedEmployee(employee);
      setFormData({
        name: employee.name,
        department: employee.department,
        role: employee.role,
        joining_date: employee.joining_date,
        employee_id: employee.employee_id || "",
        phone: employee.phone || "",
        user_id: employee.user_id,
      });
    } else {
      setSelectedEmployee(null);
      setFormData({
        name: "",
        department: "",
        role: "",
        joining_date: new Date().toISOString(),
        employee_id: "",
        phone: "",
      });
    }
    setDialogVisible(true);
  };

  const handleSubmit = async () => {
    try {
      if (selectedEmployee) {
        // Update
        const updateData: EmployeeUpdate = {
          name: formData.name,
          department: formData.department,
          role: formData.role,
          joining_date: formData.joining_date,
          employee_id: formData.employee_id || undefined,
          phone: formData.phone || undefined,
        };
        await employeesApi.update(selectedEmployee.id, updateData);
        showToast.success("Success", "Employee updated successfully");
      } else {
        // Create
        await employeesApi.create(formData);
        showToast.success("Success", "Employee created successfully");
      }
      setDialogVisible(false);
      fetchEmployees();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleDelete = async () => {
    if (!selectedEmployee) return;
    try {
      await employeesApi.delete(selectedEmployee.id);
      showToast.success("Success", "Employee deleted successfully");
      setDeleteDialogVisible(false);
      setSelectedEmployee(null);
      fetchEmployees();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const confirmDelete = (employee: Employee) => {
    setSelectedEmployee(employee);
    confirmDialog({
      message: `Are you sure you want to delete ${employee.name}?`,
      header: "Confirm Delete",
      icon: "pi pi-exclamation-triangle",
      accept: handleDelete,
    });
  };

  const statusBodyTemplate = (rowData: Employee) => {
    return (
      <Tag
        value={rowData.is_active ? "Active" : "Inactive"}
        severity={rowData.is_active ? "success" : "danger"}
      />
    );
  };

  const actionsBodyTemplate = (rowData: Employee) => {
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
        {isAdmin && (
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
      <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Employees</h2>
      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
        <span className="p-input-icon-left w-full sm:w-auto">
          <i className="pi pi-search text-gray-400" />
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search employees"
            className="text-gray-900 w-full sm:w-64 rounded-lg border-gray-200 focus:border-blue-500 focus:ring-blue-500 hover:border-blue-400 transition-all bg-white/80"
          />
        </span>
        <Button label="Submit" />
        <Button
          label="Add Employee"
          icon="pi pi-plus"
          onClick={() => openDialog()}
          disabled={!isAdminOrHR}
          tooltip={!isAdminOrHR ? "Only Admin and HR can create employees" : ""}
          className="p-button-sm"
          raised
        />
      </div>
    </div>
  );

  return (
    <div>
      <ConfirmDialog />
      <DataTable
        value={employees}
        loading={loading}
        header={header}
        globalFilter={globalFilter}
        paginator
        rows={10}
        rowsPerPageOptions={[10, 25, 50]}
        emptyMessage="No employees found"
        className="p-datatable-sm [&_.p-datatable-thead_th]:bg-blue-50 [&_.p-datatable-thead_th]:text-blue-700 [&_.p-datatable-tbody_tr]:transition-colors [&_.p-datatable-tbody_tr:hover]:bg-blue-50/30"
      >
        <Column field="name" header="Name" sortable filter />
        <Column field="department" header="Department" sortable filter />
        <Column field="role" header="Job Role" sortable filter />
        <Column field="employee_id" header="Employee ID" sortable />
        <Column field="phone" header="Phone" />
        <Column
          field="joining_date"
          header="Joining Date"
          body={(row) => formatDate(row.joining_date)}
          sortable
        />
        <Column
          field="is_active"
          header="Status"
          body={statusBodyTemplate}
          sortable
        />
        {isAdminOrHR && (
          <Column
            header="Actions"
            body={actionsBodyTemplate}
            style={{ width: "120px" }}
          />
        )}
      </DataTable>

      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header={selectedEmployee ? "Edit Employee" : "Add Employee"}
        style={{ width: "500px" }}
        modal
      >
        <div className="flex flex-col gap-4 mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
            <InputText
              id="employee-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full text-gray-900"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department *
              </label>
              <InputText
                id="employee-department"
                value={formData.department}
                onChange={(e) =>
                  setFormData({ ...formData, department: e.target.value })
                }
                className="w-full text-gray-900"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Job Role *</label>
              <InputText
                id="employee-role"
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value })
                }
                className="w-full text-gray-900"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Joining Date *
            </label>
            <Calendar
              id="employee-joining-date"
              inputId="employee-joining-date-input"
              value={new Date(formData.joining_date)}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  joining_date: e.value?.toISOString() || "",
                })
              }
              dateFormat="yy-mm-dd"
              className="w-full"
              inputClassName="text-gray-900"
              showIcon
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Employee ID
              </label>
              <InputText
                id="employee-identifier"
                value={formData.employee_id}
                onChange={(e) =>
                  setFormData({ ...formData, employee_id: e.target.value })
                }
                className="w-full text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
              <InputText
                id="employee-phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="w-full text-gray-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => setDialogVisible(false)}
              className="p-button-text"
            />
            <Button
              id="employee-submit-btn"
              label={selectedEmployee ? "Update" : "Create"}
              icon="pi pi-check"
              onClick={handleSubmit}
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
