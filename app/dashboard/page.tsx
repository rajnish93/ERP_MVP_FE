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
        <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-blue-400"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1 group-hover:text-blue-600 transition-colors">Total Employees</p>
              <p className="text-3xl font-bold text-gray-900">{stats.employees}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
              <i className="pi pi-users text-2xl text-blue-500"></i>
            </div>
          </div>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-emerald-400"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1 group-hover:text-emerald-600 transition-colors">Total Assets</p>
              <p className="text-3xl font-bold text-gray-900">{stats.assets}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
              <i className="pi pi-desktop text-2xl text-emerald-500"></i>
            </div>
          </div>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-400"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1 group-hover:text-orange-600 transition-colors">Total Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.totalExpensesAmount)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {stats.totalExpenses} expense{stats.totalExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="p-3 bg-orange-50 rounded-xl group-hover:bg-orange-100 transition-colors">
              <i className="pi pi-dollar text-2xl text-orange-500"></i>
            </div>
          </div>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-red-400"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1 group-hover:text-red-600 transition-colors">Pending Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.pendingExpensesAmount)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {stats.pendingExpenses} expense{stats.pendingExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="p-3 bg-red-50 rounded-xl group-hover:bg-red-100 transition-colors">
              <i className="pi pi-clock text-2xl text-red-500"></i>
            </div>
          </div>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-teal-400"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1 group-hover:text-teal-600 transition-colors">Reimbursed Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.reimbursedExpensesAmount)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {stats.reimbursedExpenses} expense{stats.reimbursedExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="p-3 bg-teal-50 rounded-xl group-hover:bg-teal-100 transition-colors">
              <i className="pi pi-check-circle text-2xl text-teal-500"></i>
            </div>
          </div>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gray-500 to-gray-400"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1 group-hover:text-gray-700 transition-colors">Rejected Expenses</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.rejectedExpensesAmount)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {stats.rejectedExpenses} expense{stats.rejectedExpenses !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="p-3 bg-gray-100 rounded-xl group-hover:bg-gray-200 transition-colors">
              <i className="pi pi-times-circle text-2xl text-gray-500"></i>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

