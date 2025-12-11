import apiClient from "./client";

export interface Expense {
  id: string;
  company_id: string;
  employee_id: string;
  title: string;
  amount: string;
  description?: string;
  expense_date: string;
  status: "pending" | "approved" | "rejected" | "reimbursed";
  receipt_url?: string;
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseCreate {
  employee_id?: string;
  title: string;
  amount: string;
  description?: string;
  expense_date: string;
  receipt_url?: string;
}

export interface ExpenseUpdate {
  title?: string;
  amount?: string;
  description?: string;
  expense_date?: string;
  receipt_url?: string;
}

export interface ExpenseDetailResponse extends Expense {
  employee?: {
    id: string;
    name: string;
    department: string;
    role: string;
    employee_id?: string;
  };
  approver?: {
    id: string;
    full_name: string;
    email: string;
    role: string;
  };
}

export interface ExpenseListResponse {
  expenses: Expense[];
  total: number;
  total_amount: string;
}

export interface ExpenseSummaryResponse {
  total_expenses: number;
  total_amount: string;
  pending_expenses: number;
  pending_amount: string;
  approved_expenses: number;
  approved_amount: string;
  rejected_expenses: number;
  rejected_amount: string;
  reimbursed_expenses: number;
  reimbursed_amount: string;
}

export const expensesApi = {
  async getAll(params?: {
    status?: "pending" | "approved" | "rejected" | "reimbursed";
    employee_id?: string;
    start_date?: string;
    end_date?: string;
    min_amount?: string;
    max_amount?: string;
    search?: string;
  }, signal?: AbortSignal): Promise<ExpenseListResponse> {
    const response = await apiClient.get<ExpenseListResponse>("/expenses", { params, signal });
    return response.data;
  },

  async getById(id: string): Promise<ExpenseDetailResponse> {
    const response = await apiClient.get<ExpenseDetailResponse>(`/expenses/${id}`);
    return response.data;
  },

  async create(data: ExpenseCreate): Promise<Expense> {
    const response = await apiClient.post<Expense>("/expenses", data);
    return response.data;
  },

  async update(id: string, data: ExpenseUpdate): Promise<Expense> {
    const response = await apiClient.patch<Expense>(`/expenses/${id}`, data);
    return response.data;
  },

  async approve(id: string): Promise<Expense> {
    const response = await apiClient.post<Expense>(`/expenses/${id}/approve`);
    return response.data;
  },

  async reject(id: string, rejection_reason: string): Promise<Expense> {
    const response = await apiClient.post<Expense>(`/expenses/${id}/reject`, {
      rejection_reason,
    });
    return response.data;
  },

  async reimburse(id: string): Promise<Expense> {
    const response = await apiClient.post<Expense>(`/expenses/${id}/reimburse`);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/expenses/${id}`);
  },

  async getSummary(): Promise<ExpenseSummaryResponse> {
    const response = await apiClient.get<ExpenseSummaryResponse>("/expenses/summary");
    return response.data;
  },
};

