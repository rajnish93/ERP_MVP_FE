"use client";

import { useEffect, useState, useRef } from "react";
import { Card } from "primereact/card";
import { useUser } from "@/lib/contexts/UserContext";
import { employeesApi } from "@/lib/api/employees";
import { assetsApi } from "@/lib/api/assets";
import { expensesApi } from "@/lib/api/expenses";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useUser();
  const [stats, setStats] = useState({
    employees: 0,
    assets: 0,
    totalExpenses: 0,
    totalExpensesAmount: "0.00",
    pendingExpenses: 0,
    pendingExpensesAmount: "0.00",
    reimbursedExpenses: 0,
    reimbursedExpensesAmount: "0.00",
    rejectedExpenses: 0,
    rejectedExpensesAmount: "0.00",
  });
  const [loading, setLoading] = useState(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // Create abort controller for cleanup
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    const fetchData = async () => {
      try {
        const [employeesData, assetsData, expensesSummary] = await Promise.all([
          employeesApi.getAll(),
          assetsApi.getAll(),
          expensesApi.getSummary(),
        ]);

        // Check if component is still mounted
        if (signal.aborted) return;

        setStats({
          employees: employeesData.total,
          assets: assetsData.total,
          totalExpenses: expensesSummary.total_expenses,
          totalExpensesAmount: expensesSummary.total_amount,
          pendingExpenses: expensesSummary.pending_expenses,
          pendingExpensesAmount: expensesSummary.pending_amount,
          reimbursedExpenses: expensesSummary.reimbursed_expenses,
          reimbursedExpensesAmount: expensesSummary.reimbursed_amount,
          rejectedExpenses: expensesSummary.rejected_expenses,
          rejectedExpensesAmount: expensesSummary.rejected_amount,
        });
      } catch (error) {
        if (signal.aborted) return;
        console.error("Error fetching dashboard data:", error);
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    // Cleanup function
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <i className="pi pi-spin pi-spinner text-4xl text-blue-500"></i>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Welcome back, {user?.full_name}!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Employees</p>
              <p className="text-3xl font-bold text-gray-900">{stats.employees}</p>
            </div>
            <i className="pi pi-users text-4xl text-blue-500"></i>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Assets</p>
              <p className="text-3xl font-bold text-gray-900">{stats.assets}</p>
            </div>
            <i className="pi pi-desktop text-4xl text-green-500"></i>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.totalExpensesAmount)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {stats.totalExpenses} expense{stats.totalExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <i className="pi pi-dollar text-4xl text-orange-500"></i>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Pending Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.pendingExpensesAmount)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {stats.pendingExpenses} expense{stats.pendingExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <i className="pi pi-clock text-4xl text-red-500"></i>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Reimbursed Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.reimbursedExpensesAmount)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {stats.reimbursedExpenses} expense{stats.reimbursedExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <i className="pi pi-money-bill text-4xl text-green-500"></i>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Rejected Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.rejectedExpensesAmount)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {stats.rejectedExpenses} expense{stats.rejectedExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <i className="pi pi-times-circle text-4xl text-gray-500"></i>
          </div>
        </Card>
      </div>
    </div>
  );
}

