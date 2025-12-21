"use client"

import React, { useState, useEffect, useRef } from "react"
import { classNames } from "primereact/utils"
import { FilterMatchMode, FilterOperator } from "primereact/api"
import { DataTable, DataTableFilterMeta } from "primereact/datatable"
import { Column, ColumnFilterElementTemplateOptions } from "primereact/column"
import { InputText } from "primereact/inputtext"
import { IconField } from "primereact/iconfield"
import { InputIcon } from "primereact/inputicon"
import { Dropdown, DropdownChangeEvent } from "primereact/dropdown"
import { Button } from "primereact/button"
import { Tag } from "primereact/tag"
import { Dialog } from "primereact/dialog"
import { Password } from "primereact/password"
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog"
import { usersApi, UserCreate, UserResponse } from "@/lib/api/users"
import { employeesApi, Employee } from "@/lib/api/employees"
import { useUser } from "@/lib/contexts/UserContext"
import { showToast } from "@/lib/services/toast"
import { formatDate, formatApiError } from "@/lib/utils"

const getDefaultFilters = (): DataTableFilterMeta => ({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  full_name: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  email: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  role: { value: null, matchMode: FilterMatchMode.EQUALS },
  is_active: { value: null, matchMode: FilterMatchMode.EQUALS },
})

