"use client";

import { useState } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Card } from "primereact/card";
import { Message } from "primereact/message";
import { authApi } from "@/lib/api/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      const response = await authApi.forgotPassword(email);
      setSuccess(true);
      if (response.reset_token) {
        setResetToken(response.reset_token);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Failed to send reset token. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Forgot Password</h1>
          <p className="text-gray-600">Enter your email to receive a reset token</p>
        </div>

        {error && <Message severity="error" text={error} className="mb-4" />}

        {success && (
          <Message
            severity="success"
            text="Password reset token generated. Check your email."
            className="mb-4"
          />
        )}

        {resetToken && (
          <div className="mb-4">
            <Message
              severity="info"
              text="Password reset token generated. Use the link below to reset your password."
              className="mb-2"
            />
            <div className="p-3 bg-blue-50 rounded border border-blue-200">
              <p className="text-sm text-gray-700 mb-2">
                <strong>Reset Token (for MVP only):</strong>
              </p>
              <p className="text-xs font-mono break-all text-blue-800 mb-2">
                {resetToken}
              </p>
              <a
                href={`/reset-password?token=${resetToken}`}
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Click here to reset password
              </a>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <InputText
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full"
              required
              placeholder="Enter your email"
            />
          </div>

          <Button
            type="submit"
            label="Send Reset Token"
            icon="pi pi-send"
            loading={loading}
            className="w-full"
          />

          <div className="text-center mt-4">
            <a
              href="/login"
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Back to login
            </a>
          </div>
        </form>
      </Card>
    </div>
  );
}

