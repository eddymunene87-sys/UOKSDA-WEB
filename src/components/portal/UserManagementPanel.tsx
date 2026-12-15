"use client";

import { useState, type FormEvent } from "react";

type UserStatus = "ACTIVE" | "SUSPENDED" | "DISABLED";

type ManagedUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
};

type UserDetails = ManagedUser & {
  appointments: Array<{
    id: string;
    positionTitle: string;
    scope: string;
    status: string;
    startsAt: string;
    termEndsAt: string;
    department: { id: string; name: string } | null;
    ministry: { id: string; name: string } | null;
    docket: { id: string; name: string } | null;
  }>;
};

type UserList = {
  users: ManagedUser[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    pageCount: number;
  };
};

type UserListQuery = {
  page: number;
  search: string;
  status: string;
};

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: { message?: string };
  message?: string;
};

async function requestApi<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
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

function formatStatus(status: UserStatus) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function getStatusStyle(status: UserStatus) {
  switch (status) {
    case "ACTIVE":
      return "bg-green-50 text-green-700";
    case "SUSPENDED":
      return "bg-amber-50 text-amber-700";
    case "DISABLED":
      return "bg-slate-100 text-slate-600";
  }
}

export default function UserManagementPanel({
  initialAccounts,
}: {
  initialAccounts: UserList;
}) {
  const [accounts, setAccounts] = useState<UserList>(initialAccounts);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  async function loadAccounts(query: UserListQuery = {
    page,
    search,
    status: statusFilter,
  }) {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(query.page),
        pageSize: "20",
      });
      if (query.search.trim()) params.set("search", query.search.trim());
      if (query.status) params.set("status", query.status);
      setAccounts(
        await requestApi<UserList>(`/api/admin/users?${params.toString()}`)
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load user accounts."
      );
    } finally {
      setLoading(false);
    }
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      await requestApi<ManagedUser>("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          fullName: formData.get("fullName"),
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      form.reset();
      setShowCreateForm(false);
      setPage(1);
      setNotice("Leadership account created successfully.");
      await loadAccounts({ page: 1, search, status: statusFilter });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to create the account."
      );
    } finally {
      setBusy(false);
    }
  }

  async function openUser(userId: string) {
    setError("");
    setNotice("");

    try {
      const user = await requestApi<UserDetails>(
        `/api/admin/users/${encodeURIComponent(userId)}`
      );
      setSelectedUser(user);
      setFullName(user.fullName);
      setEmail(user.email);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load account details."
      );
    }
  }

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedUser) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const user = await requestApi<ManagedUser>(
        `/api/admin/users/${encodeURIComponent(selectedUser.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ fullName, email }),
        }
      );
      setSelectedUser({ ...selectedUser, ...user });
      setNotice("Account profile updated.");
      await loadAccounts();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update the account profile."
      );
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status: UserStatus) {
    if (!selectedUser) return;

    if (
      status === "DISABLED" &&
      !window.confirm(
        "Disable this account permanently? Its active sessions will be revoked."
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const user = await requestApi<ManagedUser>(
        `/api/admin/users/${encodeURIComponent(selectedUser.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );
      setSelectedUser({ ...selectedUser, ...user });
      setNotice(`Account ${formatStatus(status).toLowerCase()}.`);
      await loadAccounts();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to change account status."
      );
    } finally {
      setBusy(false);
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    void loadAccounts({ page: 1, search, status: statusFilter });
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#D99B16]">
            System administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#243B5A]">
            User accounts
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Create and manage leadership accounts and their access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((visible) => !visible)}
          className="rounded-lg bg-[#243B5A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1B2D45]"
        >
          {showCreateForm ? "Cancel" : "Create leadership account"}
        </button>
      </header>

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

      {showCreateForm && (
        <form
          onSubmit={createAccount}
          className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Full name
            </label>
            <input
              id="fullName"
              name="fullName"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="accountEmail"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email address
            </label>
            <input
              id="accountEmail"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="initialPassword"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Initial password
            </label>
            <input
              id="initialPassword"
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={256}
              autoComplete="new-password"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm"
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Use at least 12 characters and share it with the account holder
              through a separate secure channel.
            </p>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#D99B16] px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
            >
              {busy ? "Creating account..." : "Create account"}
            </button>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <form
            onSubmit={submitSearch}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div>
              <label
                htmlFor="accountSearch"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Search accounts
              </label>
              <input
                id="accountSearch"
                type="search"
                maxLength={100}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name or email"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:w-72"
              />
            </div>
            <button
              type="submit"
              className="self-end rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#243B5A] hover:bg-slate-50"
            >
              Search
            </button>
          </form>
          <div>
            <label
              htmlFor="statusFilter"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Account status
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(event) => {
                setPage(1);
                setStatusFilter(event.target.value);
                void loadAccounts({
                  page: 1,
                  search,
                  status: event.target.value,
                });
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm sm:w-48"
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DISABLED">Disabled</option>
            </select>
          </div>
        </div>

        <div className="mt-5 hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="px-3 py-3 font-semibold">Account</th>
                <th scope="col" className="px-3 py-3 font-semibold">Role</th>
                <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                <th scope="col" className="px-3 py-3 font-semibold">Created</th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.users.map((user) => (
                <tr key={user.id}>
                  <td className="px-3 py-4">
                    <p className="font-semibold text-[#243B5A]">{user.fullName}</p>
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {user.email}
                    </p>
                  </td>
                  <td className="px-3 py-4 text-slate-600">
                    {user.role.replaceAll("_", " ")}
                  </td>
                  <td className="px-3 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(user.status)}`}
                    >
                      {formatStatus(user.status)}
                    </span>
                  </td>
                  <td className="px-3 py-4 text-slate-600">
                    {new Intl.DateTimeFormat("en-KE", {
                      dateStyle: "medium",
                      timeZone: "Africa/Nairobi",
                    }).format(new Date(user.createdAt))}
                  </td>
                  <td className="px-3 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => void openUser(user.id)}
                      className="font-semibold text-[#243B5A] underline decoration-slate-300 underline-offset-4 hover:text-[#D99B16]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && accounts.users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-10 text-center text-slate-500">
                    No accounts match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid gap-3 sm:hidden">
          {accounts.users.map((user) => (
            <article
              key={user.id}
              className="rounded-xl border border-slate-200 bg-[#F8F9FC] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words font-semibold text-[#243B5A]">
                    {user.fullName}
                  </h2>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    {user.email}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(user.status)}`}
                >
                  {formatStatus(user.status)}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-500">
                  {user.role.replaceAll("_", " ")}
                </p>
                <button
                  type="button"
                  onClick={() => void openUser(user.id)}
                  className="font-semibold text-[#243B5A] underline decoration-slate-300 underline-offset-4"
                >
                  Manage
                </button>
              </div>
            </article>
          ))}
          {!loading && accounts.users.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">
              No accounts match these filters.
            </p>
          )}
        </div>

        {loading && (
          <p role="status" className="py-8 text-center text-sm text-slate-500">
            Loading accounts...
          </p>
        )}

        {accounts && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              {accounts.pagination.total} account(s)
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                  const nextPage = page - 1;
                  setPage(nextPage);
                  void loadAccounts({
                    page: nextPage,
                    search,
                    status: statusFilter,
                  });
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {accounts.pagination.page} of{" "}
                {Math.max(accounts.pagination.pageCount, 1)}
              </span>
              <button
                type="button"
                disabled={
                  page >= accounts.pagination.pageCount || loading
                }
                onClick={() => {
                  const nextPage = page + 1;
                  setPage(nextPage);
                  void loadAccounts({
                    page: nextPage,
                    search,
                    status: statusFilter,
                  });
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedUser && (
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#D99B16]">
                Account details
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#243B5A]">
                {selectedUser.fullName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Close details
            </button>
          </div>

          <form
            onSubmit={updateProfile}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="editFullName"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Full name
              </label>
              <input
                id="editFullName"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="editEmail"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Email address
              </label>
              <input
                id="editEmail"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-fit rounded-lg bg-[#243B5A] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2"
            >
              Save profile
            </button>
          </form>

          <div className="border-t border-slate-100 pt-5">
            <h3 className="font-semibold text-[#243B5A]">Access status</h3>
            <div className="mt-3 flex flex-wrap gap-3">
              {selectedUser.status === "ACTIVE" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void changeStatus("SUSPENDED")}
                    className="rounded-lg border border-amber-300 px-4 py-2.5 text-sm font-semibold text-amber-800 disabled:opacity-60"
                  >
                    Suspend account
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void changeStatus("DISABLED")}
                    className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-60"
                  >
                    Disable permanently
                  </button>
                </>
              )}
              {selectedUser.status === "SUSPENDED" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void changeStatus("ACTIVE")}
                    className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    Reactivate account
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void changeStatus("DISABLED")}
                    className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-60"
                  >
                    Disable permanently
                  </button>
                </>
              )}
              {selectedUser.status === "DISABLED" && (
                <p className="text-sm text-slate-500">
                  This account is permanently disabled.
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <h3 className="font-semibold text-[#243B5A]">Appointments</h3>
            {selectedUser.appointments.length > 0 ? (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {selectedUser.appointments.map((appointment) => {
                  const scopeName =
                    appointment.department?.name ??
                    appointment.ministry?.name ??
                    appointment.docket?.name ??
                    "Church-wide";
                  return (
                    <li
                      key={appointment.id}
                      className="rounded-lg border border-slate-200 p-4"
                    >
                      <p className="font-semibold text-[#243B5A]">
                        {appointment.positionTitle}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {appointment.scope} · {scopeName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {appointment.status.replaceAll("_", " ")}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No appointments are currently recorded for this account.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
