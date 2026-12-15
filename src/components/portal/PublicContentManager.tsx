"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type ContentType = "NEWS" | "ANNOUNCEMENT" | "EVENT";
type ReviewAction = "PUBLISH" | "REJECT";

type PortalContentRecord = {
  id: string;
  type: ContentType;
  status: string;
  title: string;
  summary: string;
  body: string;
  eventStartsAt: string | null;
  eventEndsAt: string | null;
  eventLocation: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  publishedAt: string | null;
  submitter: { id: string; fullName: string };
  reviewer: { id: string; fullName: string } | null;
};

type PublicContentManagerProps = {
  canReview: boolean;
  ownSubmissions: PortalContentRecord[];
  pendingSubmissions: PortalContentRecord[];
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeZone: "Africa/Nairobi",
  }).format(new Date(value));
}

function formatType(type: ContentType) {
  return type === "NEWS"
    ? "News"
    : type === "EVENT"
      ? "Event"
      : "Announcement";
}

export default function PublicContentManager({
  canReview,
  ownSubmissions,
  pendingSubmissions,
}: PublicContentManagerProps) {
  const router = useRouter();
  const [type, setType] = useState<ContentType>("NEWS");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyContentId, setBusyContentId] = useState<string | null>(null);
  const [rejectionReasons, setRejectionReasons] = useState<
    Record<string, string>
  >({});

  async function sendRequest(
    url: string,
    method: "POST" | "PATCH",
    body: object
  ) {
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = (await response.json()) as {
      success?: boolean;
      error?: { message?: string };
      message?: string;
    };

    if (!response.ok) {
      throw new Error(
        result.error?.message ?? "The public content request failed."
      );
    }

    return result;
  }

  async function submitContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(form);
      const content = {
        type,
        title: String(formData.get("title") ?? ""),
        summary: String(formData.get("summary") ?? ""),
        body: String(formData.get("body") ?? ""),
        ...(type === "EVENT"
          ? {
              eventStartsAt: new Date(
                String(formData.get("eventStartsAt") ?? "")
              ).toISOString(),
              eventEndsAt: formData.get("eventEndsAt")
                ? new Date(
                    String(formData.get("eventEndsAt"))
                  ).toISOString()
                : undefined,
              eventLocation: String(formData.get("eventLocation") ?? ""),
            }
          : {}),
      };
      const result = await sendRequest(
        "/api/portal/content",
        "POST",
        content
      );
      setNotice(result.message ?? "Submitted for approval.");
      form.reset();
      setType("NEWS");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The public content request failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function reviewContent(
    contentId: string,
    action: ReviewAction
  ) {
    setError("");
    setNotice("");
    setBusyContentId(contentId);
    const reason =
      action === "REJECT"
        ? rejectionReasons[contentId]?.trim()
        : undefined;

    if (action === "REJECT" && !reason) {
      setError("Enter a reason before rejecting this submission.");
      setBusyContentId(null);
      return;
    }

    try {
      const result = await sendRequest(
        `/api/portal/content/${encodeURIComponent(contentId)}`,
        "PATCH",
        { action, ...(reason ? { reason } : {}) }
      );
      setNotice(result.message ?? "Submission reviewed.");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The review request failed."
      );
    } finally {
      setBusyContentId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <p className="text-sm font-semibold text-[#D99B16]">
          Share church updates
        </p>
        <h2 className="mt-2 text-xl font-bold text-[#243B5A]">
          Submit news, an announcement, or an event
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Submissions remain private until approved by the System Administrator
          or an active First Elder. Your name is shown to portal users, never on
          the public announcement or event pages.
        </p>

        <form className="mt-6 grid gap-5" onSubmit={submitContent}>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Content type
            <select
              value={type}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (
                  value === "NEWS" ||
                  value === "ANNOUNCEMENT" ||
                  value === "EVENT"
                ) {
                  setType(value);
                }
              }}
              className="rounded-lg border border-slate-300 px-3 py-2.5"
            >
              <option value="NEWS">News</option>
              <option value="ANNOUNCEMENT">Announcement</option>
              <option value="EVENT">Event</option>
            </select>
          </label>

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Title
            <input
              name="title"
              required
              minLength={3}
              maxLength={160}
              className="rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Short summary
            <textarea
              name="summary"
              required
              minLength={10}
              maxLength={500}
              rows={2}
              className="rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Public content
            <textarea
              name="body"
              required
              minLength={10}
              maxLength={12000}
              rows={6}
              className="rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>

          {type === "EVENT" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                Event starts
                <input
                  type="datetime-local"
                  name="eventStartsAt"
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2.5"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                Event ends (optional)
                <input
                  type="datetime-local"
                  name="eventEndsAt"
                  className="rounded-lg border border-slate-300 px-3 py-2.5"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
                Location (optional)
                <input
                  name="eventLocation"
                  maxLength={200}
                  className="rounded-lg border border-slate-300 px-3 py-2.5"
                />
              </label>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm font-medium text-emerald-700">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-fit rounded-full bg-[#243B5A] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Submitting..." : "Submit for approval"}
          </button>
        </form>
      </section>

      {canReview && (
        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h2 className="text-xl font-bold text-[#243B5A]">
            Awaiting your review
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Reviewers cannot approve or reject their own submissions.
          </p>

          <div className="mt-6 divide-y divide-slate-100">
            {pendingSubmissions.map((item) => (
              <article key={item.id} className="py-5 first:pt-0 last:pb-0">
                <div className="flex flex-col justify-between gap-2 sm:flex-row">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#D99B16]">
                      {formatType(item.type)}
                    </p>
                    <h3 className="mt-1 font-semibold text-[#243B5A]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Submitted by {item.submitter.fullName} ·{" "}
                      {formatDate(item.submittedAt)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600">{item.summary}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                  {item.body}
                </p>
                {item.type === "EVENT" && item.eventStartsAt && (
                  <p className="mt-2 text-sm text-slate-500">
                    {formatDate(item.eventStartsAt)}
                    {item.eventLocation ? ` · ${item.eventLocation}` : ""}
                  </p>
                )}
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={busyContentId === item.id}
                    onClick={() => reviewContent(item.id, "PUBLISH")}
                    className="rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    Approve and publish
                  </button>
                  <input
                    aria-label={`Rejection reason for ${item.title}`}
                    value={rejectionReasons[item.id] ?? ""}
                    onChange={(event) =>
                      setRejectionReasons((current) => ({
                        ...current,
                        [item.id]: event.currentTarget.value,
                      }))
                    }
                    maxLength={500}
                    placeholder="Reason required to reject"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={busyContentId === item.id}
                    onClick={() => reviewContent(item.id, "REJECT")}
                    className="rounded-full border border-red-300 px-5 py-2.5 text-sm font-bold text-red-700 disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
            {pendingSubmissions.length === 0 && (
              <p className="py-4 text-sm text-slate-500">
                There are no submissions awaiting review.
              </p>
            )}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h2 className="text-xl font-bold text-[#243B5A]">My submissions</h2>
        <div className="mt-5 divide-y divide-slate-100">
          {ownSubmissions.map((item) => (
            <article key={item.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#D99B16]">
                    {formatType(item.type)}
                  </p>
                  <h3 className="mt-1 font-semibold text-[#243B5A]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Submitted {formatDate(item.submittedAt)}
                    {item.reviewer
                      ? ` · Reviewed by ${item.reviewer.fullName}`
                      : ""}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {item.status.replaceAll("_", " ")}
                </span>
              </div>
              {item.reviewNote && (
                <p className="mt-3 text-sm text-red-700">
                  Review note: {item.reviewNote}
                </p>
              )}
            </article>
          ))}
          {ownSubmissions.length === 0 && (
            <p className="py-4 text-sm text-slate-500">
              You have not submitted any public content.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
