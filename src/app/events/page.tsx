import SiteHeader from "@/components/layout/SiteHeader";
import {
  CalendarDays,
  Clock,
  MapPin,
  ArrowRight,
  Music,
  BookOpen,
  Users,
  Heart,
  Church,
} from "lucide-react";

const events = [
  {
    title: "Sabbath Worship Service",
    category: "Weekly Worship",
    date: "Every Saturday",
    time: "9:00 AM – 1:00 PM",
    location: "University of Kabianga",
    description:
      "Join us for a meaningful Sabbath experience filled with worship, Bible study, fellowship, and spiritual encouragement.",
    icon: Church,
    featured: true,
  },
  {
    title: "Youth Fellowship",
    category: "Youth",
    date: "To be announced",
    time: "2:00 PM",
    location: "Church premises",
    description:
      "A time for young people to connect, grow spiritually, share experiences, and strengthen friendships.",
    icon: Users,
    featured: false,
  },
  {
    title: "Music Ministry Programme",
    category: "Music",
    date: "To be announced",
    time: "To be announced",
    location: "University of Kabianga",
    description:
      "An opportunity to celebrate God through music, singing, instrumental performances, and fellowship.",
    icon: Music,
    featured: false,
  },
  {
    title: "Bible Study and Prayer",
    category: "Spiritual Growth",
    date: "To be announced",
    time: "To be announced",
    location: "Church premises",
    description:
      "Come together to study God's word, pray, and encourage one another in our Christian journey.",
    icon: BookOpen,
    featured: false,
  },
  {
    title: "Community Outreach",
    category: "Community",
    date: "To be announced",
    time: "To be announced",
    location: "Location to be announced",
    description:
      "An opportunity to serve the community through compassion, outreach, and practical acts of kindness.",
    icon: Heart,
    featured: false,
  },
];

const eventCategories = [
  "All Events",
  "Worship",
  "Youth",
  "Music",
  "Spiritual Growth",
  "Community",
];

export default function EventsPage() {
  const featuredEvent = events.find((event) => event.featured);
  const upcomingEvents = events.filter((event) => !event.featured);

  return (
    <main className="min-h-screen bg-[#F8F9FC]">
        {/* NAVIGATION */}
        <SiteHeader />
      {/* Page Hero */}
      <section className="bg-[#243B5A] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#F2B632]">
            UOKSDA Church Programmes
          </p>

          <h1 className="mb-6 text-4xl font-extrabold md:text-5xl">
            Events & Calendar
          </h1>

          <p className="max-w-2xl text-lg leading-8 text-slate-200">
            Stay connected with what is happening at the University of
            Kabianga SDA Church. Discover our worship services, fellowships,
            special programmes, and community activities.
          </p>
        </div>
      </section>

      {/* Introduction */}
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

          {/* Event Categories - visual labels for now */}
          <div className="mb-10 flex flex-wrap gap-3">
            {eventCategories.map((category, index) => (
              <span
                key={category}
                className={`rounded-full px-5 py-2 text-sm font-semibold ${
                  index === 0
                    ? "bg-[#243B5A] text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {category}
              </span>
            ))}
          </div>

          {/* Featured Event */}
          {featuredEvent && (
            <div className="mb-14 overflow-hidden rounded-3xl bg-white shadow-sm">
              <div className="grid md:grid-cols-2">
                <div className="flex min-h-[300px] items-center justify-center bg-[#E9EEF5] p-10">
                  <div className="text-center">
                    <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#243B5A] text-[#F2B632]">
                      <Church size={44} />
                    </div>
                    <p className="font-bold uppercase tracking-widest text-[#243B5A]">
                      Weekly Worship
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      A place for faith and fellowship
                    </p>
                  </div>
                </div>

                <div className="p-8 md:p-12">
                  <span className="rounded-full bg-[#FFF4D6] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#8A620D]">
                    Featured Programme
                  </span>

                  <h3 className="mt-6 text-3xl font-extrabold text-[#243B5A]">
                    {featuredEvent.title}
                  </h3>

                  <p className="mt-4 leading-7 text-slate-600">
                    {featuredEvent.description}
                  </p>

                  <div className="mt-7 space-y-4 text-sm text-slate-600">
                    <p className="flex items-center gap-3">
                      <CalendarDays className="text-[#D99B16]" size={19} />
                      {featuredEvent.date}
                    </p>
                    <p className="flex items-center gap-3">
                      <Clock className="text-[#D99B16]" size={19} />
                      {featuredEvent.time}
                    </p>
                    <p className="flex items-center gap-3">
                      <MapPin className="text-[#D99B16]" size={19} />
                      {featuredEvent.location}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Other Events */}
          <div className="mb-8">
            <h2 className="text-3xl font-extrabold text-[#243B5A]">
              Church Programmes
            </h2>
            <p className="mt-3 text-slate-600">
              Explore some of the activities and programmes organised by our
              church.
            </p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((event) => {
              const Icon = event.icon;

              return (
                <article
                  key={event.title}
                  className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#E9EEF5] text-[#243B5A]">
                    <Icon size={27} />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-[#D99B16]">
                    {event.category}
                  </span>

                  <h3 className="mt-3 text-xl font-bold text-[#243B5A]">
                    {event.title}
                  </h3>

                  <p className="mt-3 min-h-20 text-sm leading-6 text-slate-600">
                    {event.description}
                  </p>

                  <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm text-slate-500">
                    <p className="flex items-center gap-3">
                      <CalendarDays size={17} className="text-[#D99B16]" />
                      {event.date}
                    </p>
                    <p className="flex items-center gap-3">
                      <Clock size={17} className="text-[#D99B16]" />
                      {event.time}
                    </p>
                    <p className="flex items-center gap-3">
                      <MapPin size={17} className="text-[#D99B16]" />
                      {event.location}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Invitation */}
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
