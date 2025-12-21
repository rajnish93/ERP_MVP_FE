"use client";

import { useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Menubar } from "primereact/menubar";
import { Button } from "primereact/button";
import { authApi } from "@/lib/api/auth";
import { useUser } from "@/lib/contexts/UserContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, loading } = useUser();
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    // Only redirect once, prevent redirect loops
    if (!loading && !user && !hasRedirectedRef.current) {
      hasRedirectedRef.current = true;
      router.push("/login");
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    await authApi.logout();
  };

  const menuItems = useMemo(() => [
    {
      label: "Dashboard",
      icon: "pi pi-home",
      command: () => router.push("/dashboard"),
    },
    {
      label: "Employees",
      icon: "pi pi-users",
      command: () => router.push("/dashboard/employees"),
    },
    {
      label: "Assets",
      icon: "pi pi-desktop",
      command: () => router.push("/dashboard/assets"),
    },
    {
      label: "Expenses",
      icon: "pi pi-dollar",
      command: () => router.push("/dashboard/expenses"),
    },
    ...(user?.role === "admin"
      ? [
        {
          label: "Users",
          icon: "pi pi-user",
          command: () => router.push("/dashboard/users"),
        },
      ]
      : []),
  ], [router, user?.role]);

  const endContent = (
    <div className="flex items-center gap-3">
      {user && (
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
            {user.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-900">{user.full_name}</span>
            <span className="text-xs text-gray-500 capitalize">{user.role}</span>
          </div>
        </div>
      )}
      <Button
        label="Logout"
        icon="pi pi-sign-out"
        severity="secondary"
        onClick={handleLogout}
        outlined
      />
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <i className="pi pi-spin pi-spinner text-4xl text-blue-500"></i>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 relative selection:bg-blue-100">
      {/* Subtle background gradient blob */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-blue-50/50 to-transparent opacity-60" />
      </div>

      <div className="relative z-10">
        <Menubar
          model={menuItems}
          end={endContent}
          className="mb-8 bg-white/80 backdrop-blur-md border-0 border-b border-gray-100 shadow-sm sticky top-0 z-50 px-4 lg:px-8 py-3"
        />
        <main className="container mx-auto px-4 py-6 max-w-7xl">{children}</main>
      </div>
    </div>
  );
}

