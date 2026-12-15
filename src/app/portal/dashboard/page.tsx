
import { requirePortalAccess } from "@/server/services/portal-access.service";
import LogoutButton from "@/components/portal/LogoutButton";

export const instant = false;

export default async function DashboardPage() {
  const { session, authorization } = await requirePortalAccess();

  const today = new Intl.DateTimeFormat("en-KE", {
    dateStyle: "full",
    timeZone: "Africa/Nairobi",
  }).format(new Date());

  return (
    <main className="min-h-screen bg-[#F4F6FA] px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 flex flex-col gap-6 rounded-2xl bg-[#243B5A] p-8 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-sm text-blue-100">
              UOKSDA Leadership Portal
            </p>

            <h1 className="text-3xl font-bold">
              Welcome, {session.user.fullName}
            </h1>

            <p className="mt-3 text-sm text-blue-100">
              {today}
            </p>
          </div>

          <LogoutButton />
        </header>

        {authorization.transitionOnly ? (
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-7">
            <h2 className="text-xl font-bold text-amber-900">
              Leadership transition access
            </h2>

            <p className="mt-3 text-sm leading-7 text-amber-900">
              Your ordinary leadership term has ended. Your access is
              restricted to the First Elder handover process.
              General leadership portal functions are unavailable.
            </p>
          </section>
        ) : (
          <>
            <section className="mb-8">
              <h2 className="text-xl font-bold text-[#243B5A]">
                Dashboard overview
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                Access your leadership responsibilities and
                authorized church resources.
              </p>
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Account type
                </p>

                <h3 className="mt-2 text-lg font-semibold text-[#243B5A]">
                  {authorization.isSystemAdministrator
                    ? "System Administrator"
                    : "Church Leadership"}
                </h3>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Authorized appointments
                </p>

                <h3 className="mt-2 text-lg font-semibold text-[#243B5A]">
                  {authorization.isSystemAdministrator
                    ? "Global access"
                    : authorization.appointments.length}
                </h3>
              </section>
            </div>

            {!authorization.isSystemAdministrator && (
              <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-bold text-[#243B5A]">
                  Your leadership appointments
                </h2>

                <div className="space-y-4">
                  {authorization.appointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="rounded-xl bg-[#F4F6FA] p-4"
                    >
                      <h3 className="font-semibold text-[#243B5A]">
                        {appointment.positionTitle}
                      </h3>

                      <p className="mt-1 text-sm text-slate-600">
                        Scope: {appointment.scope}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
