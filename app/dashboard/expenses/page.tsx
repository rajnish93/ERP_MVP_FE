"use client"

import apiClient from "@/lib/api/client"
import React, { useState, useEffect, useRef } from "react"
import { classNames } from "primereact/utils"
import { FilterMatchMode, FilterOperator } from "primereact/api"
import { DataTable, DataTableFilterMeta } from "primereact/datatable"
import { Column, ColumnFilterElementTemplateOptions } from "primereact/column"
import { Button } from "primereact/button"
import { InputText } from "primereact/inputtext"
import { InputTextarea } from "primereact/inputtextarea"
import { InputNumber } from "primereact/inputnumber"
import { IconField } from "primereact/iconfield"
import { InputIcon } from "primereact/inputicon"
import { Tag } from "primereact/tag"
import { Dialog } from "primereact/dialog"
import { Calendar } from "primereact/calendar"
import { Dropdown, DropdownChangeEvent } from "primereact/dropdown"
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog"
import { FileUpload, FileUploadHandlerEvent } from "primereact/fileupload"
import { Image } from "primereact/image"
import { expensesApi, Expense, ExpenseCreate, ExpenseUpdate } from "@/lib/api/expenses"
import { employeesApi, Employee } from "@/lib/api/employees"
import { useUser } from "@/lib/contexts/UserContext"
import { showToast } from "@/lib/services/toast"
import { formatDate, formatCurrency, formatApiError } from "@/lib/utils"
import { SecureImage } from "@/components/SecureImage"

const getDefaultFilters = (): DataTableFilterMeta => ({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  title: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.CONTAINS }],
  },
  amount: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.EQUALS }],
  },
  status: { value: null, matchMode: FilterMatchMode.EQUALS },
  employee_name: {
    operator: FilterOperator.AND,
    constraints: [{ value: null, matchMode: FilterMatchMode.STARTS_WITH }],
  },
})

