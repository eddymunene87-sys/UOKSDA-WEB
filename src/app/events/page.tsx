import { Suspense } from "react";
import { io } from "next/cache";
import SiteHeader from "@/components/layout/SiteHeader";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
} from "lucide-react";
import { PublicContentType } from "../../../generated/prisma/client";
import { publicContentService } from "@/server/services/public-content.service";

export const instant = false;

function formatEventDate(value: Date, includeTime = false) {
  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    ...(includeTime ? { timeStyle: "short" as const } : {}),
    timeZone: "Africa/Nairobi",
  }).format(value);
}

async function UpcomingEvents() {
  await io();
  const events = await publicContentService.getPublishedPublicContent(
    [PublicContentType.EVENT],
    { upcomingEventsOnly: true }
  );

  return events.length > 0 ? (
    <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <article
          key={event.id}
          className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
        >
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
            <CalendarDays size={27} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#D99B16]">
            Upcoming Event
          </span>
          <h3 className="mt-3 text-xl font-bold text-[#243B5A]">
            {event.title}
          </h3>
          <p className="mt-3 min-h-20 whitespace-pre-line text-sm leading-6 text-slate-600">
            {event.summary}
            {"\n"}
            {event.body}
          </p>
          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm text-slate-500">
            {event.eventStartsAt && (
              <p className="flex items-center gap-3">
                <CalendarDays size={17} className="text-[#D99B16]" />
                {formatEventDate(event.eventStartsAt, true)}
                {event.eventEndsAt
                  ? ` – ${formatEventDate(event.eventEndsAt, true)}`
                  : ""}
              </p>
            )}
            {event.eventLocation && (
              <p className="flex items-center gap-3">
                <MapPin size={17} className="text-[#D99B16]" />
                {event.eventLocation}
              </p>
            )}
            {event.publishedAt && (
              <p className="flex items-center gap-3">
                <Clock size={17} className="text-[#D99B16]" />
                Published {formatEventDate(event.publishedAt)}
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  ) : (
    <p className="rounded-2xl border border-slate-100 bg-white p-7 text-sm text-slate-600">
      No upcoming public events have been published yet.
    </p>
  );
}

export default function EventsPage() {
  return (
    <main className="min-h-screen bg-[#F8F9FC]">
      <SiteHeader />
      <section className="bg-[#243B5A] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#F2B632]">
            UOKSDA Church Programmes
          </p>
          <h1 className="mb-6 text-4xl font-extrabold md:text-5xl">
            Events & Calendar
          </h1>
          <p className="max-w-2xl text-lg leading-8 text-slate-200">
            Discover upcoming worship services, fellowships, special
            programmes, and community activities approved by church
            leadership.
          </p>
        </div>
      </section>

      <section className="px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-3xl">
            <span className="font-bold uppercase tracking-widest text-[#D99B16]">
              Be Part of It
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
              Connect, Worship and Grow Together
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Our church programmes create opportunities for worship,
              fellowship, learning, service, and spiritual growth. Everyone
              is welcome to participate.
            </p>
          </div>

          <Suspense
            fallback={
              <p className="text-sm text-slate-500">
                Loading upcoming events...
              </p>
            }
          >
            <UpcomingEvents />
          </Suspense>
        </div>
      </section>

      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl rounded-3xl bg-[#243B5A] px-8 py-12 text-center text-white md:px-16">
          <h2 className="text-3xl font-extrabold">
            There Is a Place for You Here
          </h2>
          <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-200">
            Whether you are a student, staff member, visitor, or friend of
            the church, we invite you to join our programmes and experience
            Christian fellowship.
          </p>
          <a
            href="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#F2B632] px-7 py-3 font-bold text-[#243B5A] transition hover:bg-[#DEA21C]"
          >
            Get in Touch <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </main>
  );
}
