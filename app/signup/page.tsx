"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Card } from "primereact/card";
import { Message } from "primereact/message";
import { Dropdown } from "primereact/dropdown";
import { companiesApi } from "@/lib/api/companies";
import { showToast } from "@/lib/services/toast";
import { PLAN_TYPES } from "@/lib/constants";

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    company_name: "",
    company_email: "",
    plan_type: "free",
    admin_name: "",
    admin_email: "",
    admin_password: "",
    confirm_password: "",
  });

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (formData.admin_password !== formData.confirm_password) {
      setError("Passwords do not match");
      return;
    }

    if (formData.admin_password.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

    setLoading(true);

    try {
      const result = await companiesApi.signup({
        name: formData.company_name,
        email: formData.company_email,
        plan_type: formData.plan_type as "free" | "pro" | "enterprise",
        admin_name: formData.admin_name,
        admin_email: formData.admin_email,
        admin_password: formData.admin_password,
      });

      // Redirect to subdomain login
      const slug = result.company.slug;
      const protocol = window.location.protocol;
      const port = window.location.port ? `:${window.location.port}` : "";

      // Construct URL: protocol + slug + .lvh.me + port + /login
      const redirectUrl = `${protocol}//${slug}.lvh.me${port}/login`;

      showToast.success(
        "Success",
        "Company created successfully! Redirecting to your workspace..."
      );

      // Small delay to let toast show
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 1500);
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Failed to create company. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <Message
            severity="success"
            text="Company registered successfully! Redirecting to login..."
            className="mb-4"
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-2xl">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Company Signup</h1>
          <p className="text-gray-600">Create your company account</p>
        </div>

        {error && <Message severity="error" text={error} className="mb-4" />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name *
              </label>
              <InputText
                value={formData.company_name}
                onChange={(e) => handleChange("company_name", e.target.value)}
                className="w-full"
                required
                placeholder="Your Company Name"
                autoComplete="organization"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Email *
              </label>
              <InputText
                type="email"
                value={formData.company_email}
                onChange={(e) => handleChange("company_email", e.target.value)}
                className="w-full"
                required
                placeholder="contact@company.com"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Plan Type *
              </label>
              <Dropdown
                value={formData.plan_type}
                onChange={(e) => handleChange("plan_type", e.value)}
                options={PLAN_TYPES}
                className="w-full"
                placeholder="Select Plan"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Admin Name *
              </label>
              <InputText
                value={formData.admin_name}
                onChange={(e) => handleChange("admin_name", e.target.value)}
                className="w-full"
                required
                placeholder="Admin Full Name"
                autoComplete="name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Admin Email *
              </label>
              <InputText
                type="email"
                value={formData.admin_email}
                onChange={(e) => handleChange("admin_email", e.target.value)}
                className="w-full"
                required
                placeholder="admin@company.com"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Admin Password *
              </label>
              <Password
                value={formData.admin_password}
                onChange={(e) => handleChange("admin_password", e.target.value)}
                className="w-full"
                feedback
                toggleMask
                required
                placeholder="Min 8 characters"
                autoComplete="new-password"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password *
              </label>
              <Password
                value={formData.confirm_password}
                onChange={(e) => handleChange("confirm_password", e.target.value)}
                className="w-full"
                feedback={false}
                toggleMask
                required
                placeholder="Confirm password"
                autoComplete="new-password"
              />
            </div>
          </div>

          <Button
            type="submit"
            label="Create Company"
            icon="pi pi-check"
            loading={loading}
            className="w-full"
          />

          <div className="text-center mt-4">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <a href="/login" className="text-blue-600 hover:text-blue-800 font-medium">
                Sign in
              </a>
            </p>
          </div>
        </form>
      </Card>
    </div>
  );
}

