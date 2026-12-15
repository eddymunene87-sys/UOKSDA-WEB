
import { requirePortalAccess } from "@/server/services/portal-access.service";
import { getSystemOverview } from "@/server/services/system-overview.service";
import { documentService } from "@/server/services/document.service";
import { publicContentService } from "@/server/services/public-content.service";
import AccountProfileCard from "@/components/portal/AccountProfileCard";

export const instant = false;

function getStatusCount(
  groups: { status: string; _count: { _all: number } }[],
  status: string
) {
  return groups.find((item) => item.status === status)?._count._all ?? 0;
}

function formatLabel(value: string) {
  return value.replaceAll("_", " ");
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeZone: "Africa/Nairobi",
  }).format(date);
}

function PortalContentOverview({
  overview,
}: {
  overview: Awaited<
    ReturnType<typeof publicContentService.getPortalOverview>
  >;
}) {
  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold text-[#243B5A]">
            Public content overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Updates appear publicly only after approval.
          </p>
        </div>
        <a
          href="/portal/dashboard/content"
          className="w-fit rounded-full bg-[#243B5A] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Manage public content
        </a>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            label: "Published news and announcements",
            value: overview.publishedNewsAndAnnouncements,
          },
          {
            label: "Upcoming public events",
            value: overview.upcomingEvents,
          },
          ...(overview.canReview
            ? [
                {
                  label: "Awaiting content review",
                  value: overview.pendingApprovalCount ?? 0,
                },
              ]
            : []),
        ].map((item) => (
          <article
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-3 text-3xl font-bold text-[#243B5A]">
              {item.value}
            </p>
          </article>
        ))}
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h2 className="text-lg font-bold text-[#243B5A]">
          Recent news and events sent to the public
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Sender attribution is visible only inside the leadership portal.
        </p>

        <div className="mt-5 divide-y divide-slate-100">
          {overview.recentPublished.map((item) => (
            <article key={item.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-col justify-between gap-2 sm:flex-row">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D99B16]">
                    {formatLabel(item.type)}
                  </p>
                  <h3 className="mt-1 font-semibold text-[#243B5A]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {item.summary}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Sent by {item.reviewer?.fullName ?? "System"}
                  </p>
                </div>
                {item.publishedAt && (
                  <time className="text-xs text-slate-500">
                    {new Intl.DateTimeFormat("en-KE", {
                      dateStyle: "medium",
                      timeZone: "Africa/Nairobi",
                    }).format(item.publishedAt)}
                  </time>
                )}
              </div>
            </article>
          ))}
          {overview.recentPublished.length === 0 && (
            <p className="py-4 text-sm text-slate-500">
              There are no public news items or events yet.
            </p>
          )}
        </div>
      </article>
    </section>
  );
}