export default function ExpensesPage() {
  const { user } = useUser()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<DataTableFilterMeta>(getDefaultFilters())
  const [globalFilterValue, setGlobalFilterValue] = useState<string>("")

  // Dialog States
  const [dialogVisible, setDialogVisible] = useState(false)
  const [approveDialogVisible, setApproveDialogVisible] = useState(false)
  const [rejectDialogVisible, setRejectDialogVisible] = useState(false)
  const [reimburseDialogVisible, setReimburseDialogVisible] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  // Use a modified type for the form where amount can be number | null during editing
  const [formData, setFormData] = useState<Omit<ExpenseCreate, 'amount'> & { amount: number | null }>({
    title: "",
    amount: null,
    description: "",
    expense_date: new Date().toISOString(),
    receipt_url: "",
    employee_id: undefined,
  })

  // File Upload State
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewMimeType, setPreviewMimeType] = useState<string | null>(null)
  const fileUploadRef = useRef<FileUpload>(null)
  const previewUrlRef = useRef<string | null>(null) // Ref for cleanup

  const abortControllerRef = useRef<AbortController | null>(null)
  const isAdminOrHR = user?.role === "admin" || user?.role === "hr"
  const isEmployee = user?.role === "employee"

  const [isViewOnly, setIsViewOnly] = useState(false)

  const statusOptions = [
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
    { label: "Reimbursed", value: "reimbursed" },
  ]

  useEffect(() => {
    fetchExpenses()
    initFilters()
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current && previewUrlRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  // Sync ref with state
  useEffect(() => {
    previewUrlRef.current = previewUrl
  }, [previewUrl])

  const fetchExpenses = async () => {
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal
    setLoading(true)

    try {
      // Changed to fetch all expenses for client-side filtering to match other pages
      const data = await expensesApi.getAll({}, signal)
      if (signal.aborted) return
      setExpenses(data.expenses)
      setLoading(false)
    } catch (error: any) {
      if (signal.aborted) return
      showToast.error("Error", formatApiError(error))
      console.error("Error fetching expenses:", error)
      setLoading(false)
    }
  }

  const fetchEmployees = async () => {
    if (!isAdminOrHR) return
    try {
      const data = await employeesApi.getAll()
      if (data && data.employees) {
        setEmployees(data.employees)
      }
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

  const openDialog = (expense?: Expense, viewOnly: boolean = false) => {
    // Cleanup previous blob URL if exists
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }

    setSelectedFile(null)
    setPreviewUrl(null)
    setIsViewOnly(viewOnly)

    // Fetch employees for dropdown if we are creating/editing (not viewing) and list is empty
    if (isAdminOrHR && !viewOnly && employees.length === 0) {
      fetchEmployees()
    }

    if (expense) {
      setSelectedExpense(expense)
      setFormData({
        title: expense.title,
        amount: expense.amount,
        description: expense.description || "",
        expense_date: expense.expense_date,
        receipt_url: expense.receipt_url || "",
        employee_id: expense.employee_id,
      })
      if (expense.receipt_url) {
        setPreviewUrl(expense.receipt_url)
        // Detect MIME type for existing URL
        detectMimeType(expense.receipt_url)
      } else {
        setPreviewMimeType(null)
      }
    } else {
      setSelectedExpense(null)
      setPreviewMimeType(null)
      setFormData({
        title: "",
        amount: null,
        description: "",
        expense_date: new Date().toISOString(),
        receipt_url: "",
        employee_id: undefined,
      })
    }
    setDialogVisible(true)
  }

  const onFileSelect = (event: any) => {
    const file = event.files[0]
    if (file) {
      // Revoke previous blob URL explicitly before setting new one
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl)
      }
      setSelectedFile(file)
      setPreviewMimeType(file.type)
      const objectUrl = URL.createObjectURL(file)
      setPreviewUrl(objectUrl)
    }
  }

  const detectMimeType = async (url: string) => {
    try {
      if (url.startsWith("blob:")) return // Already handled by onFileSelect
      const response = await fetch(url, { method: "HEAD" })
      const contentType = response.headers.get("content-type")
      if (contentType) setPreviewMimeType(contentType)
    } catch (error) {
      console.error("Error detecting mime type:", error)
    }
  }

  const handleViewOriginal = async (url: string) => {
    if (!url) return
    try {
      if (url.startsWith("/uploads/")) {
        const response = await apiClient.get(url, { responseType: "blob" })
        const blob = new Blob([response.data], {
          type: response.headers["content-type"],
        })
        const blobUrl = URL.createObjectURL(blob)
        const newWindow = window.open(blobUrl, "_blank")

        // Poll for window closure to revoke URL safely
        if (newWindow) {
          const timer = setInterval(() => {
            if (newWindow.closed) {
              clearInterval(timer)
              URL.revokeObjectURL(blobUrl)
            }
          }, 1000)

          // Safety fallback: 5 minutes
          setTimeout(() => {
            clearInterval(timer)
            URL.revokeObjectURL(blobUrl)
          }, 300000)
        } else {
          // If popup blocked, revoke immediately to avoid leak
          URL.revokeObjectURL(blobUrl)
          showToast.warn("Popup Blocked", "Please allow popups to view the receipt.")
        }
      } else {
        window.open(url, "_blank")
      }
    } catch (error) {
      console.error("Error opening file:", error)
      showToast.error("Error", "Could not open file")
    }
  }

  const onClearFile = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setPreviewMimeType(null)
    if (selectedExpense && selectedExpense.receipt_url) {
      setFormData({ ...formData, receipt_url: "" })
    }
  }

  const handleSubmit = async () => {
    if (!formData.title || !formData.amount || !formData.expense_date) {
      showToast.error("Validation Error", "Please fill in all required fields.")
      return
    }

    try {
      const data = new FormData()
      data.append("title", formData.title)
      data.append("amount", formData.amount?.toString() || "0")
      data.append("expense_date", formData.expense_date)
      if (formData.description) data.append("description", formData.description)
      if (formData.employee_id) data.append("employee_id", formData.employee_id)

      if (selectedFile) {
        data.append("file", selectedFile)
      }

      if (selectedExpense) {
        if (selectedExpense.receipt_url && !previewUrl && !selectedFile) {
          data.append("clear_receipt", "true")
        }
        await expensesApi.update(selectedExpense.id, data)
        showToast.success("Success", "Expense updated successfully")
      } else {
        await expensesApi.create(data)
        showToast.success("Success", "Expense submitted successfully")
      }
      setDialogVisible(false)
      fetchExpenses()
      fetchExpenses()
      setSelectedFile(null)
      setPreviewUrl(null)
      setPreviewMimeType(null)
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const handleApprove = async () => {
    if (!selectedExpense) return
    try {
      await expensesApi.approve(selectedExpense.id)
      showToast.success("Success", "Expense approved successfully")
      setApproveDialogVisible(false)
      setSelectedExpense(null)
      fetchExpenses()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const handleReject = async () => {
    if (!selectedExpense || !rejectionReason.trim()) {
      showToast.warn("Warning", "Please provide a rejection reason")
      return
    }
    try {
      await expensesApi.reject(selectedExpense.id, rejectionReason)
      showToast.success("Success", "Expense rejected successfully")
      setRejectDialogVisible(false)
      setRejectionReason("")
      setSelectedExpense(null)
      fetchExpenses()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const handleReimburse = async () => {
    if (!selectedExpense) return
    try {
      await expensesApi.reimburse(selectedExpense.id)
      showToast.success("Success", "Expense marked as reimbursed successfully")
      setReimburseDialogVisible(false)
      setSelectedExpense(null)
      fetchExpenses()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const handleDelete = async (expense: Expense) => {
    try {
      await expensesApi.delete(expense.id)
      showToast.success("Success", "Expense deleted successfully")
      setSelectedExpense(null)
      fetchExpenses()
    } catch (error: any) {
      showToast.error("Error", formatApiError(error))
    }
  }

  const confirmDelete = (expense: Expense) => {
    confirmDialog({
      message: `Are you sure you want to delete expense "${expense.title}"?`,
      header: "Confirm Delete",
      icon: "pi pi-exclamation-triangle",
      accept: () => handleDelete(expense),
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
            label="Add Expense"
            icon="pi pi-plus"
            onClick={() => openDialog()}
            raised
            className="text-white"
          />
        </div>

        <IconField iconPosition="left">
          <InputIcon className="pi pi-search" />
          <InputText
            value={globalFilterValue}
            onChange={onGlobalFilterChange}
            placeholder="Search expenses"
            className="w-full sm:w-auto"
          />
        </IconField>
      </div>
    )
  }

  const statusBodyTemplate = (rowData: Expense) => {
    const severityMap: Record<string, "success" | "info" | "warning" | "danger" | null> = {
      pending: "warning",
      approved: "success",
      rejected: "danger",
      reimbursed: "info",
    }
    return (
      <Tag
        value={rowData.status.charAt(0).toUpperCase() + rowData.status.slice(1)}
        severity={severityMap[rowData.status]}
      />
    )
  }

  const statusItemTemplate = (option: any) => {
    const severityMap: Record<string, "success" | "info" | "warning" | "danger" | null> = {
      pending: "warning",
      approved: "success",
      rejected: "danger",
      reimbursed: "info",
    }
    return <Tag value={option.label} severity={severityMap[option.value]} />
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

  const amountBodyTemplate = (rowData: Expense) => {
    return formatCurrency(rowData.amount)
  }

  const actionsBodyTemplate = (rowData: Expense) => {
    const isLocked = rowData.status === "approved" || rowData.status === "reimbursed"
    const canEdit = !isLocked && (isAdminOrHR || (isEmployee && rowData.status === "pending"))
    const canDelete = !isLocked && (isAdminOrHR || (isEmployee && rowData.status === "pending"))
    const canApprove = isAdminOrHR && rowData.status === "pending"
    const canReimburse = isAdminOrHR && rowData.status === "approved"

    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-eye"
          className="p-button-rounded p-button-text p-button-info p-button-sm"
          onClick={() => openDialog(rowData, true)}
          tooltip="View Details"
        />
        {canEdit && (
          <Button
            icon="pi pi-pencil"
            className="p-button-rounded p-button-text p-button-sm"
            onClick={() => openDialog(rowData, false)}
            tooltip="Edit"
          />
        )}
        {canApprove && (
          <>
            <Button
              icon="pi pi-check"
              className="p-button-rounded p-button-text p-button-success p-button-sm"
              onClick={() => {
                setSelectedExpense(rowData)
                setApproveDialogVisible(true)
              }}
              tooltip="Approve"
            />
            <Button
              icon="pi pi-times"
              className="p-button-rounded p-button-text p-button-danger p-button-sm"
              onClick={() => {
                setSelectedExpense(rowData)
                setRejectDialogVisible(true)
              }}
              tooltip="Reject"
            />
          </>
        )}
        {canReimburse && (
          <Button
            icon="pi pi-money-bill"
            className="p-button-rounded p-button-text p-button-info p-button-sm"
            onClick={() => {
              setSelectedExpense(rowData)
              setReimburseDialogVisible(true)
            }}
            tooltip="Mark as Reimbursed"
          />
        )}
        {canDelete && (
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
        value={expenses}
        paginator
        showGridlines
        rows={10}
        loading={loading}
        dataKey="id"
        stateKey="expenses-table"
        filters={filters}
        globalFilterFields={["title", "employee_name"]}
        header={header}
        emptyMessage="No expenses found."
        onFilter={(e) => setFilters(e.filters)}
        rowsPerPageOptions={[10, 25, 50]}
        className="p-datatable-sm"
      >
        {isAdminOrHR && (
          <Column
            key="employee_name"
            field="employee_name"
            header="Employee"
            body={(row) => row.employee_name || "Unknown"}
            sortable
            filter
            filterPlaceholder="Search employee"
          />
        )}
        <Column
          key="title"
          field="title"
          header="Title"
          sortable
          filter
          filterPlaceholder="Search title"
        />
        <Column
          key="amount"
          field="amount"
          header="Amount"
          body={amountBodyTemplate}
          sortable
          filter
          filterPlaceholder="Search amount"
        />
        <Column
          key="expense_date"
          field="expense_date"
          header="Date"
          body={(row) => formatDate(row.expense_date)}
          sortable
        />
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
          key="actions"
          header="Actions"
          body={actionsBodyTemplate}
          style={{ width: "200px" }}
        />
      </DataTable>

      {/* Create/Edit/View Dialog */}
      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header={isViewOnly ? "View Expense" : (selectedExpense ? "Edit Expense" : "Submit Expense")}
        style={{ width: "500px" }}
        modal
        className="p-fluid"
      >
        <div className="flex flex-col gap-4 mt-4">
          {isAdminOrHR && !selectedExpense && (
            <div className="field">
              <label className="font-bold">
                Employee (Optional - defaults to yourself)
              </label>
              <Dropdown
                value={formData.employee_id}
                options={employees.map((e) => ({
                  label: `${e.name} (${e.department})`,
                  value: e.id,
                }))}
                onChange={(e) =>
                  setFormData({ ...formData, employee_id: e.value })
                }
                placeholder="Select employee (optional)"
                filter
                showClear
                disabled={isViewOnly}
              />
              <small className="text-gray-500 block mt-1">
                Select an employee to submit expense on their behalf
              </small>
            </div>
          )}

          <div className="field">
            <label className="font-bold">Title *</label>
            <InputText
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              disabled={isViewOnly}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="field">
              <label className="font-bold">Amount *</label>
              <InputNumber
                value={formData.amount}
                onValueChange={(e) =>
                  setFormData({ ...formData, amount: e.value !== undefined ? e.value : null })
                }
                mode="currency"
                currency="INR"
                locale="en-IN"
                min={0}
                required
                disabled={isViewOnly}
              />
            </div>

            <div className="field">
              <label className="font-bold">
                Expense Date *
              </label>
              <Calendar
                value={new Date(formData.expense_date)}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    expense_date: e.value?.toISOString() || "",
                  })
                }
                dateFormat="yy-mm-dd"
                showIcon={!isViewOnly}
                disabled={isViewOnly}
              />
            </div>
          </div>

          <div className="field">
            <label className="font-bold">Description</label>
            <InputTextarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={4}
              disabled={isViewOnly}
            />
          </div>

          <div className="field">
            <label className="mb-3 font-bold">Receipt</label>
            <div className="flex flex-col gap-3">
              {/* 1. Preview Area */}
              {previewUrl ? (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded border border-gray-200">
                  {/* Image Preview if it's an image */}
                  {(previewMimeType?.startsWith('image/') || (!previewMimeType && previewUrl.match(/\.(jpg|jpeg|png|gif)$/i)) || (selectedFile && selectedFile.type.startsWith('image/'))) ? (
                    <SecureImage src={previewUrl} alt="Preview" className="h-16 w-16 object-cover rounded" />
                  ) : (
                    <i className="pi pi-file-pdf text-4xl text-red-500" />
                  )}

                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {selectedFile ? selectedFile.name : "Existing Receipt"}
                    </p>
                    {!selectedFile && (
                      <button
                        type="button"
                        onClick={() => previewUrl && handleViewOriginal(previewUrl)}
                        className="text-xs text-blue-600 hover:underline bg-transparent border-none p-0 cursor-pointer"
                      >
                        View Original
                      </button>
                    )}
                  </div>

                  {!isViewOnly && (
                    <Button
                      icon="pi pi-times"
                      className="p-button-danger p-button-text p-button-rounded"
                      onClick={onClearFile}
                      tooltip="Remove Receipt"
                    />
                  )}
                </div>
              ) : (
                /* 2. Upload Area */
                !isViewOnly ? (
                  <FileUpload
                    ref={fileUploadRef}
                    mode="basic"
                    name="file"
                    accept="image/*,application/pdf"
                    maxFileSize={5000000}
                    onSelect={onFileSelect}
                    auto={false}
                    chooseLabel="Select Receipt"
                    className="w-full"
                  />
                ) : (
                  <p className="text-sm text-gray-500 italic">No receipt attached.</p>
                )
              )}
              {!isViewOnly && <small className="text-gray-500">Supported: JPEG, PNG, PDF (Max 5MB)</small>}
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              label={isViewOnly ? "Close" : "Cancel"}
              icon="pi pi-times"
              onClick={() => setDialogVisible(false)}
              className="p-button-text"
            />
            {!isViewOnly && (
              <Button
                label={selectedExpense ? "Update" : "Submit"}
                icon="pi pi-check"
                onClick={handleSubmit}
              />
            )}
          </div>
        </div>
      </Dialog>

      {/* Approve Dialog */}
      <Dialog
        visible={approveDialogVisible}
        onHide={() => {
          setApproveDialogVisible(false)
          setSelectedExpense(null)
        }}
        header="Approve Expense"
        style={{ width: "400px" }}
        modal
      >
        <div className="mt-4">
          <p>
            Are you sure you want to approve expense "
            {selectedExpense?.title}"?
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => {
                setApproveDialogVisible(false)
                setSelectedExpense(null)
              }}
              className="p-button-text"
            />
            <Button
              label="Approve"
              icon="pi pi-check"
              onClick={handleApprove}
              className="p-button-success"
            />
          </div>
        </div>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog
        visible={rejectDialogVisible}
        onHide={() => {
          setRejectDialogVisible(false)
          setSelectedExpense(null)
          setRejectionReason("")
        }}
        header="Reject Expense"
        style={{ width: "500px" }}
        modal
        className="p-fluid"
      >
        <div className="mt-4 flex flex-col gap-4">
          <p>
            Are you sure you want to reject expense "{selectedExpense?.title}"?
          </p>
          <div className="field">
            <label className="font-bold">
              Rejection Reason *
            </label>
            <InputTextarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              placeholder="Please provide a reason for rejection..."
              required
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => {
                setRejectDialogVisible(false)
                setSelectedExpense(null)
                setRejectionReason("")
              }}
              className="p-button-text"
            />
            <Button
              label="Reject"
              icon="pi pi-times"
              onClick={handleReject}
              className="p-button-danger"
            />
          </div>
        </div>
      </Dialog>

      {/* Reimburse Dialog */}
      <Dialog
        visible={reimburseDialogVisible}
        onHide={() => {
          setReimburseDialogVisible(false)
          setSelectedExpense(null)
        }}
        header="Mark Expense as Reimbursed"
        style={{ width: "400px" }}
        modal
      >
        <div className="mt-4">
          <p>
            Are you sure you want to mark expense "{selectedExpense?.title}" as
            reimbursed?
          </p>
          {selectedExpense && (
            <div className="mt-4 p-3 bg-gray-50 rounded">
              <p className="text-sm text-gray-600">
                Amount: <span className="font-semibold">{formatCurrency(selectedExpense.amount)}</span>
              </p>
            </div>
          )}
          <small className="text-gray-500 block mt-4">
            This will mark the expense as reimbursed, indicating that payment
            has been made to the employee.
          </small>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => {
                setReimburseDialogVisible(false)
                setSelectedExpense(null)
              }}
              className="p-button-text"
            />
            <Button
              label="Mark as Reimbursed"
              icon="pi pi-money-bill"
              onClick={handleReimburse}
              className="p-button-info"
            />
          </div>
        </div>
      </Dialog>
    </div>
  )
}
