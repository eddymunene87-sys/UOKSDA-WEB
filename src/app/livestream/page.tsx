import SiteHeader from "@/components/layout/SiteHeader";
import {
  Radio,
  //Youtube,
  PlayCircle,
  CalendarDays,
  Clock,
  ArrowUpRight,
  Video,
} from "lucide-react";

const recentSermons = [
  {
    title: "Growing in Faith",
    speaker: "Speaker details to be updated",
    date: "Sermon archive coming soon",
    duration: "Recorded Sermon",
  },
  {
    title: "Walking with God",
    speaker: "Speaker details to be updated",
    date: "Sermon archive coming soon",
    duration: "Recorded Sermon",
  },
  {
    title: "Living a Life of Purpose",
    speaker: "Speaker details to be updated",
    date: "Sermon archive coming soon",
    duration: "Recorded Sermon",
  },
];

export default function LivestreamPage() {
  const youtubeChannelUrl = "https://www.youtube.com/";

  return (
    <main className="min-h-screen bg-[#F8F9FC]">
        {/* NAVIGATION */}
        <SiteHeader />
      {/* Hero */}
      <section className="bg-[#243B5A] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-[#F2B632]">
            <Radio size={18} />
            Worship With Us
          </p>

          <h1 className="text-4xl font-extrabold md:text-5xl">
            UOKSDA Livestream
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">
            Join us wherever you are. Follow our worship services,
            spiritual programmes, and recorded sermons online.
          </p>
        </div>
      </section>

      {/* Live Broadcast */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <p className="font-bold uppercase tracking-widest text-[#D99B16]">
              Watch Online
            </p>

            <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
              Live Worship Service
            </h2>

            <p className="mt-3 max-w-2xl leading-7 text-slate-600">
              Watch our services and special programmes through the
              official UOKSDA YouTube channel.
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl bg-[#111827] shadow-lg">
            <div className="flex aspect-video flex-col items-center justify-center px-6 text-center text-white">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-[#F2B632]">
                {/*<Youtube size={42} />*/}
              </div>

              <h3 className="text-2xl font-bold">
                UOKSDA Live Broadcast
              </h3>

              <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
                Our live video player will appear here once the
                official YouTube channel and livestream integration
                have been configured.
              </p>

              <a
                href={youtubeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F2B632] px-6 py-3 font-bold text-[#243B5A] transition hover:bg-[#DEA21C]"
              >
                Visit YouTube <ArrowUpRight size={18} />
              </a>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-slate-400 opacity-50" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-slate-400" />
              </span>

              <div>
                <p className="font-bold text-[#243B5A]">
                  Live status unavailable
                </p>
                <p className="text-sm text-slate-500">
                  Official YouTube integration is pending.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays size={17} />
              University of Kabianga, Kenya
            </div>
          </div>
        </div>
      </section>

      {/* Recent Sermons */}
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-bold uppercase tracking-widest text-[#D99B16]">
                Watch and Reflect
              </p>

              <h2 className="mt-3 text-3xl font-extrabold text-[#243B5A]">
                Recent Sermons
              </h2>

              <p className="mt-3 max-w-2xl leading-7 text-slate-600">
                Revisit messages, sermons, and spiritual teachings
                from our church programmes.
              </p>
            </div>

            <a
              href={youtubeChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-bold text-[#243B5A] hover:text-[#D99B16]"
            >
              More on YouTube <ArrowUpRight size={18} />
            </a>
          </div>

          <div className="grid gap-7 md:grid-cols-3">
            {recentSermons.map((sermon) => (
              <article
                key={sermon.title}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-[#F8F9FC] transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex aspect-video items-center justify-center bg-[#E9EEF5]">
                  <Video size={48} className="text-[#243B5A]" />
                </div>

                <div className="p-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D99B16]">
                    {sermon.duration}
                  </span>

                  <h3 className="mt-3 text-xl font-bold text-[#243B5A]">
                    {sermon.title}
                  </h3>

                  <p className="mt-3 text-sm text-slate-600">
                    {sermon.speaker}
                  </p>

                  <div className="mt-5 flex items-center gap-2 border-t border-slate-200 pt-4 text-sm text-slate-500">
                    <Clock size={16} />
                    {sermon.date}
                  </div>

                  <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-400">
                    <PlayCircle size={18} />
                    Video link coming soon
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Invitation */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl rounded-3xl bg-[#243B5A] px-8 py-12 text-center text-white md:px-16">
          {/*<Youtube size={42} className="mx-auto text-[#F2B632]" />*/}

          <h2 className="mt-5 text-3xl font-extrabold">
            Stay Connected With UOKSDA
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-200">
            Subscribe to our YouTube channel to follow church
            programmes, watch recorded sermons, and stay connected
            with our worship community.
          </p>

          <a
            href={youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#F2B632] px-7 py-3 font-bold text-[#243B5A] transition hover:bg-[#DEA21C]"
          >
            Visit YouTube Channel <ArrowUpRight size={18} />
          </a>
        </div>
      </section>
    </main>
  );
}
