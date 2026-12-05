import SiteHeader from "@/components/layout/SiteHeader";
import {
  Bell,
  CalendarDays,
  FileText,
  Download,
  BookOpen,
  Megaphone,
  Music,
  ArrowRight,
  Clock,
} from "lucide-react";

const announcements = [
  {
    title: "Welcome to UOKSDA Church",
    category: "Church Notice",
    date: "General Announcement",
    description:
      "We warmly welcome students, university staff, visitors, and friends to worship and fellowship with the University of Kabianga SDA Church.",
    icon: Bell,
  },
  {
    title: "Weekly Sabbath Worship",
    category: "Worship",
    date: "Every Saturday",
    description:
      "Join us every Sabbath for Bible study, worship, prayer, fellowship, and spiritual growth.",
    icon: CalendarDays,
  },
  {
    title: "Youth and Ministry Participation",
    category: "Ministries",
    date: "Ongoing",
    description:
      "Members and visitors are encouraged to participate in the different church ministries and activities.",
    icon: Megaphone,
  },
];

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

export default function AnnouncementsPage() {
  return (
    <main className="min-h-screen bg-[#F8F9FC]">
        {/* NAVIGATION */}
        <SiteHeader />
      {/* Hero */}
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

      {/* Announcements */}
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
                Important notices and updates from our church.
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {announcements.map((announcement) => {
              const Icon = announcement.icon;

              return (
                <article
                  key={announcement.title}
                  className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
                      <Icon size={24} />
                    </div>

                    <span className="rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold text-[#8A620D]">
                      {announcement.category}
                    </span>
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#243B5A]">
                    {announcement.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {announcement.description}
                  </p>

                  <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5 text-sm text-slate-500">
                    <Clock size={16} className="text-[#D99B16]" />
                    {announcement.date}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Resources */}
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

      {/* Public and Private Resources Notice */}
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
              for authorized leaders. These will be accessible through
              the secure leadership portal according to assigned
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
