
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/password-reset/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          result.message ?? "Unable to process your request. Please try again."
        );
        return;
      }

      setSubmitted(true);
      setMessage(
        result.message ??
          "If an active account exists for that email, password reset instructions will be sent."
      );
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F9FC] px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#243B5A] text-2xl font-bold text-white">
            U
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#243B5A]">
            Leadership Portal
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            University of Kabianga SDA Church
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D99B16]">
              Account recovery
            </p>

            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              Forgot your password?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter the email address associated with your leadership account.
              If your account is active, we will send you instructions to reset
              your password.
            </p>
          </div>

          {submitted ? (
            <div className="space-y-5">
              <div
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 px-4 py-4 text-sm leading-6 text-green-800"
              >
                {message}
              </div>

              <p className="text-sm leading-6 text-slate-600">
                Check your inbox and spam folder. If the account exists and is
                active, the reset email should arrive shortly. The reset link
                expires after 30 minutes.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage("");
                }}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-[#243B5A] transition hover:bg-slate-50"
              >
                Try another email address
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/15"
                  placeholder="Enter your registered email"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#243B5A] px-4 py-3 font-semibold text-white transition hover:bg-[#192D47] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Sending request..." : "Send reset instructions"}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <Link
              href="/portal/login"
              className="text-sm font-semibold text-[#243B5A] transition hover:text-[#D99B16]"
            >
              Back to sign in
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Authorized leadership access only.
        </p>
      </div>
    </main>
  );
}
