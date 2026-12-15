
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [tokenChecked, setTokenChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const urlToken = new URLSearchParams(window.location.search).get("token");
      setToken(urlToken ?? "");
      setTokenChecked(true);
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!token) {
      setError("This password reset link is invalid or incomplete.");
      return;
    }

    if (password.length < 12 || password.length > 256) {
      setError("Your password must contain between 12 and 256 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/password-reset/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          result.message ?? "Unable to reset your password. Please try again.",
        );
        return;
      }

      setCompleted(true);
      setMessage(
        result.message ?? "Your password has been reset successfully.",
      );
      setPassword("");
      setConfirmPassword("");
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
              Account security
            </p>

            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              Reset your password
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Choose a new password for your leadership account. Use at least
              12 characters.
            </p>
          </div>

          {!tokenChecked ? (
            <p className="text-sm text-slate-500">
              Checking your reset link...
            </p>
          ) : completed ? (
            <div className="space-y-5">
              <div
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm leading-6 text-green-800"
              >
                {message}
              </div>

              <p className="text-sm text-slate-600">
                You have been signed out of your existing sessions. Sign in
                using your new password.
              </p>

              <Link
                href="/portal/login"
                className="block w-full rounded-lg bg-[#243B5A] px-4 py-3 text-center font-semibold text-white transition hover:bg-[#192D47]"
              >
                Go to sign in
              </Link>
            </div>
          ) : !token ? (
            <div className="space-y-5">
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
              >
                This password reset link is missing or invalid. Request a new
                reset link to continue.
              </div>

              <Link
                href="/portal/forgot-password"
                className="block w-full rounded-lg bg-[#243B5A] px-4 py-3 text-center font-semibold text-white transition hover:bg-[#192D47]"
              >
                Request a new link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  New password
                </label>

                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={256}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/15"
                  placeholder="Enter your new password"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Confirm new password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={256}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#243B5A] focus:ring-2 focus:ring-[#243B5A]/15"
                  placeholder="Enter your new password again"
                />
              </div>

              <p className="text-xs leading-5 text-slate-500">
                Your new password must be between 12 and 256 characters.
              </p>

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
                {loading ? "Updating password..." : "Reset password"}
              </button>
            </form>
          )}

          {!completed && (
            <div className="mt-6 border-t border-slate-100 pt-5 text-center">
              <Link
                href="/portal/login"
                className="text-sm font-semibold text-[#243B5A] transition hover:text-[#D99B16]"
              >
                Back to sign in
              </Link>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Authorized leadership access only.
        </p>
      </div>
    </main>
  );
}
