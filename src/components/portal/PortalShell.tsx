
import type { ReactNode } from "react";

import LogoutButton from "@/components/portal/LogoutButton";

type Appointment = {
  id: string;
  positionTitle: string;
  scope: string;
  departmentId: string | null;
  ministryId: string | null;
  docketId: string | null;
  scopeName: string | null;
  status: string;
  startsAt: Date;
  termEndsAt: Date;
};

type PortalShellProps = {
  children: ReactNode;
  fullName: string;
  isSystemAdministrator: boolean;
  transitionOnly: boolean;
  appointments: Appointment[];
};

export default function PortalShell({
  children,
  fullName,
  isSystemAdministrator,
  transitionOnly,
  appointments,
}: PortalShellProps) {
  const isFirstElder = appointments.some(
    (appointment) =>
      appointment.scope === "CHURCH" &&
      appointment.positionTitle.trim().toLowerCase() === "first elder"
  );

  const accountType = isSystemAdministrator
    ? "System Administrator"
    : isFirstElder
      ? "First Elder"
      : "Church Leadership";

  const navigation = isSystemAdministrator
    ? [
          { label: "Dashboard overview", href: "/portal/dashboard#overview" },
          { label: "User accounts", href: "/portal/dashboard/users" },
        { label: "Public content", href: "/portal/dashboard/content" },
          { label: "Account details", href: "/portal/dashboard#account" },
      ]
    : isFirstElder
      ? [
            { label: "Dashboard overview", href: "/portal/dashboard#overview" },
            { label: "Church leadership", href: "/portal/dashboard#responsibilities" },
            { label: "My appointments", href: "/portal/dashboard#appointments" },
            { label: "Public content", href: "/portal/dashboard/content" },
            { label: "Account details", href: "/portal/dashboard#account" },
        ]
      : [
            { label: "Dashboard overview", href: "/portal/dashboard#overview" },
            ...Array.from(
              new Set(appointments.map((appointment) => appointment.scope))
            ).map((scope) => ({
              label:
                scope === "CHURCH"
                  ? "Church leadership"
                  : scope === "DEPARTMENT"
                    ? "Department leadership"
                    : scope === "MINISTRY"
                      ? "Ministry leadership"
                      : "Docket leadership",
              href: "/portal/dashboard#responsibilities",
            })),
            { label: "My appointments", href: "/portal/dashboard#appointments" },
            { label: "Public content", href: "/portal/dashboard/content" },
            { label: "Account details", href: "/portal/dashboard#account" },
        ];

  if (transitionOnly) {
    return (
      <div className="min-h-screen bg-[#F4F6FA]">
        <header className="flex flex-col gap-4 bg-[#243B5A] px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              UOKSDA Leadership Portal
            </p>
            <h1 className="mt-1 text-xl font-bold">
              Leadership Transition
            </h1>
          </div>

          <LogoutButton variant="dark" />
        </header>

        <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
          <div className="mb-8 rounded-2xl border border-amber-300 bg-amber-50 p-6">
            <p className="text-sm font-semibold text-amber-800">
              Restricted access
            </p>

            <h2 className="mt-2 text-xl font-bold text-amber-950">
              Welcome, {fullName}
            </h2>

            <p className="mt-3 text-sm leading-7 text-amber-900">
              Your ordinary leadership term has ended. Your portal
              access is restricted to the First Elder handover process.
              General leadership functions are unavailable.
            </p>
          </div>

          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] lg:flex">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-[#243B5A] text-white lg:flex">
        <div className="border-b border-white/10 px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
            UOKSDA
          </p>

          <h1 className="mt-2 text-lg font-bold">
            Leadership Portal
          </h1>

          <p className="mt-1 text-xs text-blue-200">
            University of Kabianga SDA Church
          </p>
        </div>

        <nav
          aria-label="Desktop portal navigation"
          className="flex flex-1 flex-col gap-2 px-4 py-5"
        >
          {navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="border-t border-white/10 p-5">
          <p className="text-xs text-blue-200">Signed in as</p>
          <p className="mt-1 truncate text-sm font-semibold">
            {fullName}
          </p>
          <p className="mt-1 text-xs text-blue-200">
            {accountType}
          </p>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:ml-64">
        {/* Mobile expandable navigation */}
        <div className="border-b border-slate-200 bg-[#243B5A] px-5 py-3 text-white lg:hidden">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  UOKSDA
                </p>
                <p className="text-sm font-bold">
                  Leadership Portal
                </p>
              </div>

              <span className="flex items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-sm font-medium">
                <svg
                  className="h-5 w-5 group-open:hidden"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>

                <svg
                  className="hidden h-5 w-5 group-open:block"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="m18 6-12 12M6 6l12 12" />
                </svg>

                <span>Menu</span>
              </span>
            </summary>

            <nav
              aria-label="Mobile portal navigation"
              className="mt-4 flex flex-col gap-2 border-t border-white/20 pt-4"
            >
              {navigation.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-4 py-3 text-sm text-blue-100 transition hover:bg-white/10 hover:text-white"
                >
                  {item.label}
                </a>
              ))}

              <div className="mt-2 border-t border-white/20 pt-4">
                <p className="text-xs text-blue-200">
                  Signed in as
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {fullName}
                </p>
                <p className="mt-1 text-xs text-blue-200">
                  {accountType}
                </p>
              </div>
            </nav>
          </details>
        </div>

        {/* Dashboard header */}
        <header className="sticky top-0 z-20 flex flex-col gap-4 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              UOKSDA / Leadership Portal
            </p>

            <h2 className="mt-1 text-lg font-bold text-[#243B5A]">
              Welcome, {fullName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-500">Account type</p>
              <p className="text-sm font-semibold text-[#243B5A]">
                {accountType}
              </p>
            </div>

            {!isSystemAdministrator && (
              <div className="hidden border-l border-slate-200 pl-4 sm:block">
                <p className="text-xs text-slate-500">Appointments</p>
                <p className="text-sm font-semibold text-[#243B5A]">
                  {appointments.length}
                </p>
              </div>
            )}

            <LogoutButton variant="light" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
          {children}
        </main>

        <footer className="border-t border-slate-200 px-5 py-5 text-center text-xs text-slate-500 sm:px-8">
          UOKSDA Leadership Portal · Secure leadership workspace
        </footer>
      </div>
    </div>
  );
}
