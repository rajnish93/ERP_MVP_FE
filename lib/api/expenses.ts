import apiClient from "./client";
import { UUID } from "crypto";

export interface Expense {
  id: string;
  company_id: string;
  employee_id: string;
  employee_name?: string;
  employee_code?: string;
  title: string;
  amount: number;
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
  title: string;
  amount: string;
  description?: string;
  expense_date: string;
  employee_id?: string;
  receipt_url?: string;
}

export interface ExpenseUpdate {
  title?: string;
  amount?: string;
  description?: string;
  expense_date?: string;
  employee_id?: string;
  receipt_url?: string;
}

export const expensesApi = {
  async getAll(params?: any, signal?: AbortSignal) {
    const response = await apiClient.get<ExpenseListResponse>("/expenses/", {
      params,
      signal,
    });
    return response.data;
  },

  async create(data: FormData) {
    const response = await apiClient.post<Expense>("/expenses/", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  async update(id: string, data: FormData) {
    const response = await apiClient.patch<Expense>(`/expenses/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  async approve(id: string) {
    const response = await apiClient.post<Expense>(`/expenses/${id}/approve`);
    return response.data;
  },

  async reject(id: string, rejectionReason: string) {
    const response = await apiClient.post<Expense>(`/expenses/${id}/reject`, {
      rejection_reason: rejectionReason,
    });
    return response.data;
  },

  async reimburse(id: string) {
    const response = await apiClient.post<Expense>(`/expenses/${id}/reimburse`);
    return response.data;
  },

  async delete(id: string) {
    await apiClient.delete(`/expenses/${id}`);
  },

  async getSummary() {
    const response = await apiClient.get<ExpenseSummary>("/expenses/summary");
    return response.data;
  },
};

export interface ExpenseListResponse {
  expenses: Expense[];
  total: number;
  total_amount: number;
}

export interface ExpenseSummary {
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
