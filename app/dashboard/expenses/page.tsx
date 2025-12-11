"use client";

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
import { expensesApi, Expense, ExpenseCreate, ExpenseUpdate } from "@/lib/api/expenses";
import { employeesApi, Employee } from "@/lib/api/employees";
import { useUser } from "@/lib/contexts/UserContext";
import { showToast } from "@/lib/services/toast";
import { formatDate, formatCurrency, formatApiError } from "@/lib/utils";

export default function ExpensesPage() {
  const { user } = useUser();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [employeeFilter, setEmployeeFilter] = useState<string | null>(null);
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
    if (isAdminOrHR) {
      fetchEmployees();
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [statusFilter, employeeFilter]);

  const fetchExpenses = async () => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setLoading(true);

    try {
      const params: any = {};
      if (statusFilter) {
        params.status = statusFilter;
      }
      if (employeeFilter && isAdminOrHR) {
        params.employee_id = employeeFilter;
      }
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
    try {
      const data = await employeesApi.getAll();
      setEmployees(data.employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const openDialog = (expense?: Expense) => {
    if (expense) {
      setSelectedExpense(expense);
      setFormData({
        title: expense.title,
        amount: expense.amount,
        description: expense.description || "",
        expense_date: expense.expense_date,
        receipt_url: expense.receipt_url || "",
        employee_id: expense.employee_id,
      });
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

  const handleSubmit = async () => {
    try {
      if (selectedExpense) {
        // Update
        const updateData: ExpenseUpdate = {
          title: formData.title,
          amount: formData.amount,
          description: formData.description || undefined,
          expense_date: formData.expense_date,
          receipt_url: formData.receipt_url || undefined,
        };
        await expensesApi.update(selectedExpense.id, updateData);
        showToast.success("Success", "Expense updated successfully");
      } else {
        // Create
        await expensesApi.create(formData);
        showToast.success("Success", "Expense submitted successfully");
      }
      setDialogVisible(false);
      fetchExpenses();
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

  const handleDelete = async () => {
    if (!selectedExpense) return;
    try {
      await expensesApi.delete(selectedExpense.id);
      showToast.success("Success", "Expense deleted successfully");
      setSelectedExpense(null);
      fetchExpenses();
    } catch (error: any) {
      showToast.error("Error", formatApiError(error));
    }
  };

  const confirmDelete = (expense: Expense) => {
    setSelectedExpense(expense);
    confirmDialog({
      message: `Are you sure you want to delete expense "${expense.title}"?`,
      header: "Confirm Delete",
      icon: "pi pi-exclamation-triangle",
      accept: handleDelete,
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
    const canEdit = isAdminOrHR || (isEmployee && rowData.status === "pending");
    const canDelete = isAdminOrHR || (isEmployee && rowData.status === "pending");
    const canApprove = isAdminOrHR && rowData.status === "pending";
    const canReimburse = isAdminOrHR && rowData.status === "approved";

    return (
      <div className="flex gap-2">
        {canEdit && (
          <Button
            icon="pi pi-pencil"
            className="p-button-rounded p-button-text p-button-sm"
            onClick={() => openDialog(rowData)}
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
    <div className="flex justify-between items-center flex-wrap gap-4">
      <h2 className="text-2xl font-bold">Expenses</h2>
      <div className="flex gap-2 flex-wrap">
        <Dropdown
          value={statusFilter}
          options={statusOptions}
          onChange={(e) => setStatusFilter(e.value)}
          placeholder="Filter by status"
          className="w-48"
        />
        {isAdminOrHR && (
          <Dropdown
            value={employeeFilter}
            options={[
              { label: "All Employees", value: null },
              ...employees.map((e) => ({
                label: e.name,
                value: e.id,
              })),
            ]}
            onChange={(e) => setEmployeeFilter(e.value)}
            placeholder="Filter by employee"
            className="w-48"
            showClear
          />
        )}
        <span className="p-input-icon-left">
          <i className="pi pi-search" />
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search expenses"
          />
        </span>
        <Button
          label="Add Expense"
          icon="pi pi-plus"
          onClick={() => openDialog()}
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
        className="p-datatable-sm"
      >
        {isAdminOrHR && (
          <Column
            field="employee_id"
            header="Employee"
            body={(row) => {
              const employee = employees.find((e) => e.id === row.employee_id);
              return employee ? employee.name : "Unknown";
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

      {/* Create/Edit Dialog */}
      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header={selectedExpense ? "Edit Expense" : "Submit Expense"}
        style={{ width: "500px" }}
        modal
      >
        <div className="flex flex-col gap-4 mt-4">
          {isAdminOrHR && !selectedExpense && (
            <div>
              <label className="block text-sm font-medium mb-2">
                Employee (Optional - defaults to yourself)
              </label>
              <Dropdown
                value={formData.employee_id}
                options={[
                  { label: "Myself (Current User)", value: undefined },
                  ...employees.map((e) => ({
                    label: `${e.name} (${e.department})`,
                    value: e.id,
                  })),
                ]}
                onChange={(e) =>
                  setFormData({ ...formData, employee_id: e.value })
                }
                className="w-full"
                placeholder="Select employee (optional)"
                filter
                showClear
              />
              <p className="text-xs text-gray-500 mt-1">
                Select an employee to submit expense on their behalf
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">Title *</label>
            <InputText
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Amount *</label>
              <InputNumber
                value={parseFloat(formData.amount) || 0}
                onValueChange={(e) =>
                  setFormData({ ...formData, amount: e.value?.toString() || "" })
                }
                mode="currency"
                currency="INR"
                locale="en-IN"
                className="w-full"
                min={0}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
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
                showIcon
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <InputTextarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full"
              rows={4}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Receipt URL</label>
            <InputText
              value={formData.receipt_url}
              onChange={(e) =>
                setFormData({ ...formData, receipt_url: e.target.value })
              }
              className="w-full"
              placeholder="https://..."
            />
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              label="Cancel"
              icon="pi pi-times"
              onClick={() => setDialogVisible(false)}
              className="p-button-text"
            />
            <Button
              label={selectedExpense ? "Update" : "Submit"}
              icon="pi pi-check"
              onClick={handleSubmit}
            />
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
            <label className="block text-sm font-medium mb-2">
              Rejection Reason *
            </label>
            <InputTextarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full"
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
