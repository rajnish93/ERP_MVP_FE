"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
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

      setSuccess(true);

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
        <div className="w-full max-w-md p-6 bg-white rounded-xl shadow-lg text-center">
          <div className="inline-block p-4 rounded-full bg-green-100 text-green-600 mb-4">
            <i className="pi pi-check text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Registration Successful!</h2>
          <p className="text-gray-600 mb-6">Redirecting you to your new workspace login...</p>
          <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* Visual Side (Hidden on Mobile) */}
      <div className="hidden lg:flex w-1/2 relative bg-gray-900 overflow-hidden">
        <Image
          src="/images/login-bg.png"
          alt="Abstract Background"
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover opacity-80"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 to-transparent" />
        <div className="relative z-10 flex flex-col justify-end p-12 text-white">
          <h2 className="text-4xl font-bold mb-4">Start your journey today</h2>
          <p className="text-gray-200 text-lg">
            Join thousands of companies managing their business with our comprehensive solution.
          </p>
        </div>
      </div>
      {/* Form Side */}
      <div className="w-full lg:w-7/12 flex items-center justify-center p-6 sm:p-12 bg-white overflow-y-auto">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Get started with your free trial today
            </p>
          </div>

          {error && (
            <Message severity="error" text={error} className="w-full" />
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Company Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Company Name
                  </label>
                  <span className="p-input-icon-left w-full">
                    <i className="pi pi-building text-gray-400" style={{ transform: 'translateY(-50%)', top: '50%', left: '1rem', position: 'absolute' }} />
                    <InputText
                      value={formData.company_name}
                      onChange={(e) => handleChange("company_name", e.target.value)}
                      className="w-full p-3 pl-10 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                      required
                      placeholder="Company Name"
                      autoComplete="organization"
                    />
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Company Email
                  </label>
                  <span className="p-input-icon-left w-full">
                    <i className="pi pi-envelope text-gray-400" style={{ transform: 'translateY(-50%)', top: '50%', left: '1rem', position: 'absolute' }} />
                    <InputText
                      type="email"
                      value={formData.company_email}
                      onChange={(e) => handleChange("company_email", e.target.value)}
                      className="w-full p-3 pl-10 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                      required
                      placeholder="contact@company.com"
                      autoComplete="email"
                    />
                  </span>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Plan Type
                  </label>
                  <Dropdown
                    value={formData.plan_type}
                    onChange={(e) => handleChange("plan_type", e.value)}
                    options={PLAN_TYPES}
                    className="w-full [&.p-dropdown]:border-gray-200 [&.p-dropdown]:rounded-lg [&_.p-dropdown-label]:p-3 [&_.p-dropdown-label]:text-sm [&_.p-dropdown-label]:text-gray-900"
                    placeholder="Select Plan"
                    pt={{
                      root: { className: 'w-full border-gray-200 hover:border-blue-500 rounded-lg' },
                      input: { className: 'p-3 text-sm text-gray-900' }
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Admin Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Create Admin Name
                  </label>
                  <span className="p-input-icon-left w-full">
                    <i className="pi pi-user text-gray-400" style={{ transform: 'translateY(-50%)', top: '50%', left: '1rem', position: 'absolute' }} />
                    <InputText
                      value={formData.admin_name}
                      onChange={(e) => handleChange("admin_name", e.target.value)}
                      className="w-full p-3 pl-10 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                      required
                      placeholder="Admin Full Name"
                      autoComplete="name"
                    />
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Admin Email
                  </label>
                  <span className="p-input-icon-left w-full">
                    <i className="pi pi-envelope text-gray-400" style={{ transform: 'translateY(-50%)', top: '50%', left: '1rem', position: 'absolute' }} />
                    <InputText
                      type="email"
                      value={formData.admin_email}
                      onChange={(e) => handleChange("admin_email", e.target.value)}
                      className="w-full p-3 pl-10 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                      required
                      placeholder="admin@company.com"
                      autoComplete="email"
                    />
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <div className="relative w-full p-fluid">
                    <Password
                      value={formData.admin_password}
                      onChange={(e) => handleChange("admin_password", e.target.value)}
                      className="w-full"
                      inputClassName="w-full p-3 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                      feedback
                      toggleMask
                      required
                      placeholder="Min 8 characters"
                      autoComplete="new-password"
                      pt={{
                        root: { className: 'w-full' },
                        input: { className: 'w-full' }
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Confirm Password
                  </label>
                  <div className="relative w-full p-fluid">
                    <Password
                      value={formData.confirm_password}
                      onChange={(e) => handleChange("confirm_password", e.target.value)}
                      className="w-full"
                      inputClassName="w-full p-3 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                      feedback={false}
                      toggleMask
                      required
                      placeholder="Confirm password"
                      autoComplete="new-password"
                      pt={{
                        root: { className: 'w-full' },
                        input: { className: 'w-full' }
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              label={loading ? "Creating Company..." : "Create Company"}
              icon={loading ? "pi pi-spin pi-spinner" : "pi pi-arrow-right"}
              iconPos="right"
              loading={loading}
              className="w-full p-3 font-medium bg-blue-600 hover:bg-blue-700 border-none rounded-lg shadow-lg shadow-blue-600/20 transition-all hover:shadow-blue-600/40"
            />
          </form>

          <p className="text-center text-sm text-gray-600">
            Already have an account?{" "}
            <a
              href="/login"
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Sign in to your workspace
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

