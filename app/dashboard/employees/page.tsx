"use client"

import React, { useState, useEffect, useRef } from "react"
import { classNames } from "primereact/utils"
import { FilterMatchMode, FilterOperator } from "primereact/api"
import { DataTable, DataTableFilterMeta } from "primereact/datatable"
import { Column, ColumnFilterElementTemplateOptions } from "primereact/column"
import { Button } from "primereact/button"
import { InputText } from "primereact/inputtext"
import { IconField } from "primereact/iconfield"
import { InputIcon } from "primereact/inputicon"
import { Tag } from "primereact/tag"
import { Dialog } from "primereact/dialog"
import { Calendar } from "primereact/calendar"
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog"
import { Dropdown, DropdownChangeEvent } from "primereact/dropdown"
import { employeesApi, Employee, EmployeeCreate, EmployeeUpdate } from "@/lib/api/employees"
import { useUser } from "@/lib/contexts/UserContext"
import { showToast } from "@/lib/services/toast"
import { formatDate, formatApiError } from "@/lib/utils"

const getDefaultFilters = (): DataTableFilterMeta => ({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  name: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  department: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  role: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  employee_id: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
  is_active: { value: null, matchMode: FilterMatchMode.EQUALS },
})

export default function EmployeesPage() {
  const { user } = useUser()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<DataTableFilterMeta>(getDefaultFilters())
  const [globalFilterValue, setGlobalFilterValue] = useState<string>("")

  // Dialog States
  const [dialogVisible, setDialogVisible] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [formData, setFormData] = useState<EmployeeCreate>({
    name: "",
    department: "",
    role: "",
    joining_date: new Date().toISOString(),
    employee_id: "",
    phone: "",
  })

  const abortControllerRef = useRef<AbortController | null>(null)
  const isAdminOrHR = user?.role === "admin" || user?.role === "hr"

  const statusOptions = [
    { label: "Active", value: true },
    { label: "Inactive", value: false },
  ]

  useEffect(() => {
    fetchEmployees()
    initFilters()
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  const fetchEmployees = async () => {
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal
    setLoading(true)

    try {
      const data = await employeesApi.getAll(undefined, signal)
      if (signal.aborted) return
      setEmployees(data.employees)
      setLoading(false)
    } catch (error: any) {
      if (signal.aborted) return
      showToast.error("Error", formatApiError(error))
      console.error("Error fetching employees:", error)
      setLoading(false)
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

  const openDialog = (employee?: Employee) => {
    if (employee) {
      setSelectedEmployee(employee)
      setFormData({
        name: employee.name,
        department: employee.department,
        role: employee.role,
        joining_date: employee.joining_date,
        employee_id: employee.employee_id || "",
        phone: employee.phone || "",
        user_id: employee.user_id,
      })
    } else {
      setSelectedEmployee(null)
      setFormData({
        name: "",
        department: "",
        role: "",
        joining_date: new Date().toISOString(),
        employee_id: "",
        phone: "",
      })
    }
    setDialogVisible(true)
  }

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
        }
        await employeesApi.update(selectedEmployee.id, updateData)
        showToast.success("Success", "Employee updated successfully")
      } else {
        // Create
        await employeesApi.create(formData)
        showToast.success("Success", "Employee created successfully")
      }
      setDialogVisible(false)
      fetchEmployees()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const handleDelete = async (employee: Employee) => {
    try {
      await employeesApi.delete(employee.id)
      showToast.success("Success", "Employee deleted successfully")
      setSelectedEmployee(null)
      fetchEmployees()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const confirmDelete = (employee: Employee) => {
    setSelectedEmployee(employee)
    confirmDialog({
      message: `Are you sure you want to delete ${employee.name}?`,
      header: "Confirm Delete",
      icon: "pi pi-exclamation-triangle",
      accept: () => handleDelete(employee),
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
            label="Add Employee"
            icon="pi pi-plus"
            onClick={() => openDialog()}
            disabled={!isAdminOrHR}
            tooltip={!isAdminOrHR ? "Only Admin and HR can create employees" : ""}
            severity="success"
            raised
          />
        </div>

        <IconField iconPosition="left">
          <InputIcon className="pi pi-search" />
          <InputText
            value={globalFilterValue}
            onChange={onGlobalFilterChange}
            placeholder="Search employees"
            className="w-full sm:w-auto"
          />
        </IconField>
      </div>
    )
  }

  const statusBodyTemplate = (rowData: Employee) => {
    return (
      <Tag
        value={rowData.is_active ? "Active" : "Inactive"}
        severity={rowData.is_active ? "success" : "danger"}
      />
    )
  }

  const statusItemTemplate = (option: any) => {
    return <Tag value={option.label} severity={option.value ? "success" : "danger"} />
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

  const actionsBodyTemplate = (rowData: Employee) => {
    if (!isAdminOrHR) return null
    const isAdmin = user?.role === "admin"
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
    )
  }

  const header = renderHeader()

  return (
    <div className="card p-4">
      <ConfirmDialog />
      <DataTable
        value={employees}
        paginator
        showGridlines
        rows={10}
        loading={loading}
        dataKey="id"
        stateKey="employees-table"
        filters={filters}
        globalFilterFields={["name", "department", "role", "employee_id", "phone"]}
        header={header}
        emptyMessage="No employees found."
        onFilter={(e) => setFilters(e.filters)}
        rowsPerPageOptions={[10, 25, 50]}
        className="p-datatable-sm"
      >
        <Column
          key="name"
          field="name"
          header="Name"
          filter
          filterPlaceholder="Search by name"
          sortable
          style={{ minWidth: "12rem" }}
        />
        <Column
          key="department"
          field="department"
          header="Department"
          filter
          filterPlaceholder="Search department"
          sortable
          style={{ minWidth: "12rem" }}
        />
        <Column
          key="role"
          field="role"
          header="Job Role"
          filter
          filterPlaceholder="Search role"
          sortable
          style={{ minWidth: "12rem" }}
        />
        <Column
          key="employee_id"
          field="employee_id"
          header="Employee ID"
          filter
          filterPlaceholder="Search ID"
          sortable
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="phone"
          field="phone"
          header="Phone"
          style={{ minWidth: "10rem" }}
        />
        <Column
          key="joining_date"
          field="joining_date"
          header="Joining Date"
          body={(row) => formatDate(row.joining_date)}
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
        {isAdminOrHR && (
          <Column
            key="actions"
            header="Actions"
            body={actionsBodyTemplate}
            style={{ width: "120px", textAlign: "center" }}
          />
        )}
      </DataTable>

      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header={selectedEmployee ? "Edit Employee" : "Add Employee"}
        style={{ width: "500px" }}
        modal
        className="p-fluid"
      >
        <div className="flex flex-col gap-4 mt-4">
          <div className="field">
            <label htmlFor="employee-name" className="font-bold">Name *</label>
            <InputText
              id="employee-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className={classNames({ "p-invalid": !formData.name })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="employee-department" className="font-bold">
                Department *
              </label>
              <InputText
                id="employee-department"
                value={formData.department}
                onChange={(e) =>
                  setFormData({ ...formData, department: e.target.value })
                }
                required
              />
            </div>

            <div className="field">
              <label htmlFor="employee-role" className="font-bold">Job Role *</label>
              <InputText
                id="employee-role"
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="employee-joining-date" className="font-bold">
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
              showIcon
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="employee-identifier" className="font-bold">
                Employee ID
              </label>
              <InputText
                id="employee-identifier"
                value={formData.employee_id}
                onChange={(e) =>
                  setFormData({ ...formData, employee_id: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="employee-phone" className="font-bold">Phone</label>
              <InputText
                id="employee-phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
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
  )
}
