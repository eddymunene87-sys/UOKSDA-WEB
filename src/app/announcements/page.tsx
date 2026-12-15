import { Suspense } from "react";
import { io } from "next/cache";
import SiteHeader from "@/components/layout/SiteHeader";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Clock,
  FileText,
  Megaphone,
  Music,
} from "lucide-react";
import { PublicContentType } from "../../../generated/prisma/client";
import { publicContentService } from "@/server/services/public-content.service";

const resources = [
  {
    title: "Bible Study Materials",
    category: "Spiritual Growth",
    description:
      "Study materials and resources to support personal Bible study and spiritual development.",
    icon: BookOpen,
    format: "Study Resources",
  },
  {
    title: "Church Programmes",
    category: "Church Information",
    description:
      "Information about church programmes, worship activities, and special services.",
    icon: CalendarDays,
    format: "Programme Information",
  },
  {
    title: "Music Ministry Resources",
    category: "Music",
    description:
      "Resources supporting music, singing, instrumental performance, and worship.",
    icon: Music,
    format: "Music Resources",
  },
  {
    title: "Church Documents",
    category: "Documents",
    description:
      "Publicly approved church documents and information for visitors and the congregation.",
    icon: FileText,
    format: "Documents",
  },
];

export const instant = false;

async function PublishedAnnouncements() {
  await io();
  const announcements =
    await publicContentService.getPublishedPublicContent([
      PublicContentType.NEWS,
      PublicContentType.ANNOUNCEMENT,
    ]);

  return announcements.length > 0 ? (
    <div className="grid gap-6 lg:grid-cols-3">
      {announcements.map((announcement) => (
        <article
          key={announcement.id}
          className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
              {announcement.type === PublicContentType.NEWS ? (
                <BookOpen size={24} />
              ) : (
                <Bell size={24} />
              )}
            </div>
            <span className="rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold text-[#8A620D]">
              {announcement.type === PublicContentType.NEWS
                ? "News"
                : "Announcement"}
            </span>
          </div>
          <h3 className="mt-6 text-xl font-bold text-[#243B5A]">
            {announcement.title}
          </h3>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            {announcement.summary}
          </p>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
            {announcement.body}
          </p>
          {announcement.publishedAt && (
            <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5 text-sm text-slate-500">
              <Clock size={16} className="text-[#D99B16]" />
              {new Intl.DateTimeFormat("en-KE", {
                dateStyle: "medium",
                timeZone: "Africa/Nairobi",
              }).format(announcement.publishedAt)}
            </div>
          )}
        </article>
      ))}
    </div>
  ) : (
    <p className="rounded-2xl border border-slate-100 bg-white p-7 text-sm text-slate-600">
      No public announcements have been published yet.
    </p>
  );
}

export default function AnnouncementsPage() {
  return (
    <main className="min-h-screen bg-[#F8F9FC]">
      <SiteHeader />
      <section className="bg-[#243B5A] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#F2B632]">
            Stay Connected
          </p>
          <h1 className="text-4xl font-extrabold md:text-5xl">
            Resources & Announcements
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">
            Find the latest church notices, important updates, study
            materials, and resources from the University of Kabianga
            Seventh-day Adventist Church.
          </p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF4D6] text-[#9A6A0A]">
              <Megaphone size={25} />
            </div>
            <div>
              <h2 className="text-3xl font-extrabold text-[#243B5A]">
                Latest Announcements
              </h2>
              <p className="mt-1 text-slate-500">
                Important notices and updates approved for public viewing.
              </p>
            </div>
          </div>

          <Suspense
            fallback={
              <p className="text-sm text-slate-500">
                Loading public announcements...
              </p>
            }
          >
            <PublishedAnnouncements />
          </Suspense>
        </div>
      </section>

      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Explore and Learn
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
              Church Resources
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-slate-600">
              Access publicly available materials that support worship,
              learning, ministry activities, and spiritual development.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {resources.map((resource) => {
              const Icon = resource.icon;
              return (
                <article
                  key={resource.title}
                  className="rounded-2xl border border-slate-100 bg-[#F8F9FC] p-7 transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#243B5A] text-[#F2B632]">
                    <Icon size={27} />
                  </div>
                  <p className="mt-6 text-xs font-bold uppercase tracking-wider text-[#D99B16]">
                    {resource.category}
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-[#243B5A]">
                    {resource.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {resource.description}
                  </p>
                  <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-slate-500">
                    <FileText size={16} />
                    {resource.format}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 rounded-3xl bg-[#E9EEF5] p-8 md:flex-row md:items-center md:p-12">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#243B5A] text-[#F2B632]">
            <BookOpen size={32} />
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-extrabold text-[#243B5A]">
              Looking for Leadership Resources?
            </h2>
            <p className="mt-3 leading-7 text-slate-600">
              Some church documents and ministry materials are reserved
              for authorized leaders. These are accessible through the
              secure leadership portal according to assigned
              responsibilities.
            </p>
          </div>
          <a
            href="/portal/login"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#F2B632] px-6 py-3 font-bold text-[#243B5A] transition hover:bg-[#DEA21C]"
          >
            Leadership Portal <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </main>
  );
}
