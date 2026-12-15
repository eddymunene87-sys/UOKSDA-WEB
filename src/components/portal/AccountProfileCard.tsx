"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type AccountProfileCardProps = {
  fullName: string;
  email: string;
  role: string;
  status: string;
  expiresAt: Date;
};

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: { message?: string };
  message?: string;
};

async function requestApi<T>(
  path: string,
  body: Record<string, string>,
  method: "PATCH" | "POST" = "PATCH"
): Promise<T> {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !result.success || result.data === undefined) {
    throw new Error(
      result.error?.message ??
        result.message ??
        "The request could not be completed."
    );
  }

  return result.data;
}

export default function AccountProfileCard({
  fullName: initialFullName,
  email: initialEmail,
  role,
  status,
  expiresAt,
}: AccountProfileCardProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [email, setEmail] = useState(initialEmail);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const sessionExpiry = new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(expiresAt);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await requestApi("/api/account/profile", { fullName, email });
      setNotice("Your account details have been updated.");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update your account details."
      );
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const result = await requestApi<{ otherSessionsRevoked: number }>(
        "/api/account/password",
        { currentPassword, newPassword },
        "POST"
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice(
        `Password changed successfully. ${result.otherSessionsRevoked} other active session(s) signed out.`
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to change your password."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="account"
      className="space-y-7 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
    >
      <div>
        <p className="text-sm font-semibold text-[#D99B16]">Account settings</p>
        <h2 className="mt-2 text-xl font-bold text-[#243B5A]">
          Personal account
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Manage your contact details and account password.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {notice}
        </p>
      )}

      <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="personalFullName"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Full name
          </label>
          <input
            id="personalFullName"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="personalEmail"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Email address
          </label>
          <input
            id="personalEmail"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#243B5A] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            Save personal details
          </button>
        </div>
      </form>

      <dl className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Account role
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#243B5A]">
            {role.replaceAll("_", " ")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Account status
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#243B5A]">
            {status}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Current session expires
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#243B5A]">
            {sessionExpiry}
          </dd>
        </div>
      </dl>

      <form
        onSubmit={changePassword}
        className="space-y-4 border-t border-slate-100 pt-5"
      >
        <div>
          <h3 className="font-semibold text-[#243B5A]">Change password</h3>
          <p className="mt-1 text-sm text-slate-500">
            Confirm your current password. Your other active sessions will be
            signed out.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="currentPassword"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Current password
            </label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              maxLength={256}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="newPassword"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              New password
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={256}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="confirmNewPassword"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Confirm new password
            </label>
            <input
              id="confirmNewPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={256}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#243B5A] disabled:opacity-60"
        >
          {busy ? "Saving..." : "Change password"}
        </button>
      </form>
    </section>
  );
}
