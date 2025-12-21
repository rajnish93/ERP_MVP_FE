"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Message } from "primereact/message";
import { authApi } from "@/lib/api/auth";
import { useUser } from "@/lib/contexts/UserContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await authApi.login({
        username: email,
        password,
      });
      await refreshUser();
      router.push("/dashboard");
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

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
          <h2 className="text-4xl font-bold mb-4">Enterprise Resource Planning</h2>
          <p className="text-gray-200 text-lg">
            Streamline your business operations with our advanced management solution.
          </p>
        </div>
      </div>

      {/* Form Side */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24 bg-white">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Please enter your details to sign in
            </p>
          </div>

          {error && (
            <Message severity="error" text={error} className="w-full" />
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <span className="p-input-icon-left w-full">
                <i className="pi pi-envelope text-gray-400" />
                <InputText
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 pl-10 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                  required
                  placeholder="name@company.com"
                  autoComplete="username"
                />
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <a
                  href="/forgot-password"
                  className="text-sm font-medium text-blue-600 hover:text-blue-500"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative w-full p-fluid">
                <Password
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full"
                  inputClassName="w-full p-3 text-sm text-gray-900 border-gray-200 hover:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-lg transition-all"
                  feedback={false}
                  toggleMask
                  required
                  placeholder="••••••••"
                  autoComplete="current-password"
                  pt={{
                    root: { className: 'w-full' },
                    input: { className: 'w-full' }
                  }}
                />
              </div>
            </div>

            <Button
              type="submit"
              label={loading ? "Signing in..." : "Sign in"}
              icon={loading ? "pi pi-spin pi-spinner" : "pi pi-arrow-right"}
              iconPos="right"
              loading={loading}
              className="w-full p-3 font-medium bg-blue-600 hover:bg-blue-700 border-none rounded-lg shadow-lg shadow-blue-600/20 transition-all hover:shadow-blue-600/40"
            />
          </form>

          <p className="text-center text-sm text-gray-600">
            Don&apos;t have an account?{" "}
            <a
              href="/signup"
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Sign up for free
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

