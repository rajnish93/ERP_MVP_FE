"use client";

import apiClient from "@/lib/api/client";
import { useEffect, useState, useRef } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { InputNumber } from "primereact/inputnumber";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { Calendar } from "primereact/calendar";
import { Dropdown } from "primereact/dropdown";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { FileUpload, FileUploadHandlerEvent } from "primereact/fileupload";
import { Image } from "primereact/image";
import { expensesApi, Expense, ExpenseCreate, ExpenseUpdate } from "@/lib/api/expenses";
import { employeesApi, Employee } from "@/lib/api/employees";
import { useUser } from "@/lib/contexts/UserContext";
import { showToast } from "@/lib/services/toast";
import { formatDate, formatCurrency, formatApiError } from "@/lib/utils";
import { SecureImage } from "@/components/SecureImage";

export default function ExpensesPage() {
  const { user } = useUser();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  // Removed employees state - no longer needed for list display
  // const [employees, setEmployees] = useState<Employee[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]); // Keep for dropdown only if needed
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  // Removed employeeFilter as requested
  // const [employeeFilter, setEmployeeFilter] = useState<string | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [approveDialogVisible, setApproveDialogVisible] = useState(false);
  const [rejectDialogVisible, setRejectDialogVisible] = useState(false);
  const [reimburseDialogVisible, setReimburseDialogVisible] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [formData, setFormData] = useState<ExpenseCreate>({
    title: "",
    amount: "",
    description: "",
    expense_date: new Date().toISOString(),
    receipt_url: "",
    employee_id: undefined,
  });
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileUploadRef = useRef<FileUpload>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const isAdminOrHR = user?.role === "admin" || user?.role === "hr";
  const isEmployee = user?.role === "employee";

  const statusOptions = [
    { label: "All", value: null },
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
    { label: "Reimbursed", value: "reimbursed" },
  ];

  useEffect(() => {
    fetchExpenses();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [statusFilter, isAdminOrHR]);

  const fetchExpenses = async () => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setLoading(true);

    try {
      const params: any = {};
      if (statusFilter) {
        params.status = statusFilter;
      }
      // Removed employeeFilter logic
      // if (employeeFilter && isAdminOrHR) {
      //   params.employee_id = employeeFilter;
      // }
      const data = await expensesApi.getAll(params, signal);
      if (signal.aborted) return;
      setExpenses(data.expenses);
    } catch (error: any) {
      if (signal.aborted) return;
      showToast.error("Error", formatApiError(error));
      console.error("Error fetching expenses:", error);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  const fetchEmployees = async () => {
    if (!isAdminOrHR) return;
    try {
      const data = await employeesApi.getAll();
      if (data && data.employees) {
        setEmployees(data.employees);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const [isViewOnly, setIsViewOnly] = useState(false);

  /* Removed detailed logs */
  const openDialog = (expense?: Expense, viewOnly: boolean = false) => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsViewOnly(viewOnly);

    // Fetch employees for dropdown if we are creating/editing (not viewing) and list is empty
    if (isAdminOrHR && !viewOnly && employees.length === 0) {
      fetchEmployees();
    }

    if (expense) {
      setSelectedExpense(expense);
      console.log("expense::", expense);
      setFormData({
        title: expense.title,
        amount: expense.amount.toString(),
        description: expense.description || "",
        expense_date: expense.expense_date,
        receipt_url: expense.receipt_url || "",
        employee_id: expense.employee_id,
      });
      if (expense.receipt_url) {
        setPreviewUrl(expense.receipt_url);
      }
    } else {
      setSelectedExpense(null);
      setFormData({
        title: "",
        amount: "",
        description: "",
        expense_date: new Date().toISOString(),
        receipt_url: "",
        employee_id: undefined,
      });
    }
    setDialogVisible(true);
  };

  const onFileSelect = (event: any) => {
    const file = event.files[0];
    if (file) {
      setSelectedFile(file);
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
    }
  };

  const handleViewOriginal = async (url: string) => {
    if (!url) return;
    try {
      // If it's a secure upload, fetch with auth headers
      // Check for /uploads/ path
      if (url.startsWith("/uploads/")) {
        const response = await apiClient.get(url, { responseType: "blob" });
        const blob = new Blob([response.data], {
          type: response.headers["content-type"],
        });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, "_blank");

        // Clean up blob URL after a delay to allow browser to open it
        setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
      } else {
        // Standard URL (e.g. external)
        window.open(url, "_blank");
      }
    } catch (error) {
      console.error("Error opening file:", error);
      showToast.error("Error", "Could not open file");
    }
  };

  const onClearFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (selectedExpense && selectedExpense.receipt_url) {
      // If we are clearing a file that exists on the server
      setFormData({ ...formData, receipt_url: "" });
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.amount || !formData.expense_date) {
      showToast.error("Validation Error", "Please fill in all required fields.");
      return;
    }

    try {
      const data = new FormData();
      data.append("title", formData.title);
      data.append("amount", formData.amount.toString());
      data.append("expense_date", formData.expense_date);
      if (formData.description) data.append("description", formData.description);
      if (formData.employee_id) data.append("employee_id", formData.employee_id);

      if (selectedFile) {
        data.append("file", selectedFile);
      }

      if (selectedExpense) {
        // Update
        // Check if we need to explicitly clear receipt
        if (selectedExpense.receipt_url && !previewUrl && !selectedFile) {
          data.append("clear_receipt", "true");
        }

        await expensesApi.update(selectedExpense.id, data);
        showToast.success("Success", "Expense updated successfully");
      } else {
        // Create
        await expensesApi.create(data);
        showToast.success("Success", "Expense submitted successfully");
      }
      setDialogVisible(false);
      fetchExpenses();

      // Cleanup
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleApprove = async () => {
    if (!selectedExpense) return;
    try {
      await expensesApi.approve(selectedExpense.id);
      showToast.success("Success", "Expense approved successfully");
      setApproveDialogVisible(false);
      setSelectedExpense(null);
      fetchExpenses();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleReject = async () => {
    if (!selectedExpense || !rejectionReason.trim()) {
      showToast.warn("Warning", "Please provide a rejection reason");
      return;
    }
    try {
      await expensesApi.reject(selectedExpense.id, rejectionReason);
      showToast.success("Success", "Expense rejected successfully");
      setRejectDialogVisible(false);
      setRejectionReason("");
      setSelectedExpense(null);
      fetchExpenses();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleReimburse = async () => {
    if (!selectedExpense) return;
    try {
      await expensesApi.reimburse(selectedExpense.id);
      showToast.success("Success", "Expense marked as reimbursed successfully");
      setReimburseDialogVisible(false);
      setSelectedExpense(null);
      fetchExpenses();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const handleDelete = async (expense: Expense) => {
    try {
      await expensesApi.delete(expense.id);
      showToast.success("Success", "Expense deleted successfully");
      setSelectedExpense(null);
      fetchExpenses();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const confirmDelete = (expense: Expense) => {
    confirmDialog({
      message: `Are you sure you want to delete expense "${expense.title}"?`,
      header: "Confirm Delete",
      icon: "pi pi-exclamation-triangle",
      accept: () => handleDelete(expense),
    });
  };

  const statusBodyTemplate = (rowData: Expense) => {
    const severityMap: Record<string, "success" | "info" | "warning" | "danger"> = {
      pending: "warning",
      approved: "success",
      rejected: "danger",
      reimbursed: "info",
    };
    return (
      <Tag
        value={rowData.status.charAt(0).toUpperCase() + rowData.status.slice(1)}
        severity={severityMap[rowData.status]}
      />
    );
  };

  const amountBodyTemplate = (rowData: Expense) => {
    return formatCurrency(rowData.amount);
  };

  const actionsBodyTemplate = (rowData: Expense) => {
    // Expenses are locked if statuses is approved or reimbursed
    const isLocked = rowData.status === "approved" || rowData.status === "reimbursed";

    // Edit allowed if not locked AND (admin/hr OR (employee and pending))
    const canEdit = !isLocked && (isAdminOrHR || (isEmployee && rowData.status === "pending"));

    // Delete allowed if not locked AND (admin/hr OR (employee and pending))
    const canDelete = !isLocked && (isAdminOrHR || (isEmployee && rowData.status === "pending"));

    const canApprove = isAdminOrHR && rowData.status === "pending";
    const canReimburse = isAdminOrHR && rowData.status === "approved";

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
                setSelectedExpense(rowData);
                setApproveDialogVisible(true);
              }}
              tooltip="Approve"
            />
            <Button
              icon="pi pi-times"
              className="p-button-rounded p-button-text p-button-danger p-button-sm"
              onClick={() => {
                setSelectedExpense(rowData);
                setRejectDialogVisible(true);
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
              setSelectedExpense(rowData);
              setReimburseDialogVisible(true);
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
    );
  };

  const header = (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 bg-white/50 backdrop-blur-sm rounded-xl border border-white/60 shadow-sm mb-4">
      <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Expenses</h2>
      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
        <Dropdown
          value={statusFilter}
          options={statusOptions}
          onChange={(e) => setStatusFilter(e.value)}
          placeholder="Filter by status"
          className="w-full sm:w-40 [&_.p-dropdown-label]:text-gray-900 rounded-lg border-gray-200 bg-white/80"
        />
        {/* Employee Filter Removed as requested */}
        <span className="p-input-icon-left w-full sm:w-auto">
          <i className="pi pi-search text-gray-400" />
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search expenses"
            className="text-gray-900 w-full sm:w-56 rounded-lg border-gray-200 focus:border-orange-500 focus:ring-orange-500 hover:border-orange-400 transition-all bg-white/80"
          />
        </span>
        <Button
          label="Add Expense"
          icon="pi pi-plus"
          onClick={() => openDialog()}
          severity="warning"
          className="p-button-sm text-white"
          raised
        />
      </div>
    </div>
  );

  return (
    <div>
      <ConfirmDialog />
      <DataTable
        value={expenses}
        loading={loading}
        header={header}
        globalFilter={globalFilter}
        paginator
        rows={10}
        rowsPerPageOptions={[10, 25, 50]}
        emptyMessage="No expenses found"
        className="p-datatable-sm [&_.p-datatable-thead_th]:bg-orange-50 [&_.p-datatable-thead_th]:text-orange-700 [&_.p-datatable-tbody_tr]:transition-colors [&_.p-datatable-tbody_tr:hover]:bg-orange-50/30"
      >
        {isAdminOrHR && (
          <Column
            field="employee_name"
            header="Employee"
            body={(row) => {
              // Return server-provided name or fallback
              return row.employee_name || "Unknown";
            }}
            sortable
          />
        )}
        <Column field="title" header="Title" sortable filter />
        <Column
          field="amount"
          header="Amount"
          body={amountBodyTemplate}
          sortable
        />
        <Column
          field="expense_date"
          header="Date"
          body={(row) => formatDate(row.expense_date)}
          sortable
        />
        <Column
          field="status"
          header="Status"
          body={statusBodyTemplate}
          sortable
        />
        <Column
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
      >
        <div className="flex flex-col gap-4 mt-4">
          {isAdminOrHR && !selectedExpense && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Employee (Optional - defaults to yourself)
              </label>
              {formData.employee_id}
              <Dropdown
                value={formData.employee_id}
                options={employees.map((e) => ({
                  label: `${e.name} (${e.department})`,
                  value: e.id,
                }))}
                onChange={(e) =>
                  setFormData({ ...formData, employee_id: e.value })
                }
                className="w-full [&_.p-dropdown-label]:text-gray-900"
                placeholder="Select employee (optional)"
                filter
                showClear
                disabled={isViewOnly}
              />
              <p className="text-xs text-gray-500 mt-1">
                Select an employee to submit expense on their behalf
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
            <InputText
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full text-gray-900"
              required
              disabled={isViewOnly}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Amount *</label>
              <InputNumber
                value={parseFloat(formData.amount) || 0}
                onValueChange={(e) =>
                  setFormData({ ...formData, amount: e.value?.toString() || "" })
                }
                mode="currency"
                currency="INR"
                locale="en-IN"
                className="w-full [&_.p-inputtext]:text-gray-900"
                min={0}
                required
                disabled={isViewOnly}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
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
                className="w-full"
                inputClassName="text-gray-900"
                showIcon={!isViewOnly}
                disabled={isViewOnly}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <InputTextarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full text-gray-900"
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
                  {((previewUrl.match(/\.(jpg|jpeg|png|gif)$/i)) || (selectedFile && selectedFile.type.startsWith('image/'))) ? (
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
          setApproveDialogVisible(false);
          setSelectedExpense(null);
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
                setApproveDialogVisible(false);
                setSelectedExpense(null);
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
          setRejectDialogVisible(false);
          setSelectedExpense(null);
          setRejectionReason("");
        }}
        header="Reject Expense"
        style={{ width: "500px" }}
        modal
      >
        <div className="mt-4">
          <p className="mb-4">
            Are you sure you want to reject expense "{selectedExpense?.title}"?
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rejection Reason *
            </label>
            <InputTextarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full text-gray-900"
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
                setRejectDialogVisible(false);
                setSelectedExpense(null);
                setRejectionReason("");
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
          setReimburseDialogVisible(false);
          setSelectedExpense(null);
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
          <p className="text-xs text-gray-500 mt-4">
            This will mark the expense as reimbursed, indicating that payment
            has been made to the employee.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => {
                setReimburseDialogVisible(false);
                setSelectedExpense(null);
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
  );
}