export default function UsersPage() {
  const { user: currentUser } = useUser()
  const [users, setUsers] = useState<UserResponse[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<DataTableFilterMeta>(getDefaultFilters())
  const [globalFilterValue, setGlobalFilterValue] = useState<string>("")

  // Dialog States
  const [dialogVisible, setDialogVisible] = useState(false)
  const [formData, setFormData] = useState<UserCreate>({
    email: "",
    password: "",
    full_name: "",
    role: "employee",
    department: "",
    job_role: "",
  })

  const abortControllerRef = useRef<AbortController | null>(null)
  const isAdmin = currentUser?.role === "admin"

  const roleOptions = [
    { label: "HR", value: "hr" },
    { label: "Employee", value: "employee" },
    { label: "Admin", value: "admin" },
  ]

  const statusOptions = [
    { label: "Active", value: true },
    { label: "Inactive", value: false },
  ]

  useEffect(() => {
    if (!isAdmin) return
    fetchUsers()
    initFilters()
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [isAdmin])

  const fetchUsers = async () => {
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal
    setLoading(true)

    try {
      const data = await usersApi.getAll()
      if (signal.aborted) return
      setUsers(data)
      setLoading(false)
    } catch (error: any) {
      if (signal.aborted) return
      showToast.error("Error", formatApiError(error))
      console.error("Error fetching users:", error)
      setLoading(false)
    }
  }

  const fetchEmployees = async () => {
    try {
      const data = await employeesApi.getAll({ is_active: true })
      setEmployees(data.employees)
    } catch (error) {
      console.error("Error fetching employees:", error)
    }
  }

  const initFilters = () => {
    setFilters(getDefaultFilters())
    setGlobalFilterValue("")
  }

  const clearFilter = () => {
    initFilters()
  }

  const onGlobalFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setFilters((prev) => ({
      ...prev,
      global: { ...prev["global"], value },
    }))
    setGlobalFilterValue(value)
  }

  const openDialog = async () => {
    setFormData({
      email: "",
      password: "",
      full_name: "",
      role: "employee",
      department: "",
      job_role: "",
    })
    // Fetch employees only when dialog opens (lazy loading)
    if (employees.length === 0) {
      await fetchEmployees()
    }
    setDialogVisible(true)
  }

  const handleSubmit = async () => {
    try {
      // Clean up the payload: if employee_id is set, don't send department/job_role
      const payload: any = {
        email: formData.email,
        password: formData.password,
        role: formData.role,
      }

      if (formData.employee_id) {
        // When linking to existing employee, use employee's name
        payload.employee_id = formData.employee_id
        const selectedEmployee = employees.find((e) => e.id === formData.employee_id)
        if (selectedEmployee) {
          payload.full_name = selectedEmployee.name
        }
      } else {
        // When creating new employee, include full_name, department, and job_role
        payload.full_name = formData.full_name
        if (formData.department) {
          payload.department = formData.department
        }
        if (formData.job_role) {
          payload.job_role = formData.job_role
        }
      }

      await usersApi.create(payload)
      showToast.success("Success", "User created successfully")
      setDialogVisible(false)
      fetchUsers()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const handleDeactivate = async (userId: string) => {
    try {
      await usersApi.deactivate(userId)
      showToast.success("Success", "User deactivated successfully")
      fetchUsers()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const confirmDeactivate = (user: UserResponse) => {
    if (user.id === currentUser?.id) {
      showToast.warn("Warning", "You cannot deactivate yourself")
      return
    }
    confirmDialog({
      message: `Are you sure you want to deactivate ${user.full_name}?`,
      header: "Confirm Deactivate",
      icon: "pi pi-exclamation-triangle",
      accept: () => handleDeactivate(user.id),
    })
  }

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
          <Button
            label="Invite User"
            icon="pi pi-plus"
            onClick={openDialog}
            severity="help"
            raised
          />
        </div>

        <IconField iconPosition="left">
          <InputIcon className="pi pi-search" />
          <InputText
            value={globalFilterValue}
            onChange={onGlobalFilterChange}
            placeholder="Search users"
            className="w-full sm:w-auto"
          />
        </IconField>
      </div>
    )
  }

  const roleBodyTemplate = (rowData: UserResponse) => {
    const severityMap: Record<string, "success" | "info" | "warning"> = {
      admin: "success",
      hr: "info",
      employee: "warning",
    }
    return (
      <Tag
        value={rowData.role.toUpperCase()}
        severity={severityMap[rowData.role]}
      />
    )
  }

  const roleItemTemplate = (option: any) => {
    const severityMap: Record<string, "success" | "info" | "warning"> = {
      admin: "success",
      hr: "info",
      employee: "warning",
    }
    return <Tag value={option.label} severity={severityMap[option.value]} />
  }

  const roleFilterTemplate = (options: ColumnFilterElementTemplateOptions) => {
    return (
      <Dropdown
        value={options.value}
        options={roleOptions}
        onChange={(e: DropdownChangeEvent) => options.filterCallback(e.value, options.index)}
        itemTemplate={roleItemTemplate}
        placeholder="Select Role"
        className="p-column-filter"
        showClear
      />
    )
  }

  const statusBodyTemplate = (rowData: UserResponse) => {
    return (
      <Tag
        value={rowData.is_active ? "Active" : "Inactive"}
        severity={rowData.is_active ? "success" : "danger"}
      />
    )
  }

  const statusItemTemplate = (option: any) => {
    return (
      <Tag
        value={option.label}
        severity={option.value ? "success" : "danger"}
      />
    )
  }

  const statusFilterTemplate = (options: ColumnFilterElementTemplateOptions) => {
    return (
      <Dropdown
        value={options.value}
        options={statusOptions}
        onChange={(e: DropdownChangeEvent) => options.filterCallback(e.value, options.index)}
        itemTemplate={statusItemTemplate}
        placeholder="Select Status"
        className="p-column-filter"
        showClear
      />
    )
  }

  const actionsBodyTemplate = (rowData: UserResponse) => {
    if (rowData.id === currentUser?.id) return null
    return (
      <Button
        icon="pi pi-ban"
        className="p-button-rounded p-button-text p-button-danger p-button-sm"
        onClick={() => confirmDeactivate(rowData)}
        tooltip="Deactivate"
        disabled={!rowData.is_active}
      />
    )
  }

  if (!isAdmin) {
    return (
      <div className="text-center py-12">
        <i className="pi pi-lock text-6xl text-gray-400 mb-4"></i>
        <h2 className="text-2xl font-bold text-gray-700 mb-2">Access Denied</h2>
        <p className="text-gray-600">Only administrators can access this page.</p>
      </div>
    )
  }

  const header = renderHeader()

  return (
    <div className="card p-4">
      <ConfirmDialog />
      <DataTable
        value={users}
        paginator
        showGridlines
        rows={10}
        loading={loading}
        dataKey="id"
        stateKey="users-table"
        filters={filters}
        globalFilterFields={["full_name", "email", "role"]}
        header={header}
        emptyMessage="No users found."
        onFilter={(e) => setFilters(e.filters)}
        rowsPerPageOptions={[10, 25, 50]}
        className="p-datatable-sm"
      >
        <Column
          key="full_name"
          field="full_name"
          header="Name"
          filter
          filterPlaceholder="Search by name"
          sortable
          style={{ minWidth: "12rem" }}
        />
        <Column
          key="email"
          field="email"
          header="Email"
          filter
          filterPlaceholder="Search by email"
          sortable
          style={{ minWidth: "12rem" }}
        />
        <Column
          key="role"
          field="role"
          header="Role"
          body={roleBodyTemplate}
          filter
          filterElement={roleFilterTemplate}
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="is_active"
          field="is_active"
          header="Status"
          body={statusBodyTemplate}
          filter
          filterElement={statusFilterTemplate}
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="created_at"
          field="created_at"
          header="Created"
          body={(row) => formatDate(row.created_at)}
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="actions"
          header="Actions"
          body={actionsBodyTemplate}
          style={{ width: "100px", textAlign: "center" }}
        />
      </DataTable>

      {/* Create User Dialog */}
      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header="Invite User"
        style={{ width: "600px" }}
        modal
        className="p-fluid"
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            {!formData.employee_id && (
              <div className="field">
                <label className="font-bold">Full Name *</label>
                <InputText
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                  required
                  className={classNames({ "p-invalid": !formData.full_name })}
                />
              </div>
            )}

            <div className={classNames("field", { "col-span-2": !!formData.employee_id })}>
              <label className="font-bold">Email *</label>
              <InputText
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="field">
              <label className="font-bold">Password *</label>
              <Password
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                feedback
                toggleMask
                required
              />
            </div>

            <div className="field">
              <label className="font-bold">Role *</label>
              <Dropdown
                value={formData.role}
                options={roleOptions}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.value })
                }
              />
            </div>
          </div>

          <div className="field">
            <label className="font-bold">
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
                const employeeId = e.value || undefined
                const selectedEmployee = employeeId
                  ? employees.find((emp) => emp.id === employeeId)
                  : null

                setFormData({
                  ...formData,
                  employee_id: employeeId,
                  // Use employee's name when linking, clear when unlinking
                  full_name: selectedEmployee ? selectedEmployee.name : formData.full_name,
                  // Clear department and job_role when linking to existing employee
                  department: employeeId ? "" : formData.department,
                  job_role: employeeId ? "" : formData.job_role,
                })
              }}
              placeholder="Select employee (optional)"
              filter
              showClear
            />
            {formData.employee_id && (
              <small className="text-gray-500 block mt-1">
                Employee name will be used automatically
              </small>
            )}
          </div>

          {!formData.employee_id && (
            <div className="grid grid-cols-2 gap-4">
              <div className="field">
                <label className="font-bold">Department</label>
                <InputText
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                  placeholder="Will be created if not linked"
                />
              </div>

              <div className="field">
                <label className="font-bold">Job Role</label>
                <InputText
                  value={formData.job_role}
                  onChange={(e) =>
                    setFormData({ ...formData, job_role: e.target.value })
                  }
                  placeholder="Will be created if not linked"
                />
              </div>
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
              label="Create User"
              icon="pi pi-check"
              onClick={handleSubmit}
            />
          </div>
        </div>
      </Dialog>
    </div>
  )
}

