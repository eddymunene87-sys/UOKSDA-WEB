import { redirect } from "next/navigation";

import PublicContentManager from "@/components/portal/PublicContentManager";
import { requirePortalAccess } from "@/server/services/portal-access.service";
import { publicContentService } from "@/server/services/public-content.service";

export const instant = false;

export default async function PublicContentPage() {
  const { session, authorization } = await requirePortalAccess();

  if (authorization.transitionOnly) {
    redirect("/portal/access-denied");
  }

  const content = await publicContentService.listPortalSubmissions(
    session.user.id
  );

  const serializeRecord = (record: (typeof content.ownSubmissions)[number]) => ({
    ...record,
    submittedAt: record.submittedAt.toISOString(),
    reviewedAt: record.reviewedAt?.toISOString() ?? null,
    publishedAt: record.publishedAt?.toISOString() ?? null,
    eventStartsAt: record.eventStartsAt?.toISOString() ?? null,
    eventEndsAt: record.eventEndsAt?.toISOString() ?? null,
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-7 shadow-sm">
        <p className="text-sm font-semibold text-[#D99B16]">
          Public communications
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#243B5A]">
          News, announcements, and events
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Submit church updates for review and track their publication status.
        </p>
      </section>

      <PublicContentManager
        canReview={content.canReview}
        ownSubmissions={content.ownSubmissions.map(serializeRecord)}
        pendingSubmissions={content.pendingSubmissions.map(serializeRecord)}
      />
    </div>
  );
}