export default async function DashboardPage() {
  const { session, authorization } = await requirePortalAccess();

  const today = new Intl.DateTimeFormat("en-KE", {
    dateStyle: "full",
    timeZone: "Africa/Nairobi",
  }).format(new Date());

  const appointments = authorization.appointments;

  const isFirstElder = appointments.some(
    (appointment) =>
      appointment.scope === "CHURCH" &&
      appointment.positionTitle.trim().toLowerCase() === "first elder"
  );

  const scopeCounts = {
    church: appointments.filter((item) => item.scope === "CHURCH").length,
    department: appointments.filter((item) => item.scope === "DEPARTMENT").length,
    ministry: appointments.filter((item) => item.scope === "MINISTRY").length,
    docket: appointments.filter((item) => item.scope === "DOCKET").length,
  };

  if (authorization.transitionOnly) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-white p-7 shadow-sm">
        <p className="text-sm font-semibold text-amber-700">
          First Elder handover
        </p>
        <h2 className="mt-2 text-xl font-bold text-[#243B5A]">
          Handover workspace
        </h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          This workspace is reserved for completing the leadership
          handover. Other portal modules are unavailable during
          transition-only access.
        </p>
      </section>
    );
  }

  const [systemOverview, pendingApprovalCount, publicContentOverview] =
    await Promise.all([
      authorization.isSystemAdministrator
        ? getSystemOverview()
        : Promise.resolve(null),
      authorization.isSystemAdministrator
        ? Promise.resolve(null)
        : documentService.getPendingApprovalCountForLeader(session.user.id),
      publicContentService.getPortalOverview(session.user.id),
    ]);

  return (
    <div className="space-y-8">
      <section
        id="overview"
        className="rounded-2xl bg-white p-7 shadow-sm sm:p-9"
      >
        <p className="text-sm font-semibold text-[#D99B16]">
          {authorization.isSystemAdministrator
            ? "System administration"
            : isFirstElder
              ? "Church-wide leadership"
              : "Leadership workspace"}
        </p>

        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#243B5A] sm:text-3xl">
              {authorization.isSystemAdministrator
                ? "System overview"
                : isFirstElder
                  ? "First Elder dashboard"
                  : "My leadership dashboard"}
            </h1>
            <p className="mt-3 text-sm text-slate-500">{today}</p>
          </div>

          <p className="text-sm text-slate-600">
            Signed in as{" "}
            <span className="font-semibold text-[#243B5A]">
              {session.user.fullName}
            </span>
          </p>
        </div>
      </section>

      <PortalContentOverview overview={publicContentOverview} />

      {authorization.isSystemAdministrator ? (
        systemOverview ? (
          <>
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-[#243B5A]">
                  Church system statistics
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Live records retrieved from the church database.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "User accounts",
                    total: systemOverview.users.total,
                    detail: `${getStatusCount(systemOverview.users.byStatus, "ACTIVE")} active`,
                  },
                  {
                    label: "Departments",
                    total: systemOverview.departments.total,
                    detail: `${systemOverview.departments.active} active`,
                  },
                  {
                    label: "Ministries",
                    total: systemOverview.ministries.total,
                    detail: `${systemOverview.ministries.active} active`,
                  },
                  {
                    label: "Dockets",
                    total: systemOverview.dockets.total,
                    detail: `${systemOverview.dockets.active} active`,
                  },
                ].map((item) => (
                  <article
                    key={item.label}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <p className="text-sm text-slate-500">{item.label}</p>
                    <p className="mt-3 text-3xl font-bold text-[#243B5A]">
                      {item.total}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {item.detail}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <section className="grid gap-5 lg:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <h2 className="text-lg font-bold text-[#243B5A]">
                  User account status
                </h2>
                <div className="mt-5 space-y-4">
                  {systemOverview.users.byStatus.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between border-b border-slate-100 pb-3"
                    >
                      <span className="text-sm capitalize text-slate-600">
                        {formatLabel(item.status).toLowerCase()}
                      </span>
                      <span className="font-semibold text-[#243B5A]">
                        {item._count._all}
                      </span>
                    </div>
                  ))}
                  {systemOverview.users.byStatus.length === 0 && (
                    <p className="text-sm text-slate-500">
                      No user accounts found.
                    </p>
                  )}
                </div>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <h2 className="text-lg font-bold text-[#243B5A]">
                  Leadership appointments
                </h2>
                <p className="mt-2 text-3xl font-bold text-[#243B5A]">
                  {systemOverview.appointments.total}
                </p>
                <p className="text-sm text-slate-500">
                  Total recorded appointments
                </p>

                <div className="mt-5 space-y-4">
                  {systemOverview.appointments.byStatus.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between border-b border-slate-100 pb-3"
                    >
                      <span className="text-sm capitalize text-slate-600">
                        {formatLabel(item.status).toLowerCase()}
                      </span>
                      <span className="font-semibold text-[#243B5A]">
                        {item._count._all}
                      </span>
                    </div>
                  ))}
                  {systemOverview.appointments.byStatus.length === 0 && (
                    <p className="text-sm text-slate-500">
                      No appointments recorded.
                    </p>
                  )}
                </div>
              </article>
            </section>

            <section className="grid gap-5 lg:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <h2 className="text-lg font-bold text-[#243B5A]">
                  Document records
                </h2>
                <p className="mt-2 text-3xl font-bold text-[#243B5A]">
                  {systemOverview.documents.total}
                </p>
                <p className="text-sm text-slate-500">
                  Total documents in the system
                </p>

                <div className="mt-5 space-y-4">
                  {systemOverview.documents.byStatus.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between border-b border-slate-100 pb-3"
                    >
                      <span className="text-sm capitalize text-slate-600">
                        {formatLabel(item.status).toLowerCase()}
                      </span>
                      <span className="font-semibold text-[#243B5A]">
                        {item._count._all}
                      </span>
                    </div>
                  ))}
                  {systemOverview.documents.byStatus.length === 0 && (
                    <p className="text-sm text-slate-500">
                      No documents recorded.
                    </p>
                  )}
                </div>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <h2 className="text-lg font-bold text-[#243B5A]">
                  Active sessions
                </h2>
                <p className="mt-3 text-3xl font-bold text-[#243B5A]">
                  {systemOverview.activeSessions}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Sessions that have not been revoked and have not expired.
                </p>
              </article>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <h2 className="text-lg font-bold text-[#243B5A]">
                Church regime
              </h2>

              {systemOverview.currentRegime ? (
                <div className="mt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold text-[#243B5A]">
                      {systemOverview.currentRegime.name}
                    </h3>
                    <span className="rounded-full bg-[#F4F6FA] px-4 py-2 text-xs font-semibold capitalize text-[#243B5A]">
                      {formatLabel(systemOverview.currentRegime.status).toLowerCase()}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">Starts</p>
                      <p className="mt-1 font-semibold text-[#243B5A]">
                        {formatDate(systemOverview.currentRegime.startsAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Official end</p>
                      <p className="mt-1 font-semibold text-[#243B5A]">
                        {formatDate(systemOverview.currentRegime.endsAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">
                        Grace period ends
                      </p>
                      <p className="mt-1 font-semibold text-[#243B5A]">
                        {formatDate(
                          systemOverview.currentRegime.gracePeriodEndsAt
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No active, grace-period or transition-eligible church regime
                  was found.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <h2 className="text-lg font-bold text-[#243B5A]">
                Recent system activity
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest recorded audit events.
              </p>

              <div className="mt-5 divide-y divide-slate-100">
                {systemOverview.recentActivity.map((activity) => (
                  <article
                    key={activity.id}
                    className="py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row">
                      <div>
                        <p className="font-semibold text-[#243B5A]">
                          {formatLabel(activity.action)}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {activity.actor?.fullName ?? "System"} ·{" "}
                          {formatLabel(activity.entityType)}
                        </p>
                      </div>
                      <time className="text-xs text-slate-500">
                        {new Intl.DateTimeFormat("en-KE", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Africa/Nairobi",
                        }).format(activity.createdAt)}
                      </time>
                    </div>
                  </article>
                ))}

                {systemOverview.recentActivity.length === 0 && (
                  <p className="py-4 text-sm text-slate-500">
                    No audit activity has been recorded yet.
                  </p>
                )}
              </div>
            </section>

            <AccountProfileCard
              fullName={session.user.fullName}
              email={session.user.email}
              role={session.user.role}
              status={session.user.status}
              expiresAt={session.expiresAt}
            />
          </>
        ) : null
      ) : (
        <>
          <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Church-wide", value: scopeCounts.church },
              { label: "Departments", value: scopeCounts.department },
              { label: "Ministries", value: scopeCounts.ministry },
              { label: "Dockets", value: scopeCounts.docket },
            ].map((item) => (
              <article
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <p className="text-sm text-slate-500">{item.label}</p>
                <h2 className="mt-2 text-3xl font-bold text-[#243B5A]">
                  {item.value}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Authorized appointments
                </p>
              </article>
            ))}
          </section>

          {isFirstElder && (
            <section className="rounded-2xl border border-[#D99B16]/30 bg-white p-7 shadow-sm">
              <p className="text-sm font-semibold text-[#D99B16]">
                Church-wide oversight
              </p>
              <h2 className="mt-2 text-xl font-bold text-[#243B5A]">
                First Elder workspace
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                Your church-wide appointment provides access to
                responsibilities across the church, subject to the
                authorization rules governing each operation.
              </p>
            </section>
          )}

          <section
            id="responsibilities"
            className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
          >
            <h2 className="text-xl font-bold text-[#243B5A]">
              My leadership responsibilities
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Your dashboard reflects the leadership scopes assigned
              to your account.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {appointments.map((appointment) => (
                <article
                  key={appointment.id}
                  className="rounded-xl border border-slate-200 bg-[#F8F9FC] p-5"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D99B16]">
                    {appointment.scope}
                  </p>
                  <h3 className="mt-2 font-semibold text-[#243B5A]">
                    {appointment.positionTitle}
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    {appointment.scopeName ?? "Church-wide"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {appointment.status.replaceAll("_", " ")} ·{" "}
                    {formatDate(appointment.startsAt)} –{" "}
                    {formatDate(appointment.termEndsAt)}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section
            id="appointments"
            className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
          >
            <h2 className="text-lg font-bold text-[#243B5A]">
              Appointment summary
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {appointments.length} authorized appointment(s) are
              currently available to this account.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <p className="text-sm font-semibold text-[#D99B16]">
              Scope-specific activity
            </p>
            <h2 className="mt-2 text-lg font-bold text-[#243B5A]">
              Documents awaiting approval
            </h2>
            <p className="mt-2 text-3xl font-bold text-[#243B5A]">
              {pendingApprovalCount ?? 0}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Pending items are counted only for your currently active
              appointment scopes and approval roles.
            </p>
          </section>

          <AccountProfileCard
            fullName={session.user.fullName}
            email={session.user.email}
            role={session.user.role}
            status={session.user.status}
            expiresAt={session.expiresAt}
          />
        </>
      )}
    </div>
  );
}
