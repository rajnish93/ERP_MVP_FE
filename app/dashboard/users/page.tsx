"use client";

import { useEffect, useState, useRef } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { usersApi, UserCreate, UserResponse } from "@/lib/api/users";
import { employeesApi, Employee } from "@/lib/api/employees";
import { useUser } from "@/lib/contexts/UserContext";
import { showToast } from "@/lib/services/toast";
import { formatDate, formatApiError } from "@/lib/utils";

export default function UsersPage() {
  const { user: currentUser } = useUser();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [dialogVisible, setDialogVisible] = useState(false);
  const [formData, setFormData] = useState<UserCreate>({
    email: "",
    password: "",
    full_name: "",
    role: "employee",
    department: "",
    job_role: "",
  });
  const abortControllerRef = useRef<AbortController | null>(null);

  const isAdmin = currentUser?.role === "admin";

  const roleOptions = [
    { label: "HR", value: "hr" },
    { label: "Employee", value: "employee" },
  ];

  useEffect(() => {
    if (!isAdmin) {
      return;
    }
    fetchUsers();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const fetchUsers = async () => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setLoading(true);

    try {
      const data = await usersApi.getAll();
      if (signal.aborted) return;
      setUsers(data);
    } catch (error: any) {
      if (signal.aborted) return;
      showToast.error("Error", formatApiError(error));
      console.error("Error fetching users:", error);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await employeesApi.getAll({ is_active: true });
      setEmployees(data.employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const openDialog = async () => {
    setFormData({
      email: "",
      password: "",
      full_name: "",
      role: "employee",
      department: "",
      job_role: "",
    });
    // Fetch employees only when dialog opens (lazy loading)
    if (employees.length === 0) {
      await fetchEmployees();
    }
    setDialogVisible(true);
  };

  const handleSubmit = async () => {
    try {
      // Clean up the payload: if employee_id is set, don't send department/job_role
      const payload: any = {
        email: formData.email,
        password: formData.password,
        role: formData.role,
      };

      if (formData.employee_id) {
        // When linking to existing employee, use employee's name
        payload.employee_id = formData.employee_id;
        const selectedEmployee = employees.find((e) => e.id === formData.employee_id);
        if (selectedEmployee) {
          payload.full_name = selectedEmployee.name;
        }
      } else {
        // When creating new employee, include full_name, department, and job_role
        payload.full_name = formData.full_name;
        if (formData.department) {
          payload.department = formData.department;
        }
        if (formData.job_role) {
          payload.job_role = formData.job_role;
        }
      }

      await usersApi.create(payload);
      showToast.success("Success", "User created successfully");
      setDialogVisible(false);
      fetchUsers();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleDeactivate = async (userId: string) => {
    try {
      await usersApi.deactivate(userId);
      showToast.success("Success", "User deactivated successfully");
      fetchUsers();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const confirmDeactivate = (user: UserResponse) => {
    if (user.id === currentUser?.id) {
      showToast.warn("Warning", "You cannot deactivate yourself");
      return;
    }
    confirmDialog({
      message: `Are you sure you want to deactivate ${user.full_name}?`,
      header: "Confirm Deactivate",
      icon: "pi pi-exclamation-triangle",
      accept: () => handleDeactivate(user.id),
    });
  };

  const statusBodyTemplate = (rowData: UserResponse) => {
    return (
      <Tag
        value={rowData.is_active ? "Active" : "Inactive"}
        severity={rowData.is_active ? "success" : "danger"}
      />
    );
  };

  const roleBodyTemplate = (rowData: UserResponse) => {
    const severityMap: Record<string, "success" | "info" | "warning"> = {
      admin: "success",
      hr: "info",
      employee: "warning",
    };
    return (
      <Tag
        value={rowData.role.toUpperCase()}
        severity={severityMap[rowData.role]}
      />
    );
  };

  const actionsBodyTemplate = (rowData: UserResponse) => {
    if (rowData.id === currentUser?.id) return null;
    return (
      <Button
        icon="pi pi-ban"
        label="Deactivate"
        className="p-button-danger p-button-sm"
        onClick={() => confirmDeactivate(rowData)}
        disabled={!rowData.is_active}
      />
    );
  };

  const header = (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 bg-white/50 backdrop-blur-sm rounded-xl border border-white/60 shadow-sm mb-4">
      <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Users</h2>
      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
        <span className="p-input-icon-left w-full sm:w-auto">
          <i className="pi pi-search text-gray-400" />
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search users"
            className="text-gray-900 w-full sm:w-64 rounded-lg border-gray-200 focus:border-purple-500 focus:ring-purple-500 hover:border-purple-400 transition-all bg-white/80"
          />
        </span>
        <Button
          label="Invite User"
          icon="pi pi-plus"
          onClick={openDialog}
          severity="help"
          className="p-button-sm"
          raised
        />
      </div>
    </div>
  );

  if (!isAdmin) {
    return (
      <div className="text-center py-12">
        <i className="pi pi-lock text-6xl text-gray-400 mb-4"></i>
        <h2 className="text-2xl font-bold text-gray-700 mb-2">Access Denied</h2>
        <p className="text-gray-600">Only administrators can access this page.</p>
      </div>
    );
  }

  return (
    <div>
      <ConfirmDialog />
      <DataTable
        value={users}
        loading={loading}
        header={header}
        globalFilter={globalFilter}
        paginator
        rows={10}
        rowsPerPageOptions={[10, 25, 50]}
        emptyMessage="No users found"
        className="p-datatable-sm [&_.p-datatable-thead_th]:bg-purple-50 [&_.p-datatable-thead_th]:text-purple-700 [&_.p-datatable-tbody_tr]:transition-colors [&_.p-datatable-tbody_tr:hover]:bg-purple-50/30"
      >
        <Column field="full_name" header="Name" sortable filter />
        <Column field="email" header="Email" sortable filter />
        <Column
          field="role"
          header="Role"
          body={roleBodyTemplate}
          sortable
        />
        <Column
          field="is_active"
          header="Status"
          body={statusBodyTemplate}
          sortable
        />
        <Column
          field="created_at"
          header="Created"
          body={(row) => formatDate(row.created_at)}
          sortable
        />
        <Column
          header="Actions"
          body={actionsBodyTemplate}
          style={{ width: "150px" }}
        />
      </DataTable>

      {/* Create User Dialog */}
      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header="Invite User"
        style={{ width: "600px" }}
        modal
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            {!formData.employee_id && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                <InputText
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                  className="w-full text-gray-900"
                  required
                />
              </div>
            )}

            <div className={formData.employee_id ? "col-span-2" : ""}>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
              <InputText
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full text-gray-900"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
              <Password
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="w-full [&_.p-inputtext]:text-gray-900"
                feedback
                toggleMask
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
              <Dropdown
                value={formData.role}
                options={roleOptions}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.value })
                }
                className="w-full [&_.p-dropdown-label]:text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Link to Existing Employee (Optional)
            </label>
            <Dropdown
              value={formData.employee_id}
              options={employees
                .filter((e) => !e.user_id)
                .map((e) => ({
                  label: `${e.name} (${e.department})`,
                  value: e.id,
                }))}
              onChange={(e) => {
                const employeeId = e.value || undefined;
                const selectedEmployee = employeeId
                  ? employees.find((emp) => emp.id === employeeId)
                  : null;

                setFormData({
                  ...formData,
                  employee_id: employeeId,
                  // Use employee's name when linking, clear when unlinking
                  full_name: selectedEmployee ? selectedEmployee.name : formData.full_name,
                  // Clear department and job_role when linking to existing employee
                  department: employeeId ? "" : formData.department,
                  job_role: employeeId ? "" : formData.job_role,
                });
              }}
              className="w-full [&_.p-dropdown-label]:text-gray-900"
              placeholder="Select employee (optional)"
              filter
              showClear
            />
            {formData.employee_id && (
              <p className="text-sm text-gray-500 mt-1">
                Employee name will be used automatically
              </p>
            )}
          </div>

          {!formData.employee_id && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department
                  </label>
                  <InputText
                    value={formData.department}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                    className="w-full text-gray-900"
                    placeholder="Will be created if not linked"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Job Role
                  </label>
                  <InputText
                    value={formData.job_role}
                    onChange={(e) =>
                      setFormData({ ...formData, job_role: e.target.value })
                    }
                    className="w-full text-gray-900"
                    placeholder="Will be created if not linked"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => setDialogVisible(false)}
              className="p-button-text"
            />
            <Button
              label="Create User"
              icon="pi pi-check"
              onClick={handleSubmit}
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}

