import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import {
  BookOpen,
  CalendarDays,
  Clock,
  Music,
  Users,
  Heart,
  Play,
  ArrowRight,

} from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "About UOKSDA",
    description: "Discover our faith, mission and vision.",
  },
  {
    icon: Users,
    title: "Our Ministries",
    description: "Find a ministry and get involved.",
  },
  {
    icon: CalendarDays,
    title: "Upcoming Events",
    description: "Stay connected with church activities.",
  },
  {
    icon: Music,
    title: "Music Ministry",
    description: "Worship, praise and inspire.",
  },
  {
    icon: Play,
    title: "Sermons",
    description: "Listen to and watch our messages.",
  },
  {
    icon: Heart,
    title: "Prayer Requests",
    description: "Share your prayer requests with us.",
  },
];

const ministries = [
  {
    title: "Youth Ministry",
    image:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=700",
  },
  {
    title: "Music Ministry",
    image:
      "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=700",
  },
  {
    title: "Women's Ministry",
    image:
      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=700",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F8F9FC] text-[#243B5A]">

      {/* NAVIGATION */}
      {/* REUSABLE SITE HEADER */}
      <SiteHeader />

      {/* HERO SECTION */}
      <section
        className="relative flex min-h-[530px] items-center bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(20,43,72,.94), rgba(20,43,72,.55), rgba(20,43,72,.08)), url('https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1800')",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-6 py-24 text-white">
          <div className="max-w-2xl">
            <p className="mb-5 font-semibold uppercase tracking-[4px] text-[#F2B632]">
              Welcome to UOKSDA
            </p>

            <h1 className="text-5xl font-extrabold leading-tight md:text-7xl">
              Growing in Christ,
              <span className="block text-[#F2B632]">
                Serving Together.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-100 md:text-xl">
              A vibrant church community committed to sharing God&apos;s love,
              building faith and transforming communities.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="/about"
                className="rounded-full bg-[#F2B632] px-8 py-4 font-bold text-[#243B5A] hover:bg-white"
              >
                Discover UOKSDA <ArrowRight className="ml-2 inline" size={18} />
              </a>

              <a
                href="/livestream"
                className="rounded-full border border-white px-8 py-4 font-bold hover:bg-white hover:text-[#243B5A]"
              >
                <Play className="mr-2 inline" size={17} />
                Watch Live
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SABBATH PROGRAMME */}
      <section className="mx-auto -mt-7 relative z-10 max-w-7xl px-6">
        <div className="grid gap-5 rounded-xl bg-white p-6 shadow-lg md:grid-cols-4">
          {[
            ["Bible Study", "Sabbath Morning"],
            ["Main Worship", "Sabbath Service"],
            ["Youth Programme", "Youth Fellowship"],
            ["Fellowship", "Community"],
          ].map(([title, subtitle]) => (
            <div key={title} className="flex items-center gap-3">
              <div className="rounded-full bg-[#EDF2F9] p-3">
                <Clock className="text-[#243B5A]" />
              </div>
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="text-sm text-slate-500">{subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>


      {/* YOUTUBE LIVESTREAM */}

      <section className="bg-[#243B5A] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">

          <div className="mb-10 text-center">
            <p className="font-bold uppercase tracking-widest text-[#F2B632]">
              Worship With Us
            </p>

            <h2 className="mt-3 text-4xl font-extrabold">
              Watch Our Live Services
            </h2>

            <p className="mt-4 text-slate-300">
              Join UOKSDA wherever you are through our YouTube livestream.
            </p>
          </div>

          <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl bg-black shadow-2xl">

            <div className="flex items-center justify-between bg-[#172B43] px-5 py-4">
              <h3 className="font-bold">UOKSDA Live Broadcast</h3>

              <span className="flex items-center gap-2 text-sm text-red-400">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                LIVE FEED
              </span>
            </div>

            <div className="aspect-video">
              {process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID ? (
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube.com/embed/live_stream?channel=${process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID}`}
                  title="UOKSDA YouTube Live Stream"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center text-white">
                  <Play size={55} className="mb-4 text-[#F2B632]" />
                  <h3 className="text-xl font-bold">
                    UOKSDA Livestream
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">
                    YouTube channel configuration is pending.
                  </p>
                </div>
              )}
            </div>

            <div className="p-5 text-center">
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-full bg-[#F2B632] px-7 py-3 font-bold text-[#243B5A]"
              >
                Visit Our YouTube Channel
              </a>
            </div>

          </div>
        </div>
      </section>


      {/* RECENT SERMONS */}

      <section className="px-6 py-20">
        <div className="mx-auto max-w-7xl">

          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-bold uppercase tracking-widest text-[#D99B16]">
                Listen and Grow
              </p>
              <h2 className="mt-3 text-4xl font-extrabold">
                Recent Sermons
              </h2>
              <p className="mt-3 text-slate-500">
                Listen to inspiring messages and grow in faith.
              </p>
            </div>

            <a href="/sermons" className="font-bold text-[#D99B16]">
              All Sermons →
            </a>
          </div>

          <div className="grid gap-6 md:grid-cols-3">

            {[
              {
                title: "Walking With Christ",
                speaker: "Chaplain",
                date: "Recent message",
                image: "https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=700",
              },
              {
                title: "Faith That Moves Mountains",
                speaker: "Guest Speaker",
                date: "Recent message",
                image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=700",
              },
              {
                title: "Living a Life of Purpose",
                speaker: "First Elder",
                date: "Recent message",
                image: "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=700",
              },
            ].map((sermon) => (
              <article
                key={sermon.title}
                className="overflow-hidden rounded-2xl bg-white shadow-md"
              >
                <img
                  src={sermon.image}
                  alt=""
                  className="h-52 w-full object-cover"
                />

                <div className="p-6">
                  <p className="text-sm font-semibold text-[#D99B16]">
                    {sermon.date}
                  </p>

                  <h3 className="mt-2 text-xl font-bold">
                    {sermon.title}
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Speaker: {sermon.speaker}
                  </p>

                  <a
                    href="https://www.youtube.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-2 font-bold text-[#243B5A]"
                  >
                    <Play size={18} /> Watch Sermon
                  </a>
                </div>
              </article>
            ))}

          </div>
        </div>
      </section>


      {/* MESSAGE FROM CHAPLAIN AND THE FIRST ELDER */}
      <section className="bg-[#F8F9FC] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center">
            <p className="font-semibold uppercase tracking-widest text-[#D99B16]">
              Church Leadership
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#243B5A] md:text-4xl">
              Messages from Our Leaders
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600">
              Encouragement, spiritual guidance and words of wisdom from our
              church leadership.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">

            {/* Chaplain&apos;s Message */}
            <article className="overflow-hidden rounded-2xl bg-white shadow-md">
              <div className="flex flex-col sm:flex-row">
                <div className="h-72 w-full shrink-0 sm:h-auto sm:w-2/5">
                  <img
                    src="/images/chaplain.jpeg"
                    alt="UOKSDA Church Chaplain"
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-center p-7">
                  <p className="text-sm font-semibold uppercase tracking-wider text-[#D99B16]">
                    Chaplain&apos;s Message
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-[#243B5A]">
                    A Message from Our Chaplain
                  </h3>
                  <p className="mt-4 leading-7 text-slate-600">
                    Welcome to UOKSDA. May our fellowship strengthen your
                    relationship with God and inspire you to live a life of
                    faith, love and service.
                  </p>
                  <p className="mt-5 font-semibold text-[#243B5A]">
                    University of Kabianga Chaplain
                  </p>
                </div>
              </div>
            </article>

            {/* First Elder&apos;s Message */}
            <article className="overflow-hidden rounded-2xl bg-white shadow-md">
              <div className="flex flex-col sm:flex-row">
                <div className="h-72 w-full shrink-0 sm:h-auto sm:w-2/5">
                  <img
                    src="/images/first-elder.jpeg"
                    alt="UOKSDA Church First Elder"
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-center p-7">
                  <p className="text-sm font-semibold uppercase tracking-wider text-[#D99B16]">
                    First Elder&apos;s Message
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-[#243B5A]">
                    A Message from Our First Elder
                  </h3>
                  <p className="mt-4 leading-7 text-slate-600">
                    We warmly welcome you to our church family. Let us continue
                    growing together in Christ, supporting one another and
                    serving our university community.
                  </p>
                  <p className="mt-5 font-semibold text-[#243B5A]">
                    UOKSDA First Elder
                  </p>
                </div>
              </div>
            </article>

          </div>
        </div>
      </section>





      {/* FEATURE CARDS */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="rounded-xl border border-slate-100 bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#243B5A] text-[#F2B632]">
                  <Icon size={30} />
                </div>

                <h3 className="text-xl font-bold">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-500">
                  {feature.description}
                </p>

                <a
                  href="#ministries"
                  className="mt-5 inline-flex items-center gap-2 font-semibold text-[#D99B16]"
                >
                  Explore <ArrowRight size={16} />
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* WELCOME SECTION */}
      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 md:grid-cols-2">

          <div>
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Who We Are
            </p>

            <h2 className="mt-4 text-4xl font-extrabold">
              Welcome to UOKSDA
            </h2>

            <p className="mt-6 leading-8 text-slate-600">
              We are a community of believers united by faith in Jesus Christ.
              Our mission is to grow spiritually, serve one another and share
              the message of hope with our communities.
            </p>

            <a
              href="/about"
              className="mt-8 inline-block rounded-full bg-[#243B5A] px-7 py-3 font-semibold text-white hover:bg-[#D99B16]"
            >
              Learn More <ArrowRight className="ml-2 inline" size={17} />
            </a>
          </div>

          <div className="h-[350px] overflow-hidden rounded-2xl">
            <img
              src="https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=1000"
              alt="Open Bible in warm natural light"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* MINISTRIES */}
      <section id="ministries" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10 text-center">
          <p className="font-bold uppercase tracking-widest text-[#D99B16]">
            Serve Together
          </p>
          <h2 className="mt-3 text-4xl font-extrabold">
            Explore Our Ministries
          </h2>
          <p className="mt-4 text-slate-500">
            Discover opportunities to serve, grow and connect.
          </p>
        </div>

        <div className="grid gap-7 md:grid-cols-3">
          {ministries.map((ministry) => (
            <div
              key={ministry.title}
              className="group overflow-hidden rounded-2xl bg-white shadow-md"
            >
              <img
                src={ministry.image}
                alt={ministry.title}
                className="h-64 w-full object-cover transition duration-500 group-hover:scale-105"
              />

              <div className="p-6">
                <h3 className="text-xl font-bold">{ministry.title}</h3>
                <a
                  href="/ministries"
                  className="mt-4 inline-flex items-center gap-2 font-semibold text-[#D99B16]"
                >
                  Discover Ministry <ArrowRight size={16} />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      {/* REUSABLE SITE FOOTER */}
      <SiteFooter />

    </main>
  );
}
